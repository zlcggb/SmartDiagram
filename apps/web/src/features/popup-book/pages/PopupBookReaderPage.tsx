import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, Copy, Globe, Loader2, Share2, X } from 'lucide-react';
import { usePlatformAuth } from '@/shared/store/authStore';
import { usePopupBookStore } from '../model/popupBookStore';
import { getSampleBookById, getSampleBookSpec } from '../model/samples';
import type { PopupBookLocale } from '../model/types';
import { PopupViewerCanvas } from '../ui/PopupViewerCanvas';

const pillBtn =
  'inline-flex h-9 items-center gap-1.5 rounded-full border border-[#efd08e]/28 bg-[#15110d]/60 px-3.5 text-xs text-[#f3e6cb] backdrop-blur-md transition hover:border-[#efd08e]/75 hover:text-[#efd08e]';

/** 示例书沉浸式阅读页：全屏舞台 + 封面开场 + 中英双语切换与一键分享英文版 */
export function PopupBookReaderPage() {
  const { sampleId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const sample = getSampleBookById(sampleId);
  const hasEnglish = !!sample.specEn;
  const locale: PopupBookLocale =
    hasEnglish && searchParams.get('lang') === 'en' ? 'en' : 'zh';
  const activeSpec = getSampleBookSpec(sample, locale);

  const session = usePlatformAuth((s) => s.session);
  const openLogin = usePlatformAuth((s) => s.openLogin);
  const createBook = usePopupBookStore((s) => s.createBook);
  const [cloning, setCloning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedEn, setCopiedEn] = useState(false);
  const [manualShareUrl, setManualShareUrl] = useState<string | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = activeSpec.subtitle
      ? `${activeSpec.title} · ${activeSpec.subtitle}`
      : activeSpec.title;
    return () => {
      document.title = prevTitle;
    };
  }, [activeSpec.title, activeSpec.subtitle]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const englishShareUrl = `${window.location.origin}/popup/sample/${sample.id}?lang=en`;

  const handleToggleLocale = () => {
    if (!hasEnglish) return;
    const next: PopupBookLocale = locale === 'en' ? 'zh' : 'en';
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'en') {
      nextParams.set('lang', 'en');
    } else {
      nextParams.delete('lang');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleShareEnglish = async () => {
    setError(null);
    try {
      await navigator.clipboard.writeText(englishShareUrl);
      setCopiedEn(true);
      setManualShareUrl(null);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedEn(false);
        copiedTimerRef.current = null;
      }, 2500);
    } catch {
      setManualShareUrl(englishShareUrl);
    }
  };

  const handleClone = async () => {
    if (!session?.user) {
      openLogin(
        locale === 'en'
          ? 'Sign in to remix and edit this pop-up book'
          : '登录后即可复制并编辑示例立体书',
      );
      return;
    }
    setError(null);
    setCloning(true);
    try {
      const created = await createBook(activeSpec.title, activeSpec);
      navigate(`/popup/${created.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : locale === 'en'
            ? 'Failed to remix sample book'
            : '复制示例书失败',
      );
    } finally {
      setCloning(false);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <PopupViewerCanvas
        key={sample.id}
        spec={activeSpec}
        locale={locale}
        startCovered
        onBack={() => navigate('/popup')}
        toolbarExtra={
          <>
            {hasEnglish && (
              <>
                <button
                  type="button"
                  onClick={handleToggleLocale}
                  title={locale === 'en' ? 'Switch to Chinese' : '切换为英文版'}
                  className={pillBtn}
                >
                  <Globe className="h-3.5 w-3.5 text-[#efd08e]" />
                  <span>{locale === 'en' ? '中文' : 'EN'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShareEnglish()}
                  title={locale === 'en' ? 'Copy English share link' : '一键复制英文版分享链接'}
                  className={`${pillBtn} ${
                    copiedEn ? 'border-emerald-400/60 bg-emerald-950/65 text-emerald-200' : ''
                  }`}
                >
                  {copiedEn ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5 text-[#efd08e]" />
                  )}
                  <span className="@max-2xl:hidden">
                    {copiedEn
                      ? locale === 'en'
                        ? 'EN Link Copied'
                        : '已复制英文链接'
                      : locale === 'en'
                        ? 'Share EN'
                        : '分享英文版'}
                  </span>
                </button>
              </>
            )}
            <button
              type="button"
              disabled={cloning}
              onClick={() => void handleClone()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#efd08e]/60 bg-[#9e3628]/85 px-3.5 text-xs font-medium text-[#fff6e6] backdrop-blur-md transition hover:bg-[#b23f2f] disabled:opacity-60"
            >
              {cloning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="@max-2xl:hidden">{locale === 'en' ? 'Remix & Edit' : '复制并编辑'}</span>
            </button>
          </>
        }
      />
      {manualShareUrl && (
        <div className="fixed top-16 right-5 z-40 w-[min(360px,calc(100%-40px))] rounded-2xl border border-[#efd08e]/30 bg-[#1a140f]/95 p-3.5 text-xs text-[#f3e6cb] shadow-2xl backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-medium text-[#efd08e]">
              {locale === 'en' ? 'Copy English Share Link' : '请手动复制英文版链接'}
            </span>
            <button
              type="button"
              onClick={() => setManualShareUrl(null)}
              aria-label={locale === 'en' ? 'Close' : '关闭'}
              className="rounded-lg p-1 text-[#f3e6cb]/60 hover:bg-white/10 hover:text-[#efd08e]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <input
            type="text"
            readOnly
            autoFocus
            value={manualShareUrl}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="English share link"
            className="w-full rounded-lg border border-[#efd08e]/25 bg-[#120e0a] px-2.5 py-2 font-mono text-[11px] text-[#efd08e] outline-none select-all"
          />
        </div>
      )}
      {error && (
        <div className="absolute top-16 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-red-400/30 bg-red-500/20 px-4 py-2 text-xs text-red-100 backdrop-blur-md">
          {error}
        </div>
      )}
    </div>
  );
}
