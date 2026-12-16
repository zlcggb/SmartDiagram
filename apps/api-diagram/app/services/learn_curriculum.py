"""Built-in AI engineering curriculum paths aggregator (Prologue + Phase 1 + Phase 2).

Exports the seven curated, visual-first learning tracks:
0. ``ai-maker-prologue`` (6 nodes): 写代码之前与全栈初体验
1. ``ai-work-mastery`` (9 nodes): AI 提效与方法论
2. ``react-ai-app`` (7 nodes): React AI 产品开发
3. ``python-ai-system`` (7 nodes): Python AI 系统搭建
4. ``multimodal-ai-app`` (8 nodes): 多模态与实时音视频
5. ``agent-memory-evals`` (7 nodes): 记忆架构与评测飞轮
6. ``ai-security-scale`` (7 nodes): AI 安全护栏与规模化

All exported functions return deep copies of immutable module-level definitions so
callers cannot accidentally mutate shared in-memory curriculum state.
"""

from __future__ import annotations

from copy import deepcopy
from typing import Any

from app.services.learn_curriculum_backend import PATH_PYTHON_AI_SYSTEM
from app.services.learn_curriculum_core import PATH_AI_WORK_MASTERY
from app.services.learn_curriculum_evals import PATH_AGENT_MEMORY_EVALS
from app.services.learn_curriculum_frontend import PATH_REACT_AI_APP
from app.services.learn_curriculum_multimodal import PATH_MULTIMODAL_AI_APP
from app.services.learn_curriculum_ops import PATH_AI_SECURITY_SCALE
from app.services.learn_curriculum_prologue import PATH_AI_MAKER_PROLOGUE

__all__ = [
    "list_curriculum_paths",
    "get_curriculum_path",
    "get_curriculum_node",
]

_CURRICULUM_PATHS: tuple[dict[str, Any], ...] = (
    PATH_AI_MAKER_PROLOGUE,
    PATH_AI_WORK_MASTERY,
    PATH_REACT_AI_APP,
    PATH_PYTHON_AI_SYSTEM,
    PATH_MULTIMODAL_AI_APP,
    PATH_AGENT_MEMORY_EVALS,
    PATH_AI_SECURITY_SCALE,
)

_PATH_BY_ID: dict[str, dict[str, Any]] = {
    str(path["id"]): path for path in _CURRICULUM_PATHS
}

_NODE_BY_KEY: dict[tuple[str, str], dict[str, Any]] = {
    (str(path["id"]), str(node["id"])): node
    for path in _CURRICULUM_PATHS
    for node in (path.get("nodes") or [])
}


def list_curriculum_paths() -> list[dict[str, Any]]:
    """Return deep copies of all built-in learning paths."""
    return [deepcopy(path) for path in _CURRICULUM_PATHS]


def get_curriculum_path(path_id: str) -> dict[str, Any] | None:
    """Return a deep copy of the matching learning path, or None if not found."""
    path = _PATH_BY_ID.get(path_id)
    return deepcopy(path) if path is not None else None


def get_curriculum_node(path_id: str, node_id: str) -> dict[str, Any] | None:
    """Return a deep copy of the matching learning node, or None if not found."""
    node = _NODE_BY_KEY.get((path_id, node_id))
    return deepcopy(node) if node is not None else None
