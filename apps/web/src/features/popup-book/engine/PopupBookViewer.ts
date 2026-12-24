import * as THREE from 'three';
import { makeBook, type BookHandle } from './book';
import {
  BOARD_CENTER,
  GLOW_FADE_CLOSURE,
  HINGE_HEIGHT,
  clamp,
  srgb,
} from './constants';
import {
  coverPageFrame,
  disposeFolds,
  foldSide,
  pagePose,
  prepareFolds,
  type FoldFace,
} from './fold';
import { buildChapterFromSpec, type BuiltChapter } from './sceneFromSpec';
import { createCoverTexture } from './cover';
import { loadArtImage, loadPageArts } from './textures';
import type { PopupBookLocale, PopupBookSpec, PopupHotspot, PopupLayer } from '../model/types';

export type CoverState = 'front' | 'back' | null;

export interface PopupBookViewerOptions {
  editable?: boolean;
  startCovered?: boolean;
  /** 本地录制模式：关闭内部 rAF/定时器自转，仅由 renderDeterministicFrame 同步推进 */
  deterministic?: boolean;
  locale?: PopupBookLocale;
  onHotspot?: (hotspot: PopupHotspot, layer: PopupLayer, chapterIndex: number) => void;
  onSelectLayer?: (layerId: string | null, chapterIndex: number) => void;
  onPageChange?: (chapterIndex: number, progress: number, timeline: number) => void;
  onCoverChange?: (cover: CoverState) => void;
}

interface ChapterRuntime extends BuiltChapter {
  faces: FoldFace[] | null;
}

export interface PinOverlayItem {
  key: string;
  layerId: string;
  chapterIndex: number;
  title: string;
  x: number;
  y: number;
  highlighted: boolean;
  visible: boolean;
}

export class PopupBookViewer {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private roll: THREE.Group;
  private root: THREE.Group;
  private floor: THREE.Mesh;
  private hemi: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private spec: PopupBookSpec;
  private locale: PopupBookLocale = 'zh';
  private options: PopupBookViewerOptions;
  private book: BookHandle | null = null;
  private coverTextures: [THREE.CanvasTexture, THREE.CanvasTexture] | null = null;
  private chapters: ChapterRuntime[] = [];
  private buildVersion = 0;

  private width = 1;
  private height = 1;
  private pos = 0;
  private closed = 0;
  private cover: CoverState = null;
  private coverEdge: 'front' | 'back' = 'front';
  private transition = false;
  private readonly seatYaw = 0.08;
  private yaw = 0.08;
  private pitch = 0.02;
  private wantYaw = 0.08;
  private wantPitch = 0.02;
  private readerZoom = 0.94;
  private paused = false;
  private resting = true;
  private ready = false;
  private deterministic = false;
  private highlightId: string | null = null;
  private selectedLayerId: string | null = null;
  private frameId = 0;
  private pulseTimer = 0;
  private animId = 0;
  private coverAnimId = 0;
  private motionFrameCount = 0;
  private lastPinsKey = '';
  private lastTime = performance.now();
  private disposed = false;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private projected = new THREE.Vector3();
  private resizeObserver: ResizeObserver;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinch: { dist: number; zoom: number } | null = null;
  private drag: {
    id: number;
    x: number;
    y: number;
    dx: number;
    p: number;
    startTimeline: number;
    mode: 'undecided' | 'turn' | 'orbit';
    yaw: number;
    pitch: number;
    itemKey: string | null;
    onBook: boolean;
    moved: boolean;
  } | null = null;

  private onPinsUpdate?: (pins: PinOverlayItem[]) => void;

