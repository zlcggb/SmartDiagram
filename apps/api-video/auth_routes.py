"""本地账号：注册 / 登录 / 当前用户 / 资料维护。"""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, field_validator

from auth_service import (
    AuthError,
    authenticate_user,
    create_access_token,
    get_user_by_id,
    is_auth_configured,
    register_user,
    update_user_profile,
)
from session_auth import require_user

router = APIRouter()


class ProfilePatchBody(BaseModel):
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None


class AuthBody(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return (v or "").strip().lower()


@router.post("/api/auth/register")
def api_register(body: AuthBody):
    if not is_auth_configured():
        raise HTTPException(
            status_code=503,
            detail={"code": "auth_unconfigured", "message": "AUTH_JWT_SECRET 未配置"},
        )
    try:
        user = register_user(body.email, body.password)
        token = create_access_token(user["id"], user["email"])
        return {"access_token": token, "user": user}
    except AuthError as e:
        raise HTTPException(status_code=400, detail={"code": "auth_error", "message": str(e)}) from e


@router.post("/api/auth/login")
def api_login(body: AuthBody):
    if not is_auth_configured():
        raise HTTPException(
            status_code=503,
            detail={"code": "auth_unconfigured", "message": "AUTH_JWT_SECRET 未配置"},
        )
    try:
        user = authenticate_user(body.email, body.password)
        token = create_access_token(user["id"], user["email"])
        return {"access_token": token, "user": user}
    except AuthError as e:
        raise HTTPException(status_code=401, detail={"code": "auth_error", "message": str(e)}) from e


@router.get("/api/auth/me")
def api_me(user: dict = Depends(require_user)):
    row = get_user_by_id(user["id"])
    if not row:
        raise HTTPException(status_code=401, detail={"code": "unauthorized", "message": "用户不存在"})
    return row


@router.patch("/api/auth/profile")
def api_patch_profile(body: ProfilePatchBody, user: dict = Depends(require_user)):
    fields = body.model_fields_set
    if not fields:
        row = get_user_by_id(user["id"])
        if not row:
            raise HTTPException(status_code=401, detail={"code": "unauthorized", "message": "用户不存在"})
        return row
    try:
        return update_user_profile(
            user["id"],
            display_name=body.display_name,
            avatar_url=body.avatar_url,
            patch_display_name="display_name" in fields,
            patch_avatar_url="avatar_url" in fields,
        )
    except AuthError as e:
        raise HTTPException(status_code=400, detail={"code": "profile_error", "message": str(e)}) from e


async def _read_cookie_upload(file: UploadFile) -> bytes:
    from cookie_store import MAX_COOKIE_BYTES

    chunks: list[bytes] = []
    total = 0
    while True:
        part = await file.read(65536)
        if not part:
            break
        total += len(part)
        if total > MAX_COOKIE_BYTES:
            raise HTTPException(
                status_code=400,
                detail={"code": "file_too_large", "message": "cookies 文件过大（上限 512KB）"},
            )
        chunks.append(part)
    return b"".join(chunks)


@router.get("/api/auth/me/platform-cookies")
def api_my_platform_cookies_status(user: dict = Depends(require_user)):
    from cookie_store import user_cookie_status

    return user_cookie_status(user["id"])


@router.post("/api/auth/me/platform-cookies")
async def api_upload_my_platform_cookies(
    file: UploadFile = File(...),
    user: dict = Depends(require_user),
):
    from cookie_store import save_user_cookies

    content = await _read_cookie_upload(file)
    try:
        return save_user_cookies(user["id"], content)
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail={"code": "invalid_cookie_file", "message": str(e)},
        ) from e


@router.delete("/api/auth/me/platform-cookies")
def api_delete_my_platform_cookies(user: dict = Depends(require_user)):
    from cookie_store import delete_user_cookies

    return delete_user_cookies(user["id"])
