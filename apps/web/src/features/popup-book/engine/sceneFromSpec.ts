import * as THREE from 'three';
import { createBuiltinTexture, isBuiltinImage } from './builtins';
import { PAGE_DEPTH, PAGE_WIDTH, clamp } from './constants';
import {
  batchStock,
  makeKit,
  makeSceneItem,
  makeStandee,
  standeeWalkMotion,
  type Kit,
  type SceneItem,
} from './kit';
import type { PopupChapter, PopupLayer } from '../model/types';

export interface BuiltChapter {
  entry: PopupChapter;
  stage: THREE.Group;
  kit: Kit;
  items: Record<string, SceneItem>;
  hitKeys: Map<THREE.Object3D, string>;
  hitMeshes: THREE.Object3D[];
  motionTime: number;
  textures: THREE.Texture[];
  dispose: () => void;
}

function loadPlaceholderTexture(label: string): THREE.CanvasTexture {
  const can = document.createElement('canvas');
  can.width = 320;
  can.height = 420;
  const c = can.getContext('2d')!;
  c.fillStyle = 'rgba(223, 208, 170, 0.92)';
  c.strokeStyle = '#9c784c';
  c.lineWidth = 6;
  c.fillRect(18, 18, 284, 384);
  c.strokeRect(18, 18, 284, 384);
  c.fillStyle = '#5c4b36';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 24px "PingFang SC", sans-serif';
  c.fillText(label.slice(0, 10) || '图层', 160, 210, 240);
  const tx = new THREE.CanvasTexture(can);
  tx.encoding = THREE.sRGBEncoding;
  return tx;
}

function loadImageTexture(url: string, fallbackName: string): Promise<THREE.Texture> {
  if (!url) return Promise.resolve(loadPlaceholderTexture(fallbackName));
  if (isBuiltinImage(url)) {
    return Promise.resolve(createBuiltinTexture(url) || loadPlaceholderTexture(fallbackName));
  }
  return new Promise((resolve) => {
    const img = new Image();
    // 仅对外部跨域地址设置 anonymous，避免同源/data URL 产生多余 CORS 头问题
    if (/^https?:\/\//i.test(url) && !url.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      const tx = new THREE.Texture(img);
      tx.encoding = THREE.sRGBEncoding;
      tx.anisotropy = 4;
      tx.needsUpdate = true;
      resolve(tx);
    };
    img.onerror = () => {
      resolve(loadPlaceholderTexture(fallbackName));
    };
    img.src = url;
  });
}

function mapLayerCoords(layer: PopupLayer): { worldX: number; worldZ: number; h: number; yaw: number; lift: number } {
  const worldX = clamp(layer.x, -1, 1) * PAGE_WIDTH * 0.9;
  const worldZ = -PAGE_DEPTH / 2 + clamp(layer.depth, 0, 1) * PAGE_DEPTH;
  const h = clamp(layer.height, 0.4, 3.2);
  const yaw = layer.yaw ?? 0;
  const lift = clamp(layer.hang ?? 0, 0, 2.6);
  return { worldX, worldZ, h, yaw, lift };
}

export async function buildChapterFromSpec(
  chapter: PopupChapter,
  parent: THREE.Object3D,
  accentColor: string,
  cancelled: () => boolean,
): Promise<BuiltChapter> {
  const stage = new THREE.Group();
  stage.visible = false;
  parent.add(stage);

  const kit = makeKit(stage);
  const items: Record<string, SceneItem> = {};
  const hitKeys = new Map<THREE.Object3D, string>();
  const textures: THREE.Texture[] = [];

  const loaded = await Promise.all(
    chapter.layers.map(async (layer) => {
      const url = layer.imageUrl || layer.sourceAssetUrl || '';
      const tx = await loadImageTexture(url, layer.name);
      return { layer, tx };
    }),
  );

  if (cancelled()) {
    loaded.forEach(({ tx }) => tx.dispose());
    parent.remove(stage);
    kit.disposeMaterials();
    return {
      entry: chapter,
      stage,
      kit,
      items,
      hitKeys,
      hitMeshes: [],
      motionTime: 0,
      textures: [],
      dispose: () => {},
    };
  }

  loaded.forEach(({ layer, tx }, idx) => {
    textures.push(tx);
    const { worldX, worldZ, h, yaw, lift } = mapLayerCoords(layer);
    const standee = makeStandee(kit, tx, worldX, worldZ, h, yaw, undefined, lift);
    if (layer.motion && layer.motion !== 'none') {
      if (layer.motion === 'walk' && lift <= 0.01) {
        const targetWorldX =
          layer.motionTargetX !== undefined
            ? clamp(layer.motionTargetX, -1, 1) * PAGE_WIDTH * 0.9
            : clamp(
                worldX + (worldX >= 0 ? -0.95 : 0.95),
                -PAGE_WIDTH * 0.82,
                PAGE_WIDTH * 0.82,
              );
        kit.motions.push(
          standeeWalkMotion(standee.foot, standee.puppet, targetWorldX, idx * 0.9),
        );
      } else {
        kit.animateAtRest(standee.puppet, layer.motion, idx * 0.9);
      }
    }
    const item = makeSceneItem(standee.cutout, layer.id, 0.5, 1.04, accentColor);
    items[layer.id] = item;
    hitKeys.set(standee.cutout, layer.id);
  });

  kit.anchors.forEach((anc) => batchStock(anc, kit.pooledMaterial));

  const dispose = () => {
    Object.values(items).forEach((item) => item.dispose());
    textures.forEach((tx) => tx.dispose());
    stage.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          if (mat !== kit.pooledMaterial && !mat.userData?.hex) {
            mat.dispose();
          }
        });
        if (m.customDepthMaterial) m.customDepthMaterial.dispose();
      }
    });
    if (stage.parent) stage.parent.remove(stage);
    kit.disposeMaterials();
  };

  return {
    entry: chapter,
    stage,
    kit,
    items,
    hitKeys,
    hitMeshes: Array.from(hitKeys.keys()),
    motionTime: 0,
    textures,
    dispose,
  };
}
