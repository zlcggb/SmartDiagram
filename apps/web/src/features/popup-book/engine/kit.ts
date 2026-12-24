import * as THREE from 'three';
import { clamp, srgb, surfaceHeight } from './constants';
import type { PopupMotionKind } from '../model/types';

export type MotionFn = (sec: number, strength: number) => void;

const SIMPLE_MOTION_SPECS: Record<
  'bob' | 'float' | 'sway',
  ['position' | 'rotation', 'x' | 'y' | 'z', number, number]
> = {
  bob: ['position', 'y', 0.042, 3.8],
  float: ['position', 'y', 0.11, 4.8],
  sway: ['rotation', 'z', 0.045, 4.2],
};

export function paperMotion(
  node: THREE.Object3D,
  kind: PopupMotionKind,
  phase = 0,
): MotionFn | null {
  if (kind === 'none') return null;
  if (kind === 'bob' || kind === 'float' || kind === 'sway') {
    const [prop, axis, amp, period] = SIMPLE_MOTION_SPECS[kind];
    const target = node[prop];
    const rest = target[axis];
    return (sec: number, strength: number) => {
      const offset = Math.sin((sec * Math.PI * 2) / period + phase);
      target[axis] = rest + amp * strength * offset;
    };
  }

  const restX = node.position.x;
  const restY = node.position.y;
  const restZ = node.position.z;
  const restRotX = node.rotation.x;
  const restRotY = node.rotation.y;
  const restRotZ = node.rotation.z;
  const restScaleX = node.scale.x;
  const restScaleY = node.scale.y;
  const restScaleZ = node.scale.z;

  if (kind === 'walk') {
    return (sec: number, strength: number) => {
      const wander = sec * 0.85 + phase;
      const step = Math.sin(sec * 5.2 + phase);
      const scaleY = 1 + (Math.abs(step) - 0.5) * 0.08 * strength;
      const scaleX = 1 / scaleY;
      node.position.set(
        restX + Math.sin(wander) * 0.26 * strength,
        restY + Math.abs(step) * 0.085 * strength,
        restZ,
      );
      node.rotation.set(
        restRotX,
        restRotY + Math.cos(wander) * 0.16 * strength,
        restRotZ + step * 0.085 * strength,
      );
      node.scale.set(restScaleX * scaleX, restScaleY * scaleY, restScaleZ);
    };
  }

  if (kind === 'hop') {
    const period = 2.4;
    return (sec: number, strength: number) => {
      const u = (((sec + phase * 0.37) % period) + period) % period / period;
      let yOffset = 0;
      let rotZOffset = 0;
      let sy = 1;
      let sx = 1;

      if (u < 0.18) {
        const t = u / 0.18;
        const c = Math.sin(t * Math.PI * 0.5);
        sy = 1 - 0.14 * c * strength;
        sx = 1 + 0.12 * c * strength;
      } else if (u < 0.62) {
        const t = (u - 0.18) / 0.44;
        const arc = 4 * t * (1 - t);
        yOffset = arc * 0.16 * strength;
        sy = 1 + 0.08 * arc * strength;
        sx = 1 / sy;
        rotZOffset = Math.sin(t * Math.PI * 2) * 0.07 * strength;
      } else if (u < 0.76) {
        const t = (u - 0.62) / 0.14;
        const bounce = Math.sin(t * Math.PI);
        sy = 1 - 0.1 * bounce * strength;
        sx = 1 + 0.09 * bounce * strength;
      }

      node.position.set(restX, restY + yOffset, restZ);
      node.rotation.set(restRotX, restRotY, restRotZ + rotZOffset);
      node.scale.set(restScaleX * sx, restScaleY * sy, restScaleZ);
    };
  }

  if (kind === 'dance') {
    return (sec: number, strength: number) => {
      const beat = sec * 3.8 + phase;
      const squash = Math.sin(beat * 2) * 0.065 * strength;
      node.position.set(
        restX,
        restY + Math.abs(Math.sin(beat)) * 0.13 * strength,
        restZ,
      );
      node.rotation.set(
        restRotX,
        restRotY + Math.sin(beat * 0.5) * 0.24 * strength,
        restRotZ + Math.sin(beat) * 0.15 * strength,
      );
      node.scale.set(
        restScaleX * (1 - squash * 0.85),
        restScaleY * (1 + squash),
        restScaleZ,
      );
    };
  }

  // wave
  const period = 3.2;
  return (sec: number, strength: number) => {
    const u = (((sec + phase * 0.41) % period) + period) % period / period;
    const breath = Math.sin(sec * 2.2 + phase) * 0.03 * strength;
    let waveRot = 0;
    let waveLift = 0;
    if (u < 0.58) {
      const t = u / 0.58;
      const env = Math.sin(t * Math.PI);
      waveRot = Math.sin(t * Math.PI * 4) * 0.12 * env * strength;
      waveLift = 0.04 * env * strength;
    }
    node.position.set(restX, restY + waveLift, restZ);
    node.rotation.set(restRotX, restRotY, restRotZ + waveRot);
    node.scale.set(
      restScaleX * (1 - breath * 0.6),
      restScaleY * (1 + breath),
      restScaleZ,
    );
  };
}

