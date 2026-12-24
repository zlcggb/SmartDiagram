import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Sparkles, X } from 'lucide-react';
import { generatePopupCoverImage, uploadPopupAsset } from '../lib/api';
import type { PopupBookSpec, PopupCover, PopupCoverFoil, PopupCoverLayout } from '../model/types';

interface CoverPanelProps {
  bookId: string;
  spec: PopupBookSpec;
  onChange: (next: PopupBookSpec) => void;
}

const LAYOUTS: Array<{ value: PopupCoverLayout; label: string; hint: string }> = [
  { value: 'fullbleed', label: '满版插画', hint: '插画铺满封面' },
  { value: 'framed', label: '画框插画', hint: '布纹底 + 拱形画窗' },
  { value: 'classic', label: '经典题签', hint: '竖排题签 + 朱印' },
];

const FOILS: Array<{ value: PopupCoverFoil; label: string; css: string }> = [
  { value: 'gold', label: '烫金', css: 'linear-gradient(160deg,#8a6420,#f7de92 45%,#c79a3f 70%,#fff2c4)' },
  { value: 'silver', label: '烫银', css: 'linear-gradient(160deg,#6d7278,#eef1f4 45%,#a9afb5 70%,#ffffff)' },
  { value: 'copper', label: '烫铜', css: 'linear-gradient(160deg,#6e3a1f,#f2b88f 45%,#b06a3f 70%,#ffdcc2)' },
  { value: 'ink', label: '墨印', css: 'linear-gradient(160deg,#1f1a16,#4a4038 50%,#2a231d)' },
];

const COVER_SWATCHES = ['#1a2d27', '#1d4e6b', '#22264a', '#3e5a3a', '#6b2a24', '#d86a7f', '#8a5a2b', '#2b2420'];

