"""Headless wrapper for `three-live-cli` (validation, quad-view render, GLB/USDZ export)."""

from __future__ import annotations

import asyncio
import json
import os
import re
import shutil
import tempfile
import time
from pathlib import Path
from typing import Any, Literal

from app.core.config import settings

def _resolve_repo_root(module_file: str | Path = __file__) -> Path | None:
    parents = Path(module_file).resolve().parents
    return parents[4] if len(parents) > 4 else None


_REPO_ROOT = _resolve_repo_root()
_NODE_CLI_SCRIPT: Path | None = (
    _REPO_ROOT / "apps" / "web" / "node_modules" / "three-live" / "dist" / "three-live-cli.js"
    if _REPO_ROOT is not None
    else None
)
_CACHE_DIR = Path.home() / ".cache" / "three-live"
_ALLOWED_TARGET_FORMATS = {"glb", "usdz"}
_SAFE_ENV_KEYS = ("PATH", "HOME", "TMPDIR", "TEMP", "TMP", "LANG", "LC_ALL", "LC_CTYPE", "USER", "LOGNAME")


class ThreeLiveCliError(RuntimeError):
    """Raised when `three-live-cli` is unavailable, times out, or fails."""


def _is_executable_file(path: str | Path) -> bool:
    p = str(path)
    return bool(p) and os.path.isfile(p) and os.access(p, os.X_OK)


def _version_sort_key(path: Path) -> tuple[tuple[int, ...], float]:
    nums = tuple(int(part) for part in re.findall(r"\d+", path.parent.name))
    try:
        mtime = path.stat().st_mtime
    except OSError:
        mtime = 0.0
    return (nums, mtime)


def _resolve_cli_command() -> list[str] | None:
    """Resolve the `three-live-cli` command from the strict whitelist."""

    configured_bin = str(getattr(settings, "THREE_LIVE_CLI_BIN", "") or "").strip()
    if configured_bin:
        expanded = os.path.expanduser(configured_bin)
        if _is_executable_file(expanded):
            return [expanded]

    path_cli = shutil.which("three-live-cli")
    if path_cli and _is_executable_file(path_cli):
        return [path_cli]

    if _CACHE_DIR.is_dir():
        cached_candidates = [
            candidate
            for candidate in _CACHE_DIR.glob("v*/three-live-cli-*")
            if _is_executable_file(candidate)
        ]
        if cached_candidates:
            best = max(cached_candidates, key=_version_sort_key)
            return [str(best)]

    node_bin = shutil.which("node")
    if node_bin and _is_executable_file(node_bin) and _NODE_CLI_SCRIPT is not None and _NODE_CLI_SCRIPT.is_file():
        return [node_bin, str(_NODE_CLI_SCRIPT)]

    return None


def is_cli_available() -> bool:
    """Return whether `three-live-cli` is available on this host."""

    return _resolve_cli_command() is not None


def _sanitized_env() -> dict[str, str]:
    env = {key: os.environ[key] for key in _SAFE_ENV_KEYS if key in os.environ}
    env["NO_COLOR"] = "1"
    return env


def _effective_timeout(timeout_seconds: int | None) -> int:
    raw = timeout_seconds if timeout_seconds is not None else getattr(settings, "THREE_LIVE_CLI_TIMEOUT_SECONDS", 15)
    try:
        parsed = int(raw)
    except (TypeError, ValueError):
        parsed = 15
    return max(1, parsed)


async def _run_cli(args: list[str], cwd: Path, timeout_seconds: int) -> tuple[int, str, str]:
    """Execute `three-live-cli` without shell interpolation in an isolated directory."""

    cmd = _resolve_cli_command()
    if not cmd:
        raise ThreeLiveCliError("three-live-cli executable not found")

    timeout = _effective_timeout(timeout_seconds)
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        *args,
        cwd=str(cwd),
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
        env=_sanitized_env(),
    )
    try:
        stdout_bytes, stderr_bytes = await asyncio.wait_for(proc.communicate(), timeout=timeout)
    except asyncio.TimeoutError as exc:
        try:
            proc.kill()
        except ProcessLookupError:
            pass
        await proc.wait()
        raise ThreeLiveCliError(f"three-live-cli timed out after {timeout}s") from exc

    stdout_text = stdout_bytes.decode("utf-8", errors="replace")
    stderr_text = stderr_bytes.decode("utf-8", errors="replace")
    returncode = proc.returncode if proc.returncode is not None else -1
    return returncode, stdout_text, stderr_text


