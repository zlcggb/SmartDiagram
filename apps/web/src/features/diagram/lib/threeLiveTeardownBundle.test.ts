import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {
  buildTeardownStandaloneHtml,
  createTeardownStandaloneHtml,
  escapeHtml,
  escapeInlineJson,
  escapeInlineScript,
} from './threeLiveTeardownBundle.ts';

function extractScriptBodyById(html: string, id: string): string {
  const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<script\\s+id="${escapedId}"[^>]*>([\\s\\S]*?)<\\/script>`);
  const match = html.match(re);
  assert.ok(match, `Expected <script id="${id}"> to exist in HTML`);
  return match[1];
}

test('escape helpers neutralize closing script tags and HTML comment sequences', () => {
  assert.equal(
    escapeInlineScript('const a = "</script><script>alert(1)</SCRIPT>";'),
    'const a = "<\\/script><script>alert(1)<\\/script>";',
  );
  assert.equal(escapeHtml('Title --> <script>'), 'Title --&gt; &lt;script&gt;');
  const safeJson = escapeInlineJson({ html: '</script><!-- -->' });
  assert.equal(safeJson.includes('</script'), false);
  assert.equal(safeJson.includes('-->'), false);
});

test('buildTeardownStandaloneHtml produces offline zero-network single-file HTML with valid boot JS', () => {
  const baseEngine = '/*__BASE_ENGINE_SENTINEL__*/ console.log("base");';
  const studioEngine = '/*__STUDIO_ENGINE_SENTINEL__*/ console.log("studio");';
  const kitEngine = '/*__KIT_ELECTRONICS_SENTINEL__*/ console.log("kit");';
  const sceneCode = `
    const SPEC = {
      width: 1.4,
      stroke: 0.18,
      explodeStep: 0.65
    };
    scene.userData.teardown = {
      code: "TD-09",
      category: "Actuator",
      title: "Linear Servo Actuator",
      summary: "Precision exploded electromechanical teardown",
      metrics: [
        { label: "Stroke", value: \`\${SPEC.stroke * 1000} mm\` },
        { label: "Width", value: \`\${SPEC.width} m\` }
      ]
    };
    const housing = new THREE.Group();
    housing.name = "outer_housing";
    housing.userData.label = "Outer Housing";
    housing.userData.cutaway = "shell";
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.4, 0.4),
      new THREE.MeshStandardMaterial({ color: 0xe3562a })
    );
    core.name = "actuator_core";
    core.userData.label = "Actuator Core";
    scene.add(housing, core);
  `;

  const html = buildTeardownStandaloneHtml({
    code: sceneCode,
    baseEngineSource: baseEngine,
    studioSource: studioEngine,
    kitSources: [kitEngine],
    requiredKits: ['electronics'],
    designConcept: 'Apple light studio linear actuator teardown.',
    locale: 'en',
    generatedAt: '2026-12-08',
  });

  // Zero external network URLs
  assert.equal(/https?:\/\//i.test(html), false);
  assert.equal(/<link\b[^>]*href=/i.test(html), false);

  // Required <three-live> element and attributes
  assert.ok(
    html.includes(
      '<three-live id="viewer" sandbox="worker" allow-client-scripts camera-controls shadow-maps="pcf" shadow-intensity="0.44" shadow-softness="0.92" tone-mapping="neutral" exposure="1.22" outline-selected outline-color="#e3562a"></three-live>',
    ),
  );

  // Engine payloads appear exactly once (not duplicated into bootstrap JS)
  assert.equal(html.split('/*__BASE_ENGINE_SENTINEL__*/').length - 1, 1);
  assert.equal(html.split('/*__STUDIO_ENGINE_SENTINEL__*/').length - 1, 1);
  assert.equal(html.split('/*__KIT_ELECTRONICS_SENTINEL__*/').length - 1, 1);

  assert.equal(extractScriptBodyById(html, 'tl-engine-base'), baseEngine);
  assert.equal(extractScriptBodyById(html, 'tl-engine-studio'), studioEngine);
  assert.equal(extractScriptBodyById(html, 'tl-engine-kits'), kitEngine);

  // Teardown UI controls & runtime wiring
  assert.ok(html.includes('AUTO TOUR · CLICK TO TAKE OVER'));
  assert.ok(html.includes('OVERVIEW'));
  assert.ok(html.includes('SUBSYSTEMS'));
  assert.ok(html.includes('VIEWS'));
  assert.ok(html.includes('DISPLAY'));
  assert.ok(html.includes('OPERATION'));
  assert.ok(html.includes('HERO'));
  assert.ok(html.includes('FRONT'));
  assert.ok(html.includes('SIDE'));
  assert.ok(html.includes('TOP 3/4'));
  assert.ok(html.includes('LABELS'));
  assert.ok(html.includes('X-RAY'));
  assert.ok(html.includes('ISOLATE'));
  assert.ok(html.includes('EXPLODED'));
  assert.ok(html.includes('ORBIT'));
  assert.ok(html.includes('THEME'));
  assert.ok(html.includes('0.5×'));
  assert.ok(html.includes('1×'));
  assert.ok(html.includes('2×'));
  assert.ok(html.includes('TD-09'));
  assert.ok(html.includes('Linear Servo Actuator'));

  const metaJson = JSON.parse(extractScriptBodyById(html, 'tl-meta'));
  assert.equal(metaJson.extractedTeardown.code, 'TD-09');
  assert.equal(metaJson.extractedTeardown.title, 'Linear Servo Actuator');
  assert.deepEqual(metaJson.extractedTeardown.metrics, [
    { label: 'Stroke', value: '180 mm' },
    { label: 'Width', value: '1.4 m' },
  ]);

  // Verify boot JS compiles cleanly without syntax errors and configures sandboxEngineSource
  const bootJs = extractScriptBodyById(html, 'tl-boot');
  assert.ok(bootJs.includes('TL.sandboxEngineSource'));
  assert.ok(bootJs.includes('RESUME TOUR'));
  assert.ok(bootJs.includes('setCamera'));
  assert.ok(bootJs.includes('projectPointToScreen'));
  assert.ok(bootJs.includes("alphaMode = 'BLEND'"));
  assert.doesNotThrow(() => new vm.Script(bootJs));
});

test('buildTeardownStandaloneHtml neutralizes XSS payloads and omits empty optional studio/kits scripts', () => {
  const maliciousScene = `
    // </script><script>window.pwned = true;</script>
    const msg = "bad</SCRIPT><img src=x onerror=alert(1)>";
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    scene.add(m);
  `;

  const html = buildTeardownStandaloneHtml({
    code: maliciousScene,
    baseEngineSource: '/* base */; const s = "</script>";',
    studioSource: '',
    kitSources: [],
    title: 'Evil --> <script>alert(1)</script>',
    designConcept: 'Concept --> </script> safety check',
    locale: 'zh',
  });

  // No unescaped closing </script inside any script body
  const baseBody = extractScriptBodyById(html, 'tl-engine-base');
  const sceneBody = extractScriptBodyById(html, 'tl-scene-code');
  assert.equal(/<\/script/i.test(baseBody), false);
  assert.equal(/<\/script/i.test(sceneBody), false);
  assert.ok(sceneBody.includes('<\\/script>'));

  // Title & summary escape --> and <script>
  assert.equal(html.includes('Evil -->'), false);
  assert.equal(html.includes('Concept -->'), false);
  assert.ok(html.includes('Evil --&gt; &lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('Concept --&gt; &lt;/script&gt; safety check'));

  // Optional studio & kit tags omitted when empty
  assert.equal(html.includes('id="tl-engine-studio"'), false);
  assert.equal(html.includes('id="tl-engine-kits"'), false);

  // Chinese UI strings present
  assert.ok(html.includes('巡礼演示中 · 点击接管'));
  assert.ok(html.includes('技术总览'));
  assert.ok(html.includes('核心子系统'));
});

test('createTeardownStandaloneHtml normalizes code, fetches offline sources, and handles optional studio failure', async () => {
  const origin = 'https://teardown-create.example.test';
  const requested: string[] = [];

  const mockFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input.toString();
    requested.push(url);
    if (url.endsWith('three-live.min.js')) {
      return new Response('/* BASE_CREATE */', { status: 200 });
    }
    if (url.endsWith('three-live-studio.min.js')) {
      return new Response('Missing', { status: 404 });
    }
    if (url.endsWith('three-live-kit-mechanical.min.js')) {
      return new Response('/* KIT_MECHANICAL_CREATE */', { status: 200 });
    }
    return new Response('Not found', { status: 404 });
  };

  const fencedCode = [
    '```javascript',
    'const gear = new THREE.Mechanical.SpurGearGeometry({ teeth: 24 });',
    'const mesh = new THREE.Mesh(gear, new THREE.MeshStandardMaterial({ color: 0e3562a }));',
    'scene.add(mesh);',
    '```',
  ].join('\n');

  const html = await createTeardownStandaloneHtml({
    code: fencedCode,
    designConcept: '24-tooth spur gear drivetrain assembly. Compact 1.2m envelope.',
    locale: 'en',
    origin,
    fetchImpl: mockFetch,
    generatedAt: '2026-12-08',
  });

  assert.deepEqual(requested, [
    `${origin}/three-live-assets/three-live.min.js`,
    `${origin}/three-live-assets/three-live-studio.min.js`,
    `${origin}/three-live-assets/three-live-kit-mechanical.min.js`,
  ]);

  const sceneBody = extractScriptBodyById(html, 'tl-scene-code');
  assert.equal(sceneBody.includes('```'), false);
  // normalizeThreeLiveCodeClient repairs 0e3562a -> 0xe3562a
  assert.ok(sceneBody.includes('0xe3562a'));
  assert.ok(html.includes('/* BASE_CREATE */'));
  assert.ok(html.includes('/* KIT_MECHANICAL_CREATE */'));
  assert.equal(html.includes('id="tl-engine-studio"'), false);
  assert.ok(html.includes('24-tooth spur gear drivetrain assembly'));

  await assert.rejects(
    () =>
      createTeardownStandaloneHtml({
        code: '   ',
        origin,
        fetchImpl: mockFetch,
      }),
    /empty/i,
  );
});

test('embedded bootstrap JS executes runtime lifecycle: sandboxEngineSource, X-RAY, ISOLATE, VIEWS, EXPLODE, and takeover', async () => {
  const html = buildTeardownStandaloneHtml({
    code: 'const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); scene.add(box);',
    baseEngineSource: '/*BASE*/',
    studioSource: '/*STUDIO*/',
    kitSources: ['/*KIT*/'],
    requiredKits: ['cad'],
    locale: 'en',
  });

  const bootJs = extractScriptBodyById(html, 'tl-boot');
  const metaJsonText = extractScriptBodyById(html, 'tl-meta');
  const sceneCodeText = extractScriptBodyById(html, 'tl-scene-code');

  const cameraCalls: Array<unknown[]> = [];
  let renderCalls = 0;
  let lastTransforms: Map<number, Float32Array> | null = null;
  let selectedMeshesArg: string[] = [];

  const shellPrim = { baseColor: [0.9, 0.9, 0.9, 1], alphaMode: undefined as string | undefined, positions: new Float32Array([0, 0, 0, 1, 1, 1]) };
  const corePrim = { baseColor: [0.89, 0.34, 0.16, 1], alphaMode: undefined as string | undefined, positions: new Float32Array([0, 0, 0, 0.5, 0.5, 0.5]) };

  const identity = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const internalViewer = {
    gltf: {
      scenes: [
        {
          extras: {
            teardown: {
              code: 'TD-RT',
              category: 'Runtime',
              title: 'Runtime Actuator',
              summary: 'Loaded from glTF extras',
              metrics: [{ label: 'Torque', value: '12 Nm' }],
            },
          },
        },
      ],
      nodes: [
        {
          name: 'outer_cover',
          extras: { label: 'Outer Cover', cutaway: 'shell', explodeOffset: [0, 1.0, 0] },
        },
        {
          name: 'servo_core',
          extras: { label: 'Servo Core', explodeOffset: [0, 0, 0.8] },
        },
      ],
    },
    meshes: [
      { name: 'outer_cover', nodeIndex: 0, transform: identity(), primitives: [shellPrim] },
      { name: 'servo_core', nodeIndex: 1, transform: identity(), primitives: [corePrim] },
    ],
    worldMatrices: [identity(), identity()],
    setCamera: (...args: unknown[]) => { cameraCalls.push(args); },
    projectPointToScreen: () => ({ x: 240, y: 180, z: 0.5, visible: true }),
    setSelectedMeshes: (names: string[]) => { selectedMeshesArg = names; },
    updateMeshTransforms: (map: Map<number, Float32Array>) => { lastTransforms = map; },
    render: () => { renderCalls += 1; },
  };

  type Listener = (ev: Record<string, unknown>) => void;
  const makeEl = (tag: string, id = '') => {
    const listeners = new Map<string, Listener[]>();
    const classes = new Set<string>();
    const attrs = new Map<string, string>();
    const children: ReturnType<typeof makeEl>[] = [];
    const el = {
      tagName: tag.toUpperCase(),
      id,
      textContent: '',
      innerHTML: '',
      value: '0',
      dataset: {} as Record<string, string>,
      style: {
        setProperty: () => {},
        display: '',
        left: '',
        top: '',
        width: '',
        backgroundColor: '',
      },
      className: '',
      classList: {
        toggle: (cls: string, force?: boolean) => {
          const active = force !== undefined ? force : !classes.has(cls);
          if (active) classes.add(cls);
          else classes.delete(cls);
          return active;
        },
        contains: (cls: string) => classes.has(cls),
      },
      setAttribute: (k: string, v: string) => { attrs.set(k, v); },
      getAttribute: (k: string) => attrs.get(k) ?? null,
      removeAttribute: (k: string) => { attrs.delete(k); },
      appendChild: (c: ReturnType<typeof makeEl>) => { children.push(c); return c; },
      addEventListener: (type: string, fn: Listener) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      dispatch: (type: string, ev: Record<string, unknown> = {}) => {
        for (const fn of listeners.get(type) ?? []) fn(ev);
      },
      getBoundingClientRect: () => ({ width: 1200, height: 800, left: 0, top: 0 }),
      closest: () => null,
      children,
      viewer: null as typeof internalViewer | null,
      executeScript: null as ((code: string) => Promise<void>) | null,
      resetCamera: () => {},
    };
    return el;
  };

  const elementsById = new Map<string, ReturnType<typeof makeEl>>();
  for (const id of [
    'tl-engine-base', 'tl-engine-studio', 'tl-engine-kits', 'tl-scene-code', 'tl-meta',
    'viewer', 'tl-status-dot', 'tl-status-text', 'tl-badge-code', 'tl-category', 'tl-title',
    'tl-summary', 'tl-metrics', 'tl-subsystems-list', 'tl-subsystems-count', 'tl-tour-pill',
    'tl-tour-dot', 'tl-tour-text', 'tl-explode-slider', 'tl-explode-pct', 'tl-btn-play',
    'tl-phase-label', 'tl-tour-progress', 'tl-leaders', 'tl-pins', 'tl-hud-restore',
    'tl-hud-hide', 'tl-error-banner', 'tl-btn-reset',
    'tl-toggle-labels', 'tl-toggle-xray', 'tl-toggle-isolate', 'tl-toggle-exploded',
    'tl-toggle-orbit', 'tl-toggle-theme',
  ]) {
    elementsById.set(id, makeEl('div', id));
  }

  elementsById.get('tl-engine-base')!.textContent = '/*BASE*/';
  elementsById.get('tl-engine-studio')!.textContent = '/*STUDIO*/';
  elementsById.get('tl-engine-kits')!.textContent = '/*KIT*/';
  elementsById.get('tl-scene-code')!.textContent = sceneCodeText;
  elementsById.get('tl-meta')!.textContent = metaJsonText;

  let executedScene = '';
  const viewerEl = elementsById.get('viewer')!;
  viewerEl.viewer = internalViewer;
  viewerEl.executeScript = async (code: string) => {
    executedScene = code;
    viewerEl.dispatch('three-load', {});
  };

  const viewBtns = ['hero', 'front', 'side', 'top'].map((v) => {
    const b = makeEl('button');
    b.setAttribute('data-view', v);
    return b;
  });
  const speedBtns = ['0.5', '1', '2'].map((s) => {
    const b = makeEl('button');
    b.setAttribute('data-speed', s);
    return b;
  });

  const windowListeners = new Map<string, Listener[]>();
  const mockTL: { sandboxEngineSource?: string } = {};
  const rafQueue: Array<(t: number) => void> = [];

  const sandboxCtx = {
    document: {
      title: '',
      hidden: false,
      body: makeEl('body'),
      getElementById: (id: string) => elementsById.get(id) ?? null,
      createElement: (tag: string) => makeEl(tag),
      createDocumentFragment: () => makeEl('fragment'),
      querySelectorAll: (sel: string) => {
        if (sel === '[data-view]') return viewBtns;
        if (sel === '[data-speed]') return speedBtns;
        return [];
      },
    },
    window: {
      addEventListener: (type: string, fn: Listener) => {
        const list = windowListeners.get(type) ?? [];
        list.push(fn);
        windowListeners.set(type, list);
      },
    },
    customElements: {
      get: (name: string) => (name === 'three-live' ? mockTL : null),
    },
    performance: { now: () => 1000 },
    requestAnimationFrame: (cb: (t: number) => void) => {
      rafQueue.push(cb);
      return rafQueue.length;
    },
    Float32Array,
    Map,
    Set,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Promise,
  };

  vm.runInNewContext(bootJs, sandboxCtx);
  await new Promise((r) => setTimeout(r, 10));

  assert.equal(mockTL.sandboxEngineSource, '/*BASE*/\n;\n/*STUDIO*/\n;\n/*KIT*/');
  assert.equal(executedScene, sceneCodeText);
  assert.equal(elementsById.get('tl-badge-code')!.textContent, 'TD-RT');
  assert.equal(elementsById.get('tl-title')!.textContent, 'Runtime Actuator');
  assert.equal(elementsById.get('tl-subsystems-count')!.textContent, '02');
  assert.ok(renderCalls >= 1);

  // User takeover via pointerdown switches Auto Tour -> Resume Tour
  for (const fn of windowListeners.get('pointerdown') ?? []) {
    fn({ target: viewerEl });
  }
  assert.ok(elementsById.get('tl-tour-text')!.textContent.includes('RESUME TOUR'));

  // X-RAY (key 'x') sets shell alpha = 0.20 with BLEND, keeping core opaque
  for (const fn of windowListeners.get('keydown') ?? []) {
    fn({ key: 'x', target: sandboxCtx.document.body });
  }
  assert.equal(shellPrim.alphaMode, 'BLEND');
  assert.ok(Math.abs(shellPrim.baseColor[3] - 0.20) < 1e-6);
  assert.equal(corePrim.baseColor[3], 1);

  // ISOLATE (key 'i') selects first non-shell core subsystem & sets shell alpha = 0.12
  for (const fn of windowListeners.get('keydown') ?? []) {
    fn({ key: 'i', target: sandboxCtx.document.body });
  }
  assert.deepEqual(selectedMeshesArg, ['servo_core']);
  assert.equal(corePrim.baseColor[3], 1);
  assert.equal(shellPrim.alphaMode, 'BLEND');
  assert.ok(Math.abs(shellPrim.baseColor[3] - 0.12) < 1e-6);

  // Views (keys '2' Front, '4' Top 3/4) call internal.setCamera
  for (const fn of windowListeners.get('keydown') ?? []) {
    fn({ key: '2', target: sandboxCtx.document.body });
    fn({ key: '4', target: sandboxCtx.document.body });
  }
  assert.deepEqual(cameraCalls.slice(-2), [
    [0, 6, undefined, 1.08],
    [38, 62, undefined, 1.04],
  ]);

  // Explode slider updates transforms via animation tick
  const slider = elementsById.get('tl-explode-slider')!;
  slider.value = '100';
  slider.dispatch('input');
  for (let frame = 0; frame < 40; frame += 1) {
    const nextCb = rafQueue.shift();
    if (nextCb) nextCb(1000 + (frame + 1) * 32);
  }
  assert.ok(lastTransforms !== null);
  const transformedShell = (lastTransforms as Map<number, Float32Array>).get(0);
  const transformedCore = (lastTransforms as Map<number, Float32Array>).get(1);
  assert.ok(transformedShell && transformedShell[13] > 0.9);
  assert.ok(transformedCore && transformedCore[14] > 0.7);
});
