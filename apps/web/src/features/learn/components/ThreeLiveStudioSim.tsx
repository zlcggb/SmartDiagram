import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Camera,
  Check,
  Code2,
  Copy,
  Cpu,
  Expand,
  Grid2x2,
  Layers,
  Loader2,
  MousePointerClick,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shrink,
  Smartphone,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { ThreeLiveElement as ThreeLiveRuntime } from 'three-live';
import {
  buildStudioSceneScript,
  COLOR_SWATCHES,
  hexToLinearRgb,
  QUAD_VIEWS,
  STUDIO_PRESETS,
  type MaterialOverride,
  type StudioPresetId,
  type StudioViewMode,
} from '../lib/threeLiveStudioScenes';

const PRESET_ORDER: readonly StudioPresetId[] = ['espresso', 'valve', 'topology'] as const;

type QuadShots = Partial<Record<'front' | 'top' | 'right' | 'persp', string>>;
type CodeTab = 'html' | 'script';

interface ThreeLiveStaticRuntime {
  sandboxEngineSrc?: string;
  sandboxIframeSrc?: string;
}

interface ThreeLiveErrorDetail {
  error?: unknown;
  message?: string;
}

let sandboxAssetsConfigured = false;

function configureThreeLiveSandboxAssets(): void {
  if (sandboxAssetsConfigured || typeof window === 'undefined') return;
  const origin = window.location.origin;
  const runtime = ThreeLiveRuntime as unknown as ThreeLiveStaticRuntime;
  runtime.sandboxEngineSrc = `${origin}/three-live-assets/three-live.min.js`;
  runtime.sandboxIframeSrc = `${origin}/three-live-assets/three-live-sandbox.html`;
  sandboxAssetsConfigured = true;
}

