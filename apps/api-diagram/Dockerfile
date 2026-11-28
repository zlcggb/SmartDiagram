ARG UV_PYTHON_IMAGE=ghcr.io/astral-sh/uv:python3.13-bookworm-slim

FROM ${UV_PYTHON_IMAGE} AS builder

ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_HTTP_TIMEOUT=300
# 中国大陆 PyPI 加速（显式判断 true，避免 CN_MIRROR=false 被 ${VAR:+...} 误触发）
ARG CN_MIRROR=false
WORKDIR /app

RUN --mount=type=cache,id=uv-cache-diagram,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    if [ "$CN_MIRROR" = "true" ]; then \
        UV_INDEX_URL=https://mirrors.aliyun.com/pypi/simple uv sync --frozen --no-install-project --no-dev; \
    else \
        uv sync --frozen --no-install-project --no-dev; \
    fi

# Runtime: 国内部署由 deploy.sh 切换为 ghcr.1ms.run，国际环境仍使用 ghcr.io。
FROM ${UV_PYTHON_IMAGE}
ARG CN_MIRROR=false
WORKDIR /app

COPY --from=builder /app/.venv /app/.venv
ENV PATH="/app/.venv/bin:$PATH" PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

RUN if [ "$CN_MIRROR" = "true" ]; then \
        sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list.d/debian.sources 2>/dev/null || \
        sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list 2>/dev/null || true; \
    fi \
    && rm -f /etc/apt/apt.conf.d/docker-clean \
    && echo 'Binary::apt::APT::Keep-Downloaded-Packages "true";' > /etc/apt/apt.conf.d/keep-cache

# Headless Chromium + CJK fonts for recruit report PDF export.
RUN --mount=type=cache,id=apt-cache-bookworm,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,id=apt-lib-bookworm,target=/var/lib/apt,sharing=locked \
    apt-get update \
    && apt-get install -y --no-install-recommends fonts-noto-cjk \
    && playwright install --with-deps --only-shell chromium

COPY . .

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
