"""Deterministic output validation for generated diagram payloads.

The MVP keeps validation non-blocking: callers can surface warnings/errors to
users while still rendering the model output. Later phases can promote selected
errors to hard stops with repair loops.
"""

import json
import re
from typing import Any, TypedDict

from app.artifacts.catalog import is_office_artifact
from app.services.html_artifact_renderer import render_html_artifact
from app.services.html_policy import validate_rendered_html_policy


class ValidationResult(TypedDict):
    ok: bool
    engine_type: str
    errors: list[str]
    warnings: list[str]
    repairable: bool


_THREE_LIVE_MAX_WARNING_BYTES = 48 * 1024
_THREE_LIVE_MAX_ERROR_BYTES = 128 * 1024

_THREE_LIVE_SECURITY_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"import\s*\("), "dynamic import()"),
    (re.compile(r"^\s*import\s+", re.MULTILINE), "static import statement"),
    (re.compile(r"\brequire\s*\("), "require() call"),
    (
        re.compile(r"\b(fetch|XMLHttpRequest|WebSocket|EventSource|navigator\.sendBeacon)\b"),
        "network API",
    ),
    (
        re.compile(
            r"\b(window|document|globalThis|localStorage|sessionStorage|indexedDB|cookie)\b"
        ),
        "DOM/global/storage access",
    ),
    (
        re.compile(r"\b(eval|Function|setTimeout|setInterval|Proxy|Reflect\.construct)\b"),
        "dynamic code execution or timer",
    ),
    (re.compile(r"__proto__"), "__proto__ prototype pollution"),
    (
        re.compile(r"constructor\s*\[\s*['\"]constructor['\"]\s*\]"),
        "constructor chain escape",
    ),
)

_THREE_LIVE_AMBIGUOUS_GLOBAL_RE = re.compile(r"(?<![.\w$])(?:self|parent|top)\b(?!\s*:)")
_JS_COMMENT_AND_STRING_RE = re.compile(
    r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|`(?:\\.|[^`\\])*`|//[^\n]*|/\*[\s\S]*?\*/'
)


def _strip_js_comments(source: str, strip_strings: bool = False) -> str:
    def _replace(match: re.Match[str]) -> str:
        token = match.group(0)
        if token.startswith("/"):
            return " "
        return '""' if strip_strings else token

    return _JS_COMMENT_AND_STRING_RE.sub(_replace, source)


def _result(
    engine_type: str,
    errors: list[str] | None = None,
    warnings: list[str] | None = None,
    repairable: bool | None = None,
) -> ValidationResult:
    error_list = errors or []
    warning_list = warnings or []
    is_repairable = bool(error_list) if repairable is None else repairable
    return {
        "ok": not error_list,
        "engine_type": engine_type,
        "errors": error_list,
        "warnings": warning_list,
        "repairable": is_repairable,
    }


def _parse_json(content: str) -> tuple[Any | None, str | None]:
    try:
        return json.loads(content), None
    except json.JSONDecodeError as exc:
        return None, f"JSON parse failed: {exc.msg} at line {exc.lineno} column {exc.colno}"


def _contains_executable_js(value: Any) -> bool:
    if isinstance(value, str):
        return bool(re.search(r"\bfunction\s*\(|=>", value))
    if isinstance(value, dict):
        return any(_contains_executable_js(item) for item in value.values())
    if isinstance(value, list):
        return any(_contains_executable_js(item) for item in value)
    return False


def _validate_charts(content: str) -> ValidationResult:
    payload, error = _parse_json(content)
    if error:
        return _result("charts", [error])
    if not isinstance(payload, dict):
        return _result("charts", ["ECharts output must be a JSON object"])
    if _contains_executable_js(payload):
        return _result("charts", ["ECharts JSON must not contain JavaScript functions"])
    warnings: list[str] = []
    if "series" not in payload:
        warnings.append("ECharts option has no series field")
    return _result("charts", warnings=warnings)


def _validate_flow(content: str) -> ValidationResult:
    payload, error = _parse_json(content)
    if error:
        return _result("flow", [error])
    if not isinstance(payload, dict):
        return _result("flow", ["React Flow output must be a JSON object"])
    errors: list[str] = []
    if not isinstance(payload.get("nodes"), list):
        errors.append("React Flow output must include a nodes array")
    if not isinstance(payload.get("edges"), list):
        errors.append("React Flow output must include an edges array")
    return _result("flow", errors)


def _validate_excalidraw(content: str) -> ValidationResult:
    payload, error = _parse_json(content)
    if error:
        return _result("excalidraw", [error])
    if isinstance(payload, list):
        return _result("excalidraw")
    if isinstance(payload, dict) and isinstance(payload.get("elements"), list):
        return _result("excalidraw")
    return _result("excalidraw", ["Excalidraw output must be an element array or an object with elements"])


def _validate_mermaid(content: str) -> ValidationResult:
    stripped = content.strip()
    if not stripped:
        return _result("mermaid", ["Mermaid output is empty"])
    warnings: list[str] = []
    if stripped.startswith("```"):
        warnings.append("Mermaid output still contains markdown code fences")
    return _result("mermaid", warnings=warnings)


