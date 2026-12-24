export type PopupMotionKind =
  | 'none'
  | 'sway'
  | 'float'
  | 'bob'
  | 'walk'
  | 'hop'
  | 'dance'
  | 'wave';

export interface PopupHotspot {
  title: string;
  body: string;
  meta?: string;
}

export interface PopupLayer {
  id: string;
  name: string;
  imageUrl: string;
  sourceAssetUrl?: string;
  needsCutout?: boolean;
  cutoutPoint?: [number, number];
  /** -1 (左页边缘) .. 0 (书脊) .. 1 (右页边缘) */
  x: number;
  /** 0 (靠后排书脊深处) .. 1 (靠前排读者侧) */
  depth: number;
  /** 0.4 .. 3.2 世界高度单位 */
  height: number;
  /** 弧度朝向 */
  yaw?: number;
  /** 悬挂高度（0..2.6）：>0 时用细纸丝把立牌撑到空中，适合太阳、月亮、云朵等天空小件 */
  hang?: number;
  motion?: PopupMotionKind;
  /** 漫步/滑行动画的目标横向位置（-1..1，与 x 同坐标系）；省略时默认向书页中心漫步 */
  motionTargetX?: number;
  hotspot?: PopupHotspot;
}

export interface PopupChapter {
  id: string;
  kicker: string;
  title: string;
  place: string;
  desc: string;
  /** 印刷在整张跨页纸面上的横幅插画（立牌立在画上），可选 */
  pageArt?: string;
  layers: PopupLayer[];
}

export interface PopupTheme {
  paper: string;
  ink: string;
  accent: string;
  cover: string;
}

export type PopupBookLocale = 'zh' | 'en';
export type PopupCoverLayout = 'fullbleed' | 'framed' | 'classic';
export type PopupCoverFoil = 'gold' | 'silver' | 'copper' | 'ink';

export interface PopupCover {
  /** 封面插画 URL */
  art?: string;
  /** 版式：满版插画 / 画框插画 / 经典题签；缺省时有图用满版、无图用经典 */
  layout?: PopupCoverLayout;
  /** 书名烫印色 */
  foil?: PopupCoverFoil;
  /** 封底双圆徽记文字（如 "U"） */
  monogram?: string;
  /** 封底底部版记文字 */
  colophon?: string;
}

export interface PopupBookSpec {
  version: 1;
  title: string;
  subtitle?: string;
  bgm?: string;
  theme: PopupTheme;
  cover?: PopupCover;
  chapters: PopupChapter[];
}

export interface PopupBookRecord {
  id: string;
  tenant_id: string;
  owner_user_id: string;
  title: string;
  spec_json: PopupBookSpec;
  cover_url: string | null;
  status: 'draft' | 'generating' | 'ready' | 'failed';
  share_slug: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface PopupBookSummary {
  id: string;
  title: string;
  cover_url: string | null;
  status: 'draft' | 'generating' | 'ready' | 'failed';
  share_slug: string | null;
  is_public: boolean;
  chapter_count: number;
  layer_count: number;
  created_at: string;
  updated_at: string;
}

export type PopupPhotoMode = 'redraw' | 'cutout';
export type PopupStylePreset = 'auto' | 'watercolor' | 'ink' | 'dunhuang' | 'papercraft';

export interface PopupPlanThinking {
  photo_notes: string[];
  story_concept: string;
  style_reason: string;
}

export interface PopupPlanItem {
  name: string;
  prompt: string;
  source: 'generate' | 'upload';
  upload_index?: number | null;
  cutoutPoint?: [number, number] | null;
  side?: 'left' | 'right' | 'center' | null;
  motion?: PopupMotionKind | null;
  hotspot?: PopupHotspot | null;
}

export interface PopupPlanChapter {
  label: string;
  title: string;
  place: string;
  desc: string;
  page_prompt: string;
  backdrop_prompt: string;
  main: PopupPlanItem;
  characters: PopupPlanItem[];
  sky: PopupPlanItem[];
}

export interface PopupPlanBook {
  title: string;
  subtitle: string;
  theme: PopupTheme;
  style: string;
  character_bible?: string;
  cover_prompt: string;
  thinking: PopupPlanThinking;
  chapters: PopupPlanChapter[];
}

export type PopupGenerationJobKind = 'page' | 'backdrop' | 'main' | 'sheet' | 'cover';

export interface PopupGeneratedAsset {
  name: string;
  url: string;
  kind: string;
  chapterIndex: number;
  jobId: string;
}

export interface PopupGenerationJob {
  id: string;
  label: string;
  chapterIndex: number;
  kind: PopupGenerationJobKind;
  status: 'queued' | 'running' | 'done' | 'failed';
  durationMs?: number;
  error?: string;
  assets?: PopupGeneratedAsset[];
}
