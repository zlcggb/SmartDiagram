/* eslint-disable react-refresh/only-export-components */
import type { ReactElement } from 'react';
import { PIXEL_SCENES_PRO_01_02 } from './scenesPro01_02';
import { PIXEL_SCENES_PRO_03_04 } from './scenesPro03_04';
import { PIXEL_SCENES_PRO_05_06 } from './scenesPro05_06';

export interface PixelSceneRenderProps {
  frameIndex?: number;
  animate?: boolean;
}

export type PixelSceneComponent = (props: PixelSceneRenderProps) => ReactElement;

const ALL_PIXEL_SCENES: Readonly<Record<string, PixelSceneComponent>> = {
  ...PIXEL_SCENES_PRO_01_02,
  ...PIXEL_SCENES_PRO_03_04,
  ...PIXEL_SCENES_PRO_05_06,
};

export function hasPixelScene(src?: string | null): boolean {
  if (!src) return false;
  return Object.prototype.hasOwnProperty.call(ALL_PIXEL_SCENES, src.trim());
}

export interface PixelDynamicSceneProps {
  src: string;
  frameIndex?: number;
  animate?: boolean;
  className?: string;
}

export function PixelDynamicScene({
  src,
  frameIndex = 0,
  animate = true,
  className = 'block h-full w-full',
}: PixelDynamicSceneProps) {
  const Scene = ALL_PIXEL_SCENES[src.trim()];
  if (!Scene) return null;

  return (
    <div className={className}>
      <Scene frameIndex={frameIndex} animate={animate} />
    </div>
  );
}
