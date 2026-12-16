import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertCircle, Link2, LogIn, Plus, Send, X } from 'lucide-react';
import { usePlatformAuth } from '@/shared/store/authStore';
import {
  AuthRequiredError,
  createProjectShare,
  isSafeHttpUrl,
  type ProjectShareItem,
} from '../lib/radarApi';

export interface ShareComposerDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (created: ProjectShareItem) => void;
  onNotify?: (message: string) => void;
}

const CATEGORY_OPTIONS = [
  'Agent',
  'RAG',
  'AI 应用',
  '开发工具',
  '模型与推理',
  '其他',
] as const;

const GITHUB_RESERVED_SEGMENTS = new Set([
  'about',
  'collections',
  'customer-stories',
  'enterprise',
  'events',
  'explore',
  'features',
  'issues',
  'login',
  'marketplace',
  'notifications',
  'orgs',
  'pricing',
  'pulls',
  'search',
  'settings',
  'signup',
  'sponsors',
  'topics',
  'trending',
  'users',
]);

type FieldName = 'title' | 'oneLiner' | 'projectUrl' | 'tags' | 'whyRecommend';

type FieldErrors = Partial<Record<FieldName, string>>;

function extractGithubRepoSuggestion(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!isSafeHttpUrl(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') {
      return null;
    }
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;
    const owner = segments[0]!;
    const repo = segments[1]!.replace(/\.git$/i, '');
    if (!owner || !repo || GITHUB_RESERVED_SEGMENTS.has(owner.toLowerCase())) {
      return null;
    }
    return repo.slice(0, 80);
  } catch {
    return null;
  }
}

function parseTagsInput(raw: string): { tags: string[]; error?: string } {
  const parts = raw
    .split(/[\s,，、]+/)
    .map((item) => item.replace(/^#+/, '').trim())
    .filter(Boolean);

  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    if (part.length > 24) {
      return { tags: deduped, error: `单个标签「${part.slice(0, 12)}…」不能超过 24 个字` };
    }
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(part);
    }
  }

  if (deduped.length > 5) {
    return { tags: deduped.slice(0, 5), error: '最多添加 5 个标签，请精简后再试' };
  }

  return { tags: deduped };
}

