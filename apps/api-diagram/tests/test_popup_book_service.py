"""Unit tests for AI Popup Book validation, asset safety, alpha handling, and daily quota."""

from __future__ import annotations

from io import BytesIO
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from PIL import Image

from app.services.popup_book_service import (
    MAX_SPEC_BYTES,
    PopupBookRateLimitError,
    PopupBookValidationError,
    check_daily_generation_limit,
    default_book_spec,
    has_transparent_pixels,
    is_allowed_image_url,
    is_safe_popup_asset_key,
    normalize_upload_image_preserving_alpha,
    validate_spec,
)


def _make_png_bytes(mode: str = "RGBA", color: tuple = (200, 60, 40, 0), size=(64, 64)) -> bytes:
    img = Image.new(mode, size, color)
    if mode == "RGBA":
        for x in range(16, 48):
            for y in range(16, 48):
                img.putpixel((x, y), (200, 60, 40, 255))
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_is_safe_popup_asset_key_blocks_traversal():
    assert is_safe_popup_asset_key("popup-books/book_123/abc-def.png")
    assert is_safe_popup_asset_key("popup-books/book_123/abc123.webp")

    bad_keys = [
        "",
        "../popup-books/a/b.png",
        "popup-books/../a/b.png",
        "popup-books/a\\b/c.png",
        "/popup-books/a/b.png",
        "popup-books/a/b.svg",
        "popup-books/a/b.html",
        "other-prefix/a/b.png",
        "popup-books/a/b\n.png",
        "popup-books/a/b/c.png",
    ]
    for key in bad_keys:
        assert not is_safe_popup_asset_key(key), f"Expected rejected key: {key!r}"


def test_is_allowed_image_url_allowlist():
    assert is_allowed_image_url("")
    assert is_allowed_image_url("builtin:umbrella-lady")
    assert is_allowed_image_url("/popup-book/samples/haohao/shop_day.webp")
    assert is_allowed_image_url("/popup-book/samples/ocean/bg_reef.png")
    assert not is_allowed_image_url("/popup-book/samples/../x.png")
    assert not is_allowed_image_url("/popup-book/samples/a/b.svg")
    assert not is_allowed_image_url("/popup-book/samples/a/b/c.webp")
    assert is_allowed_image_url("/api/popup-books/assets/popup-books/b1/img1.png")

    with patch("app.services.popup_book_service.settings.S3_PUBLIC_BASE_URL", "https://cdn.example.com"):
        assert is_allowed_image_url("https://cdn.example.com/popup-books/b1/img1.webp")
        assert not is_allowed_image_url("https://cdn.example.com/other/img1.webp")
        assert not is_allowed_image_url("https://cdn.example.com/popup-books/../secret.png")

    assert not is_allowed_image_url("https://evil.example.com/a.png")
    assert not is_allowed_image_url("javascript:alert(1)")
    assert not is_allowed_image_url("data:image/png;base64,AAAA")


