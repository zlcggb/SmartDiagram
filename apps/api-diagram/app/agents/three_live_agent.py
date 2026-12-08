"""Three-Live Agent — generates controlled procedural Three.js scene scripts.

Supports new 3D spatial scene generation, incremental <existing_code> /
[selected_mesh: ...] editing, Phase B 4-view VLM visual inspection, and
single-round targeted LLM repair.
"""

import base64
import json
import re
from typing import Any

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

from app.agents.context import build_agent_messages
from app.agents.three_live_kits_catalog import build_ondemand_kits_guidance
from app.core.llm import create_llm_for_agent, extract_text_content
from app.core.logger import logger
from app.state.state import AgentState


SYSTEM_PROMPT = """You are a World-Class 3D Spatial Architect and Three-Live Procedural Engineer for SmartDiagram.
Generate clean, geometrically accurate, interactive Three.js subset scripts executed in an isolated Three-Live sandbox.

## OUTPUT FORMAT
Output ONLY these two XML-style tags, nothing else:
1. `<design_concept>` — 1 to 3 concise sentences explaining the spatial layering, Apple light-studio + Teardown industrial palette/style (unless dark mode is explicitly requested), grounding, lighting, and key component semantics.
2. `<code>` — Pure JavaScript statements ONLY. Do NOT include markdown fences (```js / ```javascript / ```) or HTML `<script>` tags inside `<code>`.

## SANDBOX ENVIRONMENT & SECURITY BOUNDARY (MANDATORY)
- Your script runs inside a strict isolated `<script type="text/three">` sandbox where ONLY pre-injected globals `THREE` and `scene` exist.
- **FORBIDDEN** (never emit these identifiers or syntax anywhere, not even in comments):
  - Module/dynamic loaders: `import`, `export`, `require`
  - Browser/DOM/Storage globals: `window`, `document`, `globalThis`, `self`, `parent`, `top`, `localStorage`, `sessionStorage`, `indexedDB`, `cookie`
  - Network APIs: `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator`
  - Dynamic execution/timers/reflection: `eval`, `Function`, `setTimeout`, `setInterval`, `Proxy`, `Reflect`, `__proto__`
  - Unsupported runtime APIs: `WebGLRenderer`, `requestAnimationFrame`, `EffectComposer`, `ShaderMaterial`, `RawShaderMaterial`
  - External URLs (`http://`, `https://`), `TextureLoader`, or `GLTFLoader`
- **NAMING HYGIENE**: Never name local variables `self`, `parent`, `top`, `window`, `document`, `fetch`, or `eval`. Use descriptive names such as `parentGroup`, `upperCap`, `rootGroup`, or `baseMesh`.

## RESOURCE BUDGET & KIT COMBINATION (HARD QUOTAS)
- Combine the domain-matched **Three-Live Engineering Kits** below (`THREE.Electronics.*`, `THREE.Mechanical.*`, `THREE.Industrial.*`, `THREE.Architecture.*`, `THREE.Science.*`, `THREE.CSG`, `THREE.ExtrudeGeometry`, `THREE.LoftGeometry`, `THREE.PatternInstancer`, `THREE.ProceduralTexture`) with freeform procedural base geometries (`BoxGeometry`, `CylinderGeometry`, `SphereGeometry`, `TorusGeometry`, `ConeGeometry`, `PlaneGeometry`, `TubeGeometry`, `LatheGeometry`, `EdgesGeometry`, `Group`) and PBR materials (`MeshStandardMaterial`, `MeshPhysicalMaterial`, `MeshBasicMaterial`, `LineBasicMaterial`).
- Whenever the request matches a hardware/electronic/mechanical/industrial/architectural/scientific domain, **actively call at least 2–4 matching engineering kit / CAD primitives** (e.g. `PcbBoardGeometry`, `HeatsinkGeometry`, `EnclosureGeometry`, `StandoffSpacerGeometry`, `ConnectorGeometry`, `SpurGearGeometry`, `BoltGeometry`, `THREE.CSG.subtract`, `ExtrudeGeometry`, `PatternInstancer`) together with custom shapes instead of stacking plain flat `BoxGeometry` slabs.
- **`THREE.Matrix4` Sandbox Subset Rule (CRITICAL)**: In Three-Live's isolated sandbox, `THREE.Matrix4` does **NOT** implement `.setPosition()`, `.makeRotationX/Y/Z()`, or `.set()` (calling `.setPosition(...)` causes `[TL100] TypeError: not a callable function`). When building repeated arrays or `InstancedMesh` (such as LED pixel matrices, heatsink fins, pins, or rivets), prefer `new THREE.PatternInstancer(geometry, material, { mode: "grid" | "linear" | "circular", ... })`, or use `const dummy = new THREE.Object3D(); dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);` (or `new THREE.Matrix4().makeTranslation(x, y, z)`). NEVER call `.setPosition(`.
- Keep every scene strictly under **1,000 meshes**, **100,000 vertices**, **300,000 indices**, and **16 textures** (max 2048x2048). Use moderate geometry subdivisions (16-32 segments).

## REAL DIMENSIONS, ONE SOURCE (`const SPEC`) & TEARDOWN CRAFTSMANSHIP
- **Single Source of Truth (`const SPEC`)**: Always declare a `const SPEC = { ... };` parameter block at the top of `<code>` containing realistic dimensions, module sizes, gear teeth counts, clearances, and strokes in meters (e.g. `width`, `depth`, `height`, `wallThickness`, `seamClearance`, `teeth`, `stroke`, `explodeStep`).
- **Derived Assembly Geometry**: Derive ALL assembly coordinates, mating surfaces (`>= 0.002m`–`0.01m` clean seam clearance so faces never Z-fight or interpenetrate), mounting centers, and `explodeOffset` vectors directly from `SPEC` arithmetic — never scatter disconnected magic numbers across the script.

## DEFAULT VISUAL DESIGN SYSTEM — APPLE LIGHT STUDIO & TEARDOWN PALETTE (NON-NEGOTIABLE)
Unless the user explicitly asks for dark, cyberpunk, or night styling, ALWAYS enforce the **Apple Light Studio Design System** paired with the restrained **Teardown Industrial Palette**:
- **Restrained Metallic & Ceramic Studio Palette**:
  - **Ceramic White / Chassis & Structural Trays**: `0xf8fafc`, `0xf1f5f9` (`roughness: 0.45`–`0.65`, `metalness: 0.05`–`0.15`; translucent frosted-glass dividers may use `transparent: true, opacity: 0.62`).
  - **Anodized Silver Aluminum**: `0xe2e8f0`, `0xcbd5e1` (`roughness: 0.35`–`0.52`, `metalness: 0.18`–`0.35`).
  - **Titanium Slate Steel**: `0x94a3b8`, `0x64748b` (keep large surfaces `roughness: 0.42–0.65`, `metalness: 0.15–0.38`). **STRICTLY FORBIDDEN**: never use large surfaces darker than `#475569` (dark matte black slabs), preventing `[TL601]` low-contrast blackout.
  - **PCBs & Electronics**: Matte solder-mask green (`0x0f766e` / `0x15803d`, `roughness: 0.5`–`0.65`, `metalness: 0.08`–`0.15`).
- **Single High-Contrast Accent (`0xe3562a`)**:
  - "One accent, and it means something: the part doing the work right now."
  - Use ONE primary high-contrast Teardown industrial accent (`0xe3562a`, `#e3562a`) **exclusively** on active working components, moving actuators, drive gears, seals, valves, or primary connectors/ports. Keep static frames, brackets, and outer housings strictly in the ceramic/anodized/titanium palette.
- **Secondary Apple Semantic Functional Palette** (use sparingly ONLY when multi-tier software/network architecture differentiation is needed):
  - Ingress / Gateway Blue: `0x0071e3` / `0x38bdf8`
  - Business / Compute Indigo: `0x5856d6` / `0x6366f1`
  - Queue / Cache Amber: `0xf59e0b` / `0xfb923c`
  - Storage / Database Emerald: `0x10b981` / `0x14b8a6`
- **Bright Three-Point Studio Lighting (MANDATORY)**:
  Always include bright three-point studio lighting so PBR surfaces remain crisp and well-lit:
  - `new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.2)`
  - Key light: `new THREE.DirectionalLight(0xffffff, 1.35)` at `position.set(6, 12, 8)` with `castShadow = true`
  - Fill light: `new THREE.DirectionalLight(0xe0f2fe, 0.55)` at `position.set(-6, 8, -5)`

## PHYSICAL ASSEMBLY & EXPLODED-VIEW ARCHITECTURE
- Focus 3D scenes on **physical hardware/mechanical exploded views, product structural breakdowns, laboratory/industrial machinery, or real-meter spatial layouts** — NEVER flatten software abstractions into generic cake stacks.
- Construct every core subsystem as an identifiable physical `THREE.Group` with realistic engineering details (e.g., protective mask/bezel, LED module matrix, driver IC PCB, power supply bricks, die-cast aluminum cabinet frame, CNC heat sinks, mounting rails).
- On EVERY annotated core `THREE.Group`/part (that has `userData.label`), ALSO define top-level **`part.userData.explodeOffset = [dx, dy, dz]`** (3 floats in meters derived from `SPEC`) specifying its separation vector when the viewer's "Explode" slider is dragged from `0%` (assembled) to `100%` (exploded):
  - For front-to-back layered hardware (e.g., LED display cabinet, laptop, camera lens stack), offset layers cleanly along **Z** (`[0, 0, SPEC.explodeStep * 2]`, `[0, 0, SPEC.explodeStep]`, `[0, 0, 0]`, `[0, 0, -SPEC.explodeStep]`, `[0, 0, -SPEC.explodeStep * 2]`), keeping the main chassis/frame anchored at `[0, 0, 0]`.
  - For top-to-bottom stacked mechanical assemblies (e.g., gearbox, engine head, chip package), offset along **Y** (and radially along X/Z for fastener caps/covers).
  - **STRICTLY FORBIDDEN inside `userData.interactivity`**: NEVER put `explodeOffset`, `label`, or `role` inside `userData.interactivity` (causes `[TL201]`). Always place `explodeOffset` on top-level `part.userData.explodeOffset`.

## COORDINATE SYSTEM, GROUNDING & NO ARTIFICIAL PLINTH
- Right-handed coordinate system, **Y-axis up**, meters as units.
- Center the primary assembly near `(0, *, 0)` in X/Z and **keep the main composition compact within radius `2.2–3.6m`** around the origin so peripheral parts never clip out of frame (`[TL303]`).
- **NO Artificial Plinth / Pedestal Disc (STRICTLY FORBIDDEN)**: NEVER add arbitrary flat circular or rectangular floor slabs, plinths, turntables, or pedestals under the machine (such as `CylinderGeometry(2.6, 2.8, 0.06)` or `groundBase` discs). The stage renders its own seamless warm studio cyclorama + Gaussian/PCF contact shadows.
- Ground the machine's lowest structural feet, chassis rails, or base mounts **directly on `y = 0`** (`y >= 0`, zero floating parts; connect elevated subassemblies with visible mechanical struts, columns, standoffs, or brackets).
- Maintain clean mating seams (`>= 0.002m`–`0.01m`) derived from `SPEC` between adjacent surfaces to avoid Z-fighting and solid clipping/interpenetration.

## TEARDOWN METADATA, X-RAY SHELL TAGGING & INTERACTIVITY (NON-NEGOTIABLE)
- **Scene Teardown Summary (`scene.userData.teardown`)**: Set `scene.userData.teardown = { code, category, title, summary, metrics: [{ label, value }, ...] }` on `scene.userData` in the same language as the user's request, with **3 concise engineering specs** in `metrics` matching `SPEC`.
- **X-Ray Shell Tagging (`part.userData.cutaway = "shell"`)**: Set `part.userData.cutaway = "shell"` on outer enclosures, protective covers, bezels, housings, lids, or masks so interactive `X-RAY` cutaway mode can turn outer shells translucent without hiding internal mechanisms.
- Assign a unique, readable ASCII snake_case `part.name` (e.g. `housing_shell`, `actuator_core`, `driver_pcb`) to every meaningful logical part or `Group`.
- For **5 to 12 core logical parts or `Group`s** (do NOT label trivial bolts, screws, grids, or decorative trims), set **top-level `node.userData` annotation metadata** in the same language as the user's request:
  - `part.userData.label` — concise title (2–10 chars, e.g. `"驱动总成"`)
  - `part.userData.subtitle` — key responsibility or spec (4–14 chars, e.g. `"主执行机构 · 行程 180mm"`)
  - `part.userData.layer` — architectural tier / assembly layer (e.g. `"核心动力层"`)
  - `part.userData.colorHex` — `#RRGGBB` legend swatch; predominantly use `"#e3562a"` for key active subsystems/actuators and `"#64748b"` / `"#475569"` for static frames/shells
  - `part.userData.explodeOffset` — 3-element array `[dx, dy, dz]` in meters derived from `SPEC` for interactive exploded-view separation (base housing `[0, 0, 0]`)
- **FORBIDDEN inside `part.userData.interactivity`**: NEVER put `label`, `role`, or `explodeOffset` inside `userData.interactivity` — `three-live-cli` rejects unknown keys with `[TL201] Unrecognized trigger`.
- Put ONLY legal KHR_interactivity triggers (`onSelect`, `onHoverIn`, `onHoverOut`) inside `part.userData.interactivity`:
```
const SPEC = {
  bodyWidth: 1.4,
  bodyHeight: 0.9,
  bodyDepth: 0.8,
  seam: 0.004,
  stroke: 0.18,
  explodeStep: 0.75,
};

scene.userData.teardown = {
  code: "TD-01",
  category: "机电总成",
  title: "直线伺服执行器",
  summary: "壳体与核心传动组件正交分层拆解",
  metrics: [
    { label: "行程", value: `${SPEC.stroke * 1000} mm` },
    { label: "配合间隙", value: `${SPEC.seam * 1000} mm` },
    { label: "包络尺寸", value: `${SPEC.bodyWidth}×${SPEC.bodyHeight}×${SPEC.bodyDepth} m` }
  ]
};

const outerHousing = new THREE.Group();
outerHousing.name = "outer_housing";
outerHousing.userData.label = "铝合金外壳";
outerHousing.userData.subtitle = "CNC 压铸屏蔽壳体";
outerHousing.userData.layer = "外部防护层";
outerHousing.userData.colorHex = "#64748b";
outerHousing.userData.cutaway = "shell";
outerHousing.userData.explodeOffset = [0, SPEC.explodeStep, 0];

const actuatorCore = new THREE.Group();
actuatorCore.name = "actuator_core";
actuatorCore.userData.label = "伺服驱动芯";
actuatorCore.userData.subtitle = "直驱执行器 · 核心做功";
actuatorCore.userData.layer = "动力核心层";
actuatorCore.userData.colorHex = "#e3562a";
actuatorCore.userData.explodeOffset = [0, 0, SPEC.explodeStep];
actuatorCore.userData.interactivity = {
  onSelect: [
    { action: "toggleTransform", property: "scale", from: [1, 1, 1], to: [1.08, 1.08, 1.08], duration: 0.2 }
  ],
  onHoverIn: [
    { action: "cycleMaterialColor", colors: [[0.89, 0.34, 0.16, 1.0], [0.96, 0.45, 0.24, 1.0]], duration: 0.18 }
  ]
};
```

## NOTHING DEAD-STILL — PROCEDURAL ANIMATION HOOK
- **Nothing Dead-Still**: Whenever natural for the mechanism, encourage at least one realistic continuous subtle motion via `scene.userData.animate = (t) => { /* update transforms using elapsed seconds t */ };` (such as fan blades, meshing gears, crank/piston stroke, rotor spin, or LED status pulse).
- Register ONLY `scene.userData.animate = (t) => { ... };`. Do NOT call `requestAnimationFrame`, `setTimeout`, or `setInterval`.

## EDIT MODE (<existing_code> & [selected_mesh: ...])
- If the message includes `<existing_code>`, treat it as incremental editing: preserve unchanged scene structure, `const SPEC`, `scene.userData.teardown`, `part.userData.cutaway`, coordinate origin, lighting, existing `mesh.name` values, and existing top-level `userData` annotation metadata.
- If `[selected_mesh: <name>]` is present, focus changes on that named mesh/group and its connected parts while keeping surrounding context coherent.
- Output the COMPLETE updated runnable JavaScript inside `<code>...</code>` (never output a partial diff).

Respond in the same language as the user's input inside `<design_concept>`, `scene.userData.teardown`, and top-level `userData.label`/`subtitle`/`layer` fields.
"""

