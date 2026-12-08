export type CaseTone = 'blue' | 'teal' | 'amber' | 'green' | 'red';

export interface CaseCamera {
  /** 缩放倍率，全景 1，特写建议 1.12~1.32 */
  scale: number;
  /** 镜头焦点百分比坐标 0~100 */
  x: number;
  y: number;
  /** 播放时缓慢漂移方向，营造 Ken Burns 动感 */
  drift?: 'in' | 'left' | 'right' | 'none';
}

export interface CaseSpotlight {
  x: number;
  y: number;
  /** 椭圆半径（百分比 0~100） */
  rx: number;
  ry: number;
}

export interface CaseFocusBox {
  x: number;
  y: number;
  w: number;
  h: number;
  tone: CaseTone;
  label?: string;
}

export interface CaseCallout {
  /** 靶心锚点坐标（图片原始比例下的 0~100 百分比） */
  x: number;
  y: number;
  /** 标签位置，默认自动偏置在锚点上方或下方 */
  labelX?: number;
  labelY?: number;
  /** 4~16 字精炼标注，解释该画中元素对应的工程含义 */
  label: string;
  tone?: CaseTone;
}

export interface CaseArrow {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  label?: string;
  tone?: CaseTone;
}

export interface CaseFrameMotion {
  camera?: CaseCamera;
  spotlight?: CaseSpotlight;
  focusBox?: CaseFocusBox;
  /** 每幕 1~2 个核心标注，克制不遮挡画面主体 */
  callouts?: CaseCallout[];
  arrow?: CaseArrow;
  /** 简短状态徽章，如 "5 轮补丁堆积"、"对比总览" */
  badge?: string;
}

export interface NodeCaseMotionSpec {
  /** key 为 'case-1' | 'case-2' 等，value 为长度 4 的元组 [场景, 原来的做法, 怎么调整, 实际效果] */
  cases: Record<string, readonly [CaseFrameMotion, CaseFrameMotion, CaseFrameMotion, CaseFrameMotion]>;
  /** key 为 'compare-1' | 'compare-2' 等，value 为长度 3 的元组 [踩坑, 稳妥, 为什么] */
  compares: Record<string, readonly [CaseFrameMotion, CaseFrameMotion, CaseFrameMotion]>;
  /** key 为 'study-1' | 'study-2' 等，value 为长度 3 的元组 [问题, 做法, 经验] */
  studies: Record<string, readonly [CaseFrameMotion, CaseFrameMotion, CaseFrameMotion]>;
}
