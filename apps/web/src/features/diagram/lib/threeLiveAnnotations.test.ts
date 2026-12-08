import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildExplodedMeshTransforms,
  computeTeardownAlphaOverrides,
  extractAnnotationsFromCodeFallback,
  extractSceneAnnotations,
  extractTeardownSceneMeta,
  layoutProjectedAnnotations,
  parseStreamingThreeLiveProgress,
  type SceneAnnotationItem,
  type ThreeLiveGpuMesh,
} from './threeLiveAnnotations.ts';

test('parseStreamingThreeLiveProgress counts lines/UTF-8 bytes, detects lighting & animation, and extracts userData.label chips', () => {
  const empty = parseStreamingThreeLiveProgress('');
  assert.deepEqual(empty, {
    lineCount: 0,
    byteCount: 0,
    discoveredParts: [],
    hasLighting: false,
    hasAnimation: false,
  });

  const code = [
    'const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.2);',
    'scene.add(hemi);',
    'const gw = new THREE.Group();',
    'gw.name = "api_gateway";',
    'gw.userData.label = "API 网关";',
    'gw.userData["label"] = "API 网关";',
    "const svc = new THREE.Mesh();",
    "svc.userData['label'] = '订单服务';",
    'scene.userData.animate = (t) => { gw.rotation.y = t * 0.2; };',
  ].join('\n');

  const progress = parseStreamingThreeLiveProgress(code);
  assert.equal(progress.lineCount, 9);
  assert.equal(progress.byteCount, new TextEncoder().encode(code).length);
  assert.equal(progress.hasLighting, true);
  assert.equal(progress.hasAnimation, true);
  assert.deepEqual(progress.discoveredParts, ['API 网关', '订单服务']);
});

test('parseStreamingThreeLiveProgress falls back to semantic .name values, filters noise, and caps at 18', () => {
  const lines: string[] = [
    'const a = new THREE.Mesh(); a.name = "Mesh_0";',
    'const b = new THREE.Mesh(); b.name = "Node_12";',
    'const c = new THREE.Mesh(); c.name = `rack_${idx}`;',
    'const d = new THREE.Mesh(); d.name = "gateway_node";',
    'const dup = new THREE.Mesh(); dup.name = "gateway_node";',
  ];
  for (let i = 1; i <= 22; i += 1) {
    lines.push(`const p${i} = new THREE.Mesh(); p${i}.name = "compute_unit_${i}";`);
  }

  const progress = parseStreamingThreeLiveProgress(lines.join('\n'));
  assert.equal(progress.hasLighting, false);
  assert.equal(progress.hasAnimation, false);
  assert.equal(progress.discoveredParts.length, 18);
  assert.equal(progress.discoveredParts[0], 'gateway_node');
  assert.equal(progress.discoveredParts[1], 'compute_unit_1');
  assert.equal(progress.discoveredParts[17], 'compute_unit_17');
  assert.equal(progress.discoveredParts.includes('Mesh_0'), false);
  assert.equal(progress.discoveredParts.includes('Node_12'), false);
});

