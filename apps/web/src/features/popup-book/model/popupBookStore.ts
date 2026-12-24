import { create } from 'zustand';
import {
  createPopupBook,
  deletePopupBook,
  fetchPopupBook,
  listPopupBooks,
  streamGeneratePopupBook,
  togglePopupBookShare,
  updatePopupBook,
} from '../lib/api';
import type {
  PopupBookRecord,
  PopupBookSpec,
  PopupBookSummary,
  PopupChapter,
  PopupGeneratedAsset,
  PopupGenerationJob,
  PopupLayer,
  PopupPhotoMode,
  PopupPlanBook,
  PopupPlanThinking,
  PopupStylePreset,
} from './types';

interface StartBookGenerationPayload {
  topic: string;
  chapter_count: number;
  uploaded_urls: string[];
  photo_mode?: PopupPhotoMode;
  style_preset?: PopupStylePreset;
  bgm?: string;
  plan?: PopupPlanBook;
}

interface PopupBookStoreState {
  books: PopupBookSummary[];
  loadingList: boolean;
  listError: string | null;

  activeBook: PopupBookRecord | null;
  draftSpec: PopupBookSpec | null;
  loadingBook: boolean;
  saving: boolean;
  saveError: string | null;
  lastSavedAt: string | null;
  dirty: boolean;

  activeChapterIndex: number;
  selectedLayerId: string | null;

  generatingBookId: string | null;
  generationProgress: { done: number; total: number } | null;
  generationJobs: PopupGenerationJob[];
  generationAssets: PopupGeneratedAsset[];
  generationStartedAt: number | null;
  generationLogs: string[];
  generationThinking: PopupPlanThinking | null;
  generationError: string | null;

  loadBooks: () => Promise<void>;
  createBook: (title: string, spec?: PopupBookSpec) => Promise<PopupBookRecord>;
  removeBook: (bookId: string) => Promise<void>;
  toggleBookShare: (bookId: string, enabled: boolean) => Promise<PopupBookRecord>;
  openBook: (bookId: string) => Promise<void>;
  setActiveBookDirect: (book: PopupBookRecord) => void;
  setDraftSpec: (spec: PopupBookSpec, markDirty?: boolean) => void;
  setActiveChapterIndex: (index: number) => void;
  setSelectedLayerId: (layerId: string | null) => void;
  startBookGeneration: (bookId: string, payload: StartBookGenerationPayload) => Promise<void>;
  clearGenerationError: () => void;

  updateChapter: (index: number, patch: Partial<PopupChapter>) => void;
  addChapter: () => void;
  removeChapter: (index: number) => void;
  addLayer: (chapterIndex: number, layer: PopupLayer) => void;
  updateLayer: (chapterIndex: number, layerId: string, patch: Partial<PopupLayer>) => void;
  removeLayer: (chapterIndex: number, layerId: string) => void;
  flushSave: () => Promise<void>;
}