function setCameraOrbitForce(viewer: ThreeLiveElement, orbit: string, target?: string): void {
  if (target) {
    viewer.setAttribute('camera-target', target);
  }
  if (viewer.getAttribute('camera-orbit') === orbit) {
    viewer.removeAttribute('camera-orbit');
  }
  viewer.setAttribute('camera-orbit', orbit);
  viewer.jumpCameraToGoal?.();
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function applyLiveMaterialToViewer(
  viewerEl: ThreeLiveElement | null,
  meshName: string,
  mat: MaterialOverride,
): boolean {
  const viewer = viewerEl?.viewer;
  const meshes = viewer?.meshes;
  if (!viewer || !Array.isArray(meshes) || meshes.length === 0) {
    return false;
  }

  const [r, g, b] = hexToLinearRgb(mat.color);
  const clearcoat = Math.max(0.04, Math.min(0.6, (1 - mat.metalness * 0.72) * (1 - mat.roughness) * 0.65));
  const clearcoatRoughness = Math.max(0.08, mat.roughness * 0.55);
  let matched = false;

  for (const node of meshes) {
    if (node.name !== meshName || !Array.isArray(node.primitives)) continue;
    for (const prim of node.primitives) {
      prim.baseColor = [r, g, b, prim.baseColor?.[3] ?? 1];
      prim.metallic = mat.metalness;
      prim.roughness = Math.max(0.04, mat.roughness);
      if (prim.clearcoat !== undefined) {
        prim.clearcoat = clearcoat;
        prim.clearcoatRoughness = clearcoatRoughness;
      }
      matched = true;
    }
  }

  if (matched) {
    viewer.render?.();
  }
  return matched;
}

export function ThreeLiveStudioSim() {
  const [presetId, setPresetId] = useState<StudioPresetId>('espresso');
  const [viewMode, setViewMode] = useState<StudioViewMode>('web');
  const [exploded, setExploded] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState<string>(
    STUDIO_PRESETS.espresso.defaultPartId,
  );
  const [overridesByPreset, setOverridesByPreset] = useState<
    Record<StudioPresetId, Record<string, MaterialOverride>>
  >({
    espresso: {},
    valve: {},
    topology: {},
  });
  const [lastEvent, setLastEvent] = useState<string>(
    'three-load → 已加载 <three-live> 棚拍 PBR 展台（咖啡机机身）',
  );
  const [isCompiling, setIsCompiling] = useState(true);
  const [isSceneReady, setIsSceneReady] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [compileNonce, setCompileNonce] = useState(0);
  const [orbitLabel, setOrbitLabel] = useState<string>(STUDIO_PRESETS.espresso.defaultOrbit);
  const [quadShots, setQuadShots] = useState<QuadShots>({});
  const [isCapturingQuad, setIsCapturingQuad] = useState(false);
  const [codeTab, setCodeTab] = useState<CodeTab>('html');
  const [copied, setCopied] = useState(false);
  const [flashMeshName, setFlashMeshName] = useState<string>('');
  const [isRenderSleeping, setIsRenderSleeping] = useState(false);

  const viewportWrapRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<ThreeLiveElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const idleSleepTimerRef = useRef<number | null>(null);
  const compileSeqRef = useRef(0);
  const captureSeqRef = useRef(0);
  const prevPresetRef = useRef<StudioPresetId>(presetId);
  const sceneReadyRef = useRef(false);
  const inViewportRef = useRef(true);
  const tabVisibleRef = useRef(typeof document === 'undefined' ? true : !document.hidden);
  const isPointerDownRef = useRef(false);
  const viewModeRef = useRef<StudioViewMode>(viewMode);
  const needsContinuousLoop = (presetId === 'topology' || autoRotate) && viewMode !== 'quad';
  const needsContinuousLoopRef = useRef(needsContinuousLoop);
  const overridesRef = useRef(overridesByPreset);

  const pauseRenderLoop = useCallback(() => {
    if (idleSleepTimerRef.current !== null) {
      window.clearTimeout(idleSleepTimerRef.current);
      idleSleepTimerRef.current = null;
    }
    viewerRef.current?.viewer?.stop?.();
    setIsRenderSleeping(true);
  }, []);

  const wakeRenderLoop = useCallback(
    (idleDelayMs = 1200) => {
      if (idleSleepTimerRef.current !== null) {
        window.clearTimeout(idleSleepTimerRef.current);
        idleSleepTimerRef.current = null;
      }
      if (!inViewportRef.current || !tabVisibleRef.current || viewModeRef.current === 'quad') {
        viewerRef.current?.viewer?.stop?.();
        setIsRenderSleeping(true);
        return;
      }
      viewerRef.current?.viewer?.start?.();
      setIsRenderSleeping(false);

      if (!needsContinuousLoopRef.current && !isPointerDownRef.current) {
        idleSleepTimerRef.current = window.setTimeout(() => {
          idleSleepTimerRef.current = null;
          if (!needsContinuousLoopRef.current && !isPointerDownRef.current) {
            viewerRef.current?.viewer?.render?.();
            viewerRef.current?.viewer?.stop?.();
            setIsRenderSleeping(true);
          }
        }, idleDelayMs);
      }
    },
    [],
  );

  const triggerMeshHighlight = useCallback(
    (meshName: string) => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      setFlashMeshName(meshName);
      wakeRenderLoop(850);
      flashTimerRef.current = window.setTimeout(() => {
        setFlashMeshName('');
        flashTimerRef.current = null;
        window.requestAnimationFrame(() => {
          viewerRef.current?.viewer?.render?.();
        });
      }, 650);
    },
    [wakeRenderLoop],
  );

  useEffect(() => {
    overridesRef.current = overridesByPreset;
  }, [overridesByPreset]);

  useEffect(() => {
    sceneReadyRef.current = isSceneReady;
  }, [isSceneReady]);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    needsContinuousLoopRef.current = needsContinuousLoop;
  }, [needsContinuousLoop]);

  const activePreset = STUDIO_PRESETS[presetId];
  const partOverrides = overridesByPreset[presetId];

  const activePart = useMemo(
    () =>
      activePreset.parts.find((item) => item.id === selectedPartId) ??
      activePreset.parts.find((item) => item.id === activePreset.defaultPartId) ??
      activePreset.parts[0],
    [activePreset, selectedPartId],
  );

  const activeMaterial: MaterialOverride =
    partOverrides[activePart.id] ?? activePart.defaultMaterial;

  const isArDesk = viewMode === 'ar';

  const captureQuadSnapshots = useCallback(async () => {
    const viewer = viewerRef.current;
    if (!viewer || typeof viewer.toDataURL !== 'function') return;

    const seq = ++captureSeqRef.current;
    setIsCapturingQuad(true);
    const savedOrbit = viewer.getCameraOrbit?.()?.toString() || activePreset.defaultOrbit;
    const nextShots: QuadShots = {};

    try {
      viewer.autoRotate = false;
      for (const qv of QUAD_VIEWS) {
        if (captureSeqRef.current !== seq) return;
        setCameraOrbitForce(viewer, qv.orbit);
        await nextAnimationFrame();
        await nextAnimationFrame();
        if (captureSeqRef.current !== seq) return;
        const dataUrl = viewer.toDataURL('image/png');
        if (dataUrl) {
          nextShots[qv.id] = dataUrl;
        }
      }

      if (captureSeqRef.current === seq) {
        setQuadShots(nextShots);
        setCameraOrbitForce(viewer, savedOrbit);
        viewer.autoRotate = autoRotate;
        if (viewModeRef.current === 'quad') {
          pauseRenderLoop();
        }
      }
    } finally {
      if (captureSeqRef.current === seq) {
        setIsCapturingQuad(false);
      }
    }
  }, [activePreset.defaultOrbit, autoRotate, pauseRenderLoop]);

  // 仅在切换模型预设、开关爆炸拆解或切换是否带 AR 木桌时重编译场景，避免材质拖拽闪烁
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    configureThreeLiveSandboxAssets();
    const seq = ++compileSeqRef.current;
    let cancelled = false;
    const presetChanged = prevPresetRef.current !== presetId;
    prevPresetRef.current = presetId;

    const preservedOrbit =
      !presetChanged && sceneReadyRef.current
        ? viewer.getCameraOrbit?.()?.toString()
        : undefined;

    const runCompile = async () => {
      await Promise.resolve();
      if (cancelled || compileSeqRef.current !== seq) return;

      setIsCompiling(true);
      setIsSceneReady(false);
      setRuntimeError(null);

      const script = buildStudioSceneScript({
        presetId,
        exploded,
        viewMode: isArDesk ? 'ar' : 'web',
        overrides: overridesRef.current[presetId],
      });

      try {
        await viewer.executeScript(script);
        if (cancelled || compileSeqRef.current !== seq) return;

        const targetOrbit = preservedOrbit || activePreset.defaultOrbit;
        setCameraOrbitForce(viewer, targetOrbit, activePreset.cameraTarget);
        setOrbitLabel(targetOrbit);

        const currentOverrides = overridesRef.current[presetId];
        for (const [partKey, ov] of Object.entries(currentOverrides)) {
          const meta = activePreset.parts.find((item) => item.id === partKey);
          if (meta) {
            applyLiveMaterialToViewer(viewer, meta.meshName, ov);
          }
        }

        setIsCompiling(false);
        setIsSceneReady(true);

        if (!inViewportRef.current || !tabVisibleRef.current || viewModeRef.current === 'quad') {
          pauseRenderLoop();
        } else {
          wakeRenderLoop(900);
        }
      } catch (err: unknown) {
        if (cancelled || compileSeqRef.current !== seq) return;
        setIsCompiling(false);
        setRuntimeError(err instanceof Error ? err.message : String(err));
      }
    };

    void runCompile();

    return () => {
      cancelled = true;
    };
    // 刻意排除 viewMode === 'quad' ↔ 'web' 与 overridesByPreset，保证丝滑无重编译切换
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetId, exploded, isArDesk, compileNonce]);

  // 切换至 CLI 四视图且场景已就绪时自动拍摄真实 WebGL 四视图快照
  useEffect(() => {
    if (viewMode !== 'quad' || !isSceneReady || isCompiling) {
      return () => {
        captureSeqRef.current += 1;
      };
    }
    const timer = window.setTimeout(() => {
      void captureQuadSnapshots();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      captureSeqRef.current += 1;
    };
  }, [viewMode, isSceneReady, isCompiling, captureQuadSnapshots]);

  // 视口可见性与标签页可见性暂停调度：离开视口/切换后台标签立刻停止 60fps 渲染
  useEffect(() => {
    const target = viewportWrapRef.current;

    const handleVisibilityOrViewport = () => {
      const canRun = inViewportRef.current && tabVisibleRef.current && viewModeRef.current !== 'quad';
      if (!canRun) {
        pauseRenderLoop();
        return;
      }
      if (needsContinuousLoopRef.current) {
        wakeRenderLoop();
      } else {
        viewerRef.current?.viewer?.render?.();
        pauseRenderLoop();
      }
    };

    const observer =
      target && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              inViewportRef.current = entry ? entry.isIntersecting : true;
              handleVisibilityOrViewport();
            },
            { threshold: 0.02 },
          )
        : null;

    if (observer && target) {
      observer.observe(target);
    }

    const handleVisibilityChange = () => {
      tabVisibleRef.current = !document.hidden;
      handleVisibilityOrViewport();
    };

    const handleGlobalPointerUp = () => {
      if (!isPointerDownRef.current) return;
      isPointerDownRef.current = false;
      wakeRenderLoop(1200);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('pointercancel', handleGlobalPointerUp);

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('pointercancel', handleGlobalPointerUp);
    };
  }, [pauseRenderLoop, wakeRenderLoop]);

  // 联动持续动画状态 (如 topology 流动光点 / autoRotate) 与按需休眠
  useEffect(() => {
    if (!isSceneReady) return;
    const timer = window.setTimeout(() => {
      if (needsContinuousLoop) {
        wakeRenderLoop();
      } else if (viewModeRef.current === 'quad') {
        pauseRenderLoop();
      } else {
        wakeRenderLoop(800);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [needsContinuousLoop, isSceneReady, pauseRenderLoop, wakeRenderLoop]);

  // 同步 WebGL 原生自定义 DOM 事件 (meshclick / three-error / camera-change)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const handleMeshClick = (event: Event) => {
      const detail = (event as CustomEvent<ThreeLiveMeshClickDetail>).detail;
      const hitName = detail?.meshName?.trim();
      if (!hitName) return;

      const resolvedPart =
        activePreset.parts.find((item) => item.meshName === hitName) ??
        (hitName === 'coffee_crema'
          ? activePreset.parts.find((item) => item.id === 'espresso_cup')
          : undefined);

      if (resolvedPart) {
        setSelectedPartId(resolvedPart.id);
        triggerMeshHighlight(resolvedPart.meshName);
        setLastEvent(`meshclick → { mesh: "${hitName}", label: "${resolvedPart.label}" }`);
      } else {
        triggerMeshHighlight(hitName);
        setLastEvent(`meshclick → { mesh: "${hitName}" }`);
      }
    };

    const handleThreeError = (event: Event) => {
      const detail = (event as CustomEvent<ThreeLiveErrorDetail>).detail;
      const msg =
        detail?.message ||
        (detail?.error instanceof Error ? detail.error.message : undefined) ||
        'WebGL2 3D 场景初始化失败';
      setIsCompiling(false);
      setRuntimeError(msg);
    };

    const handleCameraChange = () => {
      const orbit = viewer.getCameraOrbit?.();
      if (orbit) {
        const thetaDeg = Math.round((orbit.theta * 180) / Math.PI);
        const phiDeg = Math.round((orbit.phi * 180) / Math.PI);
        setOrbitLabel(`${thetaDeg}deg ${phiDeg}deg ${orbit.radius.toFixed(1)}m`);
      }
    };

    viewer.addEventListener('meshclick', handleMeshClick);
    viewer.addEventListener('three-error', handleThreeError);
    viewer.addEventListener('camera-change', handleCameraChange);

    return () => {
      viewer.removeEventListener('meshclick', handleMeshClick);
      viewer.removeEventListener('three-error', handleThreeError);
      viewer.removeEventListener('camera-change', handleCameraChange);
    };
  }, [activePreset, triggerMeshHighlight]);

  useEffect(() => {
    const viewer = viewerRef.current;
    return () => {
      captureSeqRef.current += 1;
      compileSeqRef.current += 1;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      if (idleSleepTimerRef.current !== null) {
        window.clearTimeout(idleSleepTimerRef.current);
      }
      viewer?.viewer?.stop?.();
    };
  }, []);

  const handleSelectPreset = (nextId: StudioPresetId) => {
    if (nextId === presetId) return;
    const nextPreset = STUDIO_PRESETS[nextId];
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }
    setFlashMeshName('');
    setPresetId(nextId);
    setSelectedPartId(nextPreset.defaultPartId);
    setExploded(false);
    setQuadShots({});
    setLastEvent(`switchPreset("${nextId}") → 加载 ${nextPreset.tabTitle} 精雕模型`);
  };

  const handleViewModeChange = (nextMode: StudioViewMode) => {
    if (nextMode !== 'quad') {
      captureSeqRef.current += 1;
      setIsCapturingQuad(false);
    }
    viewModeRef.current = nextMode;
    setViewMode(nextMode);
    if (nextMode === 'ar') {
      wakeRenderLoop(900);
      setLastEvent('arMode → 已切换真实 3D 木纹桌面 + WebXR / Quick Look AR 视图');
    } else if (nextMode === 'quad') {
      setLastEvent(`cli-render → npx three-live-cli render ${activePreset.modelSrc} --view=quad`);
    } else {
      wakeRenderLoop(900);
      setLastEvent('viewMode → 切换至 Web 棚拍 PBR 展台');
    }
  };

  const updateTargetMaterial = (patch: Partial<MaterialOverride>, eventText: string) => {
    const nextMat: MaterialOverride = { ...activeMaterial, ...patch };
    setOverridesByPreset((prev) => ({
      ...prev,
      [presetId]: {
        ...prev[presetId],
        [activePart.id]: nextMat,
      },
    }));
    const updated = applyLiveMaterialToViewer(viewerRef.current, activePart.meshName, nextMat);
    if (updated && viewMode === 'quad') {
      void captureQuadSnapshots();
    }
    setLastEvent(eventText);
  };

  const handleResetMaterial = () => {
    const defaultMat = activePart.defaultMaterial;
    setOverridesByPreset((prev) => {
      const next = { ...prev[presetId] };
      delete next[activePart.id];
      return { ...prev, [presetId]: next };
    });
    const updated = applyLiveMaterialToViewer(viewerRef.current, activePart.meshName, defaultMat);
    if (updated && viewMode === 'quad') {
      void captureQuadSnapshots();
    }
    setLastEvent(`resetMaterial("${activePart.meshName}") → 已恢复出厂棚拍材质`);
  };

  const handleToggleExplode = () => {
    const next = !exploded;
    setExploded(next);
    setLastEvent(
      `toggleTransform(${next}) → ${next ? '已沿装配轴平滑展开部件' : '已收拢装配体复位'}`,
    );
  };

  const handleResetView = () => {
    const viewer = viewerRef.current;
    if (viewer) {
      setCameraOrbitForce(viewer, activePreset.defaultOrbit, activePreset.cameraTarget);
    }
    setAutoRotate(false);
    setOrbitLabel(activePreset.defaultOrbit);
    wakeRenderLoop(900);
    setLastEvent(`resetCamera → ${activePreset.defaultOrbit}`);
  };

  const handleJumpQuadAngle = (orbit: string, tag: string) => {
    viewModeRef.current = 'web';
    setViewMode('web');
    const viewer = viewerRef.current;
    if (viewer) {
      setCameraOrbitForce(viewer, orbit);
    }
    setOrbitLabel(orbit);
    wakeRenderLoop(900);
    setLastEvent(`inspectView("${tag}") → ${orbit}`);
  };

  const htmlCode = useMemo(() => {
    const arAttrs =
      viewMode === 'ar'
        ? `\n  ar\n  ar-modes="webxr scene-viewer quick-look"\n  ar-scale="auto"`
        : '';
    const cliNote =
      viewMode === 'quad'
        ? `<!-- CLI 自动化四视图验收：npx three-live-cli render ${activePreset.modelSrc} --view=quad -->\n`
        : '';
    const explodeLine = exploded ? `\n  viewer.toggleTransform(true);` : '';

    return `${cliNote}<three-live
  id="studio"
  src="${activePreset.modelSrc}"
  camera-controls
  camera-orbit="${orbitLabel}"
  tone-mapping="aces"
  shadow-intensity="0.72"
  selected-mesh="${activePart.meshName}"
  outline-selected${arAttrs}
></three-live>

<script>
  const viewer = document.querySelector('#studio');
  viewer.setMaterial('${activePart.meshName}', {
    color: '${activeMaterial.color}',
    metalness: ${activeMaterial.metalness.toFixed(2)},
    roughness: ${activeMaterial.roughness.toFixed(2)},
  });${explodeLine}
  viewer.addEventListener('meshclick', (e) => {
    console.log('选中部件:', e.detail.meshName);
  });
</script>`;
  }, [activeMaterial, activePart.meshName, activePreset.modelSrc, exploded, orbitLabel, viewMode]);

  const liveScriptCode = useMemo(
    () =>
      buildStudioSceneScript({
        presetId,
        exploded,
        viewMode: isArDesk ? 'ar' : 'web',
        overrides: partOverrides,
      }),
    [exploded, isArDesk, partOverrides, presetId],
  );

  const displayedCode = codeTab === 'html' ? htmlCode : liveScriptCode;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      setLastEvent('copy → 剪贴板不可用，请手动全选下方代码复制');
    }
  };

  const metalnessHint =
    activeMaterial.metalness < 0.25
      ? '非金属 / 哑光塑料'
      : activeMaterial.metalness < 0.7
        ? '烤漆 / 半金属质感'
        : '纯金属反射';

  const roughnessHint =
    activeMaterial.roughness < 0.25
      ? '镜面抛光拉丝'
      : activeMaterial.roughness < 0.6
        ? '细腻半哑光'
        : '磨砂粗糙漫反射';

  const primaryPartId = activePreset.defaultPartId;

  return (
    <div className="@container space-y-4">
      {/* 1. 顶部模型预设切换器 */}
      <div className="grid grid-cols-1 gap-2 @[520px]:grid-cols-3">
        {PRESET_ORDER.map((id) => {
          const item = STUDIO_PRESETS[id];
          const selected = id === presetId;
          const Icon = id === 'espresso' ? Box : id === 'valve' ? Wrench : Cpu;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectPreset(id)}
              className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                selected
                  ? 'border-[#0071e3] bg-[#0071e3]/8 text-slate-900 shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${
                  selected ? 'bg-[#0071e3] text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold text-slate-900">
                  {item.tabTitle}
                </span>
                <span className="block truncate text-[11px] text-slate-500">{item.tabSubtitle}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. 主实验室区域：左侧真实 <three-live> WebGL2 渲染视口 + 右侧参数控制面板 */}
      <div className="grid grid-cols-1 gap-4 @[700px]:grid-cols-12">
        <div className="space-y-2 @[700px]:col-span-7">
          <div
            ref={viewportWrapRef}
            onPointerDown={() => {
              isPointerDownRef.current = true;
              wakeRenderLoop(1200);
            }}
            onPointerUp={() => {
              isPointerDownRef.current = false;
              wakeRenderLoop(1200);
            }}
            onPointerCancel={() => {
              isPointerDownRef.current = false;
              wakeRenderLoop(1200);
            }}
            onWheel={() => wakeRenderLoop(1000)}
            onTouchStart={() => {
              isPointerDownRef.current = true;
              wakeRenderLoop(1200);
            }}
            onTouchEnd={() => {
              isPointerDownRef.current = false;
              wakeRenderLoop(1200);
            }}
            className={`relative h-[360px] w-full overflow-hidden rounded-xl border select-none ${
              viewMode === 'ar'
                ? 'border-amber-200/90 bg-gradient-to-b from-amber-50/75 via-stone-50 to-amber-100/50'
                : 'border-slate-200/90 bg-[radial-gradient(circle_at_50%_38%,#ffffff_0%,#f1f5f9_68%,#e2e8f0_100%)]'
            }`}
          >
            {/* 真实 Google <three-live> WebGL2 PBR 渲染引擎 */}
            <three-live
              ref={viewerRef}
              className={`block h-full w-full outline-none ${
                viewMode === 'quad' ? 'pointer-events-none opacity-0' : 'opacity-100'
              }`}
              sandbox="iframe"
              allow-client-scripts=""
              camera-controls=""
              camera-orbit={activePreset.defaultOrbit}
              camera-target={activePreset.cameraTarget}
              auto-rotate={autoRotate && viewMode !== 'quad' ? '' : undefined}
              auto-rotate-delay="0"
              rotation-per-second="28deg"
              exposure={activePreset.exposure}
              shadow-intensity="0.72"
              shadow-softness="0.88"
              tone-mapping="aces"
              selected-mesh={flashMeshName}
              outline-selected={flashMeshName ? '' : undefined}
              outline-color="#0ea5e9"
              ar={viewMode === 'ar' ? '' : undefined}
              ar-modes="webxr scene-viewer quick-look"
              ar-scale="auto"
            />

            {/* AR 取景框 HUD 装饰 */}
            {viewMode === 'ar' && (
              <div className="pointer-events-none absolute inset-3 rounded-xl border border-dashed border-sky-400/70">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 px-2.5 py-1 m-2 text-[11px] font-medium text-white backdrop-blur-xs">
                  <Smartphone className="h-3 w-3 text-sky-300" />
                  <span>1:1 真实木纹桌面 AR 投影预览</span>
                </div>
              </div>
            )}

            {/* CLI 四视图 2x2 真实 WebGL2 PNG 联系表 */}
            {viewMode === 'quad' && (
              <div className="absolute inset-0 z-10 grid grid-cols-2 grid-rows-2 gap-1.5 bg-slate-100 p-2">
                {QUAD_VIEWS.map((qv) => {
                  const shotUrl = quadShots[qv.id];
                  return (
                    <button
                      key={qv.id}
                      type="button"
                      onClick={() => handleJumpQuadAngle(qv.orbit, qv.tag)}
                      title={`点击切回 3D 并定位到 ${qv.tag}`}
                      className="group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-[#0071e3]"
                    >
                      {shotUrl ? (
                        <img
                          src={shotUrl}
                          alt={qv.tag}
                          className="h-full w-full object-contain transition duration-200 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>正在出图…</span>
                        </span>
                      )}
                      <span className="absolute top-1.5 left-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white">
                        {qv.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 左上角引擎徽章（非 AR 模式） */}
            {viewMode === 'web' && (
              <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 rounded-full border border-slate-200/85 bg-white/92 px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs backdrop-blur-xs">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isRenderSleeping ? 'bg-sky-500' : 'bg-emerald-500'
                  }`}
                />
                <span>
                  {isRenderSleeping
                    ? 'WebGL2 省电休眠 · 拖拽即唤醒'
                    : '真实 <three-live> WebGL2 · PBR'}
                </span>
              </div>
            )}

            {/* 右上角快捷控制条 */}
            <div
              className={`absolute right-2.5 z-20 flex items-center gap-1 rounded-lg border border-slate-200/85 bg-white/92 p-1 shadow-2xs backdrop-blur-xs ${
                viewMode === 'ar' ? 'top-11' : 'top-2.5'
              }`}
            >
              {viewMode === 'quad' ? (
                <button
                  type="button"
                  onClick={() => void captureQuadSnapshots()}
                  disabled={isCapturingQuad}
                  title="重新拍摄四视图"
                  aria-label="重新拍摄四视图"
                  className="inline-flex h-6 cursor-pointer items-center gap-1 rounded px-2 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  <Camera className="h-3 w-3" />
                  <span>{isCapturingQuad ? '拍摄中' : '重拍四视图'}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setAutoRotate((prev) => !prev)}
                    title={autoRotate ? '暂停自动旋转' : '开启自动旋转'}
                    aria-label={autoRotate ? '暂停自动旋转' : '开启自动旋转'}
                    className={`grid h-6 w-6 cursor-pointer place-items-center rounded transition ${
                      autoRotate
                        ? 'bg-[#0071e3]/12 text-[#0071e3]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetView}
                    title="重置视角"
                    aria-label="重置视角"
                    className="grid h-6 w-6 cursor-pointer place-items-center rounded text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setCompileNonce((prev) => prev + 1)}
                title="重新编译场景"
                aria-label="重新编译场景"
                className="grid h-6 w-6 cursor-pointer place-items-center rounded text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <RefreshCw className={`h-3 w-3 ${isCompiling ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* 编译中遮罩提示 */}
            {isCompiling && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-white/45 backdrop-blur-[1px]">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[11.5px] font-medium text-slate-700 shadow-sm">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0071e3]" />
                  <span>正在沙盒编译 GLB 场景…</span>
                </div>
              </div>
            )}

            {/* 运行时错误降级提示 */}
            {runtimeError && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-white/92 p-4 text-center">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                <p className="max-w-sm text-xs font-medium text-slate-700">{runtimeError}</p>
                <button
                  type="button"
                  onClick={() => setCompileNonce((prev) => prev + 1)}
                  className="cursor-pointer rounded-lg bg-[#0071e3] px-3 py-1 text-xs font-medium text-white"
                >
                  重试编译
                </button>
              </div>
            )}

            {/* 左下角交互 & 拾取提示条 */}
            {viewMode !== 'quad' && (
              <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/85 bg-white/92 px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs backdrop-blur-xs">
                  <MousePointerClick className="h-3 w-3 text-[#0071e3]" />
                  <span>已选中：{activePart.label} · 拖拽 360° 旋转 / 滚轮缩放 / 点击零件</span>
                </span>
              </div>
            )}
          </div>

          {/* 快速部件拾取胶囊栏 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500">部件点选：</span>
            {activePreset.parts.map((part) => {
              const selected = part.id === activePart.id;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => {
                    setSelectedPartId(part.id);
                    triggerMeshHighlight(part.meshName);
                    setLastEvent(`meshclick → { mesh: "${part.meshName}", label: "${part.label}" }`);
                  }}
                  className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                    selected
                      ? 'border-[#0071e3] bg-[#0071e3]/10 text-[#0071e3]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {part.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 右侧：交互控制面板 */}
        <div className="flex flex-col justify-between gap-3 @[700px]:col-span-5">
          <div className="space-y-3 rounded-xl border border-slate-200/85 bg-slate-50/70 p-3.5">
            {/* A. 三大视图模式切换 */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold text-slate-700">
                <span>渲染视图模式</span>
                <span className="font-normal text-slate-500">Web / AR / CLI 四视图</span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                {[
                  { id: 'web' as const, label: 'Web 展台', icon: Box },
                  { id: 'ar' as const, label: '手机 AR', icon: Smartphone },
                  { id: 'quad' as const, label: 'CLI 四视图', icon: Grid2x2 },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = viewMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleViewModeChange(m.id)}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11.5px] font-medium transition ${
                        active
                          ? 'bg-[#0071e3] text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* B. 选中部件状态与色板换肤 */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-semibold text-slate-700">
                  换肤目标：<span className="text-[#0071e3]">{activePart.label}</span>
                </span>
                <div className="flex items-center gap-2">
                  {activePart.id !== primaryPartId && (
                    <button
                      type="button"
                      onClick={() => setSelectedPartId(primaryPartId)}
                      className="cursor-pointer text-[11px] font-medium text-[#0071e3] hover:underline"
                    >
                      选回主体
                    </button>
                  )}
                  {partOverrides[activePart.id] && (
                    <button
                      type="button"
                      onClick={handleResetMaterial}
                      className="cursor-pointer text-[11px] font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
                    >
                      恢复默认
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_SWATCHES.map((swatch) => {
                  const selected =
                    activeMaterial.color.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      aria-label={`选择颜色 ${swatch.name}`}
                      onClick={() =>
                        updateTargetMaterial(
                          { color: swatch.hex },
                          `setMaterial("${activePart.meshName}", { color: "${swatch.hex}" }) · ${swatch.name}`,
                        )
                      }
                      className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full border-2 transition ${
                        selected
                          ? 'scale-105 border-[#0071e3] ring-2 ring-[#0071e3]/25'
                          : 'border-white shadow-xs hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {selected && (
                        <Check
                          className={`h-3.5 w-3.5 ${
                            swatch.hex === '#e2e8f0' || swatch.hex === '#94a3b8'
                              ? 'text-slate-800'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* C. PBR 金属度与粗糙度实时滑块 */}
            <div className="space-y-2.5 border-t border-slate-200/75 pt-2.5">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <span className="font-semibold text-slate-700">Metalness · 金属度</span>
                  <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                    {activeMaterial.metalness.toFixed(2)} · {metalnessHint}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  aria-label="Metalness 金属度"
                  value={activeMaterial.metalness}
                  onChange={(e) => {
                    const val = Number.parseFloat(e.target.value);
                    updateTargetMaterial(
                      { metalness: val },
                      `setMaterial("${activePart.meshName}", { metalness: ${val.toFixed(2)} })`,
                    );
                  }}
                  className="h-1.5 w-full cursor-pointer accent-[#0071e3]"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <span className="font-semibold text-slate-700">Roughness · 粗糙度</span>
                  <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                    {activeMaterial.roughness.toFixed(2)} · {roughnessHint}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.01}
                  aria-label="Roughness 粗糙度"
                  value={activeMaterial.roughness}
                  onChange={(e) => {
                    const val = Number.parseFloat(e.target.value);
                    updateTargetMaterial(
                      { roughness: val },
                      `setMaterial("${activePart.meshName}", { roughness: ${val.toFixed(2)} })`,
                    );
                  }}
                  className="h-1.5 w-full cursor-pointer accent-[#0071e3]"
                />
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() =>
                    updateTargetMaterial(
                      { metalness: 0.05, roughness: 0.78 },
                      `setMaterial("${activePart.meshName}", { metalness: 0.05, roughness: 0.78 }) · 哑光塑料`,
                    )
                  }
                  className="flex-1 cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                >
                  塑料哑光质感
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateTargetMaterial(
                      { metalness: 0.86, roughness: 0.2 },
                      `setMaterial("${activePart.meshName}", { metalness: 0.86, roughness: 0.20 }) · 棚拍拉丝金属`,
                    )
                  }
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:border-[#0071e3]/40 hover:text-[#0071e3]"
                >
                  <Sparkles className="h-3 w-3 text-amber-500" />
                  <span>棚拍拉丝金属</span>
                </button>
              </div>
            </div>

            {/* D. 爆炸拆解开关 */}
            <div className="border-t border-slate-200/75 pt-2.5">
              <button
                type="button"
                aria-pressed={exploded}
                onClick={handleToggleExplode}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-[12px] font-semibold transition ${
                  exploded
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#0071e3]/50 hover:text-[#0071e3]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" />
                  <span>{exploded ? '收拢复位' : '爆炸拆解'} (toggleTransform)</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                  {exploded ? (
                    <>
                      <Shrink className="h-3.5 w-3.5" />
                      <span>true</span>
                    </>
                  ) : (
                    <>
                      <Expand className="h-3.5 w-3.5" />
                      <span>false</span>
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* E. 最近触发事件指示条 */}
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/55 px-3 py-2 text-[11.5px] text-emerald-900">
            <span className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
              EVENT
            </span>
            <span className="min-w-0 truncate font-mono text-[11px]">{lastEvent}</span>
          </div>
        </div>
      </div>

      {/* 3. 实时同步的 <three-live> 代码视窗 */}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-slate-900 text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/70 px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-medium text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>实时同步代码 · &lt;three-live&gt;</span>
            <div className="inline-flex rounded-md border border-slate-700/80 bg-slate-900 p-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => setCodeTab('html')}
                className={`cursor-pointer rounded px-2 py-0.5 transition ${
                  codeTab === 'html' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                HTML + JS API
              </button>
              <button
                type="button"
                onClick={() => setCodeTab('script')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 transition ${
                  codeTab === 'script'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Code2 className="h-2.5 w-2.5" />
                <span>真实脚本 (text/three)</span>
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span className="text-emerald-300">已复制</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>复制代码</span>
              </>
            )}
          </button>
        </div>
        <pre className="max-h-72 overflow-auto px-3.5 py-3 font-mono text-[11.5px] leading-relaxed text-slate-200">
          <code>{displayedCode}</code>
        </pre>
      </div>
    </div>
  );
}
