import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectRequiredThreeLiveKits,
  fetchThreeLiveOfflineBundleSources,
  prepareThreeLiveSandboxForCode,
  stripCommentsForKitDetection,
  THREE_LIVE_KITS,
  type ThreeLiveSandboxRuntime,
} from './threeLiveKitLoader.ts';

test('THREE_LIVE_KITS defines metadata and asset files for all 7 official bundles', () => {
  const ids = THREE_LIVE_KITS.map((kit) => kit.id);
  assert.deepEqual(ids, [
    'electronics',
    'mechanical',
    'industrial',
    'architecture',
    'science',
    'cad',
    'procedural',
  ]);

  const assetFiles = Object.fromEntries(THREE_LIVE_KITS.map((kit) => [kit.id, kit.assetFile]));
  assert.deepEqual(assetFiles, {
    electronics: 'three-live-kit-electronics.min.js',
    mechanical: 'three-live-kit-mechanical.min.js',
    industrial: 'three-live-kit-industrial.min.js',
    architecture: 'three-live-kit-architecture.min.js',
    science: 'three-live-kit-science.min.js',
    cad: 'three-live-cad.min.js',
    procedural: 'three-live-procedural.min.js',
  });

  for (const kit of THREE_LIVE_KITS) {
    assert.ok(kit.labelZh.length > 0);
    assert.ok(kit.labelEn.length > 0);
    assert.ok(kit.detect instanceof RegExp);
  }
});

test('stripCommentsForKitDetection removes comments while preserving string literals', () => {
  const source = [
    '// THREE.Electronics.PcbBoardGeometry should be ignored',
    '/* THREE.Mechanical.SpurGearGeometry */',
    'const label = "keep // THREE.Industrial inside string";',
    'const gear = new THREE.Mechanical.SpurGearGeometry({ teeth: 16 });',
  ].join('\n');

  const stripped = stripCommentsForKitDetection(source);
  assert.equal(stripped.includes('PcbBoardGeometry'), false);
  assert.equal(stripped.includes('SpurGearGeometry */'), false);
  assert.equal(stripped.includes('"keep // THREE.Industrial inside string"'), true);
  assert.equal(stripped.includes('new THREE.Mechanical.SpurGearGeometry'), true);
});

test('detectRequiredThreeLiveKits returns empty array for core Three.js primitives and ignores comments', () => {
  const coreScene = `
    // Could optionally use THREE.Electronics.PcbBoardGeometry or THREE.CSG later
    /* Also ignore THREE.ProceduralTexture.brushedMetal */
    const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.2);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.2, 1),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 24, 16),
      new THREE.MeshPhysicalMaterial({ color: 0x0071e3 })
    );
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([]), 12, 0.05, 8, false);
    const lathe = new THREE.LatheGeometry([], 16);
    scene.add(hemi, box, dome);
  `;

  assert.deepEqual(detectRequiredThreeLiveKits(''), []);
  assert.deepEqual(detectRequiredThreeLiveKits(coreScene), []);
});

test('detectRequiredThreeLiveKits detects each kit and extension in deterministic order', () => {
  assert.deepEqual(
    detectRequiredThreeLiveKits('new THREE.Electronics.PcbBoardGeometry({ scale: 12 })'),
    ['electronics'],
  );
  assert.deepEqual(
    detectRequiredThreeLiveKits('new THREE.Mechanical.SpurGearGeometry({ teeth: 20 })'),
    ['mechanical'],
  );
  assert.deepEqual(
    detectRequiredThreeLiveKits('new THREE.Industrial.PalletRackGeometry({ bays: 2 })'),
    ['industrial'],
  );
  assert.deepEqual(
    detectRequiredThreeLiveKits('new THREE.Architecture.WallGeometry({ length: 4 })'),
    ['architecture'],
  );
  assert.deepEqual(
    detectRequiredThreeLiveKits('new THREE.Science.OpticalElementGeometry({ kind: "biconvex" })'),
    ['science'],
  );
  assert.deepEqual(
    detectRequiredThreeLiveKits('const s = new THREE.Shape(); const m = THREE.CSG.subtract(a, b);'),
    ['cad'],
  );
  assert.deepEqual(
    detectRequiredThreeLiveKits('const t = THREE.ProceduralTexture.brushedMetal({}); scene.add(new THREE.GridHelper(4, 8));'),
    ['procedural'],
  );

  const combined = `
    const tex = THREE.ProceduralTexture.carbonFiber({ scale: 2 });
    const shape = new THREE.Shape();
    const plate = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true });
    const pcb = new THREE.Electronics.PcbBoardGeometry({ scale: 15 });
    const gear = new THREE.Mechanical.BearingGeometry({ innerDiameter: 0.1 });
  `;
  assert.deepEqual(detectRequiredThreeLiveKits(combined), [
    'electronics',
    'mechanical',
    'cad',
    'procedural',
  ]);
});