/** 贴合书页弧面的单程巡游动画（翻到本页后滑向目标点并停驻轻呼吸，不再循环折返） */
export function standeeWalkMotion(
  foot: THREE.Group,
  puppet: THREE.Group,
  targetWorldX: number,
  phase = 0,
): MotionFn {
  foot.userData.movingStock = true;
  puppet.userData.movingStock = true;

  const startX = foot.position.x;
  const startRotY = foot.rotation.y;
  const restPuppetY = puppet.position.y;
  const restPuppetRotZ = puppet.rotation.z;
  const restScaleX = puppet.scale.x;
  const restScaleY = puppet.scale.y;
  const restScaleZ = puppet.scale.z;
  const dir = Math.sign(targetWorldX - startX) || 1;
  const startDelay = 0.45;
  const walkDuration = 3.8;
  const greetDuration = 1.4;
  const walkEnd = startDelay + walkDuration;
  const greetEnd = walkEnd + greetDuration;

  return (sec: number, strength: number) => {
    if (strength <= 0.0001 && sec <= 0.0001) {
      foot.position.x = startX;
      foot.position.y = surfaceHeight(startX);
      foot.rotation.y = startRotY;
      puppet.position.y = restPuppetY;
      puppet.rotation.z = restPuppetRotZ;
      puppet.scale.set(restScaleX, restScaleY, restScaleZ);
      return;
    }

    const breath = Math.sin(sec * 2.0 + phase) * 0.02 * strength;

    let progress = 0;
    let moveSpeed = 0;
    let moveDir = 0;
    let lookTilt = 0;

    if (sec < startDelay) {
      progress = 0;
    } else if (sec < walkEnd) {
      const t = (sec - startDelay) / walkDuration;
      progress = t * t * (3 - 2 * t);
      moveSpeed = Math.sin(t * Math.PI);
      moveDir = dir;
    } else if (sec < greetEnd) {
      const t = (sec - walkEnd) / greetDuration;
      progress = 1;
      lookTilt = Math.sin(t * Math.PI) * 0.06 * -dir;
    } else {
      progress = 1;
    }

    const curX = startX + (targetWorldX - startX) * progress;
    foot.position.x = curX;
    foot.position.y = surfaceHeight(curX);
    foot.rotation.y = startRotY + moveDir * 0.12 * moveSpeed * strength;

    const step = Math.sin(sec * 6.2 + phase);
    const scaleYFactor =
      1 + breath + (Math.abs(step) - 0.5) * 0.035 * moveSpeed * strength;
    puppet.position.y =
      restPuppetY + Math.abs(step) * 0.032 * moveSpeed * strength;
    puppet.rotation.z =
      restPuppetRotZ + (step * 0.048 * moveSpeed + lookTilt) * strength;
    puppet.scale.set(
      restScaleX / scaleYFactor,
      restScaleY * scaleYFactor,
      restScaleZ,
    );
  };
}

export function canvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tx = new THREE.CanvasTexture(canvas);
  tx.encoding = THREE.sRGBEncoding;
  tx.anisotropy = 4;
  return tx;
}

