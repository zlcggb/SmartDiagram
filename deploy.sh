#!/bin/bash
# SmartDiagram — 服务器一键部署脚本
# 用法: ./deploy.sh [选项]
#
# 选项:
#   --update          拉取代码并按变更增量构建部署（推荐）
#   --backup          仅备份数据库和用户文件
#   --pull            仅拉取最新代码，不部署
#   --check-mirror    检查宝塔/Docker 镜像加速是否可用
#   --services <list> 仅构建指定服务（逗号分隔，如 web,api-video）
#   --all             强制构建全部应用服务（使用 BuildKit 缓存）
#   --rebuild         强制无缓存重建全部应用镜像
#   --skip-backup     跳过本次部署前全量数据备份
#   --with-worker     同时启动异步 worker
#   --with-qdrant     同时启动 Qdrant 向量数据库
#   --down            停止所有服务
#   --logs            查看实时日志
#   --status          查看服务状态
#   --clean           清理超过 7 天的旧构建缓存与悬空镜像
#   --cn              强制启用中国大陆加速
#   --no-cn           强制禁用中国大陆加速

set -Eeuo pipefail

ORIGINAL_ARGS=("$@")

# ── 颜色 ──
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
cd "$ROOT_DIR"

BACKUP_ROOT="${BACKUP_ROOT:-$ROOT_DIR/backups}"
LAST_BACKUP_DIR=""
DEPLOY_LAST_REV_FILE="${DEPLOY_LAST_REV_FILE:-$ROOT_DIR/.deploy-last-rev}"
DEPLOY_BRANCH="${DEPLOY_BRANCH:-main}"
DEPLOY_MIN_FREE_GB="${DEPLOY_MIN_FREE_GB:-3}"
DEPLOY_BUILD_PARALLEL_LIMIT="${DEPLOY_BUILD_PARALLEL_LIMIT:-2}"
DEPLOY_KEEP_BACKUPS="${DEPLOY_KEEP_BACKUPS:-5}"
ALL_BUILD_SERVICES=(api-diagram web ppt-node-api ppt-python-api api-video gateway)
TARGET_BUILD_SERVICES=()
NEED_DB_MIGRATION=false
DEPLOY_BUILD_ALL=false
EXPLICIT_SERVICES=""
SKIP_BACKUP=false
PROFILE_ARGS=()
PAUSED_SERVICES=()
LEGACY_STORAGE_FILE_COUNT=0

# ── 辅助函数 ──
info()  { echo -e "${CYAN}ℹ  $1${NC}"; }
ok()    { echo -e "${GREEN}✅ $1${NC}"; }
warn()  { echo -e "${YELLOW}⚠️  $1${NC}"; }
error() { echo -e "${RED}❌ $1${NC}"; exit 1; }

on_error() {
    local line="$1"
    resume_writers
    warn "部署在第 ${line} 行中断；数据库卷和用户文件卷均未删除。"
    if [ -n "$LAST_BACKUP_DIR" ]; then
        warn "本次部署前备份保存在: $LAST_BACKUP_DIR"
    fi
}
trap 'on_error "$LINENO"' ERR

# ── 检测中国大陆网络 ──
# 通过尝试访问 google.com 判断（超时 3 秒），不通则认为是大陆网络
CN_MIRROR="auto"
detect_cn() {
    if [ "$CN_MIRROR" = "true" ]; then
        ok "中国大陆加速: 已手动启用 (--cn)"
        return
    fi
    if [ "$CN_MIRROR" = "false" ]; then
        ok "中国大陆加速: 已手动禁用 (--no-cn)"
        return
    fi
    # 自动检测
    info "检测网络环境..."
    if curl -s --connect-timeout 3 https://www.google.com > /dev/null 2>&1; then
        CN_MIRROR="false"
        ok "网络环境: 国际网络，使用默认源"
    else
        CN_MIRROR="true"
        ok "网络环境: 中国大陆，自动启用镜像加速"
    fi
}

dotenv_value() {
    local key="$1"
    local value=""
    if [ -f .env ]; then
        value="$(sed -n "s/^${key}=//p" .env | tail -n 1)"
        value="${value%\"}"
        value="${value#\"}"
        value="${value%\'}"
        value="${value#\'}"
    fi
    echo "$value"
}

configure_build_image_sources() {
    local configured_uv configured_uv_python
    configured_uv="${UV_IMAGE:-$(dotenv_value UV_IMAGE)}"
    configured_uv_python="${UV_PYTHON_IMAGE:-$(dotenv_value UV_PYTHON_IMAGE)}"

    if [ "$CN_MIRROR" = "true" ]; then
        UV_IMAGE="${configured_uv:-ghcr.1ms.run/astral-sh/uv:0.10.5}"
        UV_PYTHON_IMAGE="${configured_uv_python:-ghcr.1ms.run/astral-sh/uv:python3.13-bookworm-slim}"
    else
        UV_IMAGE="${configured_uv:-ghcr.io/astral-sh/uv:0.10.5}"
        UV_PYTHON_IMAGE="${configured_uv_python:-ghcr.io/astral-sh/uv:python3.13-bookworm-slim}"
    fi

    export UV_IMAGE UV_PYTHON_IMAGE
    info "UV 工具镜像: $UV_IMAGE"
    info "Python 构建镜像: $UV_PYTHON_IMAGE"
}