def test_split_sprite_sheet_maps_pieces_to_grid_cells():
    from PIL import Image, ImageDraw

    from app.services.popup_book_pipeline import fit_height, split_sprite_sheet

    sheet = Image.new("RGBA", (1536, 1024), (0, 0, 0, 0))
    draw = ImageDraw.Draw(sheet)
    colors = [(255, 0, 0, 255), (0, 255, 0, 255), (0, 0, 255, 255), (255, 255, 0, 255), (255, 0, 255, 255)]
    for i, col in enumerate(colors):
        cx, cy = 256 + (i % 3) * 512, 256 + (i // 3) * 512
        draw.ellipse((cx - 150, cy - 180, cx + 150, cy + 180), fill=col)
        # detached fragment (e.g. a star next to the moon) should merge into the same piece
        draw.ellipse((cx + 160, cy - 200, cx + 185, cy - 175), fill=col)
    pieces = split_sprite_sheet(sheet, 5, 3, 2)
    assert len(pieces) == 5
    for i, piece in enumerate(pieces):
        assert piece is not None
        r, g, b, _a = piece.getpixel((piece.width // 2 - 20, piece.height // 2))
        assert (r, g, b) == colors[i][:3]
        assert piece.width > 300  # fragment merged -> wider than the main ellipse alone

    # empty 6th cell -> None, never crashes
    assert split_sprite_sheet(sheet, 6, 3, 2)[5] is None

    assert fit_height("backdrop", 3.0) == 3.2
    assert fit_height("backdrop", 4.9) == 2.0
    assert fit_height("main", 0.8) == 2.8
    assert fit_height("main", 2.0) == 2.3


def test_validate_spec_boundaries():
    spec = default_book_spec("测试书")
    spec["chapters"][0]["layers"] = [
        {
            "id": "l1",
            "name": "主人物",
            "imageUrl": "builtin:umbrella-lady",
            "x": -0.5,
            "depth": 0.7,
            "height": 1.8,
            "yaw": 0.2,
            "motion": "sway",
            "hotspot": {"title": "人物", "body": "说明"},
        }
    ]
    cleaned = validate_spec(spec)
    assert cleaned["version"] == 1
    assert len(cleaned["chapters"]) == 1

    # hang: 0..2.6 allowed, out of range rejected
    hung = {**spec, "chapters": [dict(spec["chapters"][0], layers=[dict(spec["chapters"][0]["layers"][0], hang=2.2)])]}
    assert validate_spec(hung)["chapters"][0]["layers"][0]["hang"] == 2.2
    too_high = {**spec, "chapters": [dict(spec["chapters"][0], layers=[dict(spec["chapters"][0]["layers"][0], hang=3.5)])]}
    with pytest.raises(PopupBookValidationError):
        validate_spec(too_high)

    # pageArt: allowed sample URL kept, empty dropped, disallowed rejected
    with_art = {**spec, "chapters": [dict(spec["chapters"][0], pageArt="/popup-book/samples/ocean/page_reef.webp")]}
    assert validate_spec(with_art)["chapters"][0]["pageArt"] == "/popup-book/samples/ocean/page_reef.webp"
    empty_art = {**spec, "chapters": [dict(spec["chapters"][0], pageArt="  ")]}
    assert "pageArt" not in validate_spec(empty_art)["chapters"][0]
    bad_art = {**spec, "chapters": [dict(spec["chapters"][0], pageArt="https://evil.example.com/x.png")]}
    with pytest.raises(PopupBookValidationError):
        validate_spec(bad_art)

    # cover: allowed art/layout/foil kept; bad url or unknown layout rejected
    with_cover = {**spec, "cover": {"art": "/popup-book/samples/ocean/cover.webp", "layout": "fullbleed", "foil": "gold"}}
    assert validate_spec(with_cover)["cover"] == {
        "art": "/popup-book/samples/ocean/cover.webp",
        "layout": "fullbleed",
        "foil": "gold",
    }
    for bad_cover in (
        {"art": "https://evil.example.com/c.png"},
        {"layout": "poster"},
        {"foil": "rainbow"},
    ):
        with pytest.raises(PopupBookValidationError):
            validate_spec({**spec, "cover": bad_cover})

    # Empty chapters rejected
    bad = {**spec, "chapters": []}
    with pytest.raises(PopupBookValidationError):
        validate_spec(bad)

    # Too many chapters (>8)
    too_many_ch = {**spec, "chapters": [dict(spec["chapters"][0], id=f"c{i}") for i in range(9)]}
    with pytest.raises(PopupBookValidationError):
        validate_spec(too_many_ch)

    # Too many layers (>12)
    base_layer = spec["chapters"][0]["layers"][0]
    too_many_ly = {
        **spec,
        "chapters": [
            {
                **spec["chapters"][0],
                "layers": [dict(base_layer, id=f"l{i}") for i in range(13)],
            }
        ],
    }
    with pytest.raises(PopupBookValidationError):
        validate_spec(too_many_ly)

    # Out-of-range coordinates rejected
    bad_coord = {
        **spec,
        "chapters": [{**spec["chapters"][0], "layers": [{**base_layer, "x": 1.5}]}],
    }
    with pytest.raises(PopupBookValidationError):
        validate_spec(bad_coord)

    # Disallowed imageUrl rejected
    bad_url = {
        **spec,
        "chapters": [
            {**spec["chapters"][0], "layers": [{**base_layer, "imageUrl": "https://evil.com/x.png"}]}
        ],
    }
    with pytest.raises(PopupBookValidationError):
        validate_spec(bad_url)

    # Oversized JSON (>512KB) rejected
    huge = {**spec, "subtitle": "x" * (MAX_SPEC_BYTES + 100)}
    with pytest.raises(PopupBookValidationError):
        validate_spec(huge)


def test_alpha_detection_and_preservation():
    rgba_bytes = _make_png_bytes("RGBA")
    rgb_bytes = _make_png_bytes("RGB", color=(120, 140, 160))

    assert has_transparent_pixels(rgba_bytes) is True
    assert has_transparent_pixels(rgb_bytes) is False

    out_bytes, ext, mime = normalize_upload_image_preserving_alpha(rgba_bytes, prefer_format="PNG")
    assert ext == "png"
    assert mime == "image/png"
    assert has_transparent_pixels(out_bytes) is True

    out_rgb, ext_rgb, mime_rgb = normalize_upload_image_preserving_alpha(rgb_bytes)
    assert ext_rgb == "webp"
    assert mime_rgb == "image/webp"
    assert has_transparent_pixels(out_rgb) is False

    with pytest.raises(PopupBookValidationError):
        normalize_upload_image_preserving_alpha(b"not an image")


@pytest.mark.asyncio
async def test_check_daily_generation_limit():
    mock_session = MagicMock()
    mock_result = MagicMock()
    mock_result.scalar_one.return_value = 9
    mock_session.execute = AsyncMock(return_value=mock_result)

    with patch("app.services.popup_book_service.settings.POPUP_BOOK_DAILY_LIMIT", 10):
        used = await check_daily_generation_limit(mock_session, "user-1")
        assert used == 9

    mock_result.scalar_one.return_value = 10
    with patch("app.services.popup_book_service.settings.POPUP_BOOK_DAILY_LIMIT", 10):
        with pytest.raises(PopupBookRateLimitError):
            await check_daily_generation_limit(mock_session, "user-1")


def test_sanitize_image_data_url_validation():
    import base64

    from app.services.popup_book_service import MAX_DATA_URL_CHARS, sanitize_image_data_url

    rgba_bytes = _make_png_bytes("RGBA", size=(1200, 800))
    raw_url = f"data:image/png;base64,{base64.b64encode(rgba_bytes).decode('ascii')}"
    cleaned = sanitize_image_data_url(raw_url, max_side=600)
    assert cleaned.startswith("data:image/jpeg;base64,")
    decoded = base64.b64decode(cleaned.split(",", 1)[1])
    with Image.open(BytesIO(decoded)) as out:
        assert out.format == "JPEG"
        assert max(out.size) <= 600

    for bad in (
        "",
        "https://example.com/a.png",
        "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
        "data:image/png;base64,not-valid-base64!!!",
        f"data:image/png;base64,{base64.b64encode(b'not an image').decode('ascii')}",
        "data:image/png;base64," + ("A" * MAX_DATA_URL_CHARS),
    ):
        with pytest.raises(PopupBookValidationError):
            sanitize_image_data_url(bad)


def test_normalize_plan_photo_modes():
    from app.services.popup_book_pipeline import normalize_plan

    raw = {
        "title": "用户改过的书名",
        "subtitle": "副标题",
        "style": "warm watercolor",
        "character_bible": "fluffy orange tabby cat wearing a yellow scarf",
        "cover_prompt": "cat in forest",
        "thinking": {
            "photo_notes": ["一只戴黄围巾的橘猫"],
            "story_concept": "周末去森林野餐",
            "style_reason": "温暖水彩适合治愈故事",
        },
        "chapters": [
            {
                "label": "林间野餐",
                "title": "用户微调的章标题",
                "place": "松林 · 午后",
                "desc": "用户微调的导语",
                "page_prompt": "grassy meadow path",
                "backdrop_prompt": "pine trees ridge",
                "main": {
                    "name": "野餐毯",
                    "prompt": "",
                    "source": "upload",
                    "upload_index": 0,
                    "cutoutPoint": [0.5, 0.5],
                },
                "characters": [
                    {
                        "name": "小橘猫",
                        "prompt": "cute orange cat",
                        "source": "upload",
                        "upload_index": 5,
                    }
                ],
                "sky": [{"name": "云朵", "prompt": "soft white cloud", "source": "generate"}],
            }
        ],
    }

    # redraw: 强制所有图层为 generate，保留用户微调文字，并补齐空 prompt
    redraw_plan = normalize_plan(
        raw,
        chapter_count=1,
        uploaded_urls=["/api/popup-books/assets/popup-books/b1/p1.webp"],
        photo_mode="redraw",
    )
    assert redraw_plan.title == "用户改过的书名"
    ch = redraw_plan.chapters[0]
    assert ch.title == "用户微调的章标题"
    assert ch.desc == "用户微调的导语"
    assert ch.main.source == "generate"
    assert ch.main.upload_index is None
    assert "orange tabby cat" in ch.main.prompt
    assert ch.characters[0].source == "generate"

    # cutout + 有图：保留 upload 并把越界 upload_index 钳制到合法范围
    cutout_plan = normalize_plan(
        raw,
        chapter_count=1,
        uploaded_urls=["/api/popup-books/assets/popup-books/b1/p1.webp"],
        photo_mode="cutout",
    )
    assert cutout_plan.chapters[0].main.source == "upload"
    assert cutout_plan.chapters[0].main.upload_index == 0
    assert cutout_plan.chapters[0].characters[0].source == "upload"
    assert cutout_plan.chapters[0].characters[0].upload_index == 0

    # cutout + 无图：安全回退到 generate
    fallback_plan = normalize_plan(raw, chapter_count=1, uploaded_urls=[], photo_mode="cutout")
    assert fallback_plan.chapters[0].main.source == "generate"
    assert fallback_plan.chapters[0].characters[0].source == "generate"


def test_collect_book_asset_keys_filters_and_dedupes():
    from app.models.popup_book import PopupBook
    from app.services.popup_book_service import collect_book_asset_keys

    book = PopupBook(
        id="book_1",
        owner_user_id="guest:g1",
        tenant_id="guest-pool",
        title="测试收集",
        cover_url="/api/popup-books/assets/popup-books/book_1/cover.webp",
        spec_json={
            "cover": {
                "art": "https://cdn.example.com/popup-books/book_1/cover.webp",
            },
            "chapters": [
                {
                    "pageArt": "/api/popup-books/assets/popup-books/book_1/page1.webp",
                    "layers": [
                        {
                            "imageUrl": "/api/popup-books/assets/popup-books/book_1/layer1.png",
                            "sourceAssetUrl": "/api/popup-books/assets/popup-books/book_1/src1.webp",
                        },
                        {
                            # duplicate + cross-book + traversal + external + sample/builtin
                            "imageUrl": "/api/popup-books/assets/popup-books/book_1/layer1.png",
                            "sourceAssetUrl": "/api/popup-books/assets/popup-books/other_book/leak.png",
                        },
                        {
                            "imageUrl": "/api/popup-books/assets/popup-books/book_1/../secret.png",
                            "sourceAssetUrl": "https://evil.example.com/popup-books/book_1/x.png",
                        },
                        {
                            "imageUrl": "builtin:umbrella-lady",
                            "sourceAssetUrl": "/popup-book/samples/ocean/bg_reef.png",
                        },
                    ],
                }
            ],
        },
    )

    with patch("app.services.popup_book_service.settings.S3_PUBLIC_BASE_URL", "https://cdn.example.com"):
        keys = collect_book_asset_keys(book)

    assert keys == [
        "popup-books/book_1/cover.webp",
        "popup-books/book_1/page1.webp",
        "popup-books/book_1/layer1.png",
        "popup-books/book_1/src1.webp",
    ]


@pytest.mark.asyncio
async def test_delete_book_deletes_db_and_assets_tolerates_failure():
    from app.models.popup_book import PopupBook
    from app.services.popup_book_service import delete_book

    book = PopupBook(
        id="book_del",
        owner_user_id="u1",
        tenant_id="t1",
        title="待删除",
        cover_url="/api/popup-books/assets/popup-books/book_del/cover.webp",
        spec_json={
            "chapters": [
                {
                    "pageArt": "/api/popup-books/assets/popup-books/book_del/page.webp",
                    "layers": [
                        {
                            "imageUrl": "/api/popup-books/assets/popup-books/book_del/layer.png",
                        }
                    ],
                }
            ]
        },
    )
    mock_session = MagicMock()
    mock_session.delete = AsyncMock()
    mock_session.commit = AsyncMock()

    deleted_keys: list[str] = []

    def fake_delete(key: str) -> None:
        deleted_keys.append(key)
        if key.endswith("page.webp"):
            raise RuntimeError("r2 transient error")

    mock_storage = MagicMock()
    mock_storage.delete_object.side_effect = fake_delete

    with patch("app.services.popup_book_service.get_object_storage", return_value=mock_storage):
        await delete_book(mock_session, book)

    mock_session.delete.assert_awaited_once_with(book)
    mock_session.commit.assert_awaited_once()
    assert deleted_keys == [
        "popup-books/book_del/cover.webp",
        "popup-books/book_del/page.webp",
        "popup-books/book_del/layer.png",
    ]


@pytest.mark.asyncio
async def test_claim_guest_books_transfers_only_matching_guest():
    from app.models.popup_book import PopupBook
    from app.services.popup_book_service import claim_guest_books

    book_a = PopupBook(id="b1", owner_user_id="guest:g-123", tenant_id="guest-pool", title="A")
    book_b = PopupBook(id="b2", owner_user_id="guest:g-123", tenant_id="guest-pool", title="B")

    mock_scalars = MagicMock()
    mock_scalars.all.return_value = [book_a, book_b]
    mock_result = MagicMock()
    mock_result.scalars.return_value = mock_scalars

    mock_session = MagicMock()
    mock_session.execute = AsyncMock(return_value=mock_result)
    mock_session.add = MagicMock()
    mock_session.commit = AsyncMock()

    claimed = await claim_guest_books(
        mock_session,
        guest_id="g-123",
        target_user_id="user-9",
        target_tenant_id="tenant-9",
    )
    assert claimed == 2
    assert (book_a.owner_user_id, book_a.tenant_id) == ("user-9", "tenant-9")
    assert (book_b.owner_user_id, book_b.tenant_id) == ("user-9", "tenant-9")
    mock_session.commit.assert_awaited_once()

    # Check SQL WHERE clause binds exactly "guest:g-123"
    stmt = mock_session.execute.call_args.args[0]
    compiled = stmt.compile()
    assert "guest:g-123" in compiled.params.values()

    # No matching rows -> returns 0 without committing
    empty_scalars = MagicMock()
    empty_scalars.all.return_value = []
    empty_result = MagicMock()
    empty_result.scalars.return_value = empty_scalars
    mock_session_empty = MagicMock()
    mock_session_empty.execute = AsyncMock(return_value=empty_result)
    mock_session_empty.commit = AsyncMock()

    claimed_zero = await claim_guest_books(
        mock_session_empty,
        guest_id="g-other",
        target_user_id="user-9",
        target_tenant_id="tenant-9",
    )
    assert claimed_zero == 0
    mock_session_empty.commit.assert_not_awaited()


def test_extract_thought_and_json_variants():
    from app.services.popup_book_pipeline import _extract_thought_and_json

    thought, obj = _extract_thought_and_json(
        '<thought>我看到一只戴绿围巾的小狐狸，打算做温暖森林故事。</thought>\n<json>{"title":"森林茶会","chapters":[]}</json>'
    )
    assert "绿围巾" in thought
    assert obj["title"] == "森林茶会"

    thought2, obj2 = _extract_thought_and_json('```json\n{"title":"海岛假日"}\n```')
    assert thought2 == ""
    assert obj2["title"] == "海岛假日"

    thought3, obj3 = _extract_thought_and_json('{"title":"星际露营"}')
    assert thought3 == ""
    assert obj3["title"] == "星际露营"


def test_scan_partial_plan_previews_incremental_and_deduped():
    from app.services.popup_book_pipeline import _scan_partial_plan_previews

    seen: set[str] = set()
    p1 = _scan_partial_plan_previews('{"title": "山谷野餐", "style": "soft watercolor storybook', seen)
    assert p1 == [{"kind": "title", "text": "山谷野餐"}]

    p2 = _scan_partial_plan_previews(
        '{"title": "山谷野餐", "style": "soft watercolor storybook", "thinking": {"photo_notes": ["戴波点帽的小猪"]}, '
        '"chapters": [{"label": "出发", "title": "清晨踏青"}, {"label": "野餐", "title": "草甸聚餐"}',
        seen,
    )
    kinds = [(e["kind"], e["text"]) for e in p2]
    assert ("style", "soft watercolor storybook") in kinds
    assert ("photo_note", "戴波点帽的小猪") in kinds
    assert ("chapter", "清晨踏青") in kinds
    assert ("chapter", "草甸聚餐") in kinds

    assert (
        _scan_partial_plan_previews(
            '{"title": "山谷野餐", "style": "soft watercolor storybook", "thinking": {"photo_notes": ["戴波点帽的小猪"]}, '
            '"chapters": [{"label": "出发", "title": "清晨踏青"}, {"label": "野餐", "title": "草甸聚餐"}',
            seen,
        )
        == []
    )