export interface Kit {
  root: THREE.Object3D;
  anchors: THREE.Group[];
  motions: MotionFn[];
  pooledMaterial: THREE.MeshStandardMaterial;
  stock: (hex: string) => THREE.MeshStandardMaterial;
  anchor: (x: number, z: number, baseY?: number) => THREE.Group;
  group: (parent: THREE.Object3D, x?: number, y?: number, z?: number) => THREE.Group;
  mesh: <G extends THREE.BufferGeometry, M extends THREE.Material>(
    parent: THREE.Object3D,
    geom: G,
    mat: M,
    x?: number,
    y?: number,
    z?: number,
  ) => THREE.Mesh<G, M>;
  box: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    rz?: number,
  ) => THREE.Mesh;
  card: (
    parent: THREE.Object3D,
    points: [number, number][],
    color: string,
    z?: number,
    thickness?: number,
  ) => THREE.Mesh;
  rod: (
    parent: THREE.Object3D,
    from: [number, number, number],
    to: [number, number, number],
    radius: number,
    color: string,
    sides?: number,
  ) => THREE.Mesh;
  animateAtRest: (node: THREE.Object3D, kind: PopupMotionKind, phase?: number) => void;
  disposeMaterials: () => void;
}

export function makeKit(root: THREE.Object3D): Kit {
  const paperMaterials = new Map<string, THREE.MeshStandardMaterial>();
  const pooledMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.0,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const anchors: THREE.Group[] = [];
  const motions: MotionFn[] = [];

  function stock(hex: string): THREE.MeshStandardMaterial {
    if (!paperMaterials.has(hex)) {
      const mat = new THREE.MeshStandardMaterial({
        color: srgb(hex),
        roughness: 0.93,
        metalness: 0.0,
        flatShading: true,
        side: THREE.DoubleSide,
      });
      mat.userData.hex = hex;
      paperMaterials.set(hex, mat);
    }
    return paperMaterials.get(hex)!;
  }

  function mesh<G extends THREE.BufferGeometry, M extends THREE.Material>(
    parent: THREE.Object3D,
    geom: G,
    mat: M,
    x = 0,
    y = 0,
    z = 0,
  ): THREE.Mesh<G, M> {
    const obj = new THREE.Mesh(geom, mat);
    obj.position.set(x, y, z);
    obj.castShadow = true;
    obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }

  function group(parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group {
    const node = new THREE.Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  }

  function box(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    rz = 0,
  ): THREE.Mesh {
    const obj = mesh(parent, new THREE.BoxGeometry(w, h, d), stock(color), x, y, z);
    obj.rotation.z = rz;
    return obj;
  }

  function card(
    parent: THREE.Object3D,
    points: [number, number][],
    color: string,
    z = 0,
    thickness = 0.032,
  ): THREE.Mesh {
    const shape = new THREE.Shape(points.map(([px, py]) => new THREE.Vector2(px, py)));
    return mesh(
      parent,
      new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 6 }),
      stock(color),
      0,
      0,
      z,
    );
  }

  function rod(
    parent: THREE.Object3D,
    from: [number, number, number],
    to: [number, number, number],
    radius: number,
    color: string,
    sides = 6,
  ): THREE.Mesh {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const len = b.clone().sub(a);
    const obj = mesh(
      parent,
      new THREE.CylinderGeometry(radius, radius, len.length(), sides),
      stock(color),
    );
    obj.position.copy(a).add(b).multiplyScalar(0.5);
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), len.normalize());
    return obj;
  }

  function anchor(x: number, z: number, baseY = 0): THREE.Group {
    const piece = group(root, x, baseY + surfaceHeight(x), z);
    anchors.push(piece);
    return piece;
  }

  function animateAtRest(node: THREE.Object3D, kind: PopupMotionKind, phase = 0): void {
    const fn = paperMotion(node, kind, phase);
    if (!fn) return;
    node.userData.movingStock = true;
    motions.push(fn);
  }

  function disposeMaterials(): void {
    paperMaterials.forEach((m) => m.dispose());
    paperMaterials.clear();
    pooledMaterial.dispose();
  }

  return {
    root,
    anchors,
    motions,
    pooledMaterial,
    stock,
    anchor,
    group,
    mesh,
    box,
    card,
    rod,
    animateAtRest,
    disposeMaterials,
  };
}

