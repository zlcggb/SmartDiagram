import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteAdminPlatformCookies,
  fetchAdminPlatformCookies,
  uploadAdminPlatformCookies,
  verifyAdminPlatformCookies,
} from '../lib/api';
import {
  COOKIE_EFFECTIVE_SOURCE_LABELS,
  COOKIE_EXPORT_EXTENSIONS,
  COOKIE_MAINTENANCE_HINT,
  COOKIE_PLATFORM_MATRIX,
  COOKIE_POLICY_LABELS,
  COOKIE_UPLOAD_LAYERS,
} from '../lib/cookieGuideMatrix';
import type { AdminCookieManagementStatus, AdminCookieVerifyResult } from '../lib/types';
import { useVideoDialog } from './VideoDialog';

const MAX_COOKIE_BYTES = 512 * 1024;

function formatUtcDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return iso.slice(0, 19).replace('T', ' ');
    }
    return d.toLocaleString('zh-CN', { hour12: false });
  } catch {
    return iso.slice(0, 19).replace('T', ' ');
  }
}

function formatBytes(n?: number | null): string {
  if (n == null) return '';
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(1)} KB`;
}

export const AdminCookieManagement: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [data, setData] = useState<AdminCookieManagementStatus | null>(null);
  const [verifyResult, setVerifyResult] = useState<AdminCookieVerifyResult | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const verifyRequestIdRef = useRef(0);
  const { confirm: confirmDialog, notify, dialogElement } = useVideoDialog();

  const clearVerifyResult = useCallback(() => {
    verifyRequestIdRef.current += 1;
    setVerifyResult(null);
    setVerifying(false);
  }, []);

  const showBanner = useCallback(
    (text: string, type: 'success' | 'error') => {
      setStatusBanner({ text, type });
      notify(text, type);
    },
    [notify],
  );

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminPlatformCookies();
      setData(res);
    } catch (err: unknown) {
      setData(null);
      const msg = err instanceof Error ? err.message : '加载全站 Cookie 状态失败';
      setStatusBanner({ text: msg, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAdminPlatformCookies()
      .then((res) => {
        if (!cancelled) {
          setData(res);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setData(null);
          const msg = err instanceof Error ? err.message : '加载全站 Cookie 状态失败';
          setStatusBanner({ text: msg, type: 'error' });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUploadFile = async (file?: File) => {
    if (!file || uploading) return;
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.txt') && file.type && !file.type.startsWith('text/')) {
      showBanner('请上传 Netscape 格式的 .txt Cookie 文件', 'error');
      return;
    }
    if (file.size === 0) {
      showBanner('所选文件为空，请重新导出后再试', 'error');
      return;
    }
    if (file.size > MAX_COOKIE_BYTES) {
      showBanner('cookies 文件过大，单文件上限为 512 KB', 'error');
      return;
    }

    setUploading(true);
    try {
      const updated = await uploadAdminPlatformCookies(file);
      setData(updated);
      clearVerifyResult();
      showBanner('全站 Cookie 已更新。单文件可同时包含 B 站、小红书等多个站点。', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '上传失败，请检查是否为 Netscape 格式';
      showBanner(msg, 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDelete = async () => {
    const ok = await confirmDialog({
      title: '删除全站 Cookie',
      message:
        '确认删除全站 Cookie 配置吗？删除后未上传个人 Cookie 的成员将回退到匿名指纹（云服务器环境下更易触发 B 站 412 / 小红书 461）。',
      confirmText: '确认删除',
      danger: true,
    });
    if (!ok) return;

    setUploading(true);
    try {
      const updated = await deleteAdminPlatformCookies();
      setData(updated);
      clearVerifyResult();
      showBanner('已删除全站 Cookie 配置', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '删除失败';
      showBanner(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleVerify = async () => {
    if (verifying || uploading) return;
    const reqId = ++verifyRequestIdRef.current;
    setVerifying(true);
    try {
      const res = await verifyAdminPlatformCookies();
      if (verifyRequestIdRef.current !== reqId) return;
      setVerifyResult(res);
      if (res.bilibili.logged_in && res.xiaohongshu.ok) {
        showBanner('探活完成：B 站登录态与小红书 web_session 均实测有效', 'success');
      } else {
        setStatusBanner(null);
        notify('已完成 Cookie 实测探活，请查看下方各平台实测状态与提示', 'info');
      }
    } catch (err: unknown) {
      if (verifyRequestIdRef.current !== reqId) return;
      const msg = err instanceof Error ? err.message : 'Cookie 有效性检测失败';
      showBanner(msg, 'error');
    } finally {
      if (verifyRequestIdRef.current === reqId) {
        setVerifying(false);
      }
    }
  };

  const platforms = data?.platforms;
  const anon = data?.anonymous_pool;
  const bili = data?.runtime?.bilibili;
  const xhs = data?.runtime?.xiaohongshu;

  const biliFileOk = Boolean(platforms?.has_bilibili);
  const biliAnonOk = Boolean(bili?.anonymous_has_buvid);
  const xhsDomainOk = Boolean(platforms?.has_xiaohongshu);
  const xhsAdminSessionOk = Boolean(platforms?.has_xhs_web_session);
  const xhsEffectiveSessionOk = Boolean(xhsAdminSessionOk || xhs?.effective_has_web_session);

  const effectiveSourceText =
    COOKIE_EFFECTIVE_SOURCE_LABELS[data?.effective_source || ''] ||
    data?.effective_source ||
    '—';

  return (
    <div className="mt-6 w-full max-w-5xl space-y-5">
      {/* 头部说明与刷新 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">全站 Cookie 管理</h2>
          <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-500">
            上传一次 Netscape{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-slate-700">
              cookies.txt
            </code>
            ，全员共用（与访问者本地浏览器无关）；成员也可在右上角头像「解析 Cookie（个人）」上传个人覆盖。同一文件可合并 B 站与小红书域名。
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading || uploading || verifying}
            onClick={() => void handleVerify()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-[13px] font-semibold text-white shadow-2xs transition hover:bg-blue-700 disabled:opacity-50"
          >
            {verifying && (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            )}
            <span>{verifying ? '检测中…' : '检测 Cookie 有效性'}</span>
          </button>
          <button
            type="button"
            disabled={loading || verifying}
            onClick={() => void loadStatus()}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
          >
            <span>{loading ? '刷新中…' : '刷新状态'}</span>
          </button>
        </div>
      </div>

      {/* 周期维护提示 */}
      <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-[12.5px] leading-relaxed text-amber-900">
        {COOKIE_MAINTENANCE_HINT}
      </div>

      {/* 操作结果横幅 */}
      {statusBanner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-[13px] ${
            statusBanner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="shrink-0 text-xs opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* 三列总览卡片 */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            全站文件
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                data?.admin_configured ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            />
            <span className="text-[15px] font-bold text-slate-900">
              {data?.admin_configured ? '已配置' : '尚未配置'}
            </span>
          </div>
          <p className="mt-1.5 text-[12px] text-slate-500">
            {data?.admin?.updated_at
              ? `${formatUtcDate(data.admin.updated_at)}${
                  data.admin.size_bytes != null ? ` · ${formatBytes(data.admin.size_bytes)}` : ''
                }`
              : '暂未上传全站 cookies.txt'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            当前生效来源
          </p>
          <p className="mt-2 text-[15px] font-bold text-blue-600">{effectiveSourceText}</p>
          <p className="mt-1.5 text-[12px] text-slate-500">
            员工默认解析来源（不含已配置个人覆盖的账号）
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            匿名指纹池
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                anon?.configured ? 'bg-indigo-500' : 'bg-amber-400'
              }`}
            />
            <span className="text-[15px] font-bold text-slate-900">
              {anon?.configured ? '已自动维护' : '未生成'}
            </span>
          </div>
          <p className="mt-1.5 text-[12px] text-slate-500">
            {anon?.updated_at
              ? `刷新于 ${formatUtcDate(anon.updated_at)}`
              : '首次解析国内站点时将自动预热'}
          </p>
        </div>
      </div>

      {/* 实测探活结果卡片 */}
      {verifyResult && (
        <section
          aria-live="polite"
          aria-busy={verifying}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-bold text-slate-900">Cookie 实测探活结果</h3>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                实测来源：
                {COOKIE_EFFECTIVE_SOURCE_LABELS[verifyResult.effective_source] ||
                  verifyResult.effective_source ||
                  '—'}
              </span>
            </div>
            <p className="text-[12px] text-slate-500 tabular-nums">
              检测时间：{formatUtcDate(verifyResult.checked_at)}
            </p>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <article
              className={`rounded-xl border p-4 ${
                verifyResult.bilibili.logged_in
                  ? 'border-emerald-200/80 bg-emerald-50/40'
                  : verifyResult.bilibili.ok
                    ? 'border-amber-200/80 bg-amber-50/40'
                    : 'border-rose-200/80 bg-rose-50/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-[13.5px] font-bold text-slate-900">
                    哔哩哔哩 (Bilibili) 实测
                  </h4>
                  {verifyResult.bilibili.logged_in && verifyResult.bilibili.uname && (
                    <p className="mt-0.5 text-[12px] text-slate-600">
                      账号昵称：
                      <strong className="font-semibold text-slate-900">
                        {verifyResult.bilibili.uname}
                      </strong>
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      verifyResult.bilibili.logged_in
                        ? 'bg-emerald-100 text-emerald-800'
                        : verifyResult.bilibili.ok
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {verifyResult.bilibili.logged_in
                      ? '已登录'
                      : verifyResult.bilibili.ok
                        ? '未登录（匿名可用）'
                        : '未登录 / 校验未通过'}
                  </span>
                  {verifyResult.bilibili.logged_in && verifyResult.bilibili.is_vip && (
                    <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                      大会员
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-2.5 text-[12.5px] leading-relaxed text-slate-700">
                {verifyResult.bilibili.message ||
                  (verifyResult.bilibili.logged_in
                    ? 'B 站登录态实测有效。'
                    : '未检测到有效 B 站登录态，大会员或高画质视频可能受限。')}
              </p>
            </article>

            <article
              className={`rounded-xl border p-4 ${
                verifyResult.xiaohongshu.ok && verifyResult.xiaohongshu.logged_in
                  ? 'border-emerald-200/80 bg-emerald-50/40'
                  : verifyResult.xiaohongshu.ok
                    ? 'border-amber-200/80 bg-amber-50/40'
                    : 'border-rose-200/80 bg-rose-50/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-[13.5px] font-bold text-slate-900">
                    小红书 (Xiaohongshu) 实测
                  </h4>
                  {verifyResult.xiaohongshu.uname && (
                    <p className="mt-0.5 text-[12px] text-slate-600">
                      账号信息：
                      <strong className="font-semibold text-slate-900">
                        {verifyResult.xiaohongshu.uname}
                      </strong>
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    verifyResult.xiaohongshu.ok && verifyResult.xiaohongshu.logged_in
                      ? 'bg-emerald-100 text-emerald-800'
                      : verifyResult.xiaohongshu.ok
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {verifyResult.xiaohongshu.ok && verifyResult.xiaohongshu.logged_in
                    ? 'web_session 实测有效'
                    : verifyResult.xiaohongshu.ok
                      ? 'web_session 未登录'
                      : 'web_session 无效或失效'}
                </span>
              </div>
              <p className="mt-2.5 text-[12.5px] leading-relaxed text-slate-700">
                {verifyResult.xiaohongshu.message ||
                  (verifyResult.xiaohongshu.ok && verifyResult.xiaohongshu.logged_in
                    ? '小红书 web_session 实测有效。'
                    : '小红书 web_session 缺失或已失效，请重新登录后导出 cookies.txt。')}
              </p>
            </article>
          </div>
        </section>
      )}

      {/* 平台就绪状态卡片（B 站 / 小红书） */}
      <div className="grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900">哔哩哔哩 (Bilibili)</h3>
              <p className="mt-0.5 text-[12px] text-slate-500">
                云机房常见 HTTP 412，依赖 buvid 指纹或会话登录态
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                biliFileOk || biliAnonOk
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {biliFileOk ? '全站含 B 站' : biliAnonOk ? '匿名 buvid 就绪' : '待配置'}
            </span>
          </div>
          <ul className="mt-4 space-y-1.5 text-[12.5px] text-slate-600">
            <li className="flex items-center justify-between">
              <span>全站文件含 bilibili 域名</span>
              <strong className={biliFileOk ? 'text-emerald-700' : 'text-slate-800'}>
                {biliFileOk ? '已包含' : '未包含'}
              </strong>
            </li>
            <li className="flex items-center justify-between">
              <span>匿名指纹池 buvid</span>
              <strong className={biliAnonOk ? 'text-emerald-700' : 'text-slate-800'}>
                {biliAnonOk ? '有' : '无'}
              </strong>
            </li>
          </ul>
          {bili?.production_hint && (
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-[12px] leading-relaxed text-slate-600">
              {bili.production_hint}
            </p>
          )}
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900">小红书 (Xiaohongshu)</h3>
              <p className="mt-0.5 text-[12px] text-slate-500">
                风控 461 常见，登录导出须含{' '}
                <code className="rounded bg-slate-100 px-1 font-mono text-[11px] text-slate-700">
                  web_session
                </code>
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                xhsEffectiveSessionOk
                  ? 'bg-emerald-50 text-emerald-700'
                  : xhsDomainOk
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              {xhsEffectiveSessionOk
                ? 'web_session 就绪'
                : xhsDomainOk
                  ? '缺 web_session'
                  : '待配置'}
            </span>
          </div>
          <ul className="mt-4 space-y-1.5 text-[12.5px] text-slate-600">
            <li className="flex items-center justify-between">
              <span>全站含 xiaohongshu 域名</span>
              <strong className={xhsDomainOk ? 'text-emerald-700' : 'text-slate-800'}>
                {xhsDomainOk ? '已包含' : '未包含'}
              </strong>
            </li>
            <li className="flex items-center justify-between">
              <span>全站文件含 web_session</span>
              <strong className={xhsAdminSessionOk ? 'text-emerald-700' : 'text-amber-700'}>
                {xhsAdminSessionOk ? '有' : '无'}
              </strong>
            </li>
            <li className="flex items-center justify-between">
              <span>当前生效 web_session</span>
              <strong className={xhsEffectiveSessionOk ? 'text-emerald-700' : 'text-slate-800'}>
                {xhsEffectiveSessionOk ? '有' : '无'}
              </strong>
            </li>
          </ul>
          {xhs?.production_hint && (
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-[12px] leading-relaxed text-slate-600">
              {xhs.production_hint}
            </p>
          )}
        </article>
      </div>

      {/* 拖拽与点击上传区域 */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploading) setIsDragOver(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          const f = e.dataTransfer?.files?.[0];
          void handleUploadFile(f);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 transition ${
          isDragOver
            ? 'border-blue-500 bg-blue-50/50'
            : 'border-slate-200 bg-white hover:border-blue-400/60'
        } ${uploading ? 'opacity-70' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,text/plain"
          className="hidden"
          onChange={(e) => void handleUploadFile(e.target.files?.[0])}
        />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-slate-900">
              上传 / 替换全站 Netscape cookies.txt
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">
              在浏览器打开目标站点并登录（小红书须能正常浏览视频笔记），用扩展导出后点击选文件或直接拖入此处。文件上限{' '}
              <strong className="font-semibold text-slate-700">512 KB</strong>，单文件可合并 B 站与小红书。
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full bg-blue-600 px-5 py-2 text-[13px] font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
            >
              {uploading ? '处理中…' : '选择 .txt 文件'}
            </button>
            {data?.admin_configured && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => void handleDelete()}
                className="rounded-full border border-rose-200 bg-white px-4 py-2 text-[13px] font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
              >
                删除全站 Cookie
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 可折叠导出步骤与平台策略速查表 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-slate-50/70"
        >
          <div>
            <span className="text-[14px] font-bold text-slate-900">
              Cookie 导出步骤、扩展推荐与平台策略速查表
            </span>
            <p className="mt-0.5 text-[12px] text-slate-500">
              查看推荐扩展 Get cookies.txt LOCALLY、三层优先级及各平台 Cookie 要求
            </p>
          </div>
          <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-[12px] font-medium text-slate-600">
            {showGuide ? '收起 ▲' : '展开 ▼'}
          </span>
        </button>

        {showGuide && (
          <div className="space-y-5 border-t border-slate-100 px-5 pt-4 pb-5">
            {/* 推荐扩展与导出步骤 */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h4 className="text-[13px] font-bold text-slate-900">
                  1. 安装浏览器导出扩展（推荐 Get cookies.txt LOCALLY）
                </h4>
                <ul className="mt-2.5 space-y-1.5 text-[12.5px] text-slate-600">
                  {COOKIE_EXPORT_EXTENSIONS.map((ext) => (
                    <li key={ext.id} className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-700">{ext.browser}：</span>
                      <a
                        href={ext.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {ext.name}
                      </a>
                      <span className="text-[11.5px] text-slate-400">（官方商店）</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h4 className="text-[13px] font-bold text-slate-900">2. 导出与替换步骤</h4>
                <ol className="mt-2.5 list-decimal space-y-1.5 pl-4 text-[12.5px] leading-relaxed text-slate-600">
                  <li>
                    新标签页打开 <span className="font-medium text-slate-800">bilibili.com</span> 或{' '}
                    <span className="font-medium text-slate-800">xiaohongshu.com</span>{' '}
                    并确认已登录（小红书需浏览一条视频笔记）。
                  </li>
                  <li>
                    点击扩展图标，选择导出当前站点或全站 Netscape 格式{' '}
                    <code className="rounded bg-white px-1 font-mono text-[11px] text-slate-700">
                      cookies.txt
                    </code>
                    。
                  </li>
                  <li>在上方区域选择或拖入上传即可全员生效；勿使用高权限私人大会员作全站默认。</li>
                </ol>
              </div>
            </div>

            {/* 三层优先级 */}
            <div>
              <h4 className="text-[13px] font-bold text-slate-900">Cookie 生效层级与优先级</h4>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
                {COOKIE_UPLOAD_LAYERS.map((layer) => (
                  <div
                    key={layer.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
                  >
                    <div className="text-[12.5px] font-bold text-slate-900">{layer.title}</div>
                    <div className="mt-1 text-[11.5px] text-slate-500">适用：{layer.who}</div>
                    <div className="mt-0.5 text-[11.5px] text-slate-500">入口：{layer.where}</div>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-slate-600">{layer.when}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 平台策略速查表 */}
            <div>
              <h4 className="text-[13px] font-bold text-slate-900">平台 Cookie 策略速查表</h4>
              <div className="mt-2.5 overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full min-w-[600px] text-left text-[12.5px]">
                  <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">平台</th>
                      <th className="px-4 py-2.5">策略</th>
                      <th className="px-4 py-2.5">建议复核</th>
                      <th className="px-4 py-2.5">说明</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {COOKIE_PLATFORM_MATRIX.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{row.name}</td>
                        <td className="px-4 py-2.5">
                          <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                            {COOKIE_POLICY_LABELS[row.cookie]}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">
                          {row.maintDays || '—'}
                        </td>
                        <td className="px-4 py-2.5 text-[12px] leading-relaxed text-slate-600">
                          {row.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {loading && !data && (
        <p className="text-[13px] text-slate-500">正在加载 Cookie 状态…</p>
      )}

      {dialogElement}
    </div>
  );
};