test('extractSceneAnnotations computes world-space AABB anchors using column-major transform matrices across node subtrees', () => {
  // Column-major matrix: scale=(2, 3, 1), translate=(1, 2, -4)
  const scaledTranslatedMatrix = [
    2, 0, 0, 0,
    0, 3, 0, 0,
    0, 0, 1, 0,
    1, 2, -4, 1,
  ];
  // Group without mesh whose world matrix translates to (5, 1.5, 2)
  const emptyGroupWorldMatrix = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    5, 1.5, 2, 1,
  ];

  const mockViewer = {
    gltf: {
      nodes: [
        {
          name: 'api_gateway_group',
          children: [1],
          extras: {
            label: 'API 网关',
            subtitle: '流量入口 · 限流鉴权',
            layer: '入口接入层',
            colorHex: '#0071e3',
          },
        },
        {
          name: 'gateway_body',
          mesh: 0,
        },
        {
          name: 'virtual_hub',
          children: [],
          extras: {
            label: '虚拟总线',
            layer: '传输层',
          },
        },
      ],
    },
    meshes: [
      {
        name: 'gateway_body',
        nodeIndex: 1,
        transform: scaledTranslatedMatrix,
        primitives: [
          {
            // Local positions: x in [-0.5, 0.5], y in [0, 1], z in [-1, 1]
            // World: x in [0, 2] (mid=1), y in [2, 5] (maxY=5), z in [-5, -3] (mid=-4)
            positions: new Float32Array([
              -0.5, 0, -1,
              0.5, 1, 1,
            ]),
          },
        ],
      },
    ],
    worldMatrices: [
      [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      scaledTranslatedMatrix,
      emptyGroupWorldMatrix,
    ],
  };

  const annotations = extractSceneAnnotations(mockViewer);
  assert.equal(annotations.length, 2);

  const gw = annotations[0];
  assert.equal(gw.label, 'API 网关');
  assert.equal(gw.subtitle, '流量入口 · 限流鉴权');
  assert.equal(gw.layer, '入口接入层');
  assert.equal(gw.colorHex, '#0071e3');
  assert.equal(gw.meshName, 'api_gateway_group');
  assert.equal(gw.primaryMeshName, 'gateway_body');
  assert.equal(gw.nodeIndex, 0);
  assert.equal(gw.isLabeled, true);
  assert.ok(Math.abs(gw.anchor[0] - 1) < 1e-6);
  assert.ok(Math.abs(gw.anchor[1] - 5.08) < 1e-6);
  assert.ok(Math.abs(gw.anchor[2] - -4) < 1e-6);

  const hub = annotations[1];
  assert.equal(hub.label, '虚拟总线');
  assert.equal(hub.meshName, 'virtual_hub');
  assert.ok(Math.abs(hub.anchor[0] - 5) < 1e-6);
  assert.ok(Math.abs(hub.anchor[1] - 1.62) < 1e-6);
  assert.ok(Math.abs(hub.anchor[2] - 2) < 1e-6);
});

test('extractSceneAnnotations falls back to semantic snake_case nodes when no extras.label exists', () => {
  const identity = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ];
  const nodes = [
    { name: 'Mesh_0', mesh: 0 },
    { name: 'Node_1', mesh: 1 },
    { name: 'floor_tile_1', mesh: 2 },
    { name: 'led_strip_02', mesh: 3 },
    { name: 'child_module', mesh: 4 },
    { name: 'core_cluster', children: [4] },
    {
      name: 'edge_router_node',
      mesh: 5,
      extras: { interactivity: { onSelect: [] } },
    },
  ];
  const meshes = [0, 1, 2, 3, 4, 5].map((idx) => ({
    name: nodes[idx].name,
    nodeIndex: idx,
    transform: identity,
    primitives: [{ positions: new Float32Array([0, 0, 0, 1, 1, 1]) }],
  }));

  const annotations = extractSceneAnnotations({
    gltf: { nodes },
    meshes,
    worldMatrices: nodes.map(() => identity),
  });

  const names = annotations.map((a) => a.meshName);
  assert.equal(names.includes('Mesh_0'), false);
  assert.equal(names.includes('Node_1'), false);
  assert.equal(names.includes('floor_tile_1'), false);
  assert.equal(names.includes('led_strip_02'), false);

  // Interactivity node first, then top-level node, then child node
  assert.equal(annotations[0].meshName, 'edge_router_node');
  assert.equal(annotations[0].label, 'Edge Router Node');
  assert.equal(annotations[0].isLabeled, false);
  assert.equal(annotations[1].meshName, 'core_cluster');
  assert.equal(annotations[1].label, 'Core Cluster');
  assert.equal(annotations[2].meshName, 'child_module');
  assert.equal(annotations[2].label, 'Child Module');
});

test('extractAnnotationsFromCodeFallback extracts userData annotations statically', () => {
  const code = `
    const gateway = new THREE.Group();
    gateway.name = "api_gateway";
    gateway.userData.label = "API 网关";
    gateway.userData.subtitle = "限流鉴权";
    gateway.userData.layer = "接入层";
    gateway.userData.colorHex = "#0071e3";

    const db = new THREE.Mesh();
    db.name = "primary_db";
    db.userData['label'] = "主数据库";
    db.userData['layer'] = "存储层";
  `;
  const items = extractAnnotationsFromCodeFallback(code);
  assert.equal(items.length, 2);
  assert.equal(items[0].meshName, 'api_gateway');
  assert.equal(items[0].label, 'API 网关');
  assert.equal(items[0].subtitle, '限流鉴权');
  assert.equal(items[0].layer, '接入层');
  assert.equal(items[0].colorHex, '#0071e3');
  assert.equal(items[1].meshName, 'primary_db');
  assert.equal(items[1].label, '主数据库');
});