async def validate_scene(code: str, timeout_seconds: int | None = None) -> dict[str, Any]:
    """Validate a Three.js scene script using `three-live-cli validate --json`."""

    if not is_cli_available():
        return {
            "available": False,
            "ok": True,
            "errors": [],
            "warnings": ["three-live-cli 不可用，已跳过 CLI 几何校验"],
            "diagnostics": [],
            "summary": {},
            "duration_ms": 0,
        }

    timeout = _effective_timeout(timeout_seconds)
    started = time.perf_counter()
    with tempfile.TemporaryDirectory(prefix="three-live-validate-") as tmpdir:
        tmp_path = Path(tmpdir)
        scene_path = tmp_path / "scene.js"
        scene_path.write_text(code or "", encoding="utf-8")
        rc, stdout, stderr = await _run_cli(
            ["validate", "scene.js", "--json"],
            cwd=tmp_path,
            timeout_seconds=timeout,
        )
    elapsed_ms = int(round((time.perf_counter() - started) * 1000))

    try:
        payload = json.loads(stdout)
    except json.JSONDecodeError as exc:
        detail = stderr.strip() or stdout.strip() or f"exit code {rc}"
        raise ThreeLiveCliError(f"three-live-cli validate returned invalid JSON: {detail}") from exc

    if not isinstance(payload, dict):
        raise ThreeLiveCliError("three-live-cli validate returned unexpected JSON payload")

    raw_diagnostics = payload.get("diagnostics")
    diagnostics = [item for item in raw_diagnostics if isinstance(item, dict)] if isinstance(raw_diagnostics, list) else []

    errors: list[str] = []
    warnings: list[str] = []
    for item in diagnostics:
        severity = str(item.get("severity") or "").strip().lower()
        diag_code = str(item.get("code") or "").strip()
        message = str(item.get("message") or "").strip()
        formatted = f"[{diag_code}] {message}".strip() if diag_code else message
        if not formatted:
            continue
        if severity == "error":
            errors.append(formatted)
        elif severity == "warning":
            warnings.append(formatted)

    summary = payload.get("summary") if isinstance(payload.get("summary"), dict) else {}
    raw_duration = payload.get("executionTimeMs")
    try:
        duration_ms = int(round(float(raw_duration))) if raw_duration is not None else elapsed_ms
    except (TypeError, ValueError):
        duration_ms = elapsed_ms

    valid = bool(payload.get("valid", not errors))
    ok = valid and not errors
    if not ok and not errors:
        detail = stderr.strip() or f"validation failed with exit code {rc}"
        errors.append(detail)

    return {
        "available": True,
        "ok": ok,
        "errors": errors,
        "warnings": warnings,
        "diagnostics": diagnostics,
        "summary": summary,
        "duration_ms": duration_ms,
    }


async def render_quad_view(
    code: str,
    width: int = 1024,
    height: int = 1024,
    timeout_seconds: int | None = None,
) -> tuple[bytes, dict[str, Any]]:
    """Render a Three.js scene script into a 2x2 quad-view PNG contact sheet."""

    clamped_width = max(256, min(2048, int(width)))
    clamped_height = max(256, min(2048, int(height)))
    timeout = _effective_timeout(timeout_seconds)
    started = time.perf_counter()

    with tempfile.TemporaryDirectory(prefix="three-live-render-") as tmpdir:
        tmp_path = Path(tmpdir)
        scene_path = tmp_path / "scene.js"
        output_path = tmp_path / "quad.png"
        scene_path.write_text(code or "", encoding="utf-8")
        rc, stdout, stderr = await _run_cli(
            [
                "render",
                "scene.js",
                "--view=quad",
                "--width",
                str(clamped_width),
                "--height",
                str(clamped_height),
                "--grid",
                "--annotations",
                "-o",
                "quad.png",
            ],
            cwd=tmp_path,
            timeout_seconds=timeout,
        )
        if rc != 0 or not output_path.is_file():
            detail = stderr.strip() or stdout.strip() or f"exit code {rc}"
            raise ThreeLiveCliError(f"three-live-cli render failed: {detail}")
        content = output_path.read_bytes()

    if not content:
        raise ThreeLiveCliError("three-live-cli render produced an empty PNG")

    duration_ms = int(round((time.perf_counter() - started) * 1000))
    meta = {
        "renderer": "three-live-cli",
        "view": "quad",
        "width": clamped_width,
        "height": clamped_height,
        "grid": True,
        "annotations": True,
        "size_bytes": len(content),
        "duration_ms": duration_ms,
    }
    return content, meta


async def convert_asset(
    code: str,
    target_format: Literal["glb", "usdz"],
    timeout_seconds: int | None = None,
) -> tuple[bytes, dict[str, Any]]:
    """Compile a Three.js scene script into a binary GLB or USDZ container."""

    fmt = str(target_format).strip().lower()
    if fmt not in _ALLOWED_TARGET_FORMATS:
        raise ValueError(f"Unsupported 3D asset target_format: {target_format!r}")

    timeout = _effective_timeout(timeout_seconds)
    started = time.perf_counter()
    output_name = f"artifact.{fmt}"

    with tempfile.TemporaryDirectory(prefix="three-live-convert-") as tmpdir:
        tmp_path = Path(tmpdir)
        scene_path = tmp_path / "scene.js"
        output_path = tmp_path / output_name
        scene_path.write_text(code or "", encoding="utf-8")
        rc, stdout, stderr = await _run_cli(
            ["convert", "scene.js", "-f", fmt, "-o", output_name],
            cwd=tmp_path,
            timeout_seconds=timeout,
        )
        if rc != 0 or not output_path.is_file():
            detail = stderr.strip() or stdout.strip() or f"exit code {rc}"
            raise ThreeLiveCliError(f"three-live-cli convert ({fmt}) failed: {detail}")
        content = output_path.read_bytes()

    if not content:
        raise ThreeLiveCliError(f"three-live-cli convert ({fmt}) produced an empty file")

    duration_ms = int(round((time.perf_counter() - started) * 1000))
    meta = {
        "renderer": "three-live-cli",
        "format": fmt,
        "size_bytes": len(content),
        "duration_ms": duration_ms,
    }
    return content, meta