def _validate_drawio(content: str) -> ValidationResult:
    if "<mxfile" not in content:
        return _result("drawio", ["Draw.io output must contain an mxfile root"])
    if "</mxfile>" not in content:
        return _result("drawio", ["Draw.io output is missing closing mxfile tag"])
    return _result("drawio")


def _validate_mindmap(content: str) -> ValidationResult:
    stripped = content.strip()
    if not stripped:
        return _result("mindmap", ["Mindmap output is empty"])
    warnings: list[str] = []
    if not stripped.startswith("#"):
        warnings.append("Mindmap output usually starts with a markdown heading")
    return _result("mindmap", warnings=warnings)


def _validate_json_object_engine(engine_type: str, content: str) -> ValidationResult:
    payload, error = _parse_json(content)
    if error:
        return _result(engine_type, [error])
    if not isinstance(payload, dict):
        return _result(engine_type, [f"{engine_type} output must be a JSON object"])
    return _result(engine_type)


def _unsafe_links(value: Any, path: str = "$") -> list[str]:
    unsafe: list[str] = []
    if isinstance(value, dict):
        for key, item in value.items():
            next_path = f"{path}.{key}"
            if key in {"href", "url", "link"} and isinstance(item, str) and item.strip():
                lowered = item.strip().lower()
                if not (
                    lowered.startswith("https://")
                    or lowered.startswith("mailto:")
                    or (item.startswith("/") and not item.startswith("//"))
                    or item.startswith("#")
                ):
                    unsafe.append(f"{next_path} uses unsupported URL scheme")
            unsafe.extend(_unsafe_links(item, next_path))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            unsafe.extend(_unsafe_links(item, f"{path}[{index}]"))
    return unsafe


def _validate_office_artifact(engine_type: str, content: str) -> ValidationResult:
    payload, error = _parse_json(content)
    if error:
        return _result(engine_type, [error])
    if not isinstance(payload, dict):
        return _result(engine_type, [f"{engine_type} output must be a JSON object"])

    errors: list[str] = []
    warnings: list[str] = []
    artifact_type = str(payload.get("artifact_type") or "").strip()
    if artifact_type != engine_type:
        errors.append(f"artifact_type must be {engine_type}")
    sections = payload.get("sections")
    if not isinstance(sections, list) or len(sections) == 0:
        errors.append("Office artifact output must include a non-empty sections array")
    if engine_type == "html_email":
        email = payload.get("email")
        subject = email.get("subject") if isinstance(email, dict) else ""
        if not str(subject or "").strip():
            errors.append("HTML email output must include email.subject")
    if _contains_executable_js(payload):
        errors.append("Office artifact JSON must not contain JavaScript functions")
    errors.extend(_unsafe_links(payload))

    if not errors:
        try:
            rendered = render_html_artifact(payload)
            policy = validate_rendered_html_policy(rendered["html"])
            errors.extend(policy["errors"])
            warnings.extend(policy["warnings"])
        except Exception as exc:
            errors.append(f"Office artifact render failed: {exc}")
    return _result(engine_type, errors, warnings)