  constructor(
    canvas: HTMLCanvasElement,
    spec: PopupBookSpec,
    options: PopupBookViewerOptions & { onPinsUpdate?: (pins: PinOverlayItem[]) => void } = {},
  ) {
    this.canvas = canvas;
    this.spec = spec;
    this.locale = options.locale ?? 'zh';
    this.options = options;
    this.deterministic = Boolean(options.deterministic);
    this.onPinsUpdate = options.onPinsUpdate;
    if (options.startCovered) {
      this.closed = 1;
      this.cover = 'front';
      this.coverEdge = 'front';
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const maxDpr = this.deterministic ? 3 : 2.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0, 0);
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(33, 1, 1, 85);
    this.roll = new THREE.Group();
    this.root = new THREE.Group();
    this.scene.add(this.roll);
    this.roll.add(this.root);

    this.hemi = new THREE.HemisphereLight(srgb('#fff3dc'), srgb('#4b3d2e'), 0.68);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight(srgb('#ffe5bc'), 1.12);
    this.keyLight.position.set(-5.2, 8.8, 5.4);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.normalBias = 0.018;
    this.keyLight.shadow.bias = -0.00025;
    Object.assign(this.keyLight.shadow.camera, {
      left: -8,
      right: 8,
      top: 7,
      bottom: -7,
      near: 0.3,
      far: 25,
    });
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(srgb('#9ab5bd'), 0.24);
    this.rimLight.position.set(5.4, 4.2, -4.8);
    this.scene.add(this.rimLight);

    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.ShadowMaterial({ opacity: 0.36 }),
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -0.44;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) {
      this.resizeObserver.observe(canvas.parentElement);
    } else {
      this.resizeObserver.observe(canvas);
    }