export function batchStock(anchor: THREE.Object3D, pooledMaterial: THREE.MeshStandardMaterial): void {
  anchor.updateMatrixWorld(true);
  const batches = new Map<THREE.Object3D, THREE.Mesh[]>();
  anchor.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const m = obj as THREE.Mesh;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (!mat.userData?.hex || mat.map) return;
    let pivot: THREE.Object3D | null = m.parent;
    while (pivot && pivot !== anchor && !pivot.userData.movingStock) {
      pivot = pivot.parent;
    }
    if (!pivot) pivot = anchor;
    if (!batches.has(pivot)) batches.set(pivot, []);
    batches.get(pivot)!.push(m);
  });

  for (const [pivot, list] of batches) {
    if (list.length < 2) continue;
    const inv = new THREE.Matrix4().copy(pivot.matrixWorld).invert();
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (const m of list) {
      const world = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
      const normalMat = new THREE.Matrix3().getNormalMatrix(world);
      const g = m.geometry;
      const pos = g.attributes.position as THREE.BufferAttribute;
      const norm = g.attributes.normal as THREE.BufferAttribute;
      const idx = g.index;
      const mirrored = world.determinant() < 0;
      const total = idx ? idx.count : pos.count;
      const linCol = (m.material as THREE.MeshStandardMaterial).color;
      for (let j = 0; j < total; j++) {
        const corner = j % 3;
        const kIdx = mirrored && corner ? j + 3 - 2 * corner : j;
        const vi = idx ? idx.getX(kIdx) : kIdx;
        v.fromBufferAttribute(pos, vi).applyMatrix4(world);
        positions.push(v.x, v.y, v.z);
        n.fromBufferAttribute(norm, vi).applyMatrix3(normalMat).normalize();
        normals.push(n.x, n.y, n.z);
        colors.push(linCol.r, linCol.g, linCol.b);
      }
    }
    list.forEach((m) => {
      if (m.parent) m.parent.remove(m);
      m.geometry.dispose();
    });
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const merged = new THREE.Mesh(geom, pooledMaterial);
    merged.castShadow = true;
    merged.receiveShadow = true;
    pivot.add(merged);
  }
}

export interface SceneItem {
  mesh: THREE.Mesh;
  pin: THREE.Vector3;
  layerId: string;
  printedAt: (uv?: THREE.Vector2) => boolean;
  setGlow: (level: number) => void;
  dispose: () => void;
}