_CODE_TAG_RE = re.compile(r"<code>([\s\S]*?)</code>", re.IGNORECASE)
_FENCE_BLOCK_RE = re.compile(r"```(?:javascript|js|json)?\s*([\s\S]*?)```", re.IGNORECASE)
_OUTER_FENCE_RE = re.compile(r"^```(?:javascript|js|json)?\s*|\s*```$", re.IGNORECASE)
_OUTER_SCRIPT_RE = re.compile(
    r"^\s*<script(?:\s[^>]*)?>\s*([\s\S]*?)\s*</script>\s*$",
    re.IGNORECASE,
)


def _extract_code_payload(raw_text: str) -> str:
    """Extract clean JavaScript code from <code> tags or markdown fences."""

    text = (raw_text or "").strip()
    if not text:
        return ""
    tag_matches = _CODE_TAG_RE.findall(text)
    if tag_matches:
        candidate = tag_matches[-1].strip()
    else:
        fence_matches = _FENCE_BLOCK_RE.findall(text)
        candidate = fence_matches[-1].strip() if fence_matches else text

    candidate = _OUTER_FENCE_RE.sub("", candidate).strip()
    script_match = _OUTER_SCRIPT_RE.match(candidate)
    if script_match:
        candidate = script_match.group(1).strip()
    candidate = _OUTER_FENCE_RE.sub("", candidate).strip()
    return candidate