def find_three_live_security_violations(content: str) -> list[str]:
    """Scan a Three-Live scene script for forbidden high-risk primitives."""

    comment_stripped = _strip_js_comments(content, strip_strings=False)
    code_only = _strip_js_comments(content, strip_strings=True)
    violations: list[str] = []
    for pattern, label in _THREE_LIVE_SECURITY_PATTERNS:
        if pattern.search(comment_stripped):
            violations.append(
                f"[SECURITY_BLOCKED] Forbidden {label} detected in Three-Live script"
            )
    if _THREE_LIVE_AMBIGUOUS_GLOBAL_RE.search(code_only):
        violations.append(
            "[SECURITY_BLOCKED] Forbidden DOM/global/storage access detected in Three-Live script"
        )
    return violations


def _validate_three_live(content: str) -> ValidationResult:
    stripped = content.strip()
    if not stripped:
        return _result("three_live", ["Three-Live scene script is empty"], repairable=True)

    size_bytes = len(stripped.encode("utf-8"))
    if size_bytes > _THREE_LIVE_MAX_ERROR_BYTES:
        return _result(
            "three_live",
            [f"Three-Live scene script exceeds 128KB limit ({size_bytes} bytes)"],
            repairable=False,
        )

    warnings: list[str] = []
    if size_bytes > _THREE_LIVE_MAX_WARNING_BYTES:
        warnings.append(
            f"Three-Live scene script exceeds 48KB ({size_bytes} bytes); consider simplifying geometry"
        )

    violations = find_three_live_security_violations(stripped)
    if violations:
        return _result("three_live", violations, warnings=warnings, repairable=False)

    errors: list[str] = []
    if "THREE." not in stripped:
        errors.append("Three-Live scene script must reference THREE.* constructors")
    if "scene.add" not in stripped:
        errors.append("Three-Live scene script must add objects via scene.add(...)")
    if "Light" not in stripped:
        warnings.append("Three-Live scene script has no Light; scene may render dark")
    if ".name" not in stripped:
        warnings.append(
            "Three-Live scene script sets no mesh.name labels; interactive part targeting may be limited"
        )
    if (
        ".userData.label" not in stripped
        and "userData['label']" not in stripped
        and 'userData["label"]' not in stripped
    ):
        warnings.append(
            "Three-Live 场景缺少 node.userData.label 语义标注，画布将回退展示英文节点 ID；建议补充中文部件标注。"
        )
    if stripped.startswith("```") or "<script" in stripped.lower():
        warnings.append("Three-Live scene script still contains markdown fences or <script> tags")

    return _result(
        "three_live",
        errors=errors,
        warnings=warnings,
        repairable=bool(errors),
    )


def validate_output(engine_type: str | None, content: str) -> ValidationResult:
    """Validate generated diagram code for the selected rendering engine."""

    engine = engine_type or "general"
    if engine == "charts":
        return _validate_charts(content)
    if engine == "flow":
        return _validate_flow(content)
    if engine == "excalidraw":
        return _validate_excalidraw(content)
    if engine == "mermaid":
        return _validate_mermaid(content)
    if engine == "drawio":
        return _validate_drawio(content)
    if engine == "mindmap":
        return _validate_mindmap(content)
    if engine == "infographic":
        return _validate_json_object_engine(engine, content)
    if engine == "three_live":
        return _validate_three_live(content)
    if is_office_artifact(engine):
        return _validate_office_artifact(engine, content)
    return _result(engine)
