import { useRef, useState } from 'react';
import { Loader2, Scissors, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { BUILTIN_ASSET_OPTIONS } from '../engine/builtins';
import { generatePopupLayerImage, uploadPopupAsset } from '../lib/api';
import { segmentImageAtPoint } from '../lib/segment';
import type { PopupLayer, PopupMotionKind } from '../model/types';

interface LayerInspectorProps {
  bookId: string | null;
  layer: PopupLayer | null;
  onChange: (patch: Partial<PopupLayer>) => void;
  onDelete: () => void;
}

const MOTION_OPTIONS: Array<{ value: PopupMotionKind; label: string }> = [
  { value: 'none', label: '静止' },
  { value: 'sway', label: '轻摇' },
  { value: 'bob', label: '起伏' },
  { value: 'float', label: '悬浮' },
  { value: 'walk', label: '漫步' },
  { value: 'hop', label: '跳跃' },
  { value: 'dance', label: '舞蹈' },
  { value: 'wave', label: '招手' },
];

export function LayerInspector({ bookId, layer, onChange, onDelete }: LayerInspectorProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState<'upload' | 'segment' | 'ai' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [recutOpen, setRecutOpen] = useState(false);

  if (!layer) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-[#f3e6cb]/55">
        <p>在左侧或 3D 舞台中选中一个图层，即可调整位置、景深、高度、动效与热点。</p>
      </div>
    );
  }

  const handleUploadReplace = async (file: File) => {
    setError(null);
    if (!bookId) {
      const localUrl = URL.createObjectURL(file);
      onChange({ imageUrl: localUrl, sourceAssetUrl: localUrl, needsCutout: true, cutoutPoint: [0.5, 0.55] });
      return;
    }
    setBusy('upload');
    try {
      const res = await uploadPopupAsset(bookId, file);
      onChange({
        imageUrl: res.url,
        sourceAssetUrl: res.url,
        needsCutout: true,
        cutoutPoint: [0.5, 0.55],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败');
    } finally {
      setBusy(null);
    }
  };

  const handleRunCutout = async (point: [number, number]) => {
    const src = layer.sourceAssetUrl || layer.imageUrl;
    if (!src || src.startsWith('builtin:')) {
      setError('内置示例图无需抠图');
      return;
    }
    setError(null);
    setBusy('segment');
    try {
      const res = await segmentImageAtPoint(src, point);
      if (bookId) {
        const file = new File([res.blob], `${layer.id}-cutout.png`, { type: 'image/png' });
        const uploaded = await uploadPopupAsset(bookId, file);
        URL.revokeObjectURL(res.previewUrl);
        onChange({
          imageUrl: uploaded.url,
          needsCutout: false,
          cutoutPoint: point,
        });
      } else {
        onChange({
          imageUrl: res.previewUrl,
          needsCutout: false,
          cutoutPoint: point,
        });
      }
      setRecutOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '本地抠图失败');
    } finally {
      setBusy(null);
    }
  };

  const handleAiRedraw = async () => {
    if (!bookId) {
      setError('请先保存或创建云端立体书后再使用 AI 重绘');
      return;
    }
    const prompt = aiPrompt.trim() || `paper-craft illustration of ${layer.name}`;
    setError(null);
    setBusy('ai');
    try {
      const res = await generatePopupLayerImage(bookId, prompt);
      onChange({
        imageUrl: res.imageUrl,
        sourceAssetUrl: res.sourceAssetUrl,
        needsCutout: res.needsCutout,
        cutoutPoint: res.cutoutPoint,
      });
      setAiPrompt('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 重绘失败');
    } finally {
      setBusy(null);
    }
  };

  const hotspot = layer.hotspot || { title: '', body: '', meta: '' };

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4 text-xs text-[#f3e6cb]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#efd08e]/15 pb-3">
        <input
          type="text"
          value={layer.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-sm font-semibold text-[#f3e6cb] outline-none hover:border-[#efd08e]/25 focus:border-[#d4a353] focus:bg-[#231d17]"
        />
        <button
          type="button"
          onClick={onDelete}
          title="删除图层"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-red-400/25 bg-red-500/10 text-red-300 transition hover:bg-red-500/20"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Preview + asset controls */}
      <div className="space-y-2">
        <div
          className="relative flex h-32 items-center justify-center overflow-hidden rounded-xl border border-[#efd08e]/20"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #2a241d 25%, transparent 25%), linear-gradient(-45deg, #2a241d 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #2a241d 75%), linear-gradient(-45deg, transparent 75%, #2a241d 75%)',
            backgroundSize: '14px 14px',
            backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
          }}
        >
          {layer.imageUrl && !layer.imageUrl.startsWith('builtin:') ? (
            <img src={layer.imageUrl} alt={layer.name} className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-[11px] text-[#efd08e]/80">
              {layer.imageUrl?.startsWith('builtin:')
                ? BUILTIN_ASSET_OPTIONS.find((o) => o.id === layer.imageUrl)?.label || layer.imageUrl
                : '暂无图片'}
            </span>
          )}
          {layer.needsCutout && (
            <span className="absolute top-1.5 right-1.5 rounded-full bg-amber-500/90 px-2 py-0.5 text-[10px] font-medium text-[#1b140d]">
              待抠图
            </span>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleUploadReplace(f);
            e.target.value = '';
          }}
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!!busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#efd08e]/25 bg-white/5 px-2.5 py-1.5 text-[11px] hover:border-[#d4a353] disabled:opacity-50"
          >
            {busy === 'upload' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            <span>替换图片</span>
          </button>
          <button
            type="button"
            disabled={!!busy || !layer.imageUrl || layer.imageUrl.startsWith('builtin:')}
            onClick={() => setRecutOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#efd08e]/25 bg-white/5 px-2.5 py-1.5 text-[11px] hover:border-[#d4a353] disabled:opacity-40"
          >
            {busy === 'segment' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Scissors className="h-3.5 w-3.5" />}
            <span>点选抠图</span>
          </button>
        </div>

        {/* Builtin picker */}
        <select
          value={layer.imageUrl.startsWith('builtin:') ? layer.imageUrl : ''}
          onChange={(e) => {
            if (!e.target.value) return;
            onChange({ imageUrl: e.target.value, sourceAssetUrl: undefined, needsCutout: false });
          }}
          className="w-full rounded-lg border border-[#efd08e]/20 bg-[#1c1712] px-2.5 py-1.5 text-[11px] text-[#f3e6cb] outline-none focus:border-[#d4a353]"
        >
          <option value="">切换为内置示例素材...</option>
          {BUILTIN_ASSET_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* AI redraw */}
        <div className="flex gap-1.5 pt-1">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="AI 重绘描述（英文更佳）"
            className="min-w-0 flex-1 rounded-lg border border-[#efd08e]/20 bg-[#1c1712] px-2.5 py-1.5 text-[11px] text-[#f3e6cb] placeholder-[#f3e6cb]/35 outline-none focus:border-[#d4a353]"
          />
          <button
            type="button"
            disabled={!!busy || !bookId}
            onClick={() => void handleAiRedraw()}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#efd08e]/45 bg-[#9e3628]/85 px-2.5 py-1.5 text-[11px] font-medium text-[#fff6e6] hover:bg-[#b53e2f] disabled:opacity-45"
          >
            {busy === 'ai' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>重绘</span>
          </button>
        </div>
        {error && <p className="rounded-lg bg-red-500/15 px-2.5 py-1.5 text-[11px] text-red-300">{error}</p>}
      </div>

      {/* Transform sliders */}
      <div className="space-y-3 border-t border-[#efd08e]/15 pt-3">
        <div className="text-[11px] font-medium tracking-wider text-[#efd08e]">空间摆放</div>
        <label className="block space-y-1">
          <div className="flex justify-between text-[11px] text-[#f3e6cb]/75">
            <span>横向位置 X（0 为书脊）</span>
            <span className="font-mono">{layer.x.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.02}
            value={layer.x}
            onChange={(e) => onChange({ x: Number(e.target.value) })}
            className="w-full accent-[#efd08e]"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px] text-[#f3e6cb]/75">
            <span>前后景深 Depth</span>
            <span className="font-mono">{layer.depth.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={layer.depth}
            onChange={(e) => onChange({ depth: Number(e.target.value) })}
            className="w-full accent-[#efd08e]"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px] text-[#f3e6cb]/75">
            <span>高度 Height</span>
            <span className="font-mono">{layer.height.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={3.2}
            step={0.05}
            value={layer.height}
            onChange={(e) => onChange({ height: Number(e.target.value) })}
            className="w-full accent-[#efd08e]"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px] text-[#f3e6cb]/75">
            <span>悬挂高度（纸丝撑起，0 为立在书页上）</span>
            <span className="font-mono">{(layer.hang ?? 0).toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={2.6}
            step={0.05}
            value={layer.hang ?? 0}
            onChange={(e) => {
              const v = Number(e.target.value);
              onChange({ hang: v > 0.01 ? v : undefined });
            }}
            className="w-full accent-[#efd08e]"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px] text-[#f3e6cb]/75">
            <span>旋转朝向 Yaw</span>
            <span className="font-mono">{Math.round(((layer.yaw ?? 0) * 180) / Math.PI)}°</span>
          </div>
          <input
            type="range"
            min={-1.2}
            max={1.2}
            step={0.04}
            value={layer.yaw ?? 0}
            onChange={(e) => onChange({ yaw: Number(e.target.value) })}
            className="w-full accent-[#efd08e]"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] text-[#f3e6cb]/75">静止动效</span>
          <div className="grid grid-cols-4 gap-1.5">
            {MOTION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ motion: opt.value })}
                className={`rounded-lg border px-2 py-1 text-[11px] transition ${
                  (layer.motion || 'none') === opt.value
                    ? 'border-[#efd08e] bg-[#d4a353]/20 text-[#efd08e]'
                    : 'border-[#efd08e]/15 bg-white/5 text-[#f3e6cb]/75 hover:border-[#efd08e]/40'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </label>
      </div>

      {/* Hotspot editor */}
      <div className="space-y-2.5 border-t border-[#efd08e]/15 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-wider text-[#efd08e]">热点故事卡片</span>
          {layer.hotspot && (
            <button
              type="button"
              onClick={() => onChange({ hotspot: undefined })}
              className="text-[10px] text-[#f3e6cb]/50 hover:text-red-300"
            >
              清除热点
            </button>
          )}
        </div>
        <input
          type="text"
          value={hotspot.title}
          placeholder="热点标题（留空则不显示金点）"
          onChange={(e) => {
            const title = e.target.value;
            if (!title.trim() && !hotspot.body.trim()) {
              onChange({ hotspot: undefined });
            } else {
              onChange({ hotspot: { title, body: hotspot.body, meta: hotspot.meta } });
            }
          }}
          className="w-full rounded-lg border border-[#efd08e]/20 bg-[#1c1712] px-2.5 py-1.5 text-[11px] text-[#f3e6cb] outline-none focus:border-[#d4a353]"
        />
        <textarea
          rows={3}
          value={hotspot.body}
          placeholder="点击金点后弹出的故事说明..."
          onChange={(e) => {
            const body = e.target.value;
            onChange({ hotspot: { title: hotspot.title || layer.name, body, meta: hotspot.meta } });
          }}
          className="w-full resize-none rounded-lg border border-[#efd08e]/20 bg-[#1c1712] px-2.5 py-1.5 text-[11px] text-[#f3e6cb] outline-none focus:border-[#d4a353]"
        />
        <input
          type="text"
          value={hotspot.meta || ''}
          placeholder="工艺/标签备注（可选）"
          onChange={(e) =>
            onChange({
              hotspot: { title: hotspot.title || layer.name, body: hotspot.body, meta: e.target.value || undefined },
            })
          }
          className="w-full rounded-lg border border-[#efd08e]/20 bg-[#1c1712] px-2.5 py-1.5 text-[11px] text-[#f3e6cb] outline-none focus:border-[#d4a353]"
        />
      </div>

      {/* Interactive click-to-segment modal */}
      {recutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !busy && setRecutOpen(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-[#efd08e]/30 bg-[#1c1712] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h4 className="font-serif text-base text-[#f3e6cb]">点击主体位置重新抠图</h4>
                <p className="text-[11px] text-[#f3e6cb]/60">
                  使用本地 MediaPipe Magic Touch 模型识别并裁剪透明 PNG
                </p>
              </div>
              <button
                type="button"
                disabled={!!busy}
                onClick={() => setRecutOpen(false)}
                className="rounded-full p-1 text-[#f3e6cb]/60 hover:bg-white/10 hover:text-[#f3e6cb]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative flex max-h-[60vh] items-center justify-center overflow-hidden rounded-xl border border-[#efd08e]/20 bg-black/40">
              <img
                src={layer.sourceAssetUrl || layer.imageUrl}
                alt="点击抠图"
                className={`max-h-[58vh] max-w-full cursor-crosshair object-contain ${busy === 'segment' ? 'opacity-50' : ''}`}
                onClick={(e) => {
                  if (busy) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const px = (e.clientX - rect.left) / Math.max(1, rect.width);
                  const py = (e.clientY - rect.top) / Math.max(1, rect.height);
                  void handleRunCutout([px, py]);
                }}
              />
              {busy === 'segment' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45 text-xs text-[#efd08e]">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span>正在本地推理抠图遮罩...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