export function ShareComposerDialog({
  open,
  onClose,
  onCreated,
  onNotify,
}: ShareComposerDialogProps) {
  const session = usePlatformAuth((s) => s.session);
  const openLogin = usePlatformAuth((s) => s.openLogin);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const titleEditedRef = useRef(false);

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const oneLinerInputRef = useRef<HTMLInputElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);
  const tagsInputRef = useRef<HTMLInputElement | null>(null);
  const whyInputRef = useRef<HTMLTextAreaElement | null>(null);

  const [title, setTitle] = useState('');
  const [oneLiner, setOneLiner] = useState('');
  const [projectUrl, setProjectUrl] = useState('');
  const [category, setCategory] = useState<string>('Agent');
  const [tagsText, setTagsText] = useState('');
  const [whyRecommend, setWhyRecommend] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dialogTitleId = useId();
  const titleFieldId = useId();
  const titleHintId = useId();
  const titleErrorId = useId();
  const oneLinerFieldId = useId();
  const oneLinerHintId = useId();
  const oneLinerErrorId = useId();
  const urlFieldId = useId();
  const urlHintId = useId();
  const urlErrorId = useId();
  const categoryFieldId = useId();
  const tagsFieldId = useId();
  const tagsHintId = useId();
  const tagsErrorId = useId();
  const whyFieldId = useId();
  const whyHintId = useId();
  const whyErrorId = useId();

  const isDirty = Boolean(
    title.trim() ||
      oneLiner.trim() ||
      projectUrl.trim() ||
      tagsText.trim() ||
      whyRecommend.trim(),
  );

  const parsedTagsPreview = useMemo(() => parseTagsInput(tagsText), [tagsText]);

  const resetForm = () => {
    titleEditedRef.current = false;
    setTitle('');
    setOneLiner('');
    setProjectUrl('');
    setCategory('Agent');
    setTagsText('');
    setWhyRecommend('');
    setErrors({});
    setSubmitError(null);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleRequestClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const clearFieldError = (field: FieldName) => {
    setSubmitError(null);
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateSingleField = (field: FieldName): string | undefined => {
    if (field === 'title') {
      const trimmed = title.trim();
      if (!trimmed) return '请填写项目标题';
      if (trimmed.length > 80) return '项目标题不能超过 80 个字';
      return undefined;
    }
    if (field === 'oneLiner') {
      const trimmed = oneLiner.trim();
      if (!trimmed) return '请用一句话介绍该项目的核心用途';
      if (trimmed.length > 160) return '一句话介绍不能超过 160 个字';
      return undefined;
    }
    if (field === 'projectUrl') {
      const trimmed = projectUrl.trim();
      if (!trimmed) return '请填写项目或 GitHub 仓库链接';
      if (trimmed.length > 500) return '项目链接不能超过 500 个字符';
      if (!isSafeHttpUrl(trimmed)) {
        return '请输入有效的 http:// 或 https:// 完整网址';
      }
      return undefined;
    }
    if (field === 'tags') {
      const parsed = parseTagsInput(tagsText);
      return parsed.error;
    }
    if (field === 'whyRecommend') {
      if (whyRecommend.trim().length > 300) {
        return '推荐理由不能超过 300 个字';
      }
      return undefined;
    }
    return undefined;
  };

  const handleFieldBlur = (field: FieldName, hasValue: boolean) => {
    if (!hasValue) return;
    const msg = validateSingleField(field);
    setErrors((prev) => {
      if (!msg && !prev[field]) return prev;
      const next = { ...prev };
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  };

  const handleUrlChange = (nextUrl: string) => {
    setProjectUrl(nextUrl);
    clearFieldError('projectUrl');
    if (!titleEditedRef.current && !title.trim()) {
      const suggested = extractGithubRepoSuggestion(nextUrl);
      if (suggested) {
        setTitle(suggested);
        clearFieldError('title');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    const nextErrors: FieldErrors = {};
    const fieldsInOrder: Array<{
      name: FieldName;
      focus: () => void;
    }> = [
      { name: 'title', focus: () => titleInputRef.current?.focus() },
      { name: 'oneLiner', focus: () => oneLinerInputRef.current?.focus() },
      { name: 'projectUrl', focus: () => urlInputRef.current?.focus() },
      { name: 'tags', focus: () => tagsInputRef.current?.focus() },
      { name: 'whyRecommend', focus: () => whyInputRef.current?.focus() },
    ];

    let firstInvalidFocus: (() => void) | null = null;
    for (const item of fieldsInOrder) {
      const err = validateSingleField(item.name);
      if (err) {
        nextErrors[item.name] = err;
        if (!firstInvalidFocus) {
          firstInvalidFocus = item.focus;
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      firstInvalidFocus?.();
      return;
    }

    const parsedTags = parseTagsInput(tagsText);
    setSubmitting(true);
    try {
      const created = await createProjectShare({
        title: title.trim(),
        one_liner: oneLiner.trim(),
        project_url: projectUrl.trim(),
        category,
        tags: parsedTags.tags,
        why_recommend: whyRecommend.trim(),
      });
      resetForm();
      onCreated(created);
      onClose();
      onNotify?.('项目分享发布成功');
    } catch (err) {
      if (err instanceof AuthRequiredError) {
        setSubmitError('请先登录后再提交到团队项目看板（已填写内容会为您保留）');
        openLogin(err.message);
      } else {
        setSubmitError(err instanceof Error ? err.message : '发布失败，请稍后重试');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={dialogTitleId}
      {...({ closedby: isDirty ? 'closerequest' : 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        handleRequestClose();
      }}
      onClose={() => {
        if (open) handleRequestClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isPointerOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (!isDirty && pressedOutsideRef.current && isPointerOutsideDialog(e)) {
          handleRequestClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="learn-radar-dialog m-auto w-[min(620px,calc(100vw-24px))] max-h-[90dvh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3]">
              <Plus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1
                id={dialogTitleId}
                className="truncate text-[16px] font-bold tracking-tight text-slate-900"
              >
                分享一个 AI 开源项目或实践工具
              </h1>
              <p className="truncate text-[12px] text-slate-500">
                发布后将同步展示在团队看板与桌面雷达，支持生成分享海报与同款信息图
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="关闭分享弹窗"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form
          noValidate
          onSubmit={(e) => void handleSubmit(e)}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              (e.nativeEvent.isComposing || e.target instanceof HTMLTextAreaElement)
            ) {
              if (e.nativeEvent.isComposing) {
                e.preventDefault();
              }
            }
          }}
          className="learn-panel-scroll min-h-0 flex-1 space-y-4 px-6 py-5"
        >
          {!session && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-[12.5px] text-amber-900">
              <span>当前处于访客浏览状态，登录后即可发布分享到团队看板（已填内容会保留）。</span>
              <button
                type="button"
                onClick={() => openLogin('登录后即可发布项目分享')}
                className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-amber-900 px-3 text-[12px] font-semibold text-white transition hover:bg-amber-800"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>立即登录</span>
              </button>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          {/* 项目标题 */}
          <div className="learn-radar-field space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={titleFieldId} className="text-[13px] font-semibold text-slate-800">
                项目标题 <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {title.trim().length}/80
              </span>
            </div>
            <p id={titleHintId} className="text-[11.5px] text-slate-500">
              粘贴 GitHub 链接后若标题为空会自动建议仓库名，可自由修改（≤80 字）
            </p>
            <input
              ref={titleInputRef}
              id={titleFieldId}
              name="title"
              type="text"
              required
              maxLength={80}
              autoFocus
              value={title}
              aria-invalid={errors.title ? 'true' : 'false'}
              aria-describedby={
                [titleHintId, errors.title ? titleErrorId : null].filter(Boolean).join(' ')
              }
              onChange={(e) => {
                titleEditedRef.current = e.target.value.trim().length > 0;
                setTitle(e.target.value);
                clearFieldError('title');
              }}
              onBlur={() => handleFieldBlur('title', true)}
              placeholder="例如：LangGraph Studio 实战工作台"
              className={`min-h-[44px] w-full rounded-xl border bg-white px-3.5 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 ${
                errors.title
                  ? 'learn-user-invalid border-rose-500'
                  : 'border-slate-300/90 hover:border-slate-400'
              }`}
            />
            {errors.title && (
              <p id={titleErrorId} className="text-[12px] font-medium text-rose-600">
                {errors.title}
              </p>
            )}
          </div>

          {/* 一句话介绍 */}
          <div className="learn-radar-field space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={oneLinerFieldId} className="text-[13px] font-semibold text-slate-800">
                一句话介绍 <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {oneLiner.trim().length}/160
              </span>
            </div>
            <p id={oneLinerHintId} className="text-[11.5px] text-slate-500">
              用最直白的中文说明这个项目解决什么痛点（≤160 字）
            </p>
            <input
              ref={oneLinerInputRef}
              id={oneLinerFieldId}
              name="one_liner"
              type="text"
              required
              maxLength={160}
              value={oneLiner}
              aria-invalid={errors.oneLiner ? 'true' : 'false'}
              aria-describedby={
                [oneLinerHintId, errors.oneLiner ? oneLinerErrorId : null].filter(Boolean).join(' ')
              }
              onChange={(e) => {
                setOneLiner(e.target.value);
                clearFieldError('oneLiner');
              }}
              onBlur={() => handleFieldBlur('oneLiner', true)}
              placeholder="例如：可视化调试多智能体状态图与断点检查点回放的开源利器"
              className={`min-h-[44px] w-full rounded-xl border bg-white px-3.5 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 ${
                errors.oneLiner
                  ? 'learn-user-invalid border-rose-500'
                  : 'border-slate-300/90 hover:border-slate-400'
              }`}
            />
            {errors.oneLiner && (
              <p id={oneLinerErrorId} className="text-[12px] font-medium text-rose-600">
                {errors.oneLiner}
              </p>
            )}
          </div>

          {/* 项目链接 URL */}
          <div className="learn-radar-field space-y-1.5">
            <label htmlFor={urlFieldId} className="text-[13px] font-semibold text-slate-800">
              项目链接 URL <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <p id={urlHintId} className="text-[11.5px] text-slate-500">
              支持 GitHub 仓库或开源官网地址，必须以 http:// 或 https:// 开头
            </p>
            <div className="relative">
              <Link2
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                ref={urlInputRef}
                id={urlFieldId}
                name="project_url"
                type="url"
                required
                maxLength={500}
                inputMode="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={projectUrl}
                aria-invalid={errors.projectUrl ? 'true' : 'false'}
                aria-describedby={
                  [urlHintId, errors.projectUrl ? urlErrorId : null].filter(Boolean).join(' ')
                }
                onChange={(e) => handleUrlChange(e.target.value)}
                onBlur={() => handleFieldBlur('projectUrl', projectUrl.trim().length > 0)}
                placeholder="https://github.com/org/repo"
                className={`min-h-[44px] w-full rounded-xl border bg-white pr-3.5 pl-10 font-mono text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 ${
                  errors.projectUrl
                    ? 'learn-user-invalid border-rose-500'
                    : 'border-slate-300/90 hover:border-slate-400'
                }`}
              />
            </div>
            {errors.projectUrl && (
              <p id={urlErrorId} className="text-[12px] font-medium text-rose-600">
                {errors.projectUrl}
              </p>
            )}
          </div>

          {/* 方向分类 + 标签 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="learn-radar-field space-y-1.5">
              <label
                htmlFor={categoryFieldId}
                className="text-[13px] font-semibold text-slate-800"
              >
                方向分类
              </label>
              <select
                id={categoryFieldId}
                name="category"
                value={category}
                aria-invalid="false"
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-slate-300/90 bg-white px-3 text-[14px] text-slate-900 outline-none transition hover:border-slate-400 focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15"
              >
                {CATEGORY_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="learn-radar-field space-y-1.5">
              <label htmlFor={tagsFieldId} className="text-[13px] font-semibold text-slate-800">
                技术标签（可选）
              </label>
              <p id={tagsHintId} className="text-[11px] text-slate-500">
                空格或逗号分隔，最多 5 个
              </p>
              <input
                ref={tagsInputRef}
                id={tagsFieldId}
                name="tags"
                type="text"
                maxLength={120}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={tagsText}
                aria-invalid={errors.tags ? 'true' : 'false'}
                aria-describedby={
                  [tagsHintId, errors.tags ? tagsErrorId : null].filter(Boolean).join(' ')
                }
                onChange={(e) => {
                  setTagsText(e.target.value);
                  clearFieldError('tags');
                }}
                onBlur={() => handleFieldBlur('tags', tagsText.trim().length > 0)}
                placeholder="例如：LangGraph 调试 可观测"
                className={`min-h-[44px] w-full rounded-xl border bg-white px-3.5 text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 ${
                  errors.tags
                    ? 'learn-user-invalid border-rose-500'
                    : 'border-slate-300/90 hover:border-slate-400'
                }`}
              />
              {errors.tags && (
                <p id={tagsErrorId} className="text-[12px] font-medium text-rose-600">
                  {errors.tags}
                </p>
              )}
            </div>
          </div>

          {parsedTagsPreview.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" aria-label="已识别标签预览">
              {parsedTagsPreview.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11.5px] font-medium text-slate-700"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* 推荐理由 */}
          <div className="learn-radar-field space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={whyFieldId} className="text-[13px] font-semibold text-slate-800">
                推荐理由（可选）
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {whyRecommend.trim().length}/300
              </span>
            </div>
            <p id={whyHintId} className="text-[11.5px] text-slate-500">
              分享实际业务场景的使用体验、避坑经验或推荐试用的理由（≤300 字）
            </p>
            <textarea
              ref={whyInputRef}
              id={whyFieldId}
              name="why_recommend"
              rows={3}
              maxLength={300}
              value={whyRecommend}
              aria-invalid={errors.whyRecommend ? 'true' : 'false'}
              aria-describedby={
                [whyHintId, errors.whyRecommend ? whyErrorId : null].filter(Boolean).join(' ')
              }
              onChange={(e) => {
                setWhyRecommend(e.target.value);
                clearFieldError('whyRecommend');
              }}
              onBlur={() => handleFieldBlur('whyRecommend', whyRecommend.trim().length > 0)}
              placeholder="例如：我们用它把多步 Agent 状态回溯和断点排查效率提升了 60%…"
              className={`w-full resize-y rounded-xl border bg-white px-3.5 py-2.5 text-[13.5px] leading-relaxed text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 ${
                errors.whyRecommend
                  ? 'learn-user-invalid border-rose-500'
                  : 'border-slate-300/90 hover:border-slate-400'
              }`}
            />
            {errors.whyRecommend && (
              <p id={whyErrorId} className="text-[12px] font-medium text-rose-600">
                {errors.whyRecommend}
              </p>
            )}
          </div>

          <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleRequestClose}
              disabled={submitting}
              className="inline-flex min-h-[42px] cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              取消
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0071e3] px-5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{submitting ? '正在发布…' : '发布分享'}</span>
            </button>
          </footer>
        </form>
      </div>
    </dialog>
  );
}
