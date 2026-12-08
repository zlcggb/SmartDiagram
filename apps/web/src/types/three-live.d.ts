import type { DetailedHTMLProps, HTMLAttributes } from 'react';

declare global {
  interface ImportMetaEnv {
    readonly VITE_ENABLE_THREE_LIVE_CANVAS?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }

  interface ThreeLiveMeshClickDetail {
    meshIndex?: number;
    meshName?: string;
    nodeIndex?: number;
    distance?: number;
    hitPoint?: [number, number, number];
    normal?: [number, number, number];
  }

  interface ThreeLiveMeshPrimitive {
    baseColor?: number[];
    metallic?: number;
    roughness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
  }

  interface ThreeLiveMeshNode {
    name?: string;
    primitives?: ThreeLiveMeshPrimitive[];
  }

  interface ThreeLiveElement extends HTMLElement {
    executeScript(code: string): Promise<unknown>;
    toBlob(options?: { mimeType?: string; qualityArgument?: number }): Promise<Blob>;
    toBlob(type?: string, quality?: number): Promise<Blob>;
    toDataURL(type?: string, quality?: number): string;
    resetCamera?: () => void;
    jumpCameraToGoal?: () => void;
    getCameraOrbit?: () => {
      theta: number;
      phi: number;
      radius: number;
      toString(): string;
    };
    pauseAnimation?: () => void;
    playAnimation?: () => void;
    play?: () => void;
    pause?: () => void;
    getLoadedModel?: () => unknown;
    autoRotate?: boolean;
    cameraControls?: boolean;
    cameraOrbit?: string;
    selectedMesh?: string | null;
    outlineSelected?: boolean;
    viewer?: {
      meshes?: ThreeLiveMeshNode[];
      render?: () => void;
      start?: () => void;
      stop?: () => void;
      isVisible?: boolean;
    };
  }

  interface HTMLElementTagNameMap {
    'three-live': ThreeLiveElement;
  }
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'three-live': DetailedHTMLProps<
        HTMLAttributes<ThreeLiveElement> & {
          'allow-client-scripts'?: boolean | '';
          'camera-controls'?: boolean | '';
          'camera-orbit'?: string;
          'camera-target'?: string;
          'field-of-view'?: string;
          'auto-rotate'?: boolean | '';
          'auto-rotate-delay'?: string | number;
          'rotation-per-second'?: string;
          sandbox?: 'worker' | 'iframe';
          capabilities?: string;
          exposure?: string | number;
          'shadow-intensity'?: string | number;
          'shadow-softness'?: string | number;
          'shadow-maps'?: string;
          'selected-mesh'?: string;
          'outline-selected'?: boolean | '';
          'outline-color'?: string;
          ar?: boolean | '';
          'ar-modes'?: string;
          'ar-scale'?: 'auto' | 'fixed';
          'tone-mapping'?: string;
          src?: string;
          'ios-src'?: string;
          poster?: string;
        },
        ThreeLiveElement
      >;
    }
  }
}