test('prepareThreeLiveSandboxForCode sets URLs and clears sandboxEngineSource when no kits are needed', async () => {
  let fetchCalls = 0;
  const mockFetch: typeof fetch = async () => {
    fetchCalls += 1;
    throw new Error('fetch should not be called for core-only scripts');
  };

  const runtime: ThreeLiveSandboxRuntime = {
    sandboxEngineSource: 'stale-inline-source',
  };

  const kits = await prepareThreeLiveSandboxForCode(
    runtime,
    'const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); scene.add(m);',
    'https://no-kits.example.test/',
    mockFetch,
  );

  assert.deepEqual(kits, []);
  assert.equal(fetchCalls, 0);
  assert.equal(runtime.sandboxEngineSrc, 'https://no-kits.example.test/three-live-assets/three-live.min.js');
  assert.equal(runtime.sandboxIframeSrc, 'https://no-kits.example.test/three-live-assets/three-live-sandbox.html');
  assert.equal(runtime.sandboxEngineSource, undefined);
});

test('prepareThreeLiveSandboxForCode composes sandboxEngineSource and reuses module cache', async () => {
  const origin = 'https://cache-reuse.example.test';
  const requestedUrls: string[] = [];

  const mockPayloads = new Map<string, string>([
    [`${origin}/three-live-assets/three-live.min.js`, '/* BASE_ENGINE */'],
    [`${origin}/three-live-assets/three-live-kit-electronics.min.js`, '/* KIT_ELECTRONICS */'],
    [`${origin}/three-live-assets/three-live-cad.min.js`, '/* KIT_CAD */'],
    [`${origin}/three-live-assets/three-live-kit-mechanical.min.js`, '/* KIT_MECHANICAL */'],
  ]);

  const mockFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input.toString();
    requestedUrls.push(url);
    const body = mockPayloads.get(url);
    if (!body) {
      return new Response('Not found', { status: 404 });
    }
    return new Response(body, { status: 200 });
  };

  const runtime1: ThreeLiveSandboxRuntime = {};
  const kits1 = await prepareThreeLiveSandboxForCode(
    runtime1,
    `
      const pcb = new THREE.Electronics.PcbBoardGeometry({ scale: 10 });
      const cutout = THREE.CSG.subtract(baseMesh, cutterMesh);
    `,
    origin,
    mockFetch,
  );

  assert.deepEqual(kits1, ['electronics', 'cad']);
  assert.equal(runtime1.sandboxEngineSrc, `${origin}/three-live-assets/three-live.min.js`);
  assert.equal(runtime1.sandboxIframeSrc, `${origin}/three-live-assets/three-live-sandbox.html`);
  assert.equal(
    runtime1.sandboxEngineSource,
    ['/* BASE_ENGINE */', '/* KIT_ELECTRONICS */', '/* KIT_CAD */'].join('\n;\n'),
  );
  assert.deepEqual(requestedUrls, [
    `${origin}/three-live-assets/three-live.min.js`,
    `${origin}/three-live-assets/three-live-kit-electronics.min.js`,
    `${origin}/three-live-assets/three-live-cad.min.js`,
  ]);

  // Second call reusing base + electronics while adding mechanical must only fetch mechanical
  const runtime2: ThreeLiveSandboxRuntime = {};
  const kits2 = await prepareThreeLiveSandboxForCode(
    runtime2,
    `
      const pcb = new THREE.Electronics.PcbBoardGeometry({ scale: 10 });
      const gear = new THREE.Mechanical.SpurGearGeometry({ teeth: 18 });
    `,
    origin,
    mockFetch,
  );

  assert.deepEqual(kits2, ['electronics', 'mechanical']);
  assert.equal(
    runtime2.sandboxEngineSource,
    ['/* BASE_ENGINE */', '/* KIT_ELECTRONICS */', '/* KIT_MECHANICAL */'].join('\n;\n'),
  );
  assert.deepEqual(requestedUrls, [
    `${origin}/three-live-assets/three-live.min.js`,
    `${origin}/three-live-assets/three-live-kit-electronics.min.js`,
    `${origin}/three-live-assets/three-live-cad.min.js`,
    `${origin}/three-live-assets/three-live-kit-mechanical.min.js`,
  ]);
});

