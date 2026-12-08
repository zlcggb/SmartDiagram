import type { StoryPinTone } from './types';

export interface SceneAlert {
  label: string;
  tone: 'bad' | 'good';
  w?: number;
  h?: number;
}

export interface RichScene {
  title: string;
  label: string;
  sublabel: string;
  narration: string;
  x: number;
  y: number;
  labelY: number;
  pinTone?: StoryPinTone;
  speaker: string;
  statusTag: string;
  speech: string;
  bubbleTone: 'bad' | 'good' | 'info';
  beamLabel?: string;
  alert?: SceneAlert;
}

export interface LessonStorySpec {
  alt: string;
  scenes: readonly [RichScene, RichScene, RichScene, RichScene];
  finale: {
    narration: string;
    speaker: string;
    speech: string;
  };
}
