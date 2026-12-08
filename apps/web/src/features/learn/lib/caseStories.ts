import caseArtwork from './caseArtwork.json';
import { getCaseFrameMotion, type CaseFrameMotion } from './caseMotions/index.ts';
import type { VisualCaseStudy, VisualPitfallCompare, VisualRealCase } from './types';

type FrameFocus = 'wide' | 'detail' | 'left' | 'right';
type FrameTone = 'neutral' | 'problem' | 'solution';
export type CaseFrameAspect = '3/2' | '1/1';

export interface CaseStoryFrame {
  label: string;
  text: string;
  src?: string;
  aspect?: CaseFrameAspect;
  focus?: FrameFocus;
  tone?: FrameTone;
  motion?: CaseFrameMotion;
}

export interface CaseStory {
  title: string;
  cover?: string;
  frames: CaseStoryFrame[];
  source?: { href: string; label: string };
}

interface NodeCaseArtwork {
  scenarios: string[];
  projects: string[];
  comparisons: Record<string, string>;
}

const artwork = new Map<string, NodeCaseArtwork>(Object.entries(caseArtwork));

export function realCaseStory(nodeId: string, item: VisualRealCase): CaseStory {
  const index = artwork.get(nodeId)?.scenarios.indexOf(item.title) ?? -1;
  const assetKey = index >= 0 ? `case-${index + 1}` : undefined;
  const asset = assetKey ? `/learn/cases/${nodeId}/${assetKey}` : undefined;
  const before = asset ? `${asset}-before.webp` : undefined;
  const after = asset ? `${asset}-after.webp` : undefined;
  const frames: CaseStoryFrame[] = [
    {
      label: '场景',
      text: item.scene,
      src: before,
      aspect: '3/2',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'cases', assetKey, 0) : undefined,
    },
    {
      label: '原来的做法',
      text: item.before,
      src: before,
      aspect: '3/2',
      focus: 'detail',
      tone: 'problem',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'cases', assetKey, 1) : undefined,
    },
    {
      label: '怎么调整',
      text: item.after,
      src: after,
      aspect: '3/2',
      tone: 'solution',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'cases', assetKey, 2) : undefined,
    },
    {
      label: '实际效果',
      text: item.result,
      src: after,
      aspect: '3/2',
      focus: 'detail',
      tone: 'solution',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'cases', assetKey, 3) : undefined,
    },
  ];

  return { title: item.title, cover: before, frames: frames.filter((frame) => frame.text?.trim()) };
}

export function pitfallStory(nodeId: string, item: VisualPitfallCompare, number: number): CaseStory {
  const comparisons = artwork.get(nodeId)?.comparisons ?? {};
  const index = Object.keys(comparisons).indexOf(item.bad);
  const assetKey = index >= 0 ? `compare-${index + 1}` : undefined;
  const src = assetKey ? `/learn/cases/${nodeId}/${assetKey}.webp` : undefined;
  const frames: CaseStoryFrame[] = [
    {
      label: '容易踩坑的做法',
      text: item.bad,
      src,
      aspect: '1/1',
      focus: 'left',
      tone: 'problem',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'compares', assetKey, 0) : undefined,
    },
    {
      label: '稳妥做法',
      text: item.good,
      src,
      aspect: '1/1',
      focus: 'right',
      tone: 'solution',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'compares', assetKey, 1) : undefined,
    },
    {
      label: '为什么',
      text: item.why,
      src,
      aspect: '1/1',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'compares', assetKey, 2) : undefined,
    },
  ];

  return {
    title: index >= 0 ? comparisons[item.bad] : `做法对比 ${number}`,
    cover: src,
    frames: frames.filter((frame) => frame.text?.trim()),
  };
}

export function projectCaseStory(nodeId: string, item: VisualCaseStudy): CaseStory {
  const index = artwork.get(nodeId)?.projects.indexOf(item.name) ?? -1;
  const assetKey = index >= 0 ? `study-${index + 1}` : undefined;
  const src = assetKey ? `/learn/cases/${nodeId}/${assetKey}.webp` : undefined;
  const frames: CaseStoryFrame[] = [
    {
      label: '要解决的问题',
      text: item.problem,
      src,
      aspect: '1/1',
      tone: 'problem',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'studies', assetKey, 0) : undefined,
    },
    {
      label: '它的做法',
      text: item.solution,
      src,
      aspect: '1/1',
      focus: 'detail',
      tone: 'solution',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'studies', assetKey, 1) : undefined,
    },
    {
      label: '可以借鉴的经验',
      text: item.takeaway,
      src,
      aspect: '1/1',
      tone: 'solution',
      motion: assetKey ? getCaseFrameMotion(nodeId, 'studies', assetKey, 2) : undefined,
    },
  ];

  return { title: item.name, cover: src, frames: frames.filter((frame) => frame.text?.trim()) };
}
