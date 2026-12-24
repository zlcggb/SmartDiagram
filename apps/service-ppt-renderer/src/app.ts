import cors from "@fastify/cors";
import staticPlugin from "@fastify/static";
import Fastify, { type FastifyRequest } from "fastify";
import { aiRuntimeStatus, configureResearchAdapter } from "./lib/ai.js";
import { getAiUsage } from "./lib/aiUsage.js";
import { ensureStorageDirs, exportsDir } from "./lib/paths.js";
import { checkDatabaseConnection } from "./lib/prisma.js";
import { fail, ok } from "./lib/response.js";
import { projectRoutes } from "./routes/projects.js";
import { progressRoutes } from "./routes/progress.js";
import { mediaRoutes } from "./routes/media.js";
import { materialRoutes } from "./routes/materials.js";
import { slideDesignVersionRoutes } from "./routes/slideDesignVersions.js";
import { installPptAuthorization, getPptPrincipal, type PptAuthorizationOptions } from "./lib/pptAuthorization.js";
import { installProtectedExports } from "./lib/exportAccess.js";
import { enterModelUsageContext } from "./lib/modelUsageContext.js";

const QUOTA_CHECK_PATTERNS = [
  /^\/api\/projects\/[^/]+\/(extract-facts|consultant-|generate-|brief\/|research|search|run-pipeline)/u,
  /^\/api\/media\/.*(write-narration|narrations\/write|tts-preview|synthesize|export-video)/u
];

type UsageIdentity =
  | { kind: "user"; userId: string; tenantId: string; authorization?: string; clientIp?: string }
  | { kind: "guest"; guestId: string; clientIp?: string };

function readHeader(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return typeof value === "string" ? value.trim() : "";
}

function resolveClientIp(request: FastifyRequest): string | undefined {
  const forwarded = readHeader(request.headers["x-forwarded-for"]);
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const ip = request.ip?.trim();
  return ip || undefined;
}

function resolveUsageIdentity(request: FastifyRequest): UsageIdentity | null {
  try {
    const principal = getPptPrincipal(request);
    const clientIp = resolveClientIp(request);
    if (principal.kind === "user") {
      const authorization = readHeader(request.headers.authorization) || undefined;
      return {
        kind: "user",
        userId: principal.userId,
        tenantId: principal.tenantId,
        authorization,
        clientIp
      };
    }
    if (principal.kind === "guest" && principal.guestId) {
      return {
        kind: "guest",
        guestId: principal.guestId,
        clientIp
      };
    }
    if (principal.kind === "internal") {
      const userId = readHeader(request.headers["x-user-id"]);
      const tenantId = readHeader(request.headers["x-tenant-id"]);
      if (userId && tenantId) {
        const authorization = readHeader(request.headers.authorization) || undefined;
        return {
          kind: "user",
          userId,
          tenantId,
          authorization,
          clientIp
        };
      }
      const guestId = readHeader(request.headers["x-guest-id"]);
      if (guestId) {
        return {
          kind: "guest",
          guestId,
          clientIp
        };
      }
    }
  } catch {
    // Public endpoints and unresolved principals do not have a usage identity.
  }
  return null;
}