    this.resize();
    void this.rebuildFromSpec(spec, true);
  }

  public setSpec(spec: PopupBookSpec): void {
    if (this.disposed) return;
    this.spec = spec;
    void this.rebuildFromSpec(spec, false);
  }

  public setLocale(locale: PopupBookLocale): void {
    if (this.disposed || this.locale === locale) return;
    this.locale = locale;
    void this.rebuildFromSpec(this.spec, false);
  }

  public isReady(): boolean {
    return this.ready && !this.disposed;
  }

  /** 确定性渲染指定时间轴与章内动画秒数（用于本地离线合成视频，零掉帧） */
  public renderDeterministicFrame(timeline: number, motionSeconds: number): void {
    if (this.disposed || !this.ready) return;
    this.yaw = this.wantYaw;
    this.pitch = this.wantPitch;
    this.setTimeline(timeline);
    this.updateCamera();

    const maxIdx = Math.max(0, this.chapters.length - 1);
    const activeIdx = Math.round(this.pos);
    const active = this.chapters[activeIdx];
    const isRestingSpread =
      this.closed <= 0.0005 &&
      timeline >= 0 &&
      timeline <= maxIdx &&
      Math.abs(timeline - activeIdx) < 0.0005;

    const pins: PinOverlayItem[] = [];
    if (active) {
      if (isRestingSpread && active.kit.motions.length > 0) {
        active.motionTime = Math.max(0, motionSeconds);
        const strength = THREE.MathUtils.smoothstep(active.motionTime, 0, 0.8);
        for (const fn of active.kit.motions) fn(active.motionTime, strength);
      }
      this.renderer.shadowMap.needsUpdate = true;

      const closure = Math.max(this.closed, Math.abs(this.pos - activeIdx));
      if (closure < GLOW_FADE_CLOSURE) {
        const vis = 1 - THREE.MathUtils.smoothstep(closure, 0, GLOW_FADE_CLOSURE);
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.cos((motionSeconds * Math.PI * 2) / 4.2));
        for (const layer of active.entry.layers) {
          const item = active.items[layer.id];
          if (!item) continue;
          const isFocus = this.highlightId === layer.id || this.selectedLayerId === layer.id;
          item.setGlow(vis * (isFocus ? 1.1 : pulse * 0.35));
          if (isRestingSpread && active.stage.visible && layer.hotspot) {
            item.mesh.localToWorld(this.projected.copy(item.pin)).project(this.camera);
            pins.push({
              key: `${active.entry.id}:${layer.id}`,
              layerId: layer.id,
              chapterIndex: activeIdx,
              title: layer.hotspot.title || layer.name,
              x: ((this.projected.x + 1) * this.width) / 2,
              y: ((1 - this.projected.y) * this.height) / 2,
              highlighted: isFocus,
              visible: this.projected.z >= -1 && this.projected.z <= 1,
            });
          }
        }
      }
    }

    this.lastPinsKey = '';
    this.onPinsUpdate?.(pins);
    this.renderer.render(this.scene, this.camera);
  }

  public setSelectedLayer(layerId: string | null): void {
    this.selectedLayerId = layerId;
    this.requestRender();
  }

  public setHighlightedLayer(layerId: string | null): void {
    if (this.highlightId === layerId) return;
    this.highlightId = layerId;
    this.requestRender();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      clearTimeout(this.pulseTimer);
    } else {
      this.requestRender();
    }
  }

  public resetView(): void {
    this.wantYaw = this.seatYaw;
    this.wantPitch = 0.02;
    this.readerZoom = 0.94;
    this.requestRender();
  }

  public setProgress(progress: number): void {
    if (this.cover || this.transition || this.disposed) return;
    this.stopTurn();
    this.showPose(progress, 0, this.coverEdge);
  }

  public goToChapter(index: number, onComplete?: () => void, fast = false): void {
    if (this.disposed) return;
    const maxIdx = Math.max(0, this.spec.chapters.length - 1);
    const target = clamp(index, 0, maxIdx);
    if (this.cover !== null || this.closed > 0.001) {
      this.animateCover(
        true,
        this.cover ?? this.coverEdge,
        () => {
          if (!this.disposed) this.goToChapter(target, onComplete, fast);
        },
        fast,
      );
      return;
    }
    this.stopTurn();
    const start = this.pos;
    const dist = Math.abs(target - start);
    if (dist < 0.004) {
      this.showPose(target, 0, this.coverEdge);
      onComplete?.();
      return;
    }
    const duration = fast
      ? Math.min(550, 220 + 260 * dist)
      : Math.min(1100, 360 + 580 * dist);
    let begin: number | null = null;
    const tick = (now: number) => {
      if (this.disposed) return;
      if (begin === null) begin = now;
      const t = Math.min(1, (now - begin) / duration);
      const s = t * t * (3 - 2 * t);
      this.showPose(start + (target - start) * s, 0, this.coverEdge);
      if (t < 1) {
        this.animId = requestAnimationFrame(tick);
      } else {
        this.animId = 0;
        onComplete?.();
      }
    };
    this.animId = requestAnimationFrame(tick);
  }

  public openCover(onComplete?: () => void, fast = false): void {
    if (this.cover === null && this.closed <= 0.001) return;
    this.animateCover(true, this.cover ?? this.coverEdge, onComplete, fast);
  }

  public closeToFront(fast = false): void {
    if (this.disposed) return;
    if (this.cover === 'front' && this.closed >= 0.999 && !this.transition) return;
    if (this.cover === 'back' || (this.closed > 0.001 && this.coverEdge === 'back')) {
      this.animateCover(
        true,
        'back',
        () => {
          if (!this.disposed) this.closeToFront(true);
        },
        true,
      );
      return;
    }
    if (this.pos > 0.01) {
      this.goToChapter(
        0,
        () => {
          if (!this.disposed) this.animateCover(false, 'front', undefined, fast);
        },
        fast,
      );
    } else {
      this.animateCover(false, 'front', undefined, fast);
    }
  }

  public closeToBack(fast = false): void {
    if (this.disposed) return;
    const maxIdx = Math.max(0, this.chapters.length - 1);
    if (this.cover === 'back' && this.closed >= 0.999 && !this.transition) return;
    if (this.cover === 'front' || (this.closed > 0.001 && this.coverEdge === 'front')) {
      this.animateCover(
        true,
        'front',
        () => {
          if (!this.disposed) this.closeToBack(true);
        },
        true,
      );
      return;
    }
    if (this.pos < maxIdx - 0.01) {
      this.goToChapter(
        maxIdx,
        () => {
          if (!this.disposed) this.animateCover(false, 'back', undefined, fast);
        },
        fast,
      );
    } else {
      this.animateCover(false, 'back', undefined, fast);
    }
  }

  public closeCover(): void {
    this.closeToFront();
  }

  public setTimeline(value: number): void {
    if (this.disposed) return;
    this.stopTurn();
    this.stopCoverAnim();
    const maxIdx = Math.max(0, this.chapters.length - 1);
    const t = clamp(value, -1, maxIdx + 1);
    if (t < 0) {
      const nextCover: CoverState = t <= -0.98 ? 'front' : null;
      if (this.cover !== nextCover) {
        this.cover = nextCover;
        this.options.onCoverChange?.(nextCover);
      }
      this.showPose(0, -t, 'front');
    } else if (t > maxIdx) {
      const nextCover: CoverState = t >= maxIdx + 0.98 ? 'back' : null;
      if (this.cover !== nextCover) {
        this.cover = nextCover;
        this.options.onCoverChange?.(nextCover);
      }
      this.showPose(maxIdx, t - maxIdx, 'back');
    } else {
      if (this.cover !== null) {
        this.cover = null;
        this.options.onCoverChange?.(null);
      }
      this.showPose(t, 0, this.coverEdge);
    }
  }

  public commitTimeline(value: number): void {
    if (this.disposed) return;
    const maxIdx = Math.max(0, this.chapters.length - 1);
    const t = clamp(value, -1, maxIdx + 1);
    if (t <= -0.45) {
      this.animateCover(false, 'front');
    } else if (t < 0) {
      this.animateCover(true, 'front');
    } else if (t >= maxIdx + 0.45) {
      this.animateCover(false, 'back');
    } else if (t > maxIdx) {
      this.animateCover(true, 'back');
    } else {
      this.goToChapter(Math.round(t));
    }
  }

  public pickLayer(clientX: number, clientY: number): string | null {
    return this.pickTarget(clientX, clientY).itemKey;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.buildVersion++;
    this.stopTurn();
    this.stopCoverAnim();
    if (this.frameId) cancelAnimationFrame(this.frameId);
    clearTimeout(this.pulseTimer);
    this.resizeObserver.disconnect();
    this.unbindEvents();
    this.disposeContent();
    this.floor.geometry.dispose();
    (this.floor.material as THREE.Material).dispose();
    this.renderer.dispose();
  }

  private disposeContent(): void {
    for (const ch of this.chapters) {
      disposeFolds(ch.faces);
      ch.faces = null;
      ch.dispose();
    }
    this.chapters = [];
    if (this.book) {
      this.book.dispose();
      this.book = null;
    }
    if (this.coverTextures) {
      this.coverTextures[0].dispose();
      this.coverTextures[1].dispose();
      this.coverTextures = null;
    }
  }

  private async rebuildFromSpec(spec: PopupBookSpec, resetPos: boolean): Promise<void> {
    const version = ++this.buildVersion;
    const prevPos = resetPos ? 0 : clamp(this.pos, 0, Math.max(0, spec.chapters.length - 1));
    const prevClosed = this.closed;
    const prevEdge = this.coverEdge;

    const [arts, coverArt] = await Promise.all([
      loadPageArts(spec),
      spec.cover?.art ? loadArtImage(spec.cover.art) : Promise.resolve(null),
    ]);
    if (version !== this.buildVersion || this.disposed) return;

    const newCovers: [THREE.CanvasTexture, THREE.CanvasTexture] = [
      createCoverTexture(spec, false, coverArt, this.locale),
      createCoverTexture(spec, true, coverArt, this.locale),
    ];
    const newBook = makeBook(this.root, spec, newCovers, arts);

    const built: ChapterRuntime[] = [];
    try {
      const results = await Promise.all(
        spec.chapters.map((ch) =>
          buildChapterFromSpec(ch, newBook.pages, spec.theme.accent, () => version !== this.buildVersion || this.disposed),
        ),
      );
      if (version !== this.buildVersion || this.disposed) {
        results.forEach((r) => r.dispose());
        newBook.dispose();
        newCovers[0].dispose();
        newCovers[1].dispose();
        return;
      }
      results.forEach((r) => built.push({ ...r, faces: null }));
    } catch {
      newBook.dispose();
      newCovers[0].dispose();
      newCovers[1].dispose();
      return;
    }

    this.disposeContent();
    this.coverTextures = newCovers;
    this.book = newBook;
    this.chapters = built;
    this.ready = true;
    this.showPose(prevPos, prevClosed, prevEdge);
    if (this.deterministic) {
      const tl = prevClosed > 0 ? (prevEdge === 'front' ? -prevClosed : Math.max(0, built.length - 1) + prevClosed) : prevPos;
      this.renderDeterministicFrame(tl, 0);
    }
  }

  private getFolds(ch: ChapterRuntime): FoldFace[] {
    if (!ch.faces && this.book) {
      ch.faces = prepareFolds(ch.kit.anchors, this.book.pages);
    }
    return ch.faces || [];
  }

  private showPose(p: number, closure = this.closed, edge: 'front' | 'back' = this.coverEdge): void {
    const maxIdx = Math.max(0, this.chapters.length - 1);
    this.pos = clamp(p, 0, maxIdx);
    this.closed = clamp(closure, 0, 1);
    this.coverEdge = edge;

    const sideSign = edge === 'back' ? 1 : -1;
    this.roll.position.set(0, HINGE_HEIGHT, 0);
    this.roll.rotation.z = 0;
    this.root.position.set(sideSign * BOARD_CENTER * this.closed, -HINGE_HEIGHT, 0);

    const outgoing = Math.floor(this.pos);
    const f = this.pos - outgoing;
    this.renderer.shadowMap.needsUpdate = true;
    this.book?.display(this.pos, this.closed, edge);
    this.resting = f === 0 && this.closed === 0;
    const last = Math.max(1, this.chapters.length - 1);
    const progress = clamp(this.pos / last, 0, 1);

    this.chapters.forEach((chapter, i) => {
      chapter.stage.visible = this.resting && i === outgoing;
      if (chapter.stage.visible && chapter.kit.motions.length && chapter.faces) {
        disposeFolds(chapter.faces);
        chapter.faces = null;
      }
      const inTurn = f > 0 && (i === outgoing || i === outgoing + 1);
      const atCover = this.closed > 0 && this.closed < 1 && i === outgoing;
      if (!inTurn && !atCover) {
        if (chapter.faces) {
          for (const face of chapter.faces) face.group.visible = false;
        }
        // 彻底离开本页或合上封面后复位单程动作，确保下次翻回重新触发
        if (!chapter.stage.visible && chapter.motionTime > 0) {
          chapter.motionTime = 0;
          for (const fn of chapter.kit.motions) fn(0, 0);
          if (chapter.faces) {
            disposeFolds(chapter.faces);
            chapter.faces = null;
          }
        }
        return;
      }
      for (const face of this.getFolds(chapter)) {
        if (atCover) {
          const share = face.side === -1 ? 0.22 + 0.56 * progress : 0.78 - 0.56 * progress;
          foldSide(face, coverPageFrame(face.side, edge, this.closed, share), this.closed);
        } else {
          const leaving = i === outgoing;
          const travels = leaving ? face.side === 1 : face.side === -1;
          foldSide(face, pagePose(face.side, travels, f), leaving ? f : 1 - f);
        }
      }
    });

    const timeline =
      this.closed > 0 ? (edge === 'front' ? -this.closed : maxIdx + this.closed) : this.pos;
    this.options.onPageChange?.(Math.round(this.pos), this.pos, timeline);
    this.requestRender();
  }

  private updateCamera(): void {
    const aspect = this.width / Math.max(1, this.height);
    const mobile = this.width < 720 && this.height > this.width;
    const spreadY = mobile ? 0.72 : 1.12;
    // 桌面：按宽高比平滑适配；竖屏手机适当拉近镜头放大书本，确保主体与立牌清晰饱满
    const spreadDist = mobile
      ? Math.max(13.2, 14.8 / aspect)
      : Math.max(14.8, 23 / Math.pow(aspect, 0.9));
    const coverDist = mobile
      ? Math.max(14.5, 10.2 / aspect)
      : Math.max(15.0, 12.8 / aspect);
    const dist =
      THREE.MathUtils.lerp(spreadDist, coverDist, this.closed) +
      4.2 * Math.sin(this.closed * Math.PI);
    const targetY =
      THREE.MathUtils.lerp(spreadY, -0.25, this.closed) +
      2.0 * Math.sin(this.closed * Math.PI);
    const angle = THREE.MathUtils.lerp((mobile ? 0.44 : 0.42) + this.pitch, 1.04, this.closed);
    const coverYaw = this.coverEdge === 'back' ? 0.08 : -0.08;
    const viewYaw = THREE.MathUtils.lerp(this.yaw, coverYaw, this.closed);
    const zoom = THREE.MathUtils.lerp(this.readerZoom, 1, this.closed);
    if (this.camera.zoom !== zoom) {
      this.camera.zoom = zoom;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(
      Math.sin(viewYaw) * Math.cos(angle) * dist,
      targetY + Math.sin(angle) * dist,
      Math.cos(viewYaw) * Math.cos(angle) * dist,
    );
    this.camera.lookAt(0, targetY, 0);
    this.camera.updateMatrixWorld();
  }

  private renderFrame = (now = performance.now()): void => {
    this.frameId = 0;
    if (this.disposed) return;

    const dt = Math.min(60, Math.max(0, now - this.lastTime));
    this.lastTime = now;

    const ease = 1 - Math.exp(-dt / 65);
    this.yaw += (this.wantYaw - this.yaw) * ease;
    this.pitch += (this.wantPitch - this.pitch) * ease;
    this.updateCamera();

    const activeIdx = Math.round(this.pos);
    const active = this.chapters[activeIdx];
    const pins: PinOverlayItem[] = [];

    let hasActiveMotion = false;
    if (active) {
      const moving =
        active.kit.motions.length > 0 && this.resting && !this.paused && !document.hidden;
      hasActiveMotion = moving;
      if (moving) {
        active.motionTime += dt / 1000;
        const strength = THREE.MathUtils.smoothstep(active.motionTime, 0, 0.8);
        for (const fn of active.kit.motions) fn(active.motionTime, strength);
        if (++this.motionFrameCount % 2 === 0) {
          this.renderer.shadowMap.needsUpdate = true;
        }
      }

      const closure = Math.max(this.closed, Math.abs(this.pos - activeIdx));
      const showPins =
        !this.cover && !this.transition && Math.abs(this.pos - activeIdx) < 0.01;
      if (closure < GLOW_FADE_CLOSURE) {
        const vis = 1 - THREE.MathUtils.smoothstep(closure, 0, GLOW_FADE_CLOSURE);
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.cos((now * Math.PI * 2) / 4200));
        for (const layer of active.entry.layers) {
          const item = active.items[layer.id];
          if (!item) continue;
          const isFocus = this.highlightId === layer.id || this.selectedLayerId === layer.id;
          item.setGlow(vis * (isFocus ? 1.1 : pulse * 0.35));
          if (showPins && active.stage.visible && layer.hotspot) {
            item.mesh.localToWorld(this.projected.copy(item.pin)).project(this.camera);
            pins.push({
              key: `${active.entry.id}:${layer.id}`,
              layerId: layer.id,
              chapterIndex: activeIdx,
              title: layer.hotspot.title || layer.name,
              x: ((this.projected.x + 1) * this.width) / 2,
              y: ((1 - this.projected.y) * this.height) / 2,
              highlighted: isFocus,
              visible: this.projected.z >= -1 && this.projected.z <= 1,
            });
          }
        }
      }
    }

    const pinsKey = pins
      .map(
        (p) =>
          `${p.key}:${Math.round(p.x)}:${Math.round(p.y)}:${p.highlighted ? 1 : 0}:${p.visible ? 1 : 0}`,
      )
      .join('|');
    if (pinsKey !== this.lastPinsKey) {
      this.lastPinsKey = pinsKey;
      this.onPinsUpdate?.(pins);
    }
    this.renderer.render(this.scene, this.camera);

    const needsOrbit =
      Math.abs(this.wantYaw - this.yaw) > 0.001 ||
      Math.abs(this.wantPitch - this.pitch) > 0.001;
    if (hasActiveMotion || needsOrbit) {
      clearTimeout(this.pulseTimer);
      this.requestRender();
    } else if (this.resting && !this.paused && !document.hidden) {
      clearTimeout(this.pulseTimer);
      this.pulseTimer = window.setTimeout(() => this.requestRender(), 32);
    }
  };

  private requestRender(): void {
    if (this.deterministic) return;
    if (!this.frameId && !this.paused && !this.disposed) {
      this.frameId = requestAnimationFrame(this.renderFrame);
    }
  }

  private stopTurn(): void {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.animId = 0;
  }

  private stopCoverAnim(): void {
    if (this.coverAnimId) cancelAnimationFrame(this.coverAnimId);
    this.coverAnimId = 0;
    this.transition = false;
  }

  private animateCover(
    opening: boolean,
    edge: 'front' | 'back' = this.coverEdge,
    onComplete?: () => void,
    fast = false,
  ): void {
    if (this.disposed) return;
    this.stopTurn();
    this.stopCoverAnim();
    this.transition = true;
    this.coverEdge = edge;
    const maxIdx = Math.max(0, this.chapters.length - 1);
    const anchorPos = edge === 'front' ? 0 : maxIdx;
    const startClosed = this.closed;
    const targetClosed = opening ? 0 : 1;
    if (!opening) {
      this.cover = edge;
      this.options.onCoverChange?.(edge);
    } else if (this.cover !== null) {
      this.cover = null;
      this.options.onCoverChange?.(null);
    }
    const baseDur = fast ? 560 : 1050;
    const duration = Math.max(180, Math.round(baseDur * Math.abs(targetClosed - startClosed)));
    let startTime: number | null = null;
    const tick = (now: number) => {
      if (this.disposed) return;
      if (startTime === null) startTime = now;
      const t = Math.min(1, (now - startTime) / duration);
      const s = t * t * (3 - 2 * t);
      this.showPose(anchorPos, startClosed + (targetClosed - startClosed) * s, edge);
      if (t < 1) {
        this.coverAnimId = requestAnimationFrame(tick);
      } else {
        this.coverAnimId = 0;
        this.transition = false;
        this.cover = opening ? null : edge;
        this.options.onCoverChange?.(this.cover);
        this.showPose(anchorPos, targetClosed, edge);
        onComplete?.();
      }
    };
    this.coverAnimId = requestAnimationFrame(tick);
  }

  private pickTarget(clientX: number, clientY: number): { itemKey: string | null; onBook: boolean } {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set(
      ((clientX - r.left) / Math.max(1, r.width)) * 2 - 1,
      -((clientY - r.top) / Math.max(1, r.height)) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const active = this.chapters[Math.round(this.pos)];
    let itemKey: string | null = null;
    if (active && active.stage.visible && !this.cover) {
      for (const hit of this.raycaster.intersectObjects(active.hitMeshes, false)) {
        const key = active.hitKeys.get(hit.object);
        if (key && active.items[key]?.printedAt(hit.uv)) {
          itemKey = key;
          break;
        }
      }
    }
    const pt = new THREE.Vector3();
    const onBook =
      !!this.raycaster.ray.intersectPlane(this.tablePlane, pt) &&
      Math.abs(pt.x) < 6.28 &&
      Math.abs(pt.z) < 3.54;
    return { itemKey, onBook: onBook || !!itemKey };
  }

  private getPinchDistance(): number {
    const pts = Array.from(this.activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || this.transition) return;
    if (this.cover !== null) {
      this.openCover();
      return;
    }
    this.canvas.setPointerCapture(e.pointerId);
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      this.drag = null;
      const dist = this.getPinchDistance();
      if (dist > 0) {
        this.pinch = { dist, zoom: this.readerZoom };
      }
      return;
    }
    if (this.activePointers.size > 2) return;
    this.drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      p: this.pos,
      startTimeline: this.pos,
      mode: 'undecided',
      yaw: this.wantYaw,
      pitch: this.wantPitch,
      ...this.pickTarget(e.clientX, e.clientY),
      moved: false,
    };
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (this.pinch && this.activePointers.size >= 2) {
      const dist = this.getPinchDistance();
      if (dist > 0 && this.pinch.dist > 0) {
        this.readerZoom = clamp(this.pinch.zoom * (dist / this.pinch.dist), 0.62, 2.2);
        this.requestRender();
      }
      return;
    }
    if (this.drag && this.drag.id === e.pointerId) {
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      this.drag.dx = dx;
      if (Math.hypot(dx, dy) > 6) {
        this.drag.moved = true;
        if (this.drag.mode === 'undecided') {
          this.drag.mode =
            this.drag.onBook && Math.abs(dx) >= Math.abs(dy) * 0.75 ? 'turn' : 'orbit';
        }
      }
      if (!this.drag.moved) return;
      this.setHighlightedLayer(null);
      if (this.drag.mode === 'turn') {
        const maxIdx = Math.max(0, this.chapters.length - 1);
        const nextT = clamp(this.drag.startTimeline - dx / (this.width * 0.45), -1, maxIdx + 1);
        this.setTimeline(nextT);
      } else {
        this.wantYaw = clamp(this.drag.yaw - (dx / this.width) * 2.2, -0.78, 0.78);
        this.wantPitch = clamp(this.drag.pitch + (dy / this.height) * 0.85, -0.18, 0.42);
        this.requestRender();
      }
    } else if (!this.cover && !this.transition) {
      const { itemKey } = this.pickTarget(e.clientX, e.clientY);
      this.setHighlightedLayer(itemKey);
      this.canvas.style.cursor = itemKey ? 'pointer' : 'grab';
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.pinch = null;
    }
    if (!this.drag || this.drag.id !== e.pointerId) return;
    const old = this.drag;
    this.drag = null;
    if (old.moved && old.mode === 'turn') {
      const maxIdx = Math.max(0, this.chapters.length - 1);
      const currentT =
        this.closed > 0
          ? this.coverEdge === 'front'
            ? -this.closed
            : maxIdx + this.closed
          : this.pos;
      if (currentT < 0) {
        if (currentT <= -0.18) this.animateCover(false, 'front');
        else this.animateCover(true, 'front');
        return;
      }
      if (currentT > maxIdx) {
        if (currentT >= maxIdx + 0.18) this.animateCover(false, 'back');
        else this.animateCover(true, 'back');
        return;
      }
      const diff = currentT - old.startTimeline;
      const target =
        Math.abs(diff) > 0.12
          ? Math.round(old.startTimeline) + Math.sign(diff)
          : Math.round(currentT);
      this.goToChapter(target);
    } else if (!old.moved) {
      const chapterIndex = Math.round(this.pos);
      if (old.itemKey) {
        const ch = this.spec.chapters[chapterIndex];
        const layer = ch?.layers.find((l) => l.id === old.itemKey);
        if (this.options.editable) {
          this.selectedLayerId = old.itemKey;
          this.options.onSelectLayer?.(old.itemKey, chapterIndex);
        } else if (layer?.hotspot) {
          this.options.onHotspot?.(layer.hotspot, layer, chapterIndex);
        }
        this.requestRender();
      } else if (this.options.editable) {
        this.selectedLayerId = null;
        this.options.onSelectLayer?.(null, chapterIndex);
        this.requestRender();
      }
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.cover) return;
    e.preventDefault();
    this.readerZoom = clamp(this.readerZoom * (e.deltaY < 0 ? 1.07 : 1 / 1.07), 0.62, 2.2);
    this.requestRender();
  };

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  private unbindEvents(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
    this.canvas.removeEventListener('wheel', this.handleWheel);
  }

  private resize(): void {
    const host = this.canvas.parentElement || this.canvas;
    const r = host.getBoundingClientRect();
    this.width = Math.max(1, r.width);
    this.height = Math.max(1, r.height);
    const maxDpr = this.deterministic ? 3 : 2.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }
}