test('layoutProjectedAnnotations filters invisible points, prioritizes selected/labeled/depth, resolves 2D overlaps, and clamps to viewport', () => {
  const makeItem = (
    idx: number,
    overrides: Partial<SceneAnnotationItem> = {},
  ): SceneAnnotationItem => ({
    id: `item-${idx}`,
    nodeIndex: idx,
    meshName: `part_${idx}`,
    meshNames: [`part_${idx}`],
    meshIndices: [],
    explodeOffset: [0, 0, 0],
    label: `部件 ${idx}`,
    anchor: [idx, 0, 0],
    isLabeled: true,
    ...overrides,
  });

  // 3 items projecting to exact same screen coordinate (400, 300), 1 invisible, 1 near bottom edge
  const annotations: SceneAnnotationItem[] = [
    makeItem(0, { isLabeled: false }),
    makeItem(1),
    makeItem(2),
    makeItem(3), // invisible
    makeItem(4, { meshName: 'selected_part', meshNames: ['selected_part'] }),
  ];

  const projectionMap = new Map<number, { x: number; y: number; z: number; visible: boolean }>([
    [0, { x: 400, y: 300, z: 0.2, visible: true }],
    [1, { x: 400, y: 300, z: 0.4, visible: true }],
    [2, { x: 400, y: 300, z: 0.1, visible: true }],
    [3, { x: 400, y: 300, z: 0.05, visible: false }],
    [4, { x: 790, y: 595, z: 0.9, visible: true }],
  ]);

  const padX = 16;
  const padY = 56;
  const viewportWidth = 800;
  const viewportHeight = 600;
  const cardWidth = 146;
  const cardHeight = 40;

  const laidOut = layoutProjectedAnnotations({
    annotations,
    projectPoint: (anchor) => projectionMap.get(anchor[0]) ?? null,
    viewportWidth,
    viewportHeight,
    selectedMeshName: 'selected_part',
    cardWidth,
    cardHeight,
    padX,
    padY,
  });

  assert.equal(laidOut.length, 4);
  // Selected part comes first despite deeper z; then labeled closer z (2 before 1); then unlabeled (0)
  assert.deepEqual(
    laidOut.map((item) => item.nodeIndex),
    [4, 2, 1, 0],
  );

  // Check clamping within [padX, viewportWidth - padX] & [padY, viewportHeight - padY]
  for (const item of laidOut) {
    assert.ok(item.labelX >= padX && item.labelX <= viewportWidth - padX);
    assert.ok(item.labelY >= padY && item.labelY <= viewportHeight - padY);
  }

  // Check pairwise non-overlap across ALL laid-out cards (including left/right rails)
  for (let i = 0; i < laidOut.length; i += 1) {
    for (let j = i + 1; j < laidOut.length; j += 1) {
      const dx = Math.abs(laidOut[i].labelX - laidOut[j].labelX);
      const dy = Math.abs(laidOut[i].labelY - laidOut[j].labelY);
      assert.ok(
        dx >= cardWidth || dy >= cardHeight,
        `Expected cards ${laidOut[i].id} and ${laidOut[j].id} not to overlap (dx=${dx}, dy=${dy})`,
      );
    }
  }
});

test('layoutProjectedAnnotations enforces maxCount cap of 12 and places left/right outer rails cleanly', () => {
  const annotations: SceneAnnotationItem[] = Array.from({ length: 20 }, (_, i) => ({
    id: `n-${i}`,
    nodeIndex: i,
    meshName: `part_${i}`,
    meshNames: [`part_${i}`],
    meshIndices: [],
    explodeOffset: [0, 0, 0],
    label: `节点 ${i}`,
    anchor: [i, 0, 0],
    isLabeled: true,
  }));

  const laidOut = layoutProjectedAnnotations({
    annotations,
    projectPoint: (anchor) => ({
      x: 420 + (anchor[0] % 3) * 40,
      y: 180 + Math.floor(anchor[0] / 3) * 45,
      z: anchor[0] * 0.01,
      visible: true,
    }),
    viewportWidth: 1000,
    viewportHeight: 700,
  });

  assert.equal(laidOut.length, 12);

  const leftItems = laidOut.filter((item) => item.side === 'left').sort((a, b) => a.labelY - b.labelY);
  const rightItems = laidOut.filter((item) => item.side === 'right').sort((a, b) => a.labelY - b.labelY);
  assert.ok(leftItems.length > 0 && rightItems.length > 0);

  // Outer rails sit strictly outside the central 3D model cluster [420..500]
  for (const item of leftItems) {
    assert.ok(item.dockX < 420, `Expected left dockX (${item.dockX}) left of model bounds`);
  }
  for (const item of rightItems) {
    assert.ok(item.dockX > 500, `Expected right dockX (${item.dockX}) right of model bounds`);
  }

  // Monotonic vertical ordering preserves anchorY sequence inside each rail to avoid crossed lines
  for (let i = 1; i < leftItems.length; i += 1) {
    assert.ok(leftItems[i].anchorY >= leftItems[i - 1].anchorY);
    assert.ok(leftItems[i].labelY - leftItems[i - 1].labelY >= 34);
  }
  for (let i = 1; i < rightItems.length; i += 1) {
    assert.ok(rightItems[i].anchorY >= rightItems[i - 1].anchorY);
    assert.ok(rightItems[i].labelY - rightItems[i - 1].labelY >= 34);
  }
});

