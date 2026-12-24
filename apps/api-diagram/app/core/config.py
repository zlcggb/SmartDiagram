import os
from pathlib import Path

from dotenv import load_dotenv


_BACKEND_ROOT = Path(__file__).resolve().parents[2]  # apps/api-diagram
_REPOSITORY_ROOT = _BACKEND_ROOT.parent.parent  # monorepo root
# 统一配置在仓库根 .env；可选的 apps/api-diagram/.env 仅作本机覆盖。
load_dotenv(_REPOSITORY_ROOT / ".env", override=False)
load_dotenv(_BACKEND_ROOT / ".env", override=True)


class Settings:
    PROJECT_NAME: str = "SmartDiagram"
    API_PREFIX: str = "/api"

    # CORS
    _DEFAULT_CORS_ORIGINS = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]
    CORS_ORIGINS: list[str] = list(
        dict.fromkeys(
            _DEFAULT_CORS_ORIGINS
            + [
                origin.strip().rstrip("/")
                for origin in os.getenv("CORS_ORIGINS", "").split(",")
                if origin.strip()
            ]
        )
    )

    # LLM - OpenAI compatible
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_BASE_URL: str = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
    MODEL_ID: str = os.getenv("MODEL_ID", "gpt-4o")
    MAX_TOKENS: int = int(os.getenv("MAX_TOKENS", "16384"))
    TEMPERATURE: float = float(os.getenv("TEMPERATURE", "0.3"))
    LLM_REQUEST_TIMEOUT_SECONDS: int = int(os.getenv("LLM_REQUEST_TIMEOUT_SECONDS", "180"))
    LLM_DRAWIO_REQUEST_TIMEOUT_SECONDS: int = int(os.getenv("LLM_DRAWIO_REQUEST_TIMEOUT_SECONDS", "180"))
    LLM_THREE_LIVE_REQUEST_TIMEOUT_SECONDS: int = int(os.getenv("LLM_THREE_LIVE_REQUEST_TIMEOUT_SECONDS", "300"))
    LLM_MAX_RETRIES: int = int(os.getenv("LLM_MAX_RETRIES", "2"))

    # Experimental Three-Live 3D/AR canvas & CLI quality gate
    ENABLE_THREE_LIVE_CANVAS: bool = os.getenv("ENABLE_THREE_LIVE_CANVAS", "true").lower() == "true"
    THREE_LIVE_CLI_ENABLED: bool = os.getenv("THREE_LIVE_CLI_ENABLED", "false").lower() == "true"
    THREE_LIVE_VLM_CHECK_ENABLED: bool = os.getenv("THREE_LIVE_VLM_CHECK_ENABLED", "false").lower() == "true"
    THREE_LIVE_CLI_TIMEOUT_SECONDS: int = int(os.getenv("THREE_LIVE_CLI_TIMEOUT_SECONDS", "15"))
    THREE_LIVE_CLI_BIN: str = os.getenv("THREE_LIVE_CLI_BIN", "").strip()

    # Runtime guardrails
    RUNTIME_RATE_LIMIT_PER_MINUTE: int = int(os.getenv("RUNTIME_RATE_LIMIT_PER_MINUTE", "30"))
    RUNTIME_RATE_LIMIT_BACKEND: str = os.getenv("RUNTIME_RATE_LIMIT_BACKEND", "memory")
    RUNTIME_RATE_LIMIT_REDIS_FAIL_OPEN: bool = os.getenv("RUNTIME_RATE_LIMIT_REDIS_FAIL_OPEN", "false").lower() == "true"
    RUNTIME_MAX_ESTIMATED_TOKENS: int = int(os.getenv("RUNTIME_MAX_ESTIMATED_TOKENS", "32000"))
    RUNTIME_DEGRADE_TOKEN_THRESHOLD: int = int(os.getenv("RUNTIME_DEGRADE_TOKEN_THRESHOLD", "18000"))
    RUNTIME_MAX_STREAM_EVENTS: int = int(os.getenv("RUNTIME_MAX_STREAM_EVENTS", "2500"))
    RUNTIME_MAX_TOKEN_STREAM_CHUNKS: int = int(os.getenv("RUNTIME_MAX_TOKEN_STREAM_CHUNKS", "60000"))
    RUNTIME_MAX_AGENT_REPEATS: int = int(os.getenv("RUNTIME_MAX_AGENT_REPEATS", "12"))
    RUNTIME_INPUT_COST_PER_1K: float = float(os.getenv("RUNTIME_INPUT_COST_PER_1K", "0.0015"))   # Gemini 3.5 Flash: $1.50/M
    RUNTIME_OUTPUT_COST_PER_1K: float = float(os.getenv("RUNTIME_OUTPUT_COST_PER_1K", "0.009"))   # Gemini 3.5 Flash: $9.00/M
    TENANT_DEFAULT_MONTHLY_COST_LIMIT: float = float(os.getenv("TENANT_DEFAULT_MONTHLY_COST_LIMIT", "25.0"))
    TENANT_DEFAULT_MONTHLY_TOKEN_LIMIT: int = int(os.getenv("TENANT_DEFAULT_MONTHLY_TOKEN_LIMIT", "5000000"))
    TENANT_BUDGET_HARD_LIMIT: bool = os.getenv("TENANT_BUDGET_HARD_LIMIT", "true").lower() == "true"
    USAGE_ROLLUP_SCHEDULER_ENABLED: bool = os.getenv("USAGE_ROLLUP_SCHEDULER_ENABLED", "false").lower() == "true"
    USAGE_ROLLUP_REFRESH_ON_STARTUP: bool = os.getenv("USAGE_ROLLUP_REFRESH_ON_STARTUP", "false").lower() == "true"
    USAGE_ROLLUP_REFRESH_INTERVAL_SECONDS: int = int(os.getenv("USAGE_ROLLUP_REFRESH_INTERVAL_SECONDS", "900"))
    PPT_INTERNAL_API_SECRET: str = os.getenv("PPT_INTERNAL_API_SECRET", "")
    MODEL_USAGE_PRICING_JSON: str = os.getenv(
        "MODEL_USAGE_PRICING_JSON",
        '{"gpt-5.3-codex-spark":{"input":18,"output":72,"cache":9,"currency":"CNY"},'
        '"gpt-5.6-sol":{"input":18,"output":72,"cache":9,"currency":"CNY"},'
        '"gpt-5.6-terra":{"input":18,"output":72,"cache":9,"currency":"CNY"},'
        '"gemini-3.6-flash-high":{"input":0.5,"output":2,"cache":0.125,"currency":"CNY"}}',
    )
    WORKER_STALE_JOB_TIMEOUT_SECONDS: int = int(os.getenv("WORKER_STALE_JOB_TIMEOUT_SECONDS", "1800"))
    WORKER_STALE_JOB_ACTION: str = os.getenv("WORKER_STALE_JOB_ACTION", "requeue")
    WORKER_JOB_LOCK_TTL_SECONDS: int = int(os.getenv("WORKER_JOB_LOCK_TTL_SECONDS", "1800"))

    # Local auth gateway
    AUTH_LOCAL_LOGIN_ENABLED: bool = os.getenv("AUTH_LOCAL_LOGIN_ENABLED", "false").lower() == "true"
    AUTH_REGISTRATION_ENABLED: bool = os.getenv("AUTH_REGISTRATION_ENABLED", "true").lower() == "true"
    AUTH_SESSION_SECRET: str = os.getenv(
        "AUTH_SESSION_SECRET",
        "smartdiagram-dev-session-secret-change-me",
    )
    AUTH_SESSION_TTL_SECONDS: int = int(os.getenv("AUTH_SESSION_TTL_SECONDS", "604800"))
    AUTH_DEMO_USER_EMAIL: str = os.getenv("AUTH_DEMO_USER_EMAIL", "user@smartdiagram.local")
    AUTH_DEMO_USER_PASSWORD: str = os.getenv("AUTH_DEMO_USER_PASSWORD", "user123456")
    AUTH_DEMO_ADMIN_EMAIL: str = os.getenv("AUTH_DEMO_ADMIN_EMAIL", "admin@smartdiagram.local")
    AUTH_DEMO_ADMIN_PASSWORD: str = os.getenv("AUTH_DEMO_ADMIN_PASSWORD", "admin123456")
    # Comma-separated emails allowed to access /api/platform/* (cross-tenant user center)
    PLATFORM_ADMIN_EMAILS: str = os.getenv("PLATFORM_ADMIN_EMAILS", "")

    # ALTCHA (self-hosted Proof-of-Work CAPTCHA — fallback for restricted regions)
    ALTCHA_HMAC_KEY: str = os.getenv("ALTCHA_HMAC_KEY", "smartdiagram-dev-altcha-hmac-key-change-me")
    ALTCHA_ALGORITHM: str = os.getenv("ALTCHA_ALGORITHM", "SHA-256")
    ALTCHA_MAX_NUMBER: int = int(os.getenv("ALTCHA_MAX_NUMBER", "100000"))

    # Cloudflare Turnstile (primary CAPTCHA for non-restricted regions)
    TURNSTILE_SITE_KEY: str = os.getenv("TURNSTILE_SITE_KEY", "")
    TURNSTILE_SECRET_KEY: str = os.getenv("TURNSTILE_SECRET_KEY", "")

    # Auth rate limiting (per IP)
    AUTH_RATE_LIMIT_MAX: int = int(os.getenv("AUTH_RATE_LIMIT_MAX", "5"))
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = int(os.getenv("AUTH_RATE_LIMIT_WINDOW_SECONDS", "60"))

    # Show demo user presets on login page (disable for production)
    AUTH_SHOW_DEMO_PRESETS: bool = os.getenv("AUTH_SHOW_DEMO_PRESETS", "false").lower() == "true"

    # Unified guest sessions (Diagram + PPT)
    GUEST_SESSION_ENABLED: bool = os.getenv("GUEST_SESSION_ENABLED", "true").lower() == "true"
    GUEST_SESSION_TTL_SECONDS: int = int(os.getenv("GUEST_SESSION_TTL_SECONDS", "86400"))
    GUEST_CAPTCHA_REQUIRED: bool = os.getenv("GUEST_CAPTCHA_REQUIRED", "false").lower() == "true"
    GUEST_AI_MAX_USES: int = int(os.getenv("GUEST_AI_MAX_USES", "5"))
    GUEST_AI_MAX_USES_PER_IP: int = int(os.getenv("GUEST_AI_MAX_USES_PER_IP", "20"))
    GUEST_AI_WINDOW_SECONDS: int = int(os.getenv("GUEST_AI_WINDOW_SECONDS", "86400"))
    # Resume lab: persist guest drafts to the DB (local testing); otherwise guests keep drafts in the browser.
    RESUME_LAB_GUEST_PERSIST: bool = os.getenv("RESUME_LAB_GUEST_PERSIST", "false").lower() == "true"
    API_ORIGIN_CHECK_ENABLED: bool = os.getenv("API_ORIGIN_CHECK_ENABLED", "false").lower() == "true"

    # Database（优先 DIAGRAM_DATABASE_URL，避免与 PPT 的 DATABASE_URL 冲突）
    DATABASE_URL: str = os.getenv("DIAGRAM_DATABASE_URL") or os.getenv(
        "DATABASE_URL",
        "postgresql+asyncpg://postgres:smartdiagram_secret@localhost:5432/smartdiagram",
    )
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # Object storage
    OBJECT_STORAGE_BACKEND: str = os.getenv("OBJECT_STORAGE_BACKEND", "local")
    OBJECT_STORAGE_LOCAL_ROOT: str = os.getenv("OBJECT_STORAGE_LOCAL_ROOT", "")
    OBJECT_STORAGE_HTTP_TIMEOUT_SECONDS: int = int(os.getenv("OBJECT_STORAGE_HTTP_TIMEOUT_SECONDS", "30"))
    S3_ENDPOINT_URL: str = os.getenv("S3_ENDPOINT_URL", "")
    S3_BUCKET: str = os.getenv("S3_BUCKET", "")
    S3_REGION: str = os.getenv("S3_REGION", "auto")
    S3_ACCESS_KEY_ID: str = os.getenv("S3_ACCESS_KEY_ID", "")
    S3_SECRET_ACCESS_KEY: str = os.getenv("S3_SECRET_ACCESS_KEY", "")
    S3_PUBLIC_BASE_URL: str = os.getenv("S3_PUBLIC_BASE_URL", "")
    EXPORT_CONFIRMATION_REQUIRED_FORMATS: str = os.getenv("EXPORT_CONFIRMATION_REQUIRED_FORMATS", "pdf,pptx")

    # Knowledge ingestion workers
    KNOWLEDGE_INGESTION_REDIS_QUEUE: str = os.getenv(
        "KNOWLEDGE_INGESTION_REDIS_QUEUE",
        "smartdiagram:knowledge:ingestion",
    )
    EXPORT_REDIS_QUEUE: str = os.getenv(
        "EXPORT_REDIS_QUEUE",
        "smartdiagram:queue:exports",
    )
    KNOWLEDGE_VECTOR_BACKEND: str = os.getenv("KNOWLEDGE_VECTOR_BACKEND", "local_db")
    KNOWLEDGE_VECTOR_DIMENSIONS: int = int(os.getenv("KNOWLEDGE_VECTOR_DIMENSIONS", "384"))
    KNOWLEDGE_VECTOR_FALLBACK_TO_LOCAL: bool = os.getenv("KNOWLEDGE_VECTOR_FALLBACK_TO_LOCAL", "true").lower() == "true"
    QDRANT_URL: str = os.getenv("QDRANT_URL", "")
    QDRANT_API_KEY: str = os.getenv("QDRANT_API_KEY", "")
    QDRANT_COLLECTION: str = os.getenv("QDRANT_COLLECTION", "smartdiagram_knowledge")
    QDRANT_TIMEOUT_SECONDS: int = int(os.getenv("QDRANT_TIMEOUT_SECONDS", "30"))
    KNOWLEDGE_SECURITY_POLICY_MODE: str = os.getenv("KNOWLEDGE_SECURITY_POLICY_MODE", "rule")
    KNOWLEDGE_SECURITY_BLOCK_SEVERITY: str = os.getenv("KNOWLEDGE_SECURITY_BLOCK_SEVERITY", "high")
    KNOWLEDGE_SECURITY_TRUSTED_TERMS: str = os.getenv(
        "KNOWLEDGE_SECURITY_TRUSTED_TERMS",
        "模板,示例,培训,规范,政策,流程,quote process",
    )

    # LangSmith (optional observability)
    LANGCHAIN_TRACING_V2: str = os.getenv("LANGCHAIN_TRACING_V2", "false")
    LANGCHAIN_API_KEY: str = os.getenv("LANGCHAIN_API_KEY", "")

    # AI Learning Radar 2.0 (live collection, image generation & daily scheduler)
    LEARN_RADAR_IMAGE_MODEL: str = os.getenv("LEARN_RADAR_IMAGE_MODEL", "gpt-image-2.6-flare")
    LEARN_RADAR_AUTO_GENERATE_ENABLED: bool = os.getenv("LEARN_RADAR_AUTO_GENERATE_ENABLED", "true").lower() == "true"
    LEARN_RADAR_DAILY_HOUR: int = int(os.getenv("LEARN_RADAR_DAILY_HOUR", "9"))
    LEARN_RADAR_LOCAL_OPEN_GENERATE: bool = os.getenv("LEARN_RADAR_LOCAL_OPEN_GENERATE", "true").lower() == "true"
    GITHUB_TOKEN: str = os.getenv("GITHUB_TOKEN", "").strip()

    # AI Popup Book (/popup)
    POPUP_BOOK_VLM_MODEL: str = os.getenv("POPUP_BOOK_VLM_MODEL", "").strip()
    POPUP_BOOK_IMAGE_MODEL: str = (
        os.getenv("POPUP_BOOK_IMAGE_MODEL", "").strip() or LEARN_RADAR_IMAGE_MODEL
    )
    POPUP_BOOK_DAILY_LIMIT: int = int(os.getenv("POPUP_BOOK_DAILY_LIMIT", "10"))


settings = Settings()
