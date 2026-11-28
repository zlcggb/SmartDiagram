import React, { useEffect, useRef, useState } from 'react';
import {
  deleteMyPlatformCookies,
  fetchMyPlatformCookies,
  uploadMyPlatformCookies,
} from '../lib/api';
import {
  COOKIE_EFFECTIVE_SOURCE_LABELS,
  COOKIE_EXPORT_EXTENSIONS,
} from '../lib/cookieGuideMatrix';
import type { UserCookieStatus } from '../lib/types';
import { useVideoDialog } from './VideoDialog';

interface UserCookieModalProps {
  open: boolean;
  onClose: () => void;
}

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

export const UserCookieModal: React.FC<UserCookieModalProps> = ({ open, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [status, setStatus] = useState<UserCookieStatus | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showExportHelp, setShowExportHelp] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { confirm: confirmDialog, notify, dialogElement } = useVideoDialog();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        setLoading(true);
        setErrorMsg('');
      }
    });
    fetchMyPlatformCookies()
      .then((res) => {
        if (!cancelled) {
          setStatus(res);
          setErrorMsg('');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setStatus(null);
          setErrorMsg(err instanceof Error ? err.message : '加载个人 Cookie 状态失败');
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
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !mutating) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, mutating, onClose]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = '';
    if (!file || mutating) return;

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.txt') && file.type && !file.type.startsWith('text/')) {
      setErrorMsg('请上传 Netscape 格式的 .txt Cookie 文件');
      return;
    }
    if (file.size === 0) {
      setErrorMsg('所选文件为空，请重新导出后再试');
      return;
    }
    if (file.size > MAX_COOKIE_BYTES) {
      setErrorMsg('cookies 文件过大，单文件上限为 512 KB');
      return;
    }

    setMutating(true);
    setErrorMsg('');
    try {
      const updated = await uploadMyPlatformCookies(file);
      setStatus(updated);
      notify('已保存个人 Cookie（优先于全站配置，仅本人解析使用）', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '上传失败，请检查文件格式';
      setErrorMsg(msg);
      notify(msg, 'error');
    } finally {
      setMutating(false);
    }
  };

  const handleDelete = async () => {
    const ok = await confirmDialog({
      title: '删除个人 Cookie',
      message: '确认删除您上传的个人解析 Cookie 吗？删除后将自动回退使用全站 Cookie 或匿名指纹。',
      confirmText: '确认删除',
      danger: true,
    });
    if (!ok) return;

    setMutating(true);
    setErrorMsg('');
    try {
      const updated = await deleteMyPlatformCookies();
      setStatus(updated);
      notify('已删除您的个人 Cookie', 'info');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '删除失败';
      setErrorMsg(msg);
      notify(msg, 'error');
    } finally {
      setMutating(false);
    }
  };

  if (!open) {
    return <>{dialogElement}</>;
  }

  const effectiveSourceLabel =
    COOKIE_EFFECTIVE_SOURCE_LABELS[status?.effective_source || ''] ||
    status?.effective_source ||
    '—';

  return (
    <>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
        onClick={() => {
          if (!mutating) onClose();
        }}
      >
        <div
          className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 弹窗标题 */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[16px] font-bold tracking-tight text-slate-900">
                解析 Cookie（个人）
              </h3>
              <p className="mt-1 text-[12px] text-slate-500">
                生效优先级：<strong className="font-semibold text-slate-700">个人覆盖</strong> &gt; 全站 Cookie &gt; 匿名指纹
              </p>
            </div>
            <button
              type="button"
              disabled={mutating}
              onClick={onClose}
              aria-label="关闭弹窗"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
            >
              ✕
            </button>
          </div>

          {/* 当前状态卡片 */}
          <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
            {loading ? (
              <p className="text-[12.5px] text-slate-500">正在读取当前 Cookie 状态…</p>
            ) : status ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-slate-500">当前生效来源</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      status.effective_source === 'user'
                        ? 'bg-emerald-50 text-emerald-700'
                        : status.effective_source === 'admin'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-slate-200/70 text-slate-700'
                    }`}
                  >
                    {effectiveSourceLabel}
                  </span>
                </div>

                {status.hint && (
                  <p className="text-[12.5px] leading-relaxed text-slate-700">{status.hint}</p>
                )}

                {status.user_configured && status.user && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200/70 pt-2 text-[11.5px] text-slate-500">
                    <span>
                      更新时间：
                      <strong className="font-medium text-slate-700">
                        {formatUtcDate(status.user.updated_at)}
                      </strong>
                    </span>
                    {status.user.size_bytes != null && (
                      <span>
                        文件大小：
                        <strong className="font-medium text-slate-700">
                          {formatBytes(status.user.size_bytes)}
                        </strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[12.5px] text-slate-500">暂无状态信息</p>
            )}
          </div>

          {/* 错误提示 */}
          {errorMsg && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-[12.5px] text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* 隐私与多域名提示 */}
          <div className="mt-4 rounded-xl border border-blue-200/70 bg-blue-50/50 px-3.5 py-2.5 text-[12px] leading-relaxed text-slate-600">
            <p>
              <strong className="font-semibold text-slate-800">隐私与使用说明：</strong>
              您上传的 Netscape{' '}
              <code className="rounded bg-white px-1 font-mono text-[11px] text-slate-700">
                cookies.txt
              </code>{' '}
              仅用于<strong className="font-semibold text-slate-800">您本人</strong>
              的外链视频解析，不会共享给其他成员。单文件可同时包含 B 站（bilibili.com）与小红书（xiaohongshu.com）域名，上限 512 KB。
            </p>
          </div>

          {/* 简洁导出指南（可折叠） */}
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowExportHelp((v) => !v)}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-600 hover:underline"
            >
              <span>{showExportHelp ? '▾ 收起导出说明' : '▸ 如何导出 Netscape cookies.txt？'}</span>
            </button>

            {showExportHelp && (
              <div className="mt-2 space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-[12px] text-slate-600">
                <ol className="list-decimal space-y-1 pl-4 leading-relaxed">
                  <li>在浏览器打开对应平台并登录（小红书须浏览过视频笔记以产生 web_session）。</li>
                  <li>点击扩展图标，导出 Netscape 格式 cookies.txt 并保存至本机。</li>
                  <li>点击下方「选择并上传 cookies.txt」上传即可立即生效。</li>
                </ol>
                <div className="border-t border-slate-200/70 pt-2">
                  <p className="mb-1 text-[11.5px] font-semibold text-slate-700">
                    推荐导出扩展（官方商店）：
                  </p>
                  <ul className="space-y-1">
                    {COOKIE_EXPORT_EXTENSIONS.map((ext) => (
                      <li key={ext.id}>
                        <span className="text-slate-500">{ext.browser}：</span>
                        <a
                          href={ext.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-blue-600 hover:underline"
                        >
                          {ext.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,text/plain"
            className="hidden"
            onChange={(e) => void handleFileChange(e)}
          />

          {/* 底部按钮区 */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            {status?.user_configured ? (
              <button
                type="button"
                disabled={mutating || loading}
                onClick={() => void handleDelete()}
                className="text-[12.5px] font-medium text-rose-600 transition hover:underline disabled:opacity-40"
              >
                删除我的个人 Cookie
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={mutating}
                onClick={onClose}
                className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[12.5px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
              >
                关闭
              </button>
              <button
                type="button"
                disabled={mutating || loading}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-full bg-[#0071e3] px-4 py-1.5 text-[12.5px] font-semibold text-white shadow-sm transition hover:bg-[#0077ed] disabled:opacity-50"
              >
                {mutating
                  ? '上传中…'
                  : status?.user_configured
                    ? '替换个人 Cookie'
                    : '上传 .txt Cookie'}
              </button>
            </div>
          </div>
        </div>
      </div>
      {dialogElement}
    </>
  );
};