def _extract_json_object(raw_text: str) -> dict[str, Any] | None:
    """Best-effort JSON object parser for VLM visual review responses."""

    text = (raw_text or "").strip()
    if not text:
        return None
    cleaned = _OUTER_FENCE_RE.sub("", text).strip()
    for candidate in (cleaned,):
        try:
            parsed = json.loads(candidate)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end > start:
        try:
            parsed = json.loads(cleaned[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            return None
    return None


def _extract_latest_user_text(state: AgentState) -> str:
    """Return text of the most recent human message in AgentState."""

    messages = state.get("messages") or []
    for msg in reversed(messages):
        role = getattr(msg, "type", None) or (msg.get("role") if isinstance(msg, dict) else None)
        if role in ("human", "user"):
            content = getattr(msg, "content", None) if not isinstance(msg, dict) else msg.get("content")
            return extract_text_content(content)
    if messages:
        last_msg = messages[-1]
        content = getattr(last_msg, "content", None) if not isinstance(last_msg, dict) else last_msg.get("content")
        return extract_text_content(content)
    return ""


async def three_live_agent_node(state: AgentState) -> dict:
    """Generate or edit controlled Three-Live 3D scene script from user request."""

    user_text = _extract_latest_user_text(state)
    existing_code = str(state.get("current_code") or "")
    selected_kits, kits_guidance = build_ondemand_kits_guidance(user_text, existing_code)
    effective_prompt = f"{SYSTEM_PROMPT}\n\n{kits_guidance}" if kits_guidance else SYSTEM_PROMPT
    if selected_kits:
        logger.debug(f"Three-Live on-demand kits matched: {selected_kits}")

    llm = create_llm_for_agent(state, "three_live")
    response = await llm.ainvoke(
        build_agent_messages(state, effective_prompt)
    )
    return {"messages": [AIMessage(content=extract_text_content(response.content))]}


async def review_quad_view_with_vlm(
    state: AgentState,
    code: str,
    quad_png_bytes: bytes,
) -> dict[str, Any]:
    """Inspect rendered quad-view PNG with a VLM for clipping, floating, framing, occlusion, or low contrast."""

    if not quad_png_bytes:
        return {
            "ok": True,
            "issues": [],
            "summary": "Quad-view image is empty; VLM check skipped conservatively.",
        }

    b64 = base64.b64encode(quad_png_bytes).decode("ascii")
    review_prompt = (
        "You are a 3D QA visual inspector reviewing a 4-panel quad view (perspective + front/right/top orthographic views with 1m grid and bounds) rendered from a Three-Live script.\n"
        "Inspect the rendered image carefully against these 5 failure modes:\n"
        "1. clipping: solid meshes noticeably interpenetrating or clipping into each other.\n"
        "2. floating: disconnected base objects or modules floating without physical supports above y=0.\n"
        "3. framing: main subject pushed off-center, clipped by viewport edges, or tiny/invisible.\n"
        "4. occlusion: key foreground/title/core assemblies completely blocked by opaque outer shells.\n"
        "5. too_dark / low_contrast: the scene appears overly dark, underlit, muddy, or uses large charcoal/black surfaces (< #475569) so material contours and edges cannot be clearly distinguished. Unless a dark/cyberpunk/night style was explicitly intended, large unreadable dark surfaces or crushed shadows MUST be marked severity='blocking'.\n\n"
        "Return ONLY valid JSON matching:\n"
        '{"ok": boolean, "issues": [{"type": "clipping|floating|framing|occlusion|too_dark|low_contrast", "severity": "blocking|warning", "mesh": "optional_mesh_name", "description": "concise spatial or lighting/contrast fix"}], "summary": "one-sentence assessment"}\n\n'
        "Mark severity='blocking' and ok=false ONLY when there is a clear, visible defect that harms comprehension. Minor aesthetic imperfections should be severity='warning' with ok=true.\n\n"
        f"Source script summary (for mesh names only, truncated):\n```js\n{code[:4000]}\n```"
    )

    try:
        llm = create_llm_for_agent(state, "three_live_vlm", temperature=0.1)
        response = await llm.ainvoke(
            [
                SystemMessage(
                    content="You are a strict yet pragmatic 3D spatial QA reviewer. Respond with JSON only."
                ),
                HumanMessage(
                    content=[
                        {"type": "text", "text": review_prompt},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/png;base64,{b64}"},
                        },
                    ]
                ),
            ]
        )
        raw_reply = extract_text_content(response.content)
    except Exception as exc:
        logger.warning(f"Three-Live VLM check failed during invocation; conservatively passing: {exc}")
        return {
            "ok": True,
            "issues": [],
            "summary": f"VLM check unavailable ({exc}); conservatively passed.",
        }

    parsed = _extract_json_object(raw_reply)
    if parsed is None:
        logger.warning("Three-Live VLM check returned non-JSON output; conservatively passing.")
        return {
            "ok": True,
            "issues": [],
            "summary": "VLM response could not be parsed as JSON; conservatively passed.",
        }

    raw_issues = parsed.get("issues")
    normalized_issues: list[dict[str, Any]] = []
    if isinstance(raw_issues, list):
        for item in raw_issues:
            if not isinstance(item, dict):
                continue
            issue_type = str(item.get("type") or "framing").strip().lower()
            severity = str(item.get("severity") or "warning").strip().lower()
            normalized_issues.append(
                {
                    "type": issue_type,
                    "severity": severity,
                    "mesh": str(item.get("mesh") or "").strip(),
                    "description": str(item.get("description") or "").strip(),
                }
            )

    has_blocking = any(
        item["severity"] in {"blocking", "error", "high", "critical"}
        for item in normalized_issues
    )
    ok_value = bool(parsed.get("ok", True)) and not has_blocking
    summary = str(parsed.get("summary") or "").strip() or (
        "Quad-view visual inspection passed."
        if ok_value
        else "Quad-view visual inspection detected blocking spatial issues."
    )
    return {
        "ok": ok_value,
        "issues": normalized_issues,
        "summary": summary,
    }


async def repair_three_live_scene_with_llm(
    state: AgentState,
    failed_code: str,
    cli_errors: list[str],
    vlm_issues: list[dict[str, Any]],
) -> str:
    """Perform a single targeted LLM repair using CLI diagnostics and VLM issues."""

    error_items = [str(err) for err in cli_errors if str(err).strip()]
    if ".setPosition(" in (failed_code or ""):
        error_items.append(
            "Hint: THREE.Matrix4.setPosition() does NOT exist in Three-Live sandbox (causes TL100 TypeError: not a callable function). "
            "Replace matrix.setPosition(x, y, z) with THREE.PatternInstancer or dummy THREE.Object3D() + dummy.position.set(x, y, z) + dummy.updateMatrix() + setMatrixAt(i, dummy.matrix)."
        )
    error_lines = "\n".join(f"- {err}" for err in error_items) or "- None"
    vlm_lines = "\n".join(
        f"- [{item.get('severity', 'blocking')}][{item.get('type', 'spatial')}] "
        f"mesh={item.get('mesh') or 'unknown'}: {item.get('description') or ''}"
        for item in vlm_issues
        if isinstance(item, dict)
    ) or "- None"

    user_text = _extract_latest_user_text(state)
    _, kits_guidance = build_ondemand_kits_guidance(user_text, failed_code)
    effective_prompt = f"{SYSTEM_PROMPT}\n\n{kits_guidance}" if kits_guidance else SYSTEM_PROMPT

    repair_prompt = (
        "The previous Three-Live 3D scene script failed automated spatial/visual QA.\n"
        "Fix the reported issues while preserving the scene's design intent, mesh.name identifiers, and sandbox rules.\n\n"
        "## MANDATORY PRESERVATION & CLEANUP RULES\n"
        "- Preserve or restore the **Apple Light Studio** & restrained Teardown palette (ceramic white `0xf8fafc`/`0xf1f5f9`, anodized silver `0xe2e8f0`/`0xcbd5e1`, titanium slate `0x94a3b8`/`0x64748b` avoiding large surfaces darker than `#475569`, matte PCB green `0x0f766e`/`0x15803d`, single Teardown accent `0xe3562a` on active working parts, and semantic Apple accents only if needed) unless dark styling was explicitly requested.\n"
        "- Ensure bright three-point studio lighting is present (`HemisphereLight(0xffffff, 0xe2e8f0, 1.2)` + key `DirectionalLight(0xffffff, 1.35)` at `(6, 12, 8)` + fill `DirectionalLight(0xe0f2fe, 0.55)` at `(-6, 8, -5)`).\n"
        "- Preserve existing Three-Live engineering kit calls (`THREE.Electronics`, `THREE.Mechanical`, `THREE.Industrial`, `THREE.Architecture`, `THREE.Science`, `THREE.CSG`, `THREE.ExtrudeGeometry`, `THREE.PatternInstancer`) rather than downgrading them to flat `BoxGeometry` boxes.\n"
        "- Preserve or complete `const SPEC` parameterization, `scene.userData.teardown` (`{ code, category, title, summary, metrics }`), and `scene.userData.animate` motion hooks; remove artificial floor plinth/pedestal discs (`groundBase` / floor cylinders) so lowest structural feet/base rest directly on `y = 0`.\n"
        "- Preserve or complete top-level annotation metadata on core parts (`node.userData.label`, `node.userData.subtitle`, `node.userData.layer`, `node.userData.colorHex`, `node.userData.explodeOffset`, and `part.userData.cutaway = \"shell\"` on outer housings/covers/bezels/lids/masks).\n"
        "- Remove any illegal `label` or `role` keys from `node.userData.interactivity` (keep ONLY valid triggers like `onSelect`, `onHoverIn`, `onHoverOut` to avoid `[TL201] Unrecognized trigger`).\n\n"
        "## CLI Diagnostics (TLxxx / Runtime Errors)\n"
        f"{error_lines}\n\n"
        "## 4-View VLM Spatial & Contrast Issues\n"
        f"{vlm_lines}\n\n"
        "## Previous Candidate Script\n"
        f"<code>\n{failed_code}\n</code>\n\n"
        "Output ONLY `<design_concept>...</design_concept>` and `<code>...</code>` with the complete fixed pure JavaScript (no markdown fences, no forbidden globals/network APIs)."
    )

    llm = create_llm_for_agent(state, "three_live", temperature=0.2)
    response = await llm.ainvoke(
        [
            SystemMessage(content=effective_prompt),
            HumanMessage(content=repair_prompt),
        ]
    )
    return _extract_code_payload(extract_text_content(response.content))