/** 版式示意缩略图 */
function LayoutThumb({ layout, color }: { layout: PopupCoverLayout; color: string }) {
  return (
    <div className="relative h-16 w-12 overflow-hidden rounded-[3px] shadow-md" style={{ background: color }}>
      <div className="absolute inset-[3px] rounded-[2px] border border-[#efd08e]/70" />
      {layout === 'fullbleed' && (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-[#f3c88a] via-[#9cc7a8] to-[#5f8f7a]" />
          <div className="absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-black/60 to-transparent" />
          <div className="absolute inset-x-2.5 top-2 h-1 rounded bg-[#efd08e]" />
          <div className="absolute inset-[3px] rounded-[2px] border border-[#efd08e]/80" />
        </>
      )}
      {layout === 'framed' && (
        <>
          <div className="absolute inset-x-3 top-2 h-1 rounded bg-[#efd08e]" />
          <div className="absolute inset-x-2.5 top-5 bottom-3 rounded-t-full border border-[#efd08e] bg-gradient-to-b from-[#f3c88a] to-[#5f8f7a]" />
        </>
      )}
      {layout === 'classic' && (
        <>
          <div className="absolute top-2.5 left-1/2 h-8 w-3 -translate-x-1/2 bg-[#f3e6cb]" />
          <div className="absolute top-[46px] left-1/2 h-2 w-2 -translate-x-1/2 bg-[#9e3628]" />
        </>
      )}
    </div>
  );
}

export function CoverPanel({ bookId, spec, onChange }: CoverPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState<'upload' | 'ai' | null>(null);
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);

  const cover: PopupCover = spec.cover ?? {};
  const hasArt = !!cover.art;
  const activeLayout: PopupCoverLayout = cover.layout ?? (hasArt ? 'fullbleed' : 'classic');
  const activeFoil: PopupCoverFoil = cover.foil ?? 'gold';

  const patchCover = (patch: Partial<PopupCover>) => onChange({ ...spec, cover: { ...cover, ...patch } });

  const handleUpload = async (file: File) => {
    setError(null);
    setBusy('upload');
    try {
      const res = await uploadPopupAsset(bookId, file);
      patchCover({ art: res.url, layout: cover.layout === 'classic' || !cover.layout ? 'fullbleed' : cover.layout });
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败');
    } finally {
      setBusy(null);
    }
  };

  const handleGenerate = async () => {
    const text = prompt.trim() || `${spec.title}${spec.subtitle ? `，${spec.subtitle}` : ''}`;
    setError(null);
    setBusy('ai');
    try {
      const res = await generatePopupCoverImage(bookId, text);
      patchCover({ art: res.url, layout: cover.layout === 'classic' || !cover.layout ? 'fullbleed' : cover.layout });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 生成封面失败');
    } finally {
      setBusy(null);
    }
  };

  const label = 'mb-1.5 block text-[11px] font-medium tracking-wider text-[#efd08e]';
  const input =
    'w-full rounded-lg border border-[#efd08e]/20 bg-[#1f1a14]/80 px-2.5 py-1.5 text-xs text-[#f3e6cb] outline-none focus:border-[#d4a353]';

  return (
    <div className="space-y-5 p-4 text-xs text-[#f3e6cb]">
      <p className="rounded-lg bg-[#d4a353]/10 px-3 py-2 text-[11px] leading-relaxed text-[#f3e6cb]/70">
        编辑封面时书会自动合上，修改实时显示在 3D 舞台上。
      </p>

      <div className="space-y-2">
        <label className={label}>书名</label>
        <input
          type="text"
          value={spec.title}
          maxLength={60}
          onChange={(e) => onChange({ ...spec, title: e.target.value })}
          className={input}
        />
        <label className={`${label} pt-1`}>副标题</label>
        <input
          type="text"
          value={spec.subtitle ?? ''}
          maxLength={40}
          placeholder="一句话介绍这本书"
          onChange={(e) => onChange({ ...spec, subtitle: e.target.value })}
          className={input}
        />
      </div>

      <div>
        <span className={label}>封面图</span>
        <div className="flex gap-3">
          <div className="relative flex h-[92px] w-[82px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#efd08e]/20 bg-[#1f1a14]">
            {hasArt ? (
              <>
                <img src={cover.art} alt="封面图" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => patchCover({ art: undefined, layout: 'classic' })}
                  title="移除封面图"
                  className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-red-500/80"
                >
                  <X className="h-3 w-3" />
                </button>
              </>
            ) : (
              <span className="px-2 text-center text-[10px] text-[#f3e6cb]/45">暂无封面图</span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <button
              type="button"
              disabled={!!busy}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#efd08e]/30 bg-white/5 py-1.5 hover:border-[#efd08e] disabled:opacity-50"
            >
              {busy === 'upload' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
              上传图片
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void handleUpload(file);
              }}
            />
            <p className="text-[10px] leading-relaxed text-[#f3e6cb]/45">建议竖版、主体在下半部分，顶部留出书名位置。</p>
          </div>
        </div>
        <div className="mt-2.5 space-y-2">
          <textarea
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="描述封面画面（留空则按书名生成），如：月光下的猫咪与灯笼小镇"
            className={`${input} resize-none`}
          />
          <button
            type="button"
            disabled={!!busy}
            onClick={() => void handleGenerate()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#efd08e]/60 bg-[#9e3628]/80 py-1.5 font-medium text-[#fff6e6] hover:bg-[#b23f2f] disabled:opacity-50"
          >
            {busy === 'ai' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {busy === 'ai' ? '正在绘制封面（约 30 秒）...' : 'AI 生成封面图'}
          </button>
        </div>
        {error && <p className="mt-2 text-[11px] text-red-300">{error}</p>}
      </div>

      <div>
        <span className={label}>版式</span>
        <div className="grid grid-cols-3 gap-2">
          {LAYOUTS.map((item) => {
            const needsArt = item.value !== 'classic' && !hasArt;
            const active = activeLayout === item.value;
            return (
              <button
                key={item.value}
                type="button"
                disabled={needsArt}
                onClick={() => patchCover({ layout: item.value })}
                title={needsArt ? '需要先添加封面图' : item.hint}
                className={`flex flex-col items-center gap-1.5 rounded-lg border px-1 py-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  active ? 'border-[#efd08e] bg-[#d4a353]/15 text-[#efd08e]' : 'border-[#efd08e]/15 hover:border-[#efd08e]/50'
                }`}
              >
                <LayoutThumb layout={item.value} color={spec.theme.cover} />
                <span className="text-[11px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className={label}>书名烫印</span>
        <div className="flex gap-2">
          {FOILS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => patchCover({ foil: f.value })}
              className={`flex flex-1 flex-col items-center gap-1 rounded-lg border py-1.5 transition ${
                activeFoil === f.value ? 'border-[#efd08e] bg-[#d4a353]/15' : 'border-[#efd08e]/15 hover:border-[#efd08e]/50'
              }`}
            >
              <span className="h-5 w-5 rounded-full border border-white/20" style={{ background: f.css }} />
              <span className="text-[10px]">{f.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className={label}>封面布色</span>
        <div className="flex flex-wrap items-center gap-2">
          {COVER_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`封面颜色 ${hex}`}
              onClick={() => onChange({ ...spec, theme: { ...spec.theme, cover: hex } })}
              className={`h-6 w-6 rounded-full border-2 transition ${
                spec.theme.cover.toLowerCase() === hex ? 'border-[#efd08e] scale-110' : 'border-white/15 hover:border-white/50'
              }`}
              style={{ background: hex }}
            />
          ))}
          <label className="relative inline-flex h-6 w-6 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-white/30 text-[10px] text-white/70" title="自定义颜色">
            +
            <input
              type="color"
              value={/^#[0-9a-f]{6}$/i.test(spec.theme.cover) ? spec.theme.cover : '#1a2d27'}
              onChange={(e) => onChange({ ...spec, theme: { ...spec.theme, cover: e.target.value } })}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        </div>
        <p className="mt-1.5 text-[10px] text-[#f3e6cb]/45">布色同时决定书脊、封底与阅读舞台的底色。</p>
      </div>
    </div>
  );
}