test('layoutProjectedAnnotations keeps left & right rails outside the middle 60% hero subject with 168x34 defaults', () => {
  const annotations: SceneAnnotationItem[] = Array.from({ length: 8 }, (_, i) => ({
    id: `hero-${i}`,
    nodeIndex: i,
    meshName: `sub_${i}`,
    meshNames: [`sub_${i}`],
    meshIndices: [],
    explodeOffset: [0, 0, 0],
    label: `PART 0${i + 1}`,
    subtitle: 'SPEC',
    anchor: [i, 0, 0],
    isLabeled: true,
  }));

  const viewportWidth = 1400;
  const viewportHeight = 800;
  const laidOut = layoutProjectedAnnotations({
    annotations,
    projectPoint: (anchor) => ({
      // Even when projected anchors sit right inside the middle 60% [280..1120]
      x: 560 + (anchor[0] % 2) * 280,
      y: 220 + Math.floor(anchor[0] / 2) * 85,
      z: anchor[0] * 0.05,
      visible: true,
    }),
    viewportWidth,
    viewportHeight,
  });

  assert.equal(laidOut.length, 8);
  for (const item of laidOut) {
    if (item.side === 'left') {
      assert.equal(item.dockX, item.labelX + 84);
      assert.ok(item.dockX <= viewportWidth * 0.2 + 1e-6, `Expected left dockX ${item.dockX} <= 20%`);
    } else {
      assert.equal(item.dockX, item.labelX - 84);
      assert.ok(item.dockX >= viewportWidth * 0.8 - 1e-6, `Expected right dockX ${item.dockX} >= 80%`);
    }
  }
});

test('extractSceneAnnotations and code fallback detect isShell via extras.cutaway and EN/ZH shell heuristics', () => {
  const identity = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ];
  const annotations = extractSceneAnnotations({
    gltf: {
      nodes: [
        {
          name: 'custom_outer',
          mesh: 0,
          extras: { label: '保护罩', cutaway: 'shell' },
        },
        {
          name: 'frame_reactor',
          mesh: 1,
          // Explicit cutaway='core' overrides heuristic 'frame' match
          extras: { label: '反应堆核心', cutaway: 'core' },
        },
        {
          name: 'aluminum_enclosure',
          mesh: 2,
          extras: { label: '主壳体' },
        },
        {
          name: 'copper_coil',
          mesh: 3,
          extras: { label: '励磁线圈', layer: '电磁核心' },
        },
      ],
    },
    meshes: [0, 1, 2, 3].map((idx) => ({
      name: `mesh_${idx}`,
      nodeIndex: idx,
      transform: identity,
      primitives: [{ positions: new Float32Array([0, 0, 0, 1, 1, 1]) }],
    })),
    worldMatrices: [identity, identity, identity, identity],
  });

  assert.equal(annotations[0].isShell, true);
  assert.equal(annotations[1].isShell, false);
  assert.equal(annotations[2].isShell, true);
  assert.equal(annotations[3].isShell, false);

  const staticItems = extractAnnotationsFromCodeFallback(`
    const shroud = new THREE.Mesh();
    shroud.name = "front_shroud";
    shroud.userData.label = "前面罩";
    shroud.userData.cutaway = "shell";

    const stator = new THREE.Mesh();
    stator.name = "stator_housing_core";
    stator.userData.label = "定子铁芯";
    stator.userData.cutaway = "core";
  `);
  assert.equal(staticItems.length, 2);
  assert.equal(staticItems[0].isShell, true);
  assert.equal(staticItems[1].isShell, false);
});