# ── 检查 Docker 镜像加速 ──
# 宝塔会管理 /etc/docker/daemon.json；项目只读检查，绝不覆盖面板配置。
check_docker_mirror() {
    local mirrors panel_hint
    mirrors="$(docker info --format '{{range .RegistryConfig.Mirrors}}{{println .}}{{end}}' 2>/dev/null || true)"
    panel_hint="宝塔面板 → Docker → 设置 → 修改加速 URL → https://docker.1ms.run → 保存并重启 Docker"

    if [ -n "$mirrors" ]; then
        info "Docker 当前镜像加速器: $(echo "$mirrors" | tr '\n' ' ')"
    elif [ "$CN_MIRROR" = "true" ]; then
        warn "国内网络未检测到 Docker registry mirror"
        if [ -d /www/server/panel ]; then
            warn "$panel_hint"
        fi
        error "请先配置国内 Docker 镜像加速并重启 Docker"
    fi

    if [ "$CN_MIRROR" = "true" ]; then
        if [ -d /www/server/panel ] && ! echo "$mirrors" | grep -q 'docker\.1ms\.run'; then
            warn "检测到宝塔面板，但当前不是宝塔近期推荐的合作加速节点"
            warn "$panel_hint"
        fi

        if [ "$ACTION" = "deploy" ] && [ "$FORCE_REBUILD" != true ] && [ "${#TARGET_BUILD_SERVICES[@]}" -eq 0 ]; then
            ok "本次无应用镜像需构建，跳过 Docker Hub 拉取探测"
        else
            # 使用极小的公共镜像做真实 pull，避免等到备份和大镜像构建后才发现网络失败。
            info "验证 Docker Hub 镜像加速链路..."
            if ! docker pull hello-world:latest >/dev/null 2>&1; then
                warn "当前 registry mirror 无法完成 Docker Hub 拉取"
                if [ -d /www/server/panel ]; then
                    warn "$panel_hint"
                fi
                error "Docker 镜像加速验证失败，尚未备份、迁移或替换业务容器"
            fi
            ok "Docker Hub 镜像加速链路可用"
        fi
    fi

    # GHCR 不使用 Docker Hub registry-mirrors，国内必须显式切换 ghcr.1ms.run。
    if [ "$ACTION" = "deploy" ] && [ "$FORCE_REBUILD" != true ]; then
        if ! needs_uv_build_images; then
            ok "本次构建不涉及 Python/PPT 镜像，跳过 GHCR 基础镜像拉取"
            return
        fi
        if docker image inspect "$UV_IMAGE" >/dev/null 2>&1 && \
            docker image inspect "$UV_PYTHON_IMAGE" >/dev/null 2>&1; then
            ok "GHCR 基础构建镜像已在本地就绪（跳过重复拉取）"
            return
        fi
    fi

    # 这两个镜像是后续构建的真实依赖；提前拉取可缓存镜像并避免备份后才超时。
    info "验证 GHCR UV 工具镜像..."
    if ! docker pull "$UV_IMAGE"; then
        error "UV 工具镜像拉取失败: $UV_IMAGE（尚未备份、迁移或替换业务容器）"
    fi

    info "验证 GHCR Python 构建镜像..."
    if ! docker pull "$UV_PYTHON_IMAGE"; then
        error "Python 构建镜像拉取失败: $UV_PYTHON_IMAGE（尚未备份、迁移或替换业务容器）"
    fi
    ok "Docker Hub 与 GHCR 镜像链路均可用"
}

# ── 检查 Docker ──
check_docker() {
    if ! command -v docker &>/dev/null; then
        error "未安装 Docker，请先安装: https://docs.docker.com/engine/install/"
    fi
    if ! docker compose version &>/dev/null; then
        error "未安装 Docker Compose V2，请升级 Docker"
    fi
    if ! docker info &>/dev/null; then
        error "Docker daemon 未运行或当前用户无访问权限，请先启动 Docker 并检查 docker 用户组权限"
    fi
    if ! command -v curl &>/dev/null; then
        error "未安装 curl，无法执行部署后的健康检查"
    fi
    docker compose config --quiet
    ok "Docker 环境就绪"
}

# ── 部署前磁盘保护 ──
root_disk_usage_percent() {
    df -P / | awk 'NR == 2 { gsub(/%/, "", $5); print $5 }'
}

compose_project_name() {
    docker compose config --format json \
        | awk -F'"' 'project == "" && /^[[:space:]]*"name":/ { project = $4 } END { print project }'
}

prune_unused_images_when_disk_is_high() {
    local usage_percent project_name remaining_percent
    usage_percent="$(root_disk_usage_percent)"
    case "$usage_percent" in
        ''|*[!0-9]*) error "无法读取根分区磁盘使用率，已停止部署" ;;
    esac

    if [ "$usage_percent" -le 85 ]; then
        info "根分区使用率 ${usage_percent}%，无需清理未使用镜像"
        return
    fi

    project_name="$(compose_project_name)"
    [ -n "$project_name" ] \
        || error "无法识别当前 Compose 项目，已停止镜像清理和部署"

    warn "根分区使用率 ${usage_percent}% 超过 85%，清理 ${project_name} 项目的未使用历史镜像..."
    docker image prune -a -f --filter \
        "label=com.docker.compose.project=${project_name}"

    remaining_percent="$(root_disk_usage_percent)"
    ok "${project_name} 项目的未使用镜像清理完成，根分区使用率 ${remaining_percent}%"
}

require_deploy_disk_headroom() {
    local required_kb available_kb label path entry
    case "$DEPLOY_MIN_FREE_GB" in
        ''|*[!0-9]*|0) error "DEPLOY_MIN_FREE_GB 必须是正整数" ;;
    esac
    required_kb=$((DEPLOY_MIN_FREE_GB * 1024 * 1024))

    for entry in "宿主根分区:/" "项目分区:$ROOT_DIR"; do
        label="${entry%%:*}"
        path="${entry#*:}"
        available_kb="$(df -Pk "$path" | awk 'NR == 2 { print $4 }')"
        case "$available_kb" in
            ''|*[!0-9]*) error "无法读取${label}可用空间，已停止部署" ;;
        esac
        if [ "$available_kb" -lt "$required_kb" ]; then
            error "${label}可用空间不足 ${DEPLOY_MIN_FREE_GB} GiB，已在构建、备份和迁移前停止。请先清理未使用的构建缓存或扩容"
        fi
    done
    ok "部署磁盘余量检查通过（至少 ${DEPLOY_MIN_FREE_GB} GiB）"
}

# ── 检查 .env（合并旧文件 + 双库/密钥校验） ──
check_env() {
    local project_root="$ROOT_DIR"
    # shellcheck source=scripts/validate-deploy-env.sh
    source "$project_root/scripts/validate-deploy-env.sh"
    MERGE_LEGACY=true
    validate_deploy_env "$project_root" || exit 1
}

