import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { fetchPublicPopupBook } from '../lib/api';
import type { PopupBookSpec } from '../model/types';
import { PopupViewerCanvas } from '../ui/PopupViewerCanvas';

export function PopupBookPublicPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<{
    slug: string | null;
    spec: PopupBookSpec | null;
    error: string | null;
  }>({ slug: null, spec: null, error: null });

  useEffect(() => {
    if (!slug) return;
    let active = true;
    fetchPublicPopupBook(slug)
      .then((res) => {
        if (!active) return;
        setState({ slug, spec: res.spec_json, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          slug,
          spec: null,
          error: err instanceof Error ? err.message : '分享链接无效或已关闭',
        });
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const loading = !!slug && state.slug !== slug;
  const spec = state.slug === slug ? state.spec : null;
  const error = state.slug === slug ? state.error : null;

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#14100d] text-xs text-[#f3e6cb]/70">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#efd08e]" />
        正在打开立体书...
      </div>
    );
  }

  if (error || !spec) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#14100d] text-xs text-[#f3e6cb]/70">
        <p>{error || '未找到该立体书'}</p>
        <button
          type="button"
          onClick={() => navigate('/popup')}
          className="inline-flex items-center gap-1 rounded-full border border-[#efd08e]/40 px-4 py-1.5 text-[#efd08e]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          前往立体书工坊
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <PopupViewerCanvas spec={spec} editable={false} startCovered onBack={() => navigate('/popup')} />
    </div>
  );
}