export async function buildApp(authOptions: PptAuthorizationOptions = {}) {
  ensureStorageDirs();
  configureResearchAdapter();

  const app = Fastify({
    logger: true
  });

  await app.register(cors, {
    origin: true
  });

  installProtectedExports(app);

  await app.register(staticPlugin, {
    root: exportsDir,
    prefix: "/exports/",
    decorateReply: false
  });

  installPptAuthorization(app, authOptions);

  app.addHook("preHandler", async (request) => {
    const identity = resolveUsageIdentity(request);
    if (!identity) return;
    const params = request.params as { id?: unknown; slideId?: unknown } | undefined;
    const projectId = typeof params?.id === "string" ? params.id : undefined;
    const slideId = typeof params?.slideId === "string" ? params.slideId : undefined;
    if (identity.kind === "user") {
      enterModelUsageContext({
        authorization: identity.authorization,
        tenantId: identity.tenantId,
        userId: identity.userId,
        clientIp: identity.clientIp,
        projectId,
        slideId
      });
      return;
    }
    enterModelUsageContext({
      guestId: identity.guestId,
      clientIp: identity.clientIp,
      projectId,
      slideId
    });
  });

  app.addHook("preHandler", async (request, reply) => {
    if (request.method !== "POST") return;
    const path = request.url.split("?")[0] ?? "";
    if (!QUOTA_CHECK_PATTERNS.some((pattern) => pattern.test(path))) return;
    const internalSecret = process.env.PPT_INTERNAL_API_SECRET?.trim() ?? "";
    if (!internalSecret) return;
    const identity = resolveUsageIdentity(request);
    if (!identity) return;
    const baseUrl = (
      process.env.AUTH_SERVICE_URL ||
      process.env.MATERIAL_GATEWAY_URL ||
      "http://127.0.0.1:8000"
    ).trim().replace(/\/+$/u, "");
    const payload =
      identity.kind === "user"
        ? {
            kind: "user",
            user_id: identity.userId,
            tenant_id: identity.tenantId,
            client_ip: identity.clientIp,
            source: "ppt",
            estimated_tokens: 3_000
          }
        : {
            kind: "guest",
            guest_id: identity.guestId,
            client_ip: identity.clientIp,
            source: "ppt",
            estimated_tokens: 3_000
          };
    try {
      const res = await fetch(`${baseUrl}/api/billing/quota-check`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-PPT-Internal-Secret": internalSecret
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(1_500)
      });
      if (res.status === 429 || res.status === 402) {
        let message =
          res.status === 402
            ? "额度不足，请充值或升级套餐"
            : "请求过于频繁或已达配额上限，请稍后再试";
        try {
          const data = (await res.json()) as {
            detail?: unknown;
            message?: unknown;
            error?: unknown;
          };
          const remote =
            typeof data.message === "string" && data.message.trim()
              ? data.message.trim()
              : typeof data.detail === "string" && data.detail.trim()
                ? data.detail.trim()
                : typeof data.error === "string" && data.error.trim()
                  ? data.error.trim()
                  : "";
          if (remote) message = remote;
        } catch {
          // Keep fallback message when body is not JSON.
        }
        return reply.status(res.status).send(fail(message));
      }
    } catch (error) {
      request.log.warn({ err: error, path }, "Quota check failed; fail-open");
    }
  });

  app.get("/api/health", async (_request, reply) => {
    try {
      await checkDatabaseConnection();
      return reply.send({ status: "ok", database: "connected" });
    } catch (error) {
      app.log.error(error, "Database health check failed");
      return reply.status(503).send({
        status: "error",
        database: "disconnected",
        message: "数据库未初始化或无法连接，请运行 pnpm db:migrate 初始化数据库"
      });
    }
  });

  app.get("/api/ai/status", async (_request, reply) => {
    return reply.send({ status: "ok", ...aiRuntimeStatus() });
  });

  app.get("/api/ai/usage", async (_request, reply) => {
    return reply.send(ok(getAiUsage(), "AI 粗用量（本进程内存）"));
  });

  await app.register(projectRoutes);
  await app.register(slideDesignVersionRoutes);
  await app.register(materialRoutes);
  await app.register(progressRoutes);
  await app.register(mediaRoutes);

  app.setNotFoundHandler(async (_request, reply) => {
    return reply.status(404).send(fail("未找到请求的接口"));
  });

  app.setErrorHandler(async (error, _request, reply) => {
    app.log.error(error);
    const knownError = error as { statusCode?: number; message?: string };
    const statusCode = knownError.statusCode && knownError.statusCode >= 400 ? knownError.statusCode : 500;
    const message = statusCode >= 500 ? "服务端处理失败，请查看 API 日志" : knownError.message ?? "请求处理失败";
    return reply.status(statusCode).send(fail(message));
  });

  return app;
}