ensure_deploy_environment() {
    # shellcheck source=scripts/bootstrap-deploy-secrets.sh
    source "$ROOT_DIR/scripts/bootstrap-deploy-secrets.sh"
    bootstrap_deploy_secrets "$ROOT_DIR/.env" || error "部署密钥初始化失败"
    case "${PPT_SECRET_BOOTSTRAP_STATUS:-}" in
        generated) ok "已自动生成 PPT 内部密钥并写入根 .env" ;;
        environment) ok "PPT 内部密钥已由外部环境提供" ;;
        file) ok "PPT 内部密钥已从根 .env 加载" ;;
    esac
    case "${DEPLOY_DB_BOOTSTRAP_STATUS:-}" in
        generated) ok "已自动生成 DB_PASSWORD 并同步双库连接串（首次部署）" ;;
        existing_volume) ok "检测到已有 PostgreSQL 数据卷，保留当前 DB_PASSWORD" ;;
        custom) ok "使用自定义 DB_PASSWORD" ;;
    esac
    case "${DEPLOY_AUTH_SESSION_BOOTSTRAP:-}${DEPLOY_ALTCHA_BOOTSTRAP:-}" in
        *generated*) ok "已自动生成 Auth / CAPTCHA 密钥" ;;
    esac
}

# ── 拉取代码 ──
pull_code() {
    if [ -d ".git" ]; then
        local before_revision after_revision baseline_rev
        if ! git diff --quiet || ! git diff --cached --quiet; then
            error "服务器工作区存在未提交修改，已停止更新以免覆盖。请先提交或备份这些修改"
        fi
        before_revision="$(git rev-parse HEAD)"
        baseline_rev="${SMARTDIAGRAM_PREV_REV:-}"
        if [ -z "$baseline_rev" ] && [ -f "$DEPLOY_LAST_REV_FILE" ]; then
            baseline_rev="$(tr -d '[:space:]' < "$DEPLOY_LAST_REV_FILE")"
        fi
        if [ -z "$baseline_rev" ]; then
            baseline_rev="$before_revision"
        fi
        export SMARTDIAGRAM_PREV_REV="$baseline_rev"

        info "拉取最新代码..."
        git pull --ff-only origin "$DEPLOY_BRANCH" || {
            warn "Git pull 失败，可能有本地修改。请手动处理后重试"
            exit 1
        }
        after_revision="$(git rev-parse HEAD)"
        ok "代码已更新到最新版本"

        if [ "$before_revision" != "$after_revision" ] && \
            ! git diff --quiet "$before_revision" "$after_revision" -- deploy.sh; then
            if [ "${SMARTDIAGRAM_DEPLOY_REEXECED:-false}" = "true" ]; then
                error "部署脚本连续自更新，已停止以避免重复执行"
            fi
            info "检测到部署脚本已更新，正在使用新版本继续..."
            SMARTDIAGRAM_DEPLOY_REEXECED=true exec "$ROOT_DIR/deploy.sh" "${ORIGINAL_ARGS[@]}"
        fi
    else
        warn "不是 Git 仓库，跳过代码拉取"
    fi
}

# ── 构建 profiles 参数 ──
prepare_profiles() {
    PROFILE_ARGS=()
    if [ "$WITH_WORKER" = true ]; then
        PROFILE_ARGS+=(--profile worker)
    fi
    if [ "$WITH_QDRANT" = true ]; then
        PROFILE_ARGS+=(--profile qdrant)
    fi
}

compose() {
    docker compose "${PROFILE_ARGS[@]}" "$@"
}

pause_writers() {
    local running service
    PAUSED_SERVICES=()
    running="$(docker compose --profile worker --profile qdrant ps --status running --services 2>/dev/null || true)"

    for service in api-diagram worker ppt-node-api ppt-python-api api-video qdrant; do
        if echo "$running" | grep -qx "$service"; then
            info "短暂停写以生成一致备份/迁移: $service"
            docker compose --profile worker --profile qdrant pause "$service"
            PAUSED_SERVICES+=("$service")
        fi
    done
}

resume_writers() {
    local service
    if [ "${#PAUSED_SERVICES[@]}" -eq 0 ]; then
        return
    fi
    for service in "${PAUSED_SERVICES[@]}"; do
        docker compose --profile worker --profile qdrant unpause "$service" >/dev/null 2>&1 || true
    done
    PAUSED_SERVICES=()
    ok "业务写入服务已恢复"
}

ensure_no_paused_services() {
    local paused service
    paused="$(docker compose --profile worker --profile qdrant ps --status paused --services 2>/dev/null || true)"
    if [ -z "$paused" ]; then
        return
    fi

    while IFS= read -r service; do
        [ -n "$service" ] || continue
        info "恢复仍处于暂停状态的 Compose 服务: $service"
        docker compose --profile worker --profile qdrant unpause "$service"
    done <<< "$paused"

    paused="$(docker compose --profile worker --profile qdrant ps --status paused --services 2>/dev/null || true)"
    if [ -n "$paused" ]; then
        error "仍有服务处于暂停状态，停止容器切换: $(echo "$paused" | tr '\n' ' ')"
    fi
}

wait_for_database() {
    info "等待 PostgreSQL 就绪..."
    local attempt
    for attempt in $(seq 1 60); do
        if compose exec -T db pg_isready -U postgres -d smartdiagram >/dev/null 2>&1; then
            ok "PostgreSQL 已就绪"
            return
        fi
        sleep 2
    done
    error "PostgreSQL 在 120 秒内未就绪"
}

wait_for_redis() {
    info "等待 Redis 就绪..."
    local attempt
    for attempt in $(seq 1 30); do
        if compose exec -T redis redis-cli ping 2>/dev/null | grep -q PONG; then
            ok "Redis 已就绪"
            return
        fi
        sleep 1
    done
    error "Redis 在 30 秒内未就绪"
}

detect_legacy_storage_layout() {
    local mounted file_count
    LEGACY_STORAGE_FILE_COUNT=0
    if ! docker container inspect smartdiagram-api-diagram >/dev/null 2>&1; then
        return
    fi

    mounted="$(docker container inspect smartdiagram-api-diagram \
        --format '{{range .Mounts}}{{if eq .Destination "/app/storage"}}mounted{{end}}{{end}}' 2>/dev/null || true)"
    if [ "$mounted" = "mounted" ]; then
        return
    fi

    file_count="$(docker exec smartdiagram-api-diagram sh -c \
        'find /app/storage -type f 2>/dev/null | wc -l' 2>/dev/null | tr -d '[:space:]' || true)"
    case "$file_count" in
        ''|*[!0-9]*) file_count=0 ;;
    esac
    if [ "$file_count" -gt 0 ]; then
        warn "旧 apps/api-diagram 容器的 /app/storage 内检测到 ${file_count} 个文件，但该目录未挂载命名卷"
        LEGACY_STORAGE_FILE_COUNT="$file_count"
    fi
}