test('extractTeardownSceneMeta reads runtime scenes.extras.teardown and static scene.userData.teardown fallback', () => {
  const fromRuntime = extractTeardownSceneMeta({
    json: {
      scene: 0,
      scenes: [
        {
          name: 'Scene',
          extras: {
            teardown: {
              code: 'TD-900',
              title: 'Axial Compressor',
              subtitle: '7-Stage Titanium Rotor',
              metrics: [
                { label: 'RPM', value: 18500, unit: 'r/min' },
                { label: 'Stages', value: '7' },
              ],
            },
          },
        },
      ],
    },
  });

  assert.deepEqual(fromRuntime, {
    code: 'TD-900',
    title: 'Axial Compressor',
    subtitle: '7-Stage Titanium Rotor',
    metrics: [
      { label: 'RPM', value: '18500', unit: 'r/min' },
      { label: 'Stages', value: '7' },
    ],
  });

  const code = `
    // Scene teardown nameplate metadata
    scene.userData.teardown = {
      code: 'UNIT-04',
      title: '行星减速箱',
      subtitle: '两级直齿行星传动',
      summary: '高扭矩紧凑型工业减速单元',
      metrics: [
        { label: '传动比', value: '16:1' },
        { label: '额定扭矩', value: 420, unit: 'N·m' }, // trailing comma test
      ],
    };
  `;
  const fromCode = extractTeardownSceneMeta(null, code);
  assert.deepEqual(fromCode, {
    code: 'UNIT-04',
    title: '行星减速箱',
    subtitle: '两级直齿行星传动',
    summary: '高扭矩紧凑型工业减速单元',
    metrics: [
      { label: '传动比', value: '16:1' },
      { label: '额定扭矩', value: '420', unit: 'N·m' },
    ],
  });

  assert.equal(extractTeardownSceneMeta(null, 'const box = new THREE.Mesh();'), null);
});

test('computeTeardownAlphaOverrides handles X-Ray shells, largest-volume fallback, Isolate focus, and selected opaque preservation', () => {
  const identity = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
  const makeBoxMesh = (name: string, size: number): ThreeLiveGpuMesh => ({
    name,
    transform: identity,
    primitives: [
      {
        positions: new Float32Array([0, 0, 0, size, size, size]),
        baseColor: [0.8, 0.8, 0.8, 1],
      },
    ],
  });

  const meshes: ThreeLiveGpuMesh[] = [
    makeBoxMesh('outer_casing', 4),
    makeBoxMesh('copper_rotor', 1.2),
    makeBoxMesh('bearing_ring', 0.8),
    makeBoxMesh('floor', 20),
  ];

  const shellAnnotations: SceneAnnotationItem[] = [
    {
      id: 'a0',
      nodeIndex: 0,
      meshName: 'outer_casing',
      meshNames: ['outer_casing'],
      meshIndices: [0],
      explodeOffset: [0, 0, 0],
      label: '外壳',
      anchor: [0, 2, 0],
      isLabeled: true,
      isShell: true,
    },
    {
      id: 'a1',
      nodeIndex: 1,
      meshName: 'copper_rotor',
      meshNames: ['copper_rotor'],
      meshIndices: [1],
      explodeOffset: [0, 0, 0],
      label: '铜转子',
      anchor: [0, 1, 0],
      isLabeled: true,
      isShell: false,
    },
    {
      id: 'a2',
      nodeIndex: 2,
      meshName: 'bearing_ring',
      meshNames: ['bearing_ring'],
      meshIndices: [2],
      explodeOffset: [0, 0, 0],
      label: '轴承环',
      anchor: [0, 0.5, 0],
      isLabeled: true,
      isShell: false,
    },
  ];

  // 1. Both off -> all null (restore original opacity)
  const offMap = computeTeardownAlphaOverrides({
    annotations: shellAnnotations,
    meshes,
    xrayEnabled: false,
    isolateEnabled: false,
    selectedMeshName: 'copper_rotor',
  });
  assert.deepEqual(Array.from(offMap.entries()), [
    [0, null],
    [1, null],
    [2, null],
    [3, null],
  ]);

  // 2. X-Ray on -> shell becomes 0.20, core parts stay opaque (null)
  const xrayMap = computeTeardownAlphaOverrides({
    annotations: shellAnnotations,
    meshes,
    xrayEnabled: true,
    isolateEnabled: false,
    selectedMeshName: null,
  });
  assert.equal(xrayMap.get(0), 0.2);
  assert.equal(xrayMap.get(1), null);
  assert.equal(xrayMap.get(2), null);

  // 3. X-Ray on with shell selected -> selected shell stays opaque (null)
  const xraySelectedShell = computeTeardownAlphaOverrides({
    annotations: shellAnnotations,
    meshes,
    xrayEnabled: true,
    isolateEnabled: false,
    selectedMeshName: 'outer_casing',
  });
  assert.equal(xraySelectedShell.get(0), null);

  // 4. Isolate on with selected part -> non-selected become 0.12, selected stays opaque (null)
  const isolateMap = computeTeardownAlphaOverrides({
    annotations: shellAnnotations,
    meshes,
    xrayEnabled: true,
    isolateEnabled: true,
    selectedMeshName: 'copper_rotor',
  });
  assert.equal(isolateMap.get(0), 0.12);
  assert.equal(isolateMap.get(1), null);
  assert.equal(isolateMap.get(2), 0.12);
  assert.equal(isolateMap.get(3), 0.12);

  // 5. Fallback when no part is marked isShell -> picks largest non-decorative assembly (index 0)
  const noShellAnnotations = shellAnnotations.map((item) => ({
    ...item,
    meshName: item.meshName === 'outer_casing' ? 'main_block' : item.meshName,
    meshNames: item.meshName === 'outer_casing' ? ['main_block'] : item.meshNames,
    isShell: false,
  }));
  const fallbackMeshes = [
    makeBoxMesh('main_block', 4),
    meshes[1],
    meshes[2],
    meshes[3],
  ];
  const fallbackXray = computeTeardownAlphaOverrides({
    annotations: noShellAnnotations,
    meshes: fallbackMeshes,
    xrayEnabled: true,
    isolateEnabled: false,
    selectedMeshName: null,
  });
  assert.equal(fallbackXray.get(0), 0.2);
  assert.equal(fallbackXray.get(1), null);
  assert.equal(fallbackXray.get(2), null);
  assert.equal(fallbackXray.get(3), null);
});