let autoSaveTimer: number | null = null;

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export const usePopupBookStore = create<PopupBookStoreState>((set, get) => {
  const scheduleAutoSave = () => {
    if (autoSaveTimer) window.clearTimeout(autoSaveTimer);
    autoSaveTimer = window.setTimeout(() => {
      autoSaveTimer = null;
      void get().flushSave();
    }, 1500);
  };

  return {
    books: [],
    loadingList: false,
    listError: null,

    activeBook: null,
    draftSpec: null,
    loadingBook: false,
    saving: false,
    saveError: null,
    lastSavedAt: null,
    dirty: false,

    activeChapterIndex: 0,
    selectedLayerId: null,

    generatingBookId: null,
    generationProgress: null,
    generationJobs: [],
    generationAssets: [],
    generationStartedAt: null,
    generationLogs: [],
    generationThinking: null,
    generationError: null,

    loadBooks: async () => {
      set({ loadingList: true, listError: null });
      try {
        const books = await listPopupBooks();
        set({ books, loadingList: false });
      } catch (err) {
        set({
          loadingList: false,
          listError: err instanceof Error ? err.message : '加载立体书列表失败',
        });
      }
    },

    createBook: async (title, spec) => {
      const created = await createPopupBook({ title, spec_json: spec });
      set((state) => ({
        activeBook: created,
        draftSpec: created.spec_json,
        activeChapterIndex: 0,
        selectedLayerId: created.spec_json.chapters[0]?.layers[0]?.id ?? null,
        dirty: false,
        saveError: null,
        books: [
          {
            id: created.id,
            title: created.title,
            cover_url: created.cover_url,
            status: created.status,
            share_slug: created.share_slug,
            is_public: created.is_public,
            chapter_count: created.spec_json.chapters.length,
            layer_count: created.spec_json.chapters.reduce((s, c) => s + c.layers.length, 0),
            created_at: created.created_at,
            updated_at: created.updated_at,
          },
          ...state.books.filter((b) => b.id !== created.id),
        ],
      }));
      return created;
    },

    removeBook: async (bookId) => {
      await deletePopupBook(bookId);
      set((state) => ({
        books: state.books.filter((b) => b.id !== bookId),
        activeBook: state.activeBook?.id === bookId ? null : state.activeBook,
        draftSpec: state.activeBook?.id === bookId ? null : state.draftSpec,
      }));
    },

    toggleBookShare: async (bookId, enabled) => {
      const updated = await togglePopupBookShare(bookId, enabled);
      set((state) => ({
        activeBook:
          state.activeBook?.id === bookId
            ? { ...state.activeBook, is_public: updated.is_public, share_slug: updated.share_slug }
            : state.activeBook,
        books: state.books.map((b) =>
          b.id === bookId ? { ...b, is_public: updated.is_public, share_slug: updated.share_slug } : b,
        ),
      }));
      return updated;
    },

    openBook: async (bookId) => {
      const state = get();
      if (state.generatingBookId === bookId && state.activeBook?.id === bookId && state.draftSpec) {
        set({ loadingBook: false, saveError: null });
        return;
      }
      set({ loadingBook: true, saveError: null });
      try {
        const book = await fetchPopupBook(bookId);
        const latest = get();
        if (latest.generatingBookId === bookId && latest.activeBook?.id === bookId && latest.draftSpec) {
          set({ loadingBook: false });
          return;
        }
        set({
          activeBook: book,
          draftSpec: book.spec_json,
          activeChapterIndex: 0,
          selectedLayerId: book.spec_json.chapters[0]?.layers[0]?.id ?? null,
          loadingBook: false,
          dirty: false,
        });
      } catch (err) {
        set({
          loadingBook: false,
          saveError: err instanceof Error ? err.message : '加载立体书失败',
        });
      }
    },

    clearGenerationError: () => set({ generationError: null }),

    startBookGeneration: async (bookId, payload) => {
      const hasConfirmedPlan = Boolean(payload.plan);
      set((state) => ({
        generatingBookId: bookId,
        generationProgress: null,
        generationJobs: [],
        generationAssets: [],
        generationStartedAt: Date.now(),
        generationLogs: [
          hasConfirmedPlan
            ? '大纲已确认，正在准备立体书舞台并开始绘制素材...'
            : '正在调用看图模型思考故事与分层结构...',
        ],
        generationThinking: payload.plan?.thinking ?? null,
        generationError: null,
        books: state.books.map((b) => (b.id === bookId ? { ...b, status: 'generating' } : b)),
      }));

      let doneCount = 0;
      let totalGen = 0;

      const patchBookSummary = (bookIdToPatch: string, spec?: PopupBookSpec, book?: PopupBookRecord) => {
        set((state) => ({
          books: state.books.map((b) => {
            if (b.id !== bookIdToPatch) return b;
            const targetSpec = book?.spec_json ?? spec;
            const chapterCount = targetSpec ? targetSpec.chapters.length : b.chapter_count;
            const layerCount = targetSpec
              ? targetSpec.chapters.reduce((s, c) => s + c.layers.length, 0)
              : b.layer_count;
            return {
              ...b,
              title: book?.title ?? spec?.title ?? b.title,
              cover_url: book?.cover_url ?? spec?.cover?.art ?? b.cover_url,
              status: book?.status ?? b.status,
              chapter_count: chapterCount,
              layer_count: layerCount,
              updated_at: book?.updated_at ?? b.updated_at,
            };
          }),
        }));
      };

      try {
        await streamGeneratePopupBook(bookId, payload, (evt) => {
          if (evt.event === 'outline') {
            totalGen = Number(evt.data.totalGenerate || 0);
            const nextJobs: PopupGenerationJob[] = (evt.data.jobs || []).map((j) => ({
              ...j,
              status: 'queued',
            }));
            set((state) => ({
              generationProgress: { done: 0, total: totalGen },
              generationJobs: nextJobs,
              generationThinking: evt.data.thinking ?? state.generationThinking,
              generationLogs: [
                ...state.generationLogs,
                `舞台就绪：共 ${evt.data.spec.chapters.length} 章，开始绘制 ${totalGen} 项（书页插画、远景剪影、主体、角色拼图与封面）。`,
              ],
            }));
            patchBookSummary(bookId, evt.data.spec);
            if (get().activeBook?.id === bookId) {
              get().setDraftSpec(evt.data.spec, false);
              get().setActiveChapterIndex(0);
            }
          } else if (evt.event === 'job_start') {
            set((state) => ({
              generationJobs: state.generationJobs.map((j) =>
                j.id === evt.data.jobId ? { ...j, status: 'running' } : j,
              ),
            }));
          } else if (evt.event === 'layer') {
            doneCount += 1;
            const label = evt.data.layer?.name || evt.data.layerId;
            const jobId = evt.data.jobId || label;
            const chapterIndex = evt.data.chapterIndex ?? 0;
            const newAssets: PopupGeneratedAsset[] = (evt.data.assets || []).map((a) => ({
              ...a,
              chapterIndex,
              jobId,
            }));
            set((state) => {
              const existingUrls = new Set(state.generationAssets.map((a) => a.url));
              const mergedAssets = [
                ...state.generationAssets,
                ...newAssets.filter((a) => a.url && !existingUrls.has(a.url)),
              ];
              return {
                generationProgress: { done: doneCount, total: totalGen },
                generationAssets: mergedAssets,
                generationJobs: state.generationJobs.map((j) =>
                  j.id === evt.data.jobId || j.label === label
                    ? {
                        ...j,
                        status: evt.data.ok ? 'done' : 'failed',
                        durationMs: evt.data.durationMs,
                        error: evt.data.error,
                        assets: newAssets.length ? newAssets : j.assets,
                      }
                    : j,
                ),
                generationLogs: [
                  ...state.generationLogs,
                  evt.data.ok
                    ? `已完成「${label}」`
                    : `图层「${label}」绘制失败：${evt.data.error || '未知错误'}`,
                ],
              };
            });
            if (evt.data.ok && evt.data.spec) {
              patchBookSummary(bookId, evt.data.spec);
              if (get().activeBook?.id === bookId) {
                get().setDraftSpec(evt.data.spec, false);
              }
            }
          } else if (evt.event === 'error') {
            const msg = evt.data.message || '生成失败';
            set((state) => ({
              generationError: msg,
              generationLogs: [...state.generationLogs, `生成出错：${msg}`],
            }));
          } else if (evt.event === 'done') {
            patchBookSummary(bookId, evt.data.book.spec_json, evt.data.book);
            set((state) => ({
              generationJobs: state.generationJobs.map((j) =>
                j.status === 'queued' || j.status === 'running' ? { ...j, status: 'failed' } : j,
              ),
              generationLogs: [
                ...state.generationLogs,
                evt.data.failedLayers > 0
                  ? `生成完成（有 ${evt.data.failedLayers} 项失败已跳过）。`
                  : '全部素材绘制完成！可以拖拽翻页欣赏，或在右侧微调图层与封面。',
              ],
            }));
            if (get().activeBook?.id === bookId) {
              get().setActiveBookDirect(evt.data.book);
            }
          }
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '生成中断';
        set((state) => ({
          generationError: msg,
          generationLogs: [...state.generationLogs, `生成中断：${msg}`],
          books: state.books.map((b) => (b.id === bookId && b.status === 'generating' ? { ...b, status: 'failed' } : b)),
        }));
      } finally {
        set((state) => ({
          generatingBookId: state.generatingBookId === bookId ? null : state.generatingBookId,
        }));
      }
    },

    setActiveBookDirect: (book) => {
      set({
        activeBook: book,
        draftSpec: book.spec_json,
        dirty: false,
        saveError: null,
        lastSavedAt: book.updated_at,
      });
    },

    setDraftSpec: (spec, markDirty = true) => {
      set({ draftSpec: spec, dirty: markDirty });
      if (markDirty) scheduleAutoSave();
    },

    setActiveChapterIndex: (index) => {
      const spec = get().draftSpec;
      const safe = spec ? Math.max(0, Math.min(spec.chapters.length - 1, index)) : 0;
      set({
        activeChapterIndex: safe,
        selectedLayerId: spec?.chapters[safe]?.layers[0]?.id ?? null,
      });
    },

    setSelectedLayerId: (layerId) => set({ selectedLayerId: layerId }),

    updateChapter: (index, patch) => {
      const spec = get().draftSpec;
      if (!spec || !spec.chapters[index]) return;
      const chapters = spec.chapters.map((ch, i) => (i === index ? { ...ch, ...patch } : ch));
      set({ draftSpec: { ...spec, chapters }, dirty: true });
      scheduleAutoSave();
    },

    addChapter: () => {
      const spec = get().draftSpec;
      if (!spec || spec.chapters.length >= 8) return;
      const idx = spec.chapters.length;
      const ch: PopupChapter = {
        id: makeId('ch'),
        kicker: `CHAPTER ${String(idx + 1).padStart(2, '0')}`,
        title: `第 ${idx + 1} 章`,
        place: '',
        desc: '点击下方添加图层，或使用 AI 生成。',
        layers: [],
      };
      set({
        draftSpec: { ...spec, chapters: [...spec.chapters, ch] },
        activeChapterIndex: idx,
        selectedLayerId: null,
        dirty: true,
      });
      scheduleAutoSave();
    },

    removeChapter: (index) => {
      const spec = get().draftSpec;
      if (!spec || spec.chapters.length <= 1) return;
      const chapters = spec.chapters.filter((_, i) => i !== index);
      const nextIdx = Math.max(0, Math.min(chapters.length - 1, get().activeChapterIndex));
      set({
        draftSpec: { ...spec, chapters },
        activeChapterIndex: nextIdx,
        selectedLayerId: chapters[nextIdx]?.layers[0]?.id ?? null,
        dirty: true,
      });
      scheduleAutoSave();
    },

    addLayer: (chapterIndex, layer) => {
      const spec = get().draftSpec;
      const ch = spec?.chapters[chapterIndex];
      if (!spec || !ch || ch.layers.length >= 12) return;
      const chapters = spec.chapters.map((c, i) =>
        i === chapterIndex ? { ...c, layers: [...c.layers, layer] } : c,
      );
      set({
        draftSpec: { ...spec, chapters },
        selectedLayerId: layer.id,
        dirty: true,
      });
      scheduleAutoSave();
    },

    updateLayer: (chapterIndex, layerId, patch) => {
      const spec = get().draftSpec;
      const ch = spec?.chapters[chapterIndex];
      if (!spec || !ch) return;
      const chapters = spec.chapters.map((c, i) =>
        i === chapterIndex
          ? {
              ...c,
              layers: c.layers.map((ly) => (ly.id === layerId ? { ...ly, ...patch } : ly)),
            }
          : c,
      );
      set({ draftSpec: { ...spec, chapters }, dirty: true });
      scheduleAutoSave();
    },

    removeLayer: (chapterIndex, layerId) => {
      const spec = get().draftSpec;
      const ch = spec?.chapters[chapterIndex];
      if (!spec || !ch) return;
      const nextLayers = ch.layers.filter((ly) => ly.id !== layerId);
      const chapters = spec.chapters.map((c, i) =>
        i === chapterIndex ? { ...c, layers: nextLayers } : c,
      );
      set({
        draftSpec: { ...spec, chapters },
        selectedLayerId: get().selectedLayerId === layerId ? (nextLayers[0]?.id ?? null) : get().selectedLayerId,
        dirty: true,
      });
      scheduleAutoSave();
    },

    flushSave: async () => {
      if (autoSaveTimer) {
        window.clearTimeout(autoSaveTimer);
        autoSaveTimer = null;
      }
      const { activeBook, draftSpec, dirty, saving } = get();
      if (!activeBook || !draftSpec || !dirty || saving) return;
      set({ saving: true, saveError: null });
      try {
        const saved = await updatePopupBook(activeBook.id, {
          title: draftSpec.title,
          spec_json: draftSpec,
        });
        set({
          activeBook: saved,
          saving: false,
          dirty: false,
          lastSavedAt: saved.updated_at,
        });
      } catch (err) {
        set({
          saving: false,
          saveError: err instanceof Error ? err.message : '自动保存失败',
        });
      }
    },
  };
});