test('prepareThreeLiveSandboxForCode evicts failed asset promises so subsequent retries succeed', async () => {
  const origin = 'https://retry-on-error.example.test';
  let attempt = 0;

  const mockFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input.toString();
    attempt += 1;
    if (url.endsWith('three-live-kit-science.min.js') && attempt <= 2) {
      return new Response('Temporary failure', { status: 503 });
    }
    return new Response(`/* ASSET:${url.split('/').pop()} */`, { status: 200 });
  };

  const runtime: ThreeLiveSandboxRuntime = {};
  await assert.rejects(
    () =>
      prepareThreeLiveSandboxForCode(
        runtime,
        'const lens = new THREE.Science.OpticalElementGeometry({ kind: "biconvex" });',
        origin,
        mockFetch,
      ),
    /HTTP 503/,
  );
  assert.equal(runtime.sandboxEngineSource, undefined);

  // Base asset was already cached, science kit failed and was evicted -> retry succeeds
  const kitsAfterRetry = await prepareThreeLiveSandboxForCode(
    runtime,
    'const lens = new THREE.Science.OpticalElementGeometry({ kind: "biconvex" });',
    origin,
    mockFetch,
  );
  assert.deepEqual(kitsAfterRetry, ['science']);
  assert.equal(
    runtime.sandboxEngineSource,
    ['/* ASSET:three-live.min.js */', '/* ASSET:three-live-kit-science.min.js */'].join('\n;\n'),
  );
  // Call 1: base (ok) + science (503) = 2 fetch calls; Call 2: base cached, science (ok) = 1 fetch call -> total 3
  assert.equal(attempt, 3);
});

test('fetchThreeLiveOfflineBundleSources fetches base, optional studio, and matched kits in parallel', async () => {
  const origin = 'https://offline-bundle-matched.example.test';
  const requestedUrls: string[] = [];

  const mockPayloads = new Map<string, string>([
    [`${origin}/three-live-assets/three-live.min.js`, '/* BASE_OFFLINE */'],
    [`${origin}/three-live-assets/three-live-studio.min.js`, '/* STUDIO_OFFLINE */'],
    [`${origin}/three-live-assets/three-live-kit-electronics.min.js`, '/* KIT_ELECTRONICS */'],
    [`${origin}/three-live-assets/three-live-cad.min.js`, '/* KIT_CAD */'],
  ]);

  const mockFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input.toString();
    requestedUrls.push(url);
    const body = mockPayloads.get(url);
    if (!body) {
      return new Response('Not found', { status: 404 });
    }
    return new Response(body, { status: 200 });
  };

  const result = await fetchThreeLiveOfflineBundleSources(
    `
      const pcb = new THREE.Electronics.PcbBoardGeometry({ scale: 10 });
      const cutout = THREE.CSG.subtract(a, b);
    `,
    origin,
    mockFetch,
  );

  assert.equal(result.baseEngineSource, '/* BASE_OFFLINE */');
  assert.equal(result.studioSource, '/* STUDIO_OFFLINE */');
  assert.deepEqual(result.requiredKits, ['electronics', 'cad']);
  assert.deepEqual(result.kitSources, ['/* KIT_ELECTRONICS */', '/* KIT_CAD */']);
  assert.deepEqual(requestedUrls, [
    `${origin}/three-live-assets/three-live.min.js`,
    `${origin}/three-live-assets/three-live-studio.min.js`,
    `${origin}/three-live-assets/three-live-kit-electronics.min.js`,
    `${origin}/three-live-assets/three-live-cad.min.js`,
  ]);

  // Second call for core-only code reuses cached base & studio without extra fetches
  const coreOnly = await fetchThreeLiveOfflineBundleSources(
    'const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));',
    origin,
    mockFetch,
  );
  assert.equal(coreOnly.baseEngineSource, '/* BASE_OFFLINE */');
  assert.equal(coreOnly.studioSource, '/* STUDIO_OFFLINE */');
  assert.deepEqual(coreOnly.requiredKits, []);
  assert.deepEqual(coreOnly.kitSources, []);
  assert.equal(requestedUrls.length, 4);
});

test('fetchThreeLiveOfflineBundleSources degrades gracefully when studio bundle is unavailable', async () => {
  const origin = 'https://offline-bundle-no-studio.example.test';
  let studioCalls = 0;

  const mockFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.endsWith('three-live-studio.min.js')) {
      studioCalls += 1;
      if (studioCalls === 1) {
        return new Response('Missing studio plugin', { status: 404 });
      }
      return new Response('/* STUDIO_RECOVERED */', { status: 200 });
    }
    return new Response(`/* ASSET:${url.split('/').pop()} */`, { status: 200 });
  };

  const first = await fetchThreeLiveOfflineBundleSources(
    'const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));',
    origin,
    mockFetch,
  );

  assert.equal(first.baseEngineSource, '/* ASSET:three-live.min.js */');
  assert.equal(first.studioSource, '');
  assert.deepEqual(first.requiredKits, []);
  assert.deepEqual(first.kitSources, []);

  // Failed studio fetch was evicted from cache so a subsequent retry can succeed
  const second = await fetchThreeLiveOfflineBundleSources(
    'const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));',
    origin,
    mockFetch,
  );
  assert.equal(second.studioSource, '/* STUDIO_RECOVERED */');
  assert.equal(studioCalls, 2);
});