test('extractSceneAnnotations parses explodeOffset without double-translating child meshes and buildExplodedMeshTransforms translates cleanly', () => {
  const identity = () =>
    new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);

  const annotations = extractSceneAnnotations({
    gltf: {
      nodes: [
        {
          name: 'cabinet_group',
          children: [1],
          extras: { label: '箱体框架', explodeOffset: [0, 0, -1.2] },
        },
        {
          name: 'led_mask',
          mesh: 1,
          extras: { label: '前面罩', explodeOffset: [0, 0, 1.5] },
        },
      ],
    },
    meshes: [
      {
        name: 'cabinet_frame',
        nodeIndex: 0,
        transform: identity(),
        primitives: [{ positions: new Float32Array([0, 0, 0, 1, 1, 0.2]) }],
      },
      {
        name: 'led_mask',
        nodeIndex: 1,
        transform: identity(),
        primitives: [{ positions: new Float32Array([0, 0, 0.3, 1, 1, 0.4]) }],
      },
    ],
    worldMatrices: [identity(), identity()],
  });

  assert.equal(annotations.length, 2);
  // Child claimed meshIndex 1 exclusively; parent keeps meshIndex 0 only
  assert.deepEqual(annotations[0].meshIndices, [0]);
  assert.deepEqual(annotations[1].meshIndices, [1]);
  assert.deepEqual(annotations[0].explodeOffset, [0, 0, -1.2]);
  assert.deepEqual(annotations[1].explodeOffset, [0, 0, 1.5]);

  const base = new Map<number, Float32Array>([
    [0, identity()],
    [1, identity()],
  ]);
  const assembled = buildExplodedMeshTransforms(base, annotations, 0);
  assert.equal(assembled.get(0)?.[14], 0);
  assert.equal(assembled.get(1)?.[14], 0);

  const halfExploded = buildExplodedMeshTransforms(base, annotations, 0.5);
  assert.ok(Math.abs((halfExploded.get(0)?.[14] ?? 0) - -0.6) < 1e-5);
  assert.ok(Math.abs((halfExploded.get(1)?.[14] ?? 0) - 0.75) < 1e-5);
});