export function makeSceneItem(
  mesh: THREE.Mesh,
  layerId: string,
  pinX = 0.5,
  pinY = 0.82,
  highlightColor = '#f6c972',
): SceneItem {
  const geometry = mesh.geometry;
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox!;
  const { min, max } = bb;
  const w = max.x - min.x;
  const h = max.y - min.y;
  const pin = new THREE.Vector3(min.x + w * pinX, min.y + h * pinY, max.z + 0.04);
  const mat = mesh.material as THREE.MeshStandardMaterial;
  const image = mat.map?.image as HTMLImageElement | HTMLCanvasElement | undefined;

  if (!image) {
    const center = bb.getCenter(new THREE.Vector3());
    const shellMats: THREE.MeshBasicMaterial[] = [];
    const shells = [1.018, 1.038].map((scale) => {
      const light = new THREE.MeshBasicMaterial({
        color: srgb(highlightColor),
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
      });
      shellMats.push(light);
      const shell = new THREE.Mesh(geometry, light);
      shell.position.copy(center).multiplyScalar(1 - scale);
      shell.scale.setScalar(scale);
      shell.userData.halo = true;
      mesh.add(shell);
      return shell;
    });
    return {
      mesh,
      pin,
      layerId,
      printedAt: () => true,
      setGlow(level: number) {
        shells.forEach((s, idx) => {
          s.visible = level > 0.02;
          shellMats[idx].opacity = level * [0.22, 0.11][idx];
        });
      },
      dispose() {
        shellMats.forEach((m) => m.dispose());
      },
    };
  }

  let alpha: Uint8ClampedArray | null = null;
  let maskW = 2;
  let maskH = 2;
  let glowMat: THREE.MeshBasicMaterial | null = null;
  let halo: THREE.Mesh | null = null;
  let glowTex: THREE.CanvasTexture | null = null;

  try {
    const density = 120;
    const mask = document.createElement('canvas');
    mask.width = Math.max(2, Math.min(512, Math.ceil(w * density)));
    mask.height = Math.max(2, Math.min(512, Math.ceil(h * density)));
    maskW = mask.width;
    maskH = mask.height;
    const ink = mask.getContext('2d');
    if (ink) {
      ink.drawImage(image, 0, 0, mask.width, mask.height);
      const pad = 20;
      const canvas = document.createElement('canvas');
      canvas.width = mask.width + 2 * pad;
      canvas.height = mask.height + 2 * pad;
      const light = canvas.getContext('2d');
      if (light) {
        light.shadowColor = highlightColor;
        light.shadowBlur = 13;
        light.drawImage(mask, pad, pad);
        light.shadowColor = '#ffe7ad';
        light.shadowBlur = 4;
        light.drawImage(mask, pad, pad);
        light.shadowBlur = 0;
        light.shadowColor = 'transparent';
        light.globalCompositeOperation = 'destination-out';
        light.drawImage(mask, pad, pad);
        glowTex = canvasTexture(canvas);
        glowMat = new THREE.MeshBasicMaterial({
          map: glowTex,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const scaleX = w / mask.width;
        const scaleY = h / mask.height;
        halo = new THREE.Mesh(
          new THREE.PlaneGeometry(w + 2 * pad * scaleX, h + 2 * pad * scaleY),
          glowMat,
        );
        halo.position.set((min.x + max.x) / 2, (min.y + max.y) / 2, min.z - 0.015);
        halo.userData.halo = true;
        mesh.add(halo);
      }
      alpha = ink.getImageData(0, 0, mask.width, mask.height).data;
    }
  } catch {
    // 跨域无 CORS 许可时跳过 alpha 像素拾取与轮廓光晕
    alpha = null;
  }

  return {
    mesh,
    pin,
    layerId,
    printedAt(uv?: THREE.Vector2) {
      if (!uv || !alpha) return true;
      const x = clamp(Math.floor(uv.x * maskW), 0, maskW - 1);
      const y = clamp(Math.floor((1 - uv.y) * maskH), 0, maskH - 1);
      return alpha[4 * (y * maskW + x) + 3] > 50;
    },
    setGlow(level: number) {
      if (!halo || !glowMat) return;
      halo.visible = level > 0.02;
      glowMat.opacity = level * 0.72;
    },
    dispose() {
      glowTex?.dispose();
      glowMat?.dispose();
      halo?.geometry.dispose();
    },
  };
}

export function makeStandee(
  k: Kit,
  texture: THREE.Texture,
  x: number,
  z: number,
  h: number,
  yaw = 0,
  tabColor = '#b89f72',
  lift = 0,
): { foot: THREE.Group; puppet: THREE.Group; cutout: THREE.Mesh; width: number } {
  const foot = k.anchor(x, z);
  foot.rotation.y = yaw;
  const puppet = k.group(foot);
  const img = texture.image as { width?: number; height?: number } | undefined;
  const ratio = img && img.width && img.height ? img.width / img.height : 0.75;
  const w = h * ratio;

  const cutoutMat = new THREE.MeshStandardMaterial({
    map: texture,
    side: THREE.DoubleSide,
    alphaTest: 0.42,
    roughness: 0.9,
    metalness: 0,
    emissive: srgb('#261d13'),
    emissiveIntensity: 0.12,
  });
  const cutout = k.mesh(puppet, new THREE.PlaneGeometry(w, h), cutoutMat, 0, lift + h / 2, 0.025);
  cutout.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: texture,
    alphaTest: 0.42,
  });

  if (lift > 0.01) {
    // 悬挂件：小方底座 + 细纸丝把立牌撑到空中（纸丝放在 puppet 内，随动效一起摇摆）
    k.box(foot, 0, 0.012, 0, 0.16, 0.024, 0.16, tabColor);
    k.rod(puppet, [0, 0, 0.004], [0, lift + h * 0.18, 0.004], 0.013, '#9e8d6c', 4);
  } else {
    // 底部折叠粘贴折耳在 foot；背面三角卡纸撑随 puppet 移动避免动作时露出悬空支撑柱
    k.box(foot, 0, 0.016, -0.12, Math.min(w * 0.56, 0.72), 0.03, 0.36, tabColor);
    const gusset = k.group(puppet, 0, 0, -0.006);
    gusset.rotation.y = Math.PI / 2;
    k.card(gusset, [[0, 0], [0.34, 0], [0, h * 0.42]], tabColor, -0.022, 0.044);
  }

  // 如果立牌宽度横跨 x=0 书脊，开启跨页分割避免翻页穿模
  const projectedHalfW = (w * Math.abs(Math.cos(yaw))) / 2;
  if (Math.abs(x) < projectedHalfW + 0.05) {
    foot.userData.hingedAtSpine = true;
  }

  return { foot, puppet, cutout, width: w };
}