migrate_legacy_storage() {
    local backup_dir="$1"
    local legacy_dir copied_count
    if [ "$LEGACY_STORAGE_FILE_COUNT" -eq 0 ]; then
        return
    fi

    legacy_dir="$backup_dir/legacy-api-diagram-storage"
    mkdir -p "$legacy_dir"
    info "从旧 apps/api-diagram 容器备份历史上传文件..."
    docker cp smartdiagram-api-diagram:/app/storage/. "$legacy_dir/"
    copied_count="$(find "$legacy_dir" -type f | wc -l | tr -d '[:space:]')"
    if [ "$copied_count" -lt "$LEGACY_STORAGE_FILE_COUNT" ]; then
        error "旧容器文件备份不完整（检测 ${LEGACY_STORAGE_FILE_COUNT}，复制 ${copied_count}）"
    fi

    info "将历史上传文件导入持久化命名卷（仅允许空卷）..."
    LEGACY_STORAGE_SOURCE="$legacy_dir" \
        docker compose --profile tools run --rm --no-deps legacy-storage-import
    ok "历史上传文件已备份并迁移到 knowledgedata 命名卷"
}

prepare_databases() {
    info "启动数据库与 Redis（保留现有命名卷）..."
    compose up -d db redis
    wait_for_database
    wait_for_redis

    # 只在不存在时创建 PPT 数据库；不会重建已有数据库。
    compose up --no-deps ppt-db-init
}

write_checksums() {
    local backup_dir="$1"
    if command -v sha256sum &>/dev/null; then
        (cd "$backup_dir" && sha256sum ./*.dump ./*.sql ./*.tar.gz MANIFEST.txt > SHA256SUMS)
    else
        (cd "$backup_dir" && shasum -a 256 ./*.dump ./*.sql ./*.tar.gz MANIFEST.txt > SHA256SUMS)
    fi
}

backup_data() {
    detect_legacy_storage_layout
    prepare_databases

    local timestamp backup_dir revision ppt_exists
    timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
    backup_dir="$BACKUP_ROOT/$timestamp"
    revision="unknown"
    if [ -d .git ]; then
        revision="$(git rev-parse HEAD)"
    fi

    umask 077
    mkdir -p "$backup_dir"
    chmod 700 "$backup_dir"
    LAST_BACKUP_DIR="$backup_dir"

    # 逻辑库和文件卷必须来自同一稳定时间点，避免上传过程中只备份到半个文件。
    pause_writers
    # 暂停后再复制容器层文件，保证文件数量和内容不在迁移过程中变化。
    # 导入工具拒绝覆盖非空目标卷。
    migrate_legacy_storage "$backup_dir"

    info "备份 SmartDiagram 主数据库..."
    compose exec -T db pg_dump -U postgres -d smartdiagram \
        --format=custom --no-owner --no-acl > "$backup_dir/smartdiagram.dump"
    test -s "$backup_dir/smartdiagram.dump"

    ppt_exists="$(compose exec -T db psql -U postgres -d postgres -tAc \
        "SELECT 1 FROM pg_database WHERE datname = 'ppt_agent'" | tr -d '[:space:]')"
    if [ "$ppt_exists" = "1" ]; then
        info "备份 PPT Agent 数据库..."
        compose exec -T db pg_dump -U postgres -d ppt_agent \
            --format=custom --no-owner --no-acl > "$backup_dir/ppt_agent.dump"
    else
        # 保持校验清单结构稳定；正常情况下 ppt-db-init 已创建该库。
        error "PPT Agent 数据库不存在，停止部署"
    fi
    test -s "$backup_dir/ppt_agent.dump"

    info "备份数据库角色和权限..."
    if [ "${SMARTDIAGRAM_HOST_DB:-0}" = "1" ]; then
        # The shared host cluster may contain unrelated applications' roles.
        printf '%s\n' '-- Host-managed PostgreSQL roles are not included in this backup.' > "$backup_dir/roles.sql"
    else
        compose exec -T db pg_dumpall -U postgres --roles-only > "$backup_dir/roles.sql"
    fi
    test -s "$backup_dir/roles.sql"

    info "只读归档用户上传、知识库和 PPT 导出文件..."
    BACKUP_DIR="$backup_dir" docker compose --profile tools run --rm --no-deps backup-volumes
    test -s "$backup_dir/user-volumes.tar.gz"

    {
        echo "created_at_utc=$timestamp"
        echo "git_revision=$revision"
        echo "compose_project=$(docker compose ls --format json 2>/dev/null | tr -d '\n')"
        echo "contains=smartdiagram.dump,ppt_agent.dump,roles.sql,user-volumes.tar.gz"
        echo "legacy_storage_files_migrated=$LEGACY_STORAGE_FILE_COUNT"
        echo "policy=non_destructive_backup_before_migration"
    } > "$backup_dir/MANIFEST.txt"
    write_checksums "$backup_dir"
    resume_writers

    ok "完整备份已生成: $backup_dir"
}

rotate_old_backups() {
    local keep="$DEPLOY_KEEP_BACKUPS"
    case "$keep" in
        ''|*[!0-9]*) keep=5 ;;
    esac
    if [ "$keep" -le 0 ] || [ ! -d "$BACKUP_ROOT" ]; then
        return
    fi

    local dirs=()
    local dir
    while IFS= read -r dir; do
        [ -n "$dir" ] && dirs+=("$dir")
    done < <(find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -name '20*Z' | LC_ALL=C sort -r)

    if [ "${#dirs[@]}" -le "$keep" ]; then
        return
    fi

    local idx deleted=0
    for ((idx = keep; idx < ${#dirs[@]}; idx++)); do
        rm -rf "${dirs[$idx]}"
        deleted=$((deleted + 1))
    done
    if [ "$deleted" -gt 0 ]; then
        info "已自动清理 ${deleted} 份早期备份（保留最近 ${keep} 份）"
    fi
}

audit_migrations() {
    local findings
    [ -d prisma/migrations ] || error "PPT 数据库迁移目录不存在"
    findings="$(grep -ERin --include='migration.sql' \
        '(^|[[:space:];])(DROP|TRUNCATE)([[:space:]]|$)|DELETE[[:space:]]+FROM' \
        prisma/migrations || true)"
    if [ -n "$findings" ]; then
        echo "$findings"
        error "检测到破坏性数据库语句，自动部署已停止；请人工审核并制定数据迁移方案"
    fi
    ok "迁移安全检查通过（未发现 DROP、TRUNCATE、DELETE FROM）"
}

migrate_databases() {
    audit_migrations

    info "执行 SmartDiagram 主数据库增量初始化..."
    compose run --rm --no-deps api-diagram python scripts/migrate_database.py

    info "执行 PPT Agent 事务型增量迁移..."
    compose run --rm --no-deps ppt-node-api ./node_modules/.bin/tsx prisma/apply-migrations.ts

    ok "数据库迁移完成，既有表和用户数据均保留"
}

wait_for_url() {
    local name="$1"
    local url="$2"
    local attempt
    for attempt in $(seq 1 60); do
        if curl -fsS --max-time 5 "$url" >/dev/null 2>&1; then
            ok "$name 健康检查通过"
            return
        fi
        sleep 2
    done
    error "$name 健康检查失败: $url"
}

verify_worker_deployment() {
    if [ "$WITH_WORKER" != true ]; then
        return
    fi
    local api_diagram_port
    api_diagram_port="$(compose port api-diagram 8000 | tail -n 1 | awk -F: '{print $NF}')"
    test -n "$api_diagram_port"
    info "验证 worker 与 Redis 队列..."
    SMARTDIAGRAM_API_PORT="$api_diagram_port" bash "$ROOT_DIR/scripts/verify-worker-deployment.sh"
}

verify_deployment() {
    local gateway_port api_diagram_port
    gateway_port="$(compose port gateway 80 | tail -n 1 | awk -F: '{print $NF}')"
    api_diagram_port="$(compose port api-diagram 8000 | tail -n 1 | awk -F: '{print $NF}')"
    test -n "$gateway_port"
    test -n "$api_diagram_port"

    wait_for_url "SmartDiagram API" "http://127.0.0.1:${api_diagram_port}/api/health"
    wait_for_url "统一网关" "http://127.0.0.1:${gateway_port}/nginx-health"
    wait_for_url "统一前端" "http://127.0.0.1:${gateway_port}/"
    wait_for_url "PPT Agent API" "http://127.0.0.1:${gateway_port}/ppt-api/api/health"
    wait_for_url "Video Studio API" "http://127.0.0.1:${gateway_port}/video-api/api/health"
    verify_worker_deployment
}

normalize_service_name() {
    local raw="$1"
    local trimmed
    trimmed="$(printf '%s' "$raw" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
    case "$trimmed" in
        worker) echo "api-diagram" ;;
        api-diagram|web|ppt-node-api|ppt-python-api|api-video|gateway) echo "$trimmed" ;;
        *) return 1 ;;
    esac
}

append_target_build_service() {
    local target="$1"
    local existing
    if [ "${#TARGET_BUILD_SERVICES[@]}" -gt 0 ]; then
        for existing in "${TARGET_BUILD_SERVICES[@]}"; do
            if [ "$existing" = "$target" ]; then
                return
            fi
        done
    fi
    TARGET_BUILD_SERVICES+=("$target")
}

finalize_target_build_services() {
    local ordered=()
    local svc candidate
    for candidate in "${ALL_BUILD_SERVICES[@]}"; do
        if [ "${#TARGET_BUILD_SERVICES[@]}" -gt 0 ]; then
            for svc in "${TARGET_BUILD_SERVICES[@]}"; do
                if [ "$svc" = "$candidate" ]; then
                    ordered+=("$candidate")
                    break
                fi
            done
        fi
    done
    if [ "${#ordered[@]}" -gt 0 ]; then
        TARGET_BUILD_SERVICES=("${ordered[@]}")
    else
        TARGET_BUILD_SERVICES=()
    fi
}

service_image_name() {
    local svc="$1"
    if [ "$svc" = "api-diagram" ] || [ "$svc" = "worker" ]; then
        echo "smartdiagram-api-diagram:latest"
        return
    fi
    local proj="${COMPOSE_PROJECT_NAME:-$(dotenv_value COMPOSE_PROJECT_NAME)}"
    if [ -z "$proj" ]; then
        proj="$(basename "$ROOT_DIR" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9_-]//g')"
    fi
    echo "${proj}-${svc}:latest"
}

service_image_exists() {
    local img
    img="$(service_image_name "$1")"
    docker image inspect "$img" >/dev/null 2>&1
}

needs_uv_build_images() {
    local svc
    if [ "${#TARGET_BUILD_SERVICES[@]}" -eq 0 ]; then
        return 1
    fi
    for svc in "${TARGET_BUILD_SERVICES[@]}"; do
        case "$svc" in
            api-diagram|ppt-node-api|ppt-python-api|api-video)
                return 0
                ;;
        esac
    done
    return 1
}

apply_changed_path_rules() {
    local path
    while IFS= read -r path; do
        [ -z "$path" ] && continue
        case "$path" in
            apps/api-diagram/*)
                append_target_build_service api-diagram
                case "$path" in
                    apps/api-diagram/scripts/*|apps/api-diagram/app/models/*|apps/api-diagram/app/db/*|apps/api-diagram/alembic/*|apps/api-diagram/pyproject.toml)
                        NEED_DB_MIGRATION=true
                        ;;
                esac
                ;;
            apps/web/*)
                append_target_build_service web
                ;;
            packages/slide-ir/*|packages/shared/*|packages/ppt-renderer/*)
                append_target_build_service web
                append_target_build_service ppt-node-api
                ;;
            packages/*|apps/service-ppt-renderer/*)
                append_target_build_service ppt-node-api
                ;;
            apps/api-ppt/*)
                append_target_build_service ppt-python-api
                ;;
            prisma/*)
                append_target_build_service ppt-node-api
                NEED_DB_MIGRATION=true
                ;;
            package.json|pnpm-lock.yaml|pnpm-workspace.yaml|tsconfig.base.json)
                append_target_build_service web
                append_target_build_service ppt-node-api
                ;;
            Dockerfile)
                append_target_build_service ppt-node-api
                append_target_build_service ppt-python-api
                ;;
            .dockerignore)
                append_target_build_service web
                append_target_build_service ppt-node-api
                append_target_build_service ppt-python-api
                ;;
            apps/api-video/*)
                append_target_build_service api-video
                ;;
            gateway/*)
                append_target_build_service gateway
                ;;
        esac
    done
}

resolve_deploy_prev_rev() {
    local candidate="${SMARTDIAGRAM_PREV_REV:-}"
    if [ -z "$candidate" ] && [ -f "$DEPLOY_LAST_REV_FILE" ]; then
        candidate="$(tr -d '[:space:]' < "$DEPLOY_LAST_REV_FILE")"
    fi
    if [ -n "$candidate" ] && [ -d "$ROOT_DIR/.git" ] && \
        git cat-file -e "${candidate}^{commit}" 2>/dev/null; then
        echo "$candidate"
    fi
}

detect_target_build_services() {
    TARGET_BUILD_SERVICES=()
    NEED_DB_MIGRATION=false

    local prev_rev="" changed_files="" head_rev=""
    if [ -d "$ROOT_DIR/.git" ]; then
        head_rev="$(git rev-parse HEAD)"
        prev_rev="$(resolve_deploy_prev_rev || true)"
        if [ -n "$prev_rev" ]; then
            changed_files="$(git diff --name-only "$prev_rev" HEAD || true)"
        fi
    fi

    # 若指定了 --services，只精确构建用户选择的服务，但迁移开关仍受 git diff 保护
    if [ -n "$EXPLICIT_SERVICES" ]; then
        if [ -n "$prev_rev" ] && [ -n "$changed_files" ]; then
            apply_changed_path_rules <<< "$changed_files"
            TARGET_BUILD_SERVICES=()
        elif [ -z "$prev_rev" ]; then
            NEED_DB_MIGRATION=true
        fi

        if [ "$EXPLICIT_SERVICES" = "none" ]; then
            info "已按 --services none 跳过应用镜像构建"
            return
        fi

        local requested item svc
        IFS=',' read -r -a requested <<< "$EXPLICIT_SERVICES"
        for item in "${requested[@]}"; do
            [ -z "$(printf '%s' "$item" | tr -d '[:space:]')" ] && continue
            if ! svc="$(normalize_service_name "$item")"; then
                error "未知服务名: $item（可选: ${ALL_BUILD_SERVICES[*]} worker none）"
            fi
            append_target_build_service "$svc"
        done
        finalize_target_build_services
        info "按 --services 指定构建镜像: ${TARGET_BUILD_SERVICES[*]:-(无)}"
        return
    fi

    if [ "$FORCE_REBUILD" = true ] || [ "$DEPLOY_BUILD_ALL" = true ]; then
        TARGET_BUILD_SERVICES=("${ALL_BUILD_SERVICES[@]}")
        NEED_DB_MIGRATION=true
        info "全量构建全部应用服务: ${TARGET_BUILD_SERVICES[*]}"
        return
    fi

    if [ -z "$prev_rev" ]; then
        TARGET_BUILD_SERVICES=("${ALL_BUILD_SERVICES[@]}")
        NEED_DB_MIGRATION=true
        info "未找到历史部署基准（首次运行或非 Git 环境），执行全量构建与迁移校验"
        return
    fi

    if [ -n "$changed_files" ]; then
        apply_changed_path_rules <<< "$changed_files"
    fi

    local svc
    for svc in "${ALL_BUILD_SERVICES[@]}"; do
        if ! service_image_exists "$svc"; then
            warn "本地缺少镜像 $(service_image_name "$svc")，已自动加入构建: $svc"
            append_target_build_service "$svc"
        fi
    done
    finalize_target_build_services

    local short_prev short_head
    short_prev="$(git rev-parse --short "$prev_rev")"
    short_head="$(git rev-parse --short "$head_rev")"
    if [ "${#TARGET_BUILD_SERVICES[@]}" -eq 0 ]; then
        ok "增量检测 (${short_prev}..${short_head}): 无应用镜像需要重建"
    else
        info "增量检测 (${short_prev}..${short_head}): 待构建服务 -> ${TARGET_BUILD_SERVICES[*]}"
    fi
}

prefetch_runtime_images() {
    # 显式仅拉取非构建型基础设施镜像，避免 worker 复用 api-diagram 镜像时误向远端拉取。
    local infra_services=(db ppt-db-init ppt-storage-init redis drawio)
    if [ "$WITH_QDRANT" = true ]; then
        infra_services+=(qdrant)
    fi
    info "预拉取数据库、Redis、Drawio 等非构建镜像..."
    compose pull --policy missing "${infra_services[@]}"
}

build_application_images() {
    if [ "${#TARGET_BUILD_SERVICES[@]}" -eq 0 ]; then
        ok "跳过应用镜像构建（所有命中服务镜像均无需重建）"
        return
    fi

    local build_args=()
    local service

    if [ "$FORCE_REBUILD" = true ]; then
        build_args+=(--no-cache)
    fi

    if [ "${#TARGET_BUILD_SERVICES[@]}" -eq 1 ]; then
        info "构建单个镜像: ${TARGET_BUILD_SERVICES[0]}"
        compose build "${build_args[@]}" "${TARGET_BUILD_SERVICES[0]}"
        return
    fi

    if [ "$DEPLOY_BUILD_PARALLEL_LIMIT" -eq 1 ]; then
        info "按服务严格串行构建，降低峰值磁盘、内存和网络压力"
        for service in "${TARGET_BUILD_SERVICES[@]}"; do
            info "构建镜像: $service"
            compose build "${build_args[@]}" "$service"
        done
        return
    fi

    info "增量并发构建镜像（并发上限 ${DEPLOY_BUILD_PARALLEL_LIMIT}）: ${TARGET_BUILD_SERVICES[*]}"
    COMPOSE_PARALLEL_LIMIT="$DEPLOY_BUILD_PARALLEL_LIMIT" \
        compose build "${build_args[@]}" "${TARGET_BUILD_SERVICES[@]}"
}

# ── 部署 ──
deploy() {
    local deploy_started_at step_started_at
    local build_sec=0 backup_sec=0 migrate_sec=0 up_sec=0 verify_sec=0 total_sec=0
    deploy_started_at="$(date +%s)"

    check_docker
    prepare_profiles
    prune_unused_images_when_disk_is_high

    if [ "$UPDATE_CODE" = true ]; then
        pull_code
        # 新版本可能调整 Compose 或环境变量要求，拉取后重新验证。
        docker compose config --quiet
    fi

    check_env
    detect_cn
    configure_build_image_sources
    detect_target_build_services

    # 宝塔/宿主机负责配置 daemon；仅在需要拉取/构建时验证镜像链路。
    check_docker_mirror

    # 导出 CN_MIRROR 供 docker-compose.yml 的 build args 读取
    export CN_MIRROR

    require_deploy_disk_headroom
    prefetch_runtime_images
    # 运行镜像本身也会占用 Docker 数据盘；下载后再次确认构建余量。
    require_deploy_disk_headroom
    case "$DEPLOY_BUILD_PARALLEL_LIMIT" in
        ''|*[!0-9]*|0) error "DEPLOY_BUILD_PARALLEL_LIMIT 必须是正整数" ;;
    esac
    export COMPOSE_PARALLEL_LIMIT="$DEPLOY_BUILD_PARALLEL_LIMIT"

    # 构建属于只读发布预检。先完成增量镜像构建，避免编译失败时反复生成完整备份。
    step_started_at="$(date +%s)"
    build_application_images
    build_sec=$(( $(date +%s) - step_started_at ))

    # 备份决策：--skip-backup 显式跳过；零代码且零迁移变更时免除冗余备份；其余均自动备份并轮转保留最近 N 份。
    step_started_at="$(date +%s)"
    if [ "$SKIP_BACKUP" = true ]; then
        warn "已按 --skip-backup 跳过部署前数据备份"
    elif [ "$NEED_DB_MIGRATION" != true ] && [ "${#TARGET_BUILD_SERVICES[@]}" -eq 0 ]; then
        info "未检测到镜像或数据库变更，跳过冗余全量备份"
    else
        backup_data
        rotate_old_backups
    fi
    backup_sec=$(( $(date +%s) - step_started_at ))

    # 只有存在数据库或迁移脚本变更时才停写并执行迁移。
    step_started_at="$(date +%s)"
    if [ "$NEED_DB_MIGRATION" = true ]; then
        if [ "$SKIP_BACKUP" = true ]; then
            prepare_databases
        fi
        # 构建期间保持服务在线；迁移与容器切换期间短暂停写。
        pause_writers
        migrate_databases
        # Compose 无法直接重建 paused 容器；迁移完成后先恢复，再执行容器切换。
        resume_writers
        ensure_no_paused_services
    else
        info "未检测到数据库或迁移脚本变更，跳过 pause_writers 与增量迁移"
    fi
    migrate_sec=$(( $(date +%s) - step_started_at ))

    step_started_at="$(date +%s)"
    info "更新并启动所有服务（保留现有命名卷）..."
    compose up -d --remove-orphans

    # 仅在有业务镜像重建后刷新 gateway 上游 DNS 缓存，无构建不变更容器时避免多余中断。
    if [ "${#TARGET_BUILD_SERVICES[@]}" -gt 0 ]; then
        compose up -d --no-deps --force-recreate gateway
    fi
    up_sec=$(( $(date +%s) - step_started_at ))

    step_started_at="$(date +%s)"
    verify_deployment
    verify_sec=$(( $(date +%s) - step_started_at ))

    if [ -d "$ROOT_DIR/.git" ]; then
        git rev-parse HEAD > "$DEPLOY_LAST_REV_FILE"
    fi

    # 构建可能再次推高磁盘使用率；收尾时仍只清理当前 Compose 项目。
    prune_unused_images_when_disk_is_high
    total_sec=$(( $(date +%s) - deploy_started_at ))

    echo ""
    ok "部署完成（总计 ${total_sec}s：构建 ${build_sec}s · 备份 ${backup_sec}s · 迁移 ${migrate_sec}s · 启停 ${up_sec}s · 验证 ${verify_sec}s）"
    echo ""
    echo -e "${CYAN}服务地址:${NC}"
    echo -e "  🌐 统一入口: http://$(hostname -I 2>/dev/null | awk '{print $1}' || echo 'localhost'):${GATEWAY_PORT:-9237}"
    echo -e "  ⚙️  后端 API: http://localhost:9236/api/health"
    echo -e "  🐘 数据库:   postgresql://localhost:5432"
    echo -e "  📊 Draw.io:  http://localhost:9022"
    if [ "$WITH_QDRANT" = true ]; then
        echo -e "  🔍 Qdrant:   http://localhost:6333"
    fi
    if [ "$WITH_WORKER" = true ]; then
        echo -e "  🧵 Worker:   docker compose --profile worker ps worker"
        echo -e "  📮 Redis:    redis://localhost:${REDIS_PORT:-16379}/0"
    fi
    echo ""
    echo -e "${CYAN}常用命令:${NC}"
    echo "  ./deploy.sh --update --with-worker                 按 git diff 增量构建并更新（推荐）"
    echo "  ./deploy.sh --update --with-worker --services web  仅构建并更新指定服务"
    echo "  ./deploy.sh --update --with-worker --all           强制构建全部应用服务"
    echo "  ./deploy.sh --backup                               仅备份数据库和用户文件"
    echo "  ./deploy.sh --logs                                 查看实时日志"
    echo "  ./deploy.sh --status                               查看服务状态"
    echo "  ./deploy.sh --down                                 停止所有服务"
    echo "  ./deploy.sh --rebuild                              强制无缓存重建并部署"
    echo "  ./deploy.sh --clean                                清理超过 7 天的构建缓存与悬空镜像"
    echo ""
    if [ -n "$LAST_BACKUP_DIR" ]; then
        echo -e "${CYAN}本次备份:${NC} $LAST_BACKUP_DIR"
    fi
}

# ── 停止 ──
stop_all() {
    info "停止所有服务..."
    prepare_profiles
    compose down
    ok "所有服务已停止；命名卷未删除，用户数据仍然保留"
}

# ── 日志 ──
show_logs() {
    prepare_profiles
    compose logs -f --tail=100
}

# ── 状态 ──
show_status() {
    echo -e "${CYAN}╔══════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║    SmartDiagram 服务状态             ║${NC}"
    echo -e "${CYAN}╚══════════════════════════════════════╝${NC}"
    echo ""
    prepare_profiles
    compose ps
    if docker compose --profile worker ps -q worker 2>/dev/null | grep -q .; then
        echo ""
        info "Worker / Redis 快速检查:"
        bash "$ROOT_DIR/scripts/verify-worker-deployment.sh" || true
    fi
}

backup_only() {
    check_docker
    prepare_profiles
    backup_data
    ok "备份完成；没有构建镜像、迁移数据库或重启业务服务"
}

check_mirror_only() {
    check_docker
    detect_cn
    configure_build_image_sources
    check_docker_mirror
}

# ── 深度清理 ──
deep_clean() {
    echo -e "${CYAN}╔══════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║    Docker 磁盘空间清理               ║${NC}"
    echo -e "${CYAN}╚══════════════════════════════════════╝${NC}"
    echo ""

    info "清理前磁盘使用:"
    docker system df
    echo ""

    info "清理悬空镜像 (dangling images)..."
    docker image prune -f

    info "清理超过 7 天（168 小时）的冷构建缓存（保留近期热缓存）..."
    docker builder prune -f --filter "until=168h"

    info "清理已停止的容器..."
    docker container prune -f

    echo ""
    ok "清理完成！"
    info "清理后磁盘使用:"
    docker system df
    echo ""
    echo -e "${YELLOW}提示: 如需更激进清理（删除所有未使用镜像），运行:${NC}"
    echo "  docker system prune -a -f"
}

# ── 参数解析 ──
WITH_WORKER=false
WITH_QDRANT=false
FORCE_REBUILD=false
UPDATE_CODE=false
DEPLOY_BUILD_ALL=false
SKIP_BACKUP=false
EXPLICIT_SERVICES=""
ACTION="deploy"

if [ "${SMARTDIAGRAM_DEPLOY_SOURCE_ONLY:-0}" = "1" ]; then
    return 0 2>/dev/null || exit 0
fi

print_usage() {
    echo "用法: ./deploy.sh [选项]"
    echo ""
    echo "选项:"
    echo "  --update           拉取最新代码，按 git diff 增量构建并更新服务（推荐）"
    echo "  --backup           仅备份数据库和用户文件，不更新服务"
    echo "  --pull             仅拉取最新代码，不部署"
    echo "  --check-mirror     检查宝塔/Docker 镜像加速是否能够真实拉取"
    echo "  --services <list>  仅构建指定服务（逗号分隔，如 web,api-video 或 none）"
    echo "  --all              强制构建全部应用服务（使用 BuildKit 缓存）"
    echo "  --rebuild          强制无缓存重建全部应用镜像"
    echo "  --skip-backup      跳过本次部署前全量数据备份（仅推荐前端/视频高频微调）"
    echo "  --with-worker      同时启动异步 worker（复用 smartdiagram-api-diagram 镜像）"
    echo "  --with-qdrant      同时启动 Qdrant"
    echo "  --cn               强制启用中国大陆加速"
    echo "  --no-cn            强制禁用中国大陆加速"
    echo "  --down             停止所有服务"
    echo "  --logs             查看实时日志"
    echo "  --status           查看服务状态"
    echo "  --clean            深度清理 Docker 磁盘空间（保留 7 天内构建缓存）"
    echo ""
    echo "环境变量:"
    echo "  DEPLOY_BUILD_PARALLEL_LIMIT=2   构建并发上限（默认 2，设 1 为严格串行）"
    echo "  DEPLOY_KEEP_BACKUPS=5           自动保留最近 N 份部署备份（默认 5，0 不清理）"
    echo ""
    echo "数据安全保证:"
    echo "  - 发生镜像或迁移更新前默认自动备份（--skip-backup 显式除外）"
    echo "  - 迁移发现 DROP/TRUNCATE/DELETE FROM 时立即中止"
    echo "  - 所有 down/clean 操作都不会删除 Docker 命名卷"
}

while [ $# -gt 0 ]; do
    case "$1" in
        --pull)
            pull_code
            exit 0
            ;;
        --update)
            UPDATE_CODE=true
            shift
            ;;
        --backup)
            ACTION="backup"
            shift
            ;;
        --check-mirror)
            ACTION="check_mirror"
            shift
            ;;
        --services)
            if [ $# -lt 2 ] || [ -z "${2:-}" ]; then
                error "--services 需要指定服务列表（例如 --services web,api-video）"
            fi
            EXPLICIT_SERVICES="$2"
            shift 2
            ;;
        --services=*)
            EXPLICIT_SERVICES="${1#*=}"
            if [ -z "$EXPLICIT_SERVICES" ]; then
                error "--services= 不能为空（例如 --services=web,api-video）"
            fi
            shift
            ;;
        --all)
            DEPLOY_BUILD_ALL=true
            shift
            ;;
        --skip-backup)
            SKIP_BACKUP=true
            shift
            ;;
        --rebuild)
            FORCE_REBUILD=true
            shift
            ;;
        --with-worker)
            WITH_WORKER=true
            shift
            ;;
        --with-qdrant)
            WITH_QDRANT=true
            shift
            ;;
        --cn)
            CN_MIRROR="true"
            shift
            ;;
        --no-cn)
            CN_MIRROR="false"
            shift
            ;;
        --down)
            ACTION="stop"
            shift
            ;;
        --logs)
            ACTION="logs"
            shift
            ;;
        --status)
            ACTION="status"
            shift
            ;;
        --clean)
            ACTION="clean"
            shift
            ;;
        --help|-h)
            print_usage
            exit 0
            ;;
        *)
            error "未知参数: $1"
            ;;
    esac
done

if [ "${SMARTDIAGRAM_HOST_DB:-0}" != "1" ] && \
   [ -n "${HOST_POSTGRES_UID:-$(dotenv_value HOST_POSTGRES_UID)}" ]; then
    error "检测到宿主机 PostgreSQL 配置，请使用 ./host-db.sh deploy [选项]"
fi

# Compose 会在执行任何子命令前校验必填变量，因此密钥必须
# 在 check_docker 和主动作分发之前就完成初始化。
case "$ACTION" in
    deploy|stop|logs|status|backup|check_mirror)
        ensure_deploy_environment
        ;;
esac

case $ACTION in
    deploy)  deploy     ;;
    stop)    stop_all   ;;
    logs)    show_logs  ;;
    status)  show_status ;;
    backup)  backup_only ;;
    check_mirror) check_mirror_only ;;
    clean)   deep_clean ;;
esac
