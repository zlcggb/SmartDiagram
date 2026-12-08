export type StudioPresetId = 'espresso' | 'valve' | 'topology';
export type StudioViewMode = 'web' | 'ar' | 'quad';

export interface MaterialOverride {
  color: string;
  metalness: number;
  roughness: number;
}

export interface PartMeta {
  id: string;
  meshName: string;
  label: string;
  role: 'primary' | 'fixed';
  defaultMaterial: MaterialOverride;
}

export interface SwatchOption {
  name: string;
  hex: string;
}

export interface PresetMeta {
  id: StudioPresetId;
  tabTitle: string;
  tabSubtitle: string;
  modelSrc: string;
  defaultOrbit: string;
  cameraTarget: string;
  exposure: number;
  defaultPartId: string;
  parts: PartMeta[];
}

export const COLOR_SWATCHES: readonly SwatchOption[] = [
  { name: '赤陶红铜', hex: '#c2591b' },
  { name: '曜石黑', hex: '#1e293b' },
  { name: '拉丝银', hex: '#94a3b8' },
  { name: '海军蓝', hex: '#1d4ed8' },
  { name: '鼠尾草绿', hex: '#0f766e' },
  { name: '陶瓷白', hex: '#e2e8f0' },
] as const;

export const STUDIO_PRESETS: Record<StudioPresetId, PresetMeta> = {
  espresso: {
    id: 'espresso',
    tabTitle: '意式咖啡机',
    tabSubtitle: '电商换肤',
    modelSrc: '/models/espresso-machine.glb',
    defaultOrbit: '32deg 20deg 2.95m',
    cameraTarget: '0m 0.14m 0.04m',
    exposure: 1.12,
    defaultPartId: 'body_shell',
    parts: [
      {
        id: 'body_shell',
        meshName: 'body_shell',
        label: '咖啡机机身',
        role: 'primary',
        defaultMaterial: { color: '#c2591b', metalness: 0.64, roughness: 0.22 },
      },
      {
        id: 'gauge_panel',
        meshName: 'gauge_panel',
        label: '压力表与面板',
        role: 'fixed',
        defaultMaterial: { color: '#e2e8f0', metalness: 0.86, roughness: 0.16 },
      },
      {
        id: 'cup_warmer',
        meshName: 'cup_warmer',
        label: '温杯架与水箱',
        role: 'fixed',
        defaultMaterial: { color: '#e2e8f0', metalness: 0.88, roughness: 0.15 },
      },
      {
        id: 'brew_head',
        meshName: 'brew_head',
        label: '冲煮头与手柄',
        role: 'fixed',
        defaultMaterial: { color: '#e2e8f0', metalness: 0.92, roughness: 0.12 },
      },
      {
        id: 'steam_wand',
        meshName: 'steam_wand',
        label: '不锈钢蒸汽管',
        role: 'fixed',
        defaultMaterial: { color: '#e2e8f0', metalness: 0.92, roughness: 0.14 },
      },
      {
        id: 'drip_tray',
        meshName: 'drip_tray',
        label: '接水盘格栅',
        role: 'fixed',
        defaultMaterial: { color: '#cbd5e1', metalness: 0.85, roughness: 0.18 },
      },
      {
        id: 'espresso_cup',
        meshName: 'espresso_cup',
        label: '浓缩咖啡杯',
        role: 'fixed',
        defaultMaterial: { color: '#f8fafc', metalness: 0.05, roughness: 0.14 },
      },
    ],
  },
  valve: {
    id: 'valve',
    tabTitle: '工业多通阀',
    tabSubtitle: '爆炸拆解',
    modelSrc: '/models/industrial-valve.glb',
    defaultOrbit: '34deg 24deg 3.1m',
    cameraTarget: '0m 0.10m 0m',
    exposure: 1.08,
    defaultPartId: 'valve_body',
    parts: [
      {
        id: 'valve_body',
        meshName: 'valve_body',
        label: '铸钢主阀体',
        role: 'primary',
        defaultMaterial: { color: '#64748b', metalness: 0.78, roughness: 0.28 },
      },
      {
        id: 'flanges',
        meshName: 'flanges',
        label: '法兰盘与螺栓',
        role: 'fixed',
        defaultMaterial: { color: '#cbd5e1', metalness: 0.86, roughness: 0.22 },
      },
      {
        id: 'seal_ring',
        meshName: 'seal_ring',
        label: '紫铜密封环与阀芯',
        role: 'fixed',
        defaultMaterial: { color: '#d97706', metalness: 0.86, roughness: 0.18 },
      },
      {
        id: 'handwheel',
        meshName: 'handwheel',
        label: '红漆手轮',
        role: 'fixed',
        defaultMaterial: { color: '#dc2626', metalness: 0.42, roughness: 0.28 },
      },
    ],
  },
  topology: {
    id: 'topology',
    tabTitle: 'AI 网关集群',
    tabSubtitle: '3D 拓扑',
    modelSrc: '/models/ai-gateway-topology.glb',
    defaultOrbit: '34deg 26deg 3.3m',
    cameraTarget: '0m 0.04m 0m',
    exposure: 1.06,
    defaultPartId: 'gateway_core',
    parts: [
      {
        id: 'gateway_core',
        meshName: 'gateway_core',
        label: 'API 网关调度塔',
        role: 'primary',
        defaultMaterial: { color: '#1d4ed8', metalness: 0.62, roughness: 0.22 },
      },
      {
        id: 'vpc_base',
        meshName: 'vpc_base',
        label: '云边界底座',
        role: 'fixed',
        defaultMaterial: { color: '#e2e8f0', metalness: 0.14, roughness: 0.56 },
      },
      {
        id: 'inference_nodes',
        meshName: 'inference_nodes',
        label: '双推理引擎集群',
        role: 'fixed',
        defaultMaterial: { color: '#0f766e', metalness: 0.58, roughness: 0.26 },
      },
      {
        id: 'vector_db',
        meshName: 'vector_db',
        label: '向量数据库',
        role: 'fixed',
        defaultMaterial: { color: '#15803d', metalness: 0.62, roughness: 0.24 },
      },
      {
        id: 'data_links',
        meshName: 'data_links',
        label: '3D 光纤脉冲连线',
        role: 'fixed',
        defaultMaterial: { color: '#38bdf8', metalness: 0.2, roughness: 0.3 },
      },
    ],
  },
};

export const QUAD_VIEWS: ReadonlyArray<{
  id: 'front' | 'top' | 'right' | 'persp';
  tag: string;
  orbit: string;
}> = [
  { id: 'front', tag: 'FRONT · 正视', orbit: '0deg 4deg 3.0m' },
  { id: 'top', tag: 'TOP · 俯视', orbit: '0deg 86deg 3.1m' },
  { id: 'right', tag: 'RIGHT · 右视', orbit: '90deg 4deg 3.0m' },
  { id: 'persp', tag: 'PERSP · 透视', orbit: '32deg 20deg 2.95m' },
];

export interface BuildStudioScriptParams {
  presetId: StudioPresetId;
  exploded: boolean;
  viewMode: StudioViewMode;
  overrides: Record<string, MaterialOverride>;
}

/**
 * Shared procedural helper snippet injected into the Three-Live worker script.
 * Strictly avoids any forbidden global identifiers (no window/document/self/top/eval/fetch).
 */
const SCRIPT_PREAMBLE = String.raw`
function makeBrushedMetalTexture(baseMin, baseMax, vertical) {
  var w = 64;
  var h = 64;
  var data = new Uint8Array(w * h * 4);
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var streakPos = vertical ? x : y;
      var finePos = vertical ? y : x;
      var streak = Math.sin(streakPos * 1.47) * 0.45 + Math.sin(streakPos * 3.91) * 0.3 + Math.sin(streakPos * 7.3) * 0.25;
      var micro = Math.sin(finePos * 0.63 + streakPos * 0.37) * 0.15;
      var t = Math.max(0, Math.min(1, 0.55 + streak * 0.32 + micro));
      var val = Math.round(baseMin + (baseMax - baseMin) * t);
      var idx = (y * w + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  var tex = new THREE.DataTexture(data, w, h);
  tex.needsUpdate = true;
  return tex;
}

function makeWalnutTexture() {
  var w = 64;
  var h = 64;
  var data = new Uint8Array(w * h * 4);
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var u = x / w;
      var v = y / h;
      var grain = Math.sin(u * 26.0 + Math.sin(v * 7.5) * 1.6) * 0.5 + 0.5;
      var wave = Math.sin(u * 52.0 + v * 6.0) * 0.16;
      var t = Math.max(0, Math.min(1, grain * 0.8 + wave));
      var idx = (y * w + x) * 4;
      data[idx] = Math.round(78 + t * 52);
      data[idx + 1] = Math.round(40 + t * 32);
      data[idx + 2] = Math.round(24 + t * 18);
      data[idx + 3] = 255;
    }
  }
  var tex = new THREE.DataTexture(data, w, h);
  tex.needsUpdate = true;
  return tex;
}

function makeOakDeskTexture() {
  var w = 96;
  var h = 96;
  var data = new Uint8Array(w * h * 4);
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var u = x / w;
      var v = y / h;
      var plank = Math.floor(v * 6);
      var grain = Math.sin((v * 42 + plank * 3.1) + Math.sin(u * 9.0 + plank) * 0.8) * 0.5 + 0.5;
      var seam = (v * 6 - plank) < 0.03 ? 0.65 : 1.0;
      var idx = (y * w + x) * 4;
      data[idx] = Math.round((196 + grain * 28) * seam);
      data[idx + 1] = Math.round((148 + grain * 26) * seam);
      data[idx + 2] = Math.round((98 + grain * 22) * seam);
      data[idx + 3] = 255;
    }
  }
  var tex = new THREE.DataTexture(data, w, h);
  tex.needsUpdate = true;
  return tex;
}

function addPartMesh(parentGrp, geom, mat, partName) {
  var m = new THREE.Mesh(geom, mat);
  m.name = partName;
  m.castShadow = true;
  m.receiveShadow = true;
  parentGrp.add(m);
  return m;
}

function addRoundedBox(parentGrp, cx, cy, cz, w, h, d, r, mat, partName) {
  var cr = Math.min(r, w * 0.42, h * 0.42, d * 0.42);
  var iw = Math.max(0.01, w - cr * 2);
  var ih = Math.max(0.01, h - cr * 2);
  var id = Math.max(0.01, d - cr * 2);

  addPartMesh(parentGrp, new THREE.BoxGeometry(iw, ih, d), mat, partName).position.set(cx, cy, cz);
  addPartMesh(parentGrp, new THREE.BoxGeometry(w, ih, id), mat, partName).position.set(cx, cy, cz);
  addPartMesh(parentGrp, new THREE.BoxGeometry(iw, h, id), mat, partName).position.set(cx, cy, cz);

  var seg = 14;
  var vx = iw / 2;
  var vy = ih / 2;
  var vz = id / 2;

  var vEdgeGeo = new THREE.CylinderGeometry(cr, cr, ih, seg);
  var sxArr = [-1, 1];
  for (var i = 0; i < 2; i++) {
    for (var j = 0; j < 2; j++) {
      var ve = addPartMesh(parentGrp, vEdgeGeo, mat, partName);
      ve.position.set(cx + sxArr[i] * vx, cy, cz + sxArr[j] * vz);
    }
  }

  var xEdgeGeo = new THREE.CylinderGeometry(cr, cr, iw, seg);
  xEdgeGeo.rotateZ(Math.PI / 2);
  for (var a = 0; a < 2; a++) {
    for (var b = 0; b < 2; b++) {
      var xe = addPartMesh(parentGrp, xEdgeGeo, mat, partName);
      xe.position.set(cx, cy + sxArr[a] * vy, cz + sxArr[b] * vz);
    }
  }

  var zEdgeGeo = new THREE.CylinderGeometry(cr, cr, id, seg);
  zEdgeGeo.rotateX(Math.PI / 2);
  for (var c = 0; c < 2; c++) {
    for (var e = 0; e < 2; e++) {
      var ze = addPartMesh(parentGrp, zEdgeGeo, mat, partName);
      ze.position.set(cx + sxArr[c] * vx, cy + sxArr[e] * vy, cz);
    }
  }

  var cornerGeo = new THREE.SphereGeometry(cr, 10, 8);
  for (var ix = 0; ix < 2; ix++) {
    for (var iy = 0; iy < 2; iy++) {
      for (var iz = 0; iz < 2; iz++) {
        var sp = addPartMesh(parentGrp, cornerGeo, mat, partName);
        sp.position.set(cx + sxArr[ix] * vx, cy + sxArr[iy] * vy, cz + sxArr[iz] * vz);
      }
    }
  }
}

function addStudioLights() {
  var hemi = new THREE.HemisphereLight(0xfff7ed, 0xe7d8c9, 0.92);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight(0xfff4e2, 2.35);
  keyLight.position.set(3.2, 4.2, 3.8);
  keyLight.castShadow = true;
  scene.add(keyLight);

  var rimLight = new THREE.DirectionalLight(0xf8fafc, 1.3);
  rimLight.position.set(-3.4, 2.6, -2.6);
  scene.add(rimLight);

  var fillLight = new THREE.DirectionalLight(0xfef3c7, 0.72);
  fillLight.position.set(0.2, -1.6, 2.8);
  scene.add(fillLight);
}

function addArDeskSurface(groundY) {
  var deskGroup = new THREE.Group();
  var deskTex = makeOakDeskTexture();
  var deskMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: deskTex,
    metalness: 0.04,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
  });
  var slab = new THREE.Mesh(new THREE.CylinderGeometry(1.64, 1.70, 0.08, 48), deskMat);
  slab.position.set(0, groundY - 0.048, 0.04);
  slab.receiveShadow = true;
  deskGroup.add(slab);

  var ringMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.62 });
  var outerRing = new THREE.Mesh(new THREE.RingGeometry(1.32, 1.355, 64), ringMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.set(0, groundY - 0.004, 0.04);
  deskGroup.add(outerRing);

  var innerRing = new THREE.Mesh(new THREE.RingGeometry(1.04, 1.06, 56), ringMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.set(0, groundY - 0.003, 0.04);
  deskGroup.add(innerRing);

  scene.add(deskGroup);
}
`;

function pickMat(
  preset: StudioPresetId,
  partId: string,
  overrides: Record<string, MaterialOverride>,
): MaterialOverride {
  const part = STUDIO_PRESETS[preset].parts.find((item) => item.id === partId);
  const ov = overrides[partId];
  if (ov) return ov;
  return part ? part.defaultMaterial : { color: '#94a3b8', metalness: 0.75, roughness: 0.25 };
}

function clearcoatOf(metalness: number, roughness: number): number {
  return Number(Math.max(0.04, Math.min(0.6, (1 - metalness * 0.72) * (1 - roughness) * 0.65)).toFixed(2));
}

function buildEspressoScript(params: BuildStudioScriptParams): string {
  const { exploded, viewMode, overrides } = params;
  const ex = exploded ? 1 : 0;
  const body = pickMat('espresso', 'body_shell', overrides);
  const gauge = pickMat('espresso', 'gauge_panel', overrides);
  const warmer = pickMat('espresso', 'cup_warmer', overrides);
  const brew = pickMat('espresso', 'brew_head', overrides);
  const steam = pickMat('espresso', 'steam_wand', overrides);
  const tray = pickMat('espresso', 'drip_tray', overrides);
  const cup = pickMat('espresso', 'espresso_cup', overrides);

  return String.raw`// Three-Live · 精雕意式咖啡机展示台
${SCRIPT_PREAMBLE}
addStudioLights();

function makePressureDialTexture() {
  var w = 128;
  var h = 128;
  var data = new Uint8Array(w * h * 4);
  var cx = 63.5;
  var cy = 63.5;
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var dx = (x - cx) / 58.0;
      var dy = (y - cy) / 58.0;
      var r = Math.hypot(dx, dy);
      var ang = Math.atan2(dy, dx);
      var idx = (y * w + x) * 4;

      var cr = 248;
      var cg = 243;
      var cb = 231;

      if (r > 0.76 && r < 0.89 && ang > -0.25 && ang < 0.55) {
        cr = 217;
        cg = 119;
        cb = 6;
      }
      if (r > 0.62 && r < 0.72 && ang > 0.15 && ang < 1.15) {
        cr = 15;
        cg = 118;
        cb = 110;
      }

      if (r > 0.68 && r < 0.90) {
        var normAng = ang;
        if (normAng < -Math.PI * 0.75) normAng += Math.PI * 2;
        if (normAng > -2.35 && normAng < 0.80) {
          var step = (normAng + 2.35) / 0.35;
          var distTick = Math.abs(step - Math.round(step));
          if (distTick < 0.085) {
            cr = 44;
            cg = 52;
            cb = 64;
          }
        }
      }

      var pAng = 0.62;
      var pCos = Math.cos(pAng);
      var pSin = Math.sin(pAng);
      var along = dx * pCos + dy * pSin;
      var perp = Math.abs(-dx * pSin + dy * pCos);
      if ((along > -0.16 && along < 0.66 && perp < 0.036) || r < 0.11) {
        cr = 30;
        cg = 41;
        cb = 59;
      }

      if (r > 0.96) {
        cr = 200;
        cg = 206;
        cb = 214;
      }

      data[idx] = cr;
      data[idx + 1] = cg;
      data[idx + 2] = cb;
      data[idx + 3] = 255;
    }
  }
  var tex = new THREE.DataTexture(data, w, h);
  tex.needsUpdate = true;
  return tex;
}

function makeCremaTexture() {
  var w = 64;
  var h = 64;
  var data = new Uint8Array(w * h * 4);
  var cx = 31.5;
  var cy = 31.5;
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var dx = (x - cx) / 30.0;
      var dy = (y - cy) / 30.0;
      var r = Math.hypot(dx, dy);
      var ang = Math.atan2(dy, dx);
      var swirl = Math.sin(r * 9.0 + ang * 2.0) * 0.5 + 0.5;
      var foamSpot = r < 0.42 ? (1.0 - r / 0.42) * swirl : 0;
      var idx = (y * w + x) * 4;
      data[idx] = Math.round(92 + foamSpot * 116);
      data[idx + 1] = Math.round(52 + foamSpot * 84);
      data[idx + 2] = Math.round(28 + foamSpot * 58);
      data[idx + 3] = 255;
    }
  }
  var tex = new THREE.DataTexture(data, w, h);
  tex.needsUpdate = true;
  return tex;
}

var ex = ${ex};
var brushedBodyTex = makeBrushedMetalTexture(232, 255, false);
var brushedSteelTex = makeBrushedMetalTexture(216, 250, true);
var walnutTex = makeWalnutTexture();
var dialTex = makePressureDialTexture();
var cremaTex = makeCremaTexture();

var bodyMat = new THREE.MeshPhysicalMaterial({
  color: '${body.color}',
  map: brushedBodyTex,
  metalness: ${body.metalness.toFixed(2)},
  roughness: ${body.roughness.toFixed(2)},
  clearcoat: ${clearcoatOf(body.metalness, body.roughness)},
  clearcoatRoughness: ${(Math.max(0.08, body.roughness * 0.55)).toFixed(2)},
});

var gaugeMat = new THREE.MeshPhysicalMaterial({
  color: '${gauge.color}',
  map: brushedSteelTex,
  metalness: ${gauge.metalness.toFixed(2)},
  roughness: ${gauge.roughness.toFixed(2)},
  clearcoat: ${clearcoatOf(gauge.metalness, gauge.roughness)},
  clearcoatRoughness: 0.14,
});

var warmerMat = new THREE.MeshPhysicalMaterial({
  color: '${warmer.color}',
  map: brushedSteelTex,
  metalness: ${warmer.metalness.toFixed(2)},
  roughness: ${warmer.roughness.toFixed(2)},
  clearcoat: ${clearcoatOf(warmer.metalness, warmer.roughness)},
  clearcoatRoughness: 0.14,
});

var chromeMat = new THREE.MeshPhysicalMaterial({
  color: '${brew.color}',
  metalness: ${brew.metalness.toFixed(2)},
  roughness: ${brew.roughness.toFixed(2)},
  clearcoat: ${clearcoatOf(brew.metalness, brew.roughness)},
  clearcoatRoughness: 0.10,
});

var steamMat = new THREE.MeshPhysicalMaterial({
  color: '${steam.color}',
  metalness: ${steam.metalness.toFixed(2)},
  roughness: ${steam.roughness.toFixed(2)},
  clearcoat: 0.35,
  clearcoatRoughness: 0.12,
});

var trayMat = new THREE.MeshPhysicalMaterial({
  color: '${tray.color}',
  map: brushedSteelTex,
  metalness: ${tray.metalness.toFixed(2)},
  roughness: ${tray.roughness.toFixed(2)},
  clearcoat: ${clearcoatOf(tray.metalness, tray.roughness)},
  clearcoatRoughness: 0.16,
});

var cupMat = new THREE.MeshPhysicalMaterial({
  color: '${cup.color}',
  metalness: ${cup.metalness.toFixed(2)},
  roughness: ${cup.roughness.toFixed(2)},
  clearcoat: 0.85,
  clearcoatRoughness: 0.10,
});

var darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.25, roughness: 0.62 });
var walnutMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  map: walnutTex,
  metalness: 0.05,
  roughness: 0.34,
  clearcoat: 0.65,
  clearcoatRoughness: 0.22,
});
var amberGlowMat = new THREE.MeshStandardMaterial({
  color: 0xf59e0b,
  emissive: 0xf59e0b,
  emissiveIntensity: 0.85,
  roughness: 0.2,
});
var waterTankMat = new THREE.MeshPhysicalMaterial({
  color: 0xbae6fd,
  metalness: 0.05,
  roughness: 0.12,
  transparent: true,
  opacity: 0.42,
});

var root = new THREE.Group();
scene.add(root);

// 1. 咖啡机机身 (body_shell): 圆角后机箱 + 错层悬挑头 + 侧装饰旋钮 + 后机脚 (微抬防沉桌面)
var bodyGroup = new THREE.Group();
bodyGroup.position.set(0, ex * 0.16, -ex * 0.18);
root.add(bodyGroup);
addRoundedBox(bodyGroup, 0, 0.175, -0.14, 1.38, 1.31, 0.90, 0.075, bodyMat, 'body_shell');
addRoundedBox(bodyGroup, 0, 0.606, 0.22, 1.372, 0.448, 0.66, 0.068, bodyMat, 'body_shell');
addRoundedBox(bodyGroup, 0, 0.14, 0.328, 1.12, 0.48, 0.028, 0.012, chromeMat, 'gauge_panel');
var rearFeet = [[-0.54, -0.48], [0.54, -0.48]];
for (var rfi = 0; rfi < 2; rfi++) {
  addPartMesh(bodyGroup, new THREE.CylinderGeometry(0.06, 0.072, 0.055, 14), darkMat, 'drip_tray').position.set(
    rearFeet[rfi][0],
    -0.525,
    rearFeet[rfi][1]
  );
}
var knobStem = addPartMesh(bodyGroup, new THREE.CylinderGeometry(0.052, 0.052, 0.08, 18), chromeMat, 'gauge_panel');
knobStem.rotation.z = Math.PI / 2;
knobStem.position.set(0.725, 0.56, 0.22);
var knobWheel = addPartMesh(bodyGroup, new THREE.CylinderGeometry(0.11, 0.10, 0.082, 22), darkMat, 'gauge_panel');
knobWheel.rotation.z = Math.PI / 2;
knobWheel.position.set(0.785, 0.56, 0.22);
var knobCap = addPartMesh(bodyGroup, new THREE.CylinderGeometry(0.072, 0.072, 0.02, 18), chromeMat, 'gauge_panel');
knobCap.rotation.z = Math.PI / 2;
knobCap.position.set(0.835, 0.56, 0.22);

// 2. 压力表与按键 (gauge_panel): 爆炸时同步上抬且前移，高悬于冲煮头正上方
var gaugeGroup = new THREE.Group();
gaugeGroup.position.set(0, ex * 0.32, ex * 0.44);
root.add(gaugeGroup);
addRoundedBox(gaugeGroup, 0, 0.612, 0.564, 1.16, 0.25, 0.024, 0.01, gaugeMat, 'gauge_panel');
var gaugeRecess = addPartMesh(gaugeGroup, new THREE.CylinderGeometry(0.112, 0.112, 0.016, 28), darkMat, 'gauge_panel');
gaugeRecess.rotation.x = Math.PI / 2;
gaugeRecess.position.set(-0.34, 0.612, 0.578);
var dialFaceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: dialTex, roughness: 0.42, metalness: 0.04 });
var dialFace = addPartMesh(gaugeGroup, new THREE.CircleGeometry(0.10, 28), dialFaceMat, 'gauge_panel');
dialFace.position.set(-0.34, 0.612, 0.588);
var gaugeBezel = addPartMesh(gaugeGroup, new THREE.TorusGeometry(0.11, 0.017, 14, 32), chromeMat, 'gauge_panel');
gaugeBezel.position.set(-0.34, 0.612, 0.590);

var btnOffsets = [-0.02, 0.18, 0.38];
for (var bi = 0; bi < 3; bi++) {
  var bx = btnOffsets[bi];
  var ledRing = addPartMesh(
    gaugeGroup,
    new THREE.TorusGeometry(0.040, 0.008, 12, 22),
    bi === 0 ? amberGlowMat : chromeMat,
    'gauge_panel'
  );
  ledRing.position.set(bx, 0.612, 0.578);
  var btnCap = addPartMesh(gaugeGroup, new THREE.CylinderGeometry(0.034, 0.036, 0.028, 18), chromeMat, 'gauge_panel');
  btnCap.rotation.x = Math.PI / 2;
  btnCap.position.set(bx, 0.612, 0.588);
}

// 3. 温杯架 (warmerGroup) 与 独立后水箱 (tankGroup): 拆分为独立组装体，水箱沿 -Z 正后拉出不随顶架飞起
var warmerGroup = new THREE.Group();
warmerGroup.position.set(0, ex * 0.56, -ex * 0.18);
root.add(warmerGroup);
addRoundedBox(warmerGroup, 0, 0.858, -0.02, 1.30, 0.042, 1.10, 0.018, warmerMat, 'cup_warmer');
var railCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.55, 0.88, 0.35),
  new THREE.Vector3(-0.55, 0.99, 0.35),
  new THREE.Vector3(-0.55, 0.99, -0.47),
  new THREE.Vector3(0.55, 0.99, -0.47),
  new THREE.Vector3(0.55, 0.99, 0.35),
  new THREE.Vector3(0.55, 0.88, 0.35),
]);
addPartMesh(warmerGroup, new THREE.TubeGeometry(railCurve, 36, 0.016, 10, false), chromeMat, 'cup_warmer');

var tankGroup = new THREE.Group();
tankGroup.position.set(0, ex * 0.16, -ex * 0.52);
root.add(tankGroup);
var tankBody = addPartMesh(tankGroup, new THREE.BoxGeometry(1.10, 0.82, 0.24), waterTankMat, 'cup_warmer');
tankBody.position.set(0, 0.38, -0.72);
tankBody.castShadow = false;
addRoundedBox(tankGroup, 0, 0.805, -0.72, 1.14, 0.04, 0.28, 0.015, darkMat, 'cup_warmer');

// 4. E61 镀铬冲煮头与胡桃木手柄 (brew_head): 爆炸时向上抬升 (+0.22) 并前移，与下方咖啡杯拉开 +0.31 以上大净空！
var brewGroup = new THREE.Group();
brewGroup.position.set(0, ex * 0.22, 0.41 + ex * 0.36);
root.add(brewGroup);
var e61Profile = [
  new THREE.Vector2(0.001, 0.17),
  new THREE.Vector2(0.175, 0.17),
  new THREE.Vector2(0.185, 0.13),
  new THREE.Vector2(0.145, 0.09),
  new THREE.Vector2(0.162, 0.04),
  new THREE.Vector2(0.162, -0.02),
  new THREE.Vector2(0.125, -0.04),
  new THREE.Vector2(0.125, -0.10),
  new THREE.Vector2(0.001, -0.10),
];
addPartMesh(brewGroup, new THREE.LatheGeometry(e61Profile, 26), chromeMat, 'brew_head').position.set(0, 0.30, 0);
addPartMesh(brewGroup, new THREE.CylinderGeometry(0.136, 0.118, 0.095, 24), chromeMat, 'brew_head').position.set(0, 0.18, 0);
var lockEarL = addPartMesh(brewGroup, new THREE.BoxGeometry(0.34, 0.026, 0.04), chromeMat, 'brew_head');
lockEarL.position.set(0, 0.20, 0);

var spoutL = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.015, 0.125, 0),
  new THREE.Vector3(-0.042, 0.09, 0.01),
  new THREE.Vector3(-0.048, 0.045, 0.015),
]);
var spoutR = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.015, 0.125, 0),
  new THREE.Vector3(0.042, 0.09, 0.01),
  new THREE.Vector3(0.048, 0.045, 0.015),
]);
addPartMesh(brewGroup, new THREE.TubeGeometry(spoutL, 10, 0.012, 8, false), chromeMat, 'brew_head');
addPartMesh(brewGroup, new THREE.TubeGeometry(spoutR, 10, 0.012, 8, false), chromeMat, 'brew_head');

// 胡桃木车削流线握柄 (LatheGeometry 沿 Z 轴倾斜伸出)
var woodProfile = [
  new THREE.Vector2(0.001, 0.00),
  new THREE.Vector2(0.024, 0.01),
  new THREE.Vector2(0.022, 0.08),
  new THREE.Vector2(0.042, 0.18),
  new THREE.Vector2(0.046, 0.29),
  new THREE.Vector2(0.036, 0.35),
  new THREE.Vector2(0.001, 0.355),
];
var handleCollar = new THREE.Group();
handleCollar.position.set(0, 0.185, 0.12);
handleCollar.rotation.x = Math.PI / 2 + 0.16;
brewGroup.add(handleCollar);
addPartMesh(handleCollar, new THREE.CylinderGeometry(0.026, 0.026, 0.075, 16), chromeMat, 'brew_head').position.set(0, 0.035, 0);
addPartMesh(handleCollar, new THREE.LatheGeometry(woodProfile, 22), walnutMat, 'brew_head').position.set(0, 0.07, 0);
addPartMesh(handleCollar, new THREE.SphereGeometry(0.037, 14, 10), chromeMat, 'brew_head').position.set(0, 0.425, 0);

// 5. 弯曲不锈钢蒸汽管 (steam_wand): 向右充分展开，避免贴近冲煮头或侧旋钮
var steamGroup = new THREE.Group();
steamGroup.position.set(ex * 0.52, ex * 0.16, ex * 0.12);
root.add(steamGroup);
addPartMesh(steamGroup, new THREE.SphereGeometry(0.045, 16, 12), steamMat, 'steam_wand').position.set(0.42, 0.40, 0.41);
var wandCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.42, 0.38, 0.41),
  new THREE.Vector3(0.47, 0.24, 0.45),
  new THREE.Vector3(0.49, 0.05, 0.44),
  new THREE.Vector3(0.45, -0.09, 0.41),
]);
addPartMesh(steamGroup, new THREE.TubeGeometry(wandCurve, 24, 0.015, 10, false), steamMat, 'steam_wand');
var guardSleeve = addPartMesh(steamGroup, new THREE.CylinderGeometry(0.024, 0.024, 0.10, 14), darkMat, 'steam_wand');
guardSleeve.position.set(0.468, 0.25, 0.445);
guardSleeve.rotation.z = -0.18;
addPartMesh(steamGroup, new THREE.CylinderGeometry(0.015, 0.022, 0.042, 14), steamMat, 'steam_wand').position.set(0.442, -0.105, 0.404);

// 6. 接水盘与悬空抛光条形格栅 (drip_tray): 保持 Y = 0 稳立桌面之上，仅沿 +Z 前滑
var trayGroup = new THREE.Group();
trayGroup.position.set(0, 0, ex * 0.38);
root.add(trayGroup);
addRoundedBox(trayGroup, 0, -0.45, 0.505, 1.38, 0.11, 0.38, 0.036, trayMat, 'drip_tray');
var basin = addPartMesh(trayGroup, new THREE.BoxGeometry(1.24, 0.022, 0.28), darkMat, 'drip_tray');
basin.position.set(0, -0.402, 0.505);
for (var gi = -5; gi <= 5; gi++) {
  var bar = addPartMesh(trayGroup, new THREE.BoxGeometry(0.026, 0.014, 0.26), chromeMat, 'drip_tray');
  bar.position.set(gi * 0.108, -0.376, 0.505);
}
var frontFeet = [[-0.54, 0.60], [0.54, 0.60]];
for (var ffi = 0; ffi < 2; ffi++) {
  addPartMesh(trayGroup, new THREE.CylinderGeometry(0.06, 0.072, 0.055, 14), darkMat, 'drip_tray').position.set(
    frontFeet[ffi][0],
    -0.525,
    frontFeet[ffi][1]
  );
}

// 7. 厚壁收口白瓷浓缩咖啡杯与丝绒咖啡液面 (espresso_cup):
// 居中对齐前滑的接水盘上方 (+0.08 净空)，远低于抬起的冲煮头与手柄 (+0.31 以上大净空)
var cupGroup = new THREE.Group();
cupGroup.position.set(0, ex * 0.08, ex * 0.44);
root.add(cupGroup);

var saucerProfile = [
  new THREE.Vector2(0.001, 0.000),
  new THREE.Vector2(0.145, 0.000),
  new THREE.Vector2(0.245, 0.022),
  new THREE.Vector2(0.250, 0.034),
  new THREE.Vector2(0.238, 0.034),
  new THREE.Vector2(0.142, 0.014),
  new THREE.Vector2(0.001, 0.014),
];
addPartMesh(cupGroup, new THREE.LatheGeometry(saucerProfile, 28), cupMat, 'espresso_cup').position.set(0, -0.369, 0.45);

var cupProfile = [
  new THREE.Vector2(0.001, 0.000),
  new THREE.Vector2(0.095, 0.000),
  new THREE.Vector2(0.125, 0.048),
  new THREE.Vector2(0.148, 0.138),
  new THREE.Vector2(0.156, 0.214),
  new THREE.Vector2(0.148, 0.226),
  new THREE.Vector2(0.134, 0.224),
  new THREE.Vector2(0.126, 0.206),
  new THREE.Vector2(0.106, 0.058),
  new THREE.Vector2(0.001, 0.038),
];
addPartMesh(cupGroup, new THREE.LatheGeometry(cupProfile, 28), cupMat, 'espresso_cup').position.set(0, -0.354, 0.45);

var earRing = addPartMesh(cupGroup, new THREE.TorusGeometry(0.056, 0.014, 12, 22, Math.PI * 1.15), cupMat, 'espresso_cup');
earRing.position.set(0.140, -0.238, 0.45);
earRing.rotation.z = -Math.PI * 0.57;

var cremaMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  map: cremaTex,
  metalness: 0.02,
  roughness: 0.24,
  clearcoat: 0.55,
  clearcoatRoughness: 0.22,
});
var cremaDisk = addPartMesh(cupGroup, new THREE.CircleGeometry(0.114, 28), cremaMat, 'coffee_crema');
cremaDisk.rotation.x = -Math.PI / 2;
cremaDisk.position.set(0, -0.172, 0.45);

if (ex > 0) {
  var expAxisMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 });
  var topAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.44, 8), expAxisMat);
  topAxis.position.set(0, 1.22, -0.18);
  root.add(topAxis);
  var rearAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.40, 8), expAxisMat);
  rearAxis.rotation.x = Math.PI / 2;
  rearAxis.position.set(0, 0.54, -0.96);
  root.add(rearAxis);
  var frontAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.72, 8), expAxisMat);
  frontAxis.position.set(0, -0.01, 0.85);
  root.add(frontAxis);
}

${viewMode === 'ar' ? 'addArDeskSurface(-0.555);' : ''}
`;
}

function buildValveScript(params: BuildStudioScriptParams): string {
  const { exploded, viewMode, overrides } = params;
  const ex = exploded ? 1 : 0;
  const body = pickMat('valve', 'valve_body', overrides);
  const flange = pickMat('valve', 'flanges', overrides);
  const seal = pickMat('valve', 'seal_ring', overrides);
  const wheel = pickMat('valve', 'handwheel', overrides);

  return String.raw`// Three-Live · 工业四通截止阀爆炸拆解展台
${SCRIPT_PREAMBLE}
addStudioLights();

var ex = ${ex};
var castTex = makeBrushedMetalTexture(226, 255, true);

var bodyMat = new THREE.MeshPhysicalMaterial({
  color: '${body.color}',
  map: castTex,
  metalness: ${body.metalness.toFixed(2)},
  roughness: ${body.roughness.toFixed(2)},
  clearcoat: ${clearcoatOf(body.metalness, body.roughness)},
  clearcoatRoughness: 0.2,
});

var flangeMat = new THREE.MeshPhysicalMaterial({
  color: '${flange.color}',
  map: castTex,
  metalness: ${flange.metalness.toFixed(2)},
  roughness: ${flange.roughness.toFixed(2)},
  clearcoat: 0.4,
  clearcoatRoughness: 0.16,
});

var sealMat = new THREE.MeshPhysicalMaterial({
  color: '${seal.color}',
  metalness: ${seal.metalness.toFixed(2)},
  roughness: ${seal.roughness.toFixed(2)},
  clearcoat: 0.55,
  clearcoatRoughness: 0.12,
});

var wheelMat = new THREE.MeshPhysicalMaterial({
  color: '${wheel.color}',
  metalness: ${wheel.metalness.toFixed(2)},
  roughness: ${wheel.roughness.toFixed(2)},
  clearcoat: ${clearcoatOf(wheel.metalness, wheel.roughness)},
  clearcoatRoughness: 0.18,
});

var boltMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.25 });

var root = new THREE.Group();
scene.add(root);

// 1. 铸钢主阀体 (valve_body)
var bodyGrp = new THREE.Group();
root.add(bodyGrp);
addPartMesh(bodyGrp, new THREE.SphereGeometry(0.42, 30, 24), bodyMat, 'valve_body');
var xNeck = addPartMesh(bodyGrp, new THREE.CylinderGeometry(0.24, 0.24, 1.04, 28), bodyMat, 'valve_body');
xNeck.rotation.z = Math.PI / 2;
var zNeck = addPartMesh(bodyGrp, new THREE.CylinderGeometry(0.24, 0.24, 1.04, 28), bodyMat, 'valve_body');
zNeck.rotation.x = Math.PI / 2;
var neckCollarProfile = [
  new THREE.Vector2(0.01, 0),
  new THREE.Vector2(0.27, 0),
  new THREE.Vector2(0.25, 0.14),
  new THREE.Vector2(0.18, 0.26),
  new THREE.Vector2(0.24, 0.30),
  new THREE.Vector2(0.01, 0.30),
];
addPartMesh(bodyGrp, new THREE.LatheGeometry(neckCollarProfile, 28), bodyMat, 'valve_body').position.set(0, 0.26, 0);

// 2. 四向法兰盘与六角螺栓组 (flanges)
var flangeGrp = new THREE.Group();
root.add(flangeGrp);
var dirs = [
  { pos: [-0.56 - ex * 0.42, 0, 0], rotAxis: 'z' },
  { pos: [0.56 + ex * 0.42, 0, 0], rotAxis: 'z' },
  { pos: [0, 0, -0.56 - ex * 0.42], rotAxis: 'x' },
  { pos: [0, 0, 0.56 + ex * 0.42], rotAxis: 'x' },
];
for (var di = 0; di < dirs.length; di++) {
  var d = dirs[di];
  var plate = new THREE.Group();
  plate.position.set(d.pos[0], d.pos[1], d.pos[2]);
  if (d.rotAxis === 'z') plate.rotation.z = Math.PI / 2;
  if (d.rotAxis === 'x') plate.rotation.x = Math.PI / 2;
  flangeGrp.add(plate);
  addPartMesh(plate, new THREE.CylinderGeometry(0.38, 0.38, 0.08, 30), flangeMat, 'flanges');
  addPartMesh(plate, new THREE.TorusGeometry(0.19, 0.018, 12, 28), boltMat, 'flanges').position.set(0, 0.042, 0);
  plate.children[1].rotation.x = Math.PI / 2;
  for (var bi = 0; bi < 6; bi++) {
    var ang = (bi * Math.PI) / 3;
    var bolt = addPartMesh(plate, new THREE.CylinderGeometry(0.032, 0.032, 0.13, 6), boltMat, 'flanges');
    bolt.position.set(Math.cos(ang) * 0.30, 0.015, Math.sin(ang) * 0.30);
  }
}

// 3. 紫铜密封环与阶梯阀芯轴 (seal_ring)
var sealGrp = new THREE.Group();
root.add(sealGrp);
var topSeal = addPartMesh(sealGrp, new THREE.TorusGeometry(0.22, 0.028, 16, 32), sealMat, 'seal_ring');
topSeal.rotation.x = Math.PI / 2;
topSeal.position.set(0, 0.62 + ex * 0.24, 0);

var sideSealL = addPartMesh(sealGrp, new THREE.TorusGeometry(0.21, 0.024, 14, 28), sealMat, 'seal_ring');
sideSealL.rotation.y = Math.PI / 2;
sideSealL.position.set(-0.54 - ex * 0.22, 0, 0);

var sideSealR = addPartMesh(sealGrp, new THREE.TorusGeometry(0.21, 0.024, 14, 28), sealMat, 'seal_ring');
sideSealR.rotation.y = Math.PI / 2;
sideSealR.position.set(0.54 + ex * 0.22, 0, 0);

var spindleProfile = [
  new THREE.Vector2(0.001, -0.18),
  new THREE.Vector2(0.14, -0.18),
  new THREE.Vector2(0.14, -0.06),
  new THREE.Vector2(0.075, -0.04),
  new THREE.Vector2(0.075, 0.56),
  new THREE.Vector2(0.001, 0.56),
];
addPartMesh(sealGrp, new THREE.LatheGeometry(spindleProfile, 24), flangeMat, 'seal_ring').position.set(0, 0.24 + ex * 0.34, 0);

// 4. 红漆铸铁手轮与压盖 (handwheel)
var wheelGrp = new THREE.Group();
wheelGrp.position.set(0, 0.88 + ex * 0.56, 0);
root.add(wheelGrp);
var wheelRim = addPartMesh(wheelGrp, new THREE.TorusGeometry(0.42, 0.052, 18, 36), wheelMat, 'handwheel');
wheelRim.rotation.x = Math.PI / 2;
addPartMesh(wheelGrp, new THREE.CylinderGeometry(0.11, 0.12, 0.11, 20), wheelMat, 'handwheel');
addPartMesh(wheelGrp, new THREE.CylinderGeometry(0.055, 0.055, 0.15, 6), flangeMat, 'handwheel');
for (var si = 0; si < 5; si++) {
  var sAng = (si * Math.PI * 2) / 5;
  var spoke = addPartMesh(wheelGrp, new THREE.CylinderGeometry(0.024, 0.032, 0.39, 12), wheelMat, 'handwheel');
  spoke.rotation.z = Math.PI / 2;
  spoke.rotation.y = sAng;
  spoke.position.set(Math.cos(sAng) * 0.21, 0, -Math.sin(sAng) * 0.21);
}

if (ex > 0) {
  var axisMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
  var vGuide = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.32, 8), axisMat);
  vGuide.position.set(0, 0.66, 0);
  root.add(vGuide);
  var hGuide = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 2.04, 8), axisMat);
  hGuide.rotation.z = Math.PI / 2;
  root.add(hGuide);
}

${viewMode === 'ar' ? 'addArDeskSurface(-0.46);' : ''}
`;
}

function buildTopologyScript(params: BuildStudioScriptParams): string {
  const { exploded, viewMode, overrides } = params;
  const ex = exploded ? 1 : 0;
  const gw = pickMat('topology', 'gateway_core', overrides);
  const base = pickMat('topology', 'vpc_base', overrides);
  const inf = pickMat('topology', 'inference_nodes', overrides);
  const db = pickMat('topology', 'vector_db', overrides);
  const link = pickMat('topology', 'data_links', overrides);

  return String.raw`// Three-Live · 3D AI 网关集群实时拓扑
${SCRIPT_PREAMBLE}
addStudioLights();

var ex = ${ex};
var rackTex = makeBrushedMetalTexture(228, 255, false);

var gwMat = new THREE.MeshPhysicalMaterial({
  color: '${gw.color}',
  map: rackTex,
  metalness: ${gw.metalness.toFixed(2)},
  roughness: ${gw.roughness.toFixed(2)},
  clearcoat: ${clearcoatOf(gw.metalness, gw.roughness)},
  clearcoatRoughness: 0.14,
});

var baseMat = new THREE.MeshPhysicalMaterial({
  color: '${base.color}',
  metalness: ${base.metalness.toFixed(2)},
  roughness: ${base.roughness.toFixed(2)},
  clearcoat: 0.15,
  clearcoatRoughness: 0.45,
});

var infMat = new THREE.MeshPhysicalMaterial({
  color: '${inf.color}',
  map: rackTex,
  metalness: ${inf.metalness.toFixed(2)},
  roughness: ${inf.roughness.toFixed(2)},
  clearcoat: 0.48,
  clearcoatRoughness: 0.16,
});

var dbMat = new THREE.MeshPhysicalMaterial({
  color: '${db.color}',
  map: rackTex,
  metalness: ${db.metalness.toFixed(2)},
  roughness: ${db.roughness.toFixed(2)},
  clearcoat: 0.5,
  clearcoatRoughness: 0.16,
});

var linkMat = new THREE.MeshPhysicalMaterial({
  color: '${link.color}',
  metalness: 0.18,
  roughness: 0.24,
  transparent: true,
  opacity: 0.86,
});

var glassRingMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0284c7,
  emissiveIntensity: 0.72,
  roughness: 0.15,
});

var pulseMat = new THREE.MeshStandardMaterial({
  color: 0xfef08a,
  emissive: 0xfacc15,
  emissiveIntensity: 1.4,
  roughness: 0.1,
});

var darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });

var root = new THREE.Group();
scene.add(root);

// 1. 云底座 (vpc_base): 始终稳立于 AR 桌面之上 (Y=0)
var baseGrp = new THREE.Group();
baseGrp.position.set(0, 0, 0);
root.add(baseGrp);
addRoundedBox(baseGrp, 0, -0.44, 0, 2.38, 0.12, 1.78, 0.04, baseMat, 'vpc_base');
addRoundedBox(baseGrp, 0, -0.37, 0, 2.12, 0.025, 1.54, 0.01, darkSlateMat, 'vpc_base');

// 2. API 网关中央调度塔 (gateway_core)
var gwGrp = new THREE.Group();
gwGrp.position.set(0, ex * 0.50, 0);
root.add(gwGrp);
addPartMesh(gwGrp, new THREE.CylinderGeometry(0.28, 0.34, 0.96, 8), gwMat, 'gateway_core').position.set(0, 0.12, 0);
var halo1 = addPartMesh(gwGrp, new THREE.TorusGeometry(0.32, 0.018, 12, 32), glassRingMat, 'gateway_core');
halo1.rotation.x = Math.PI / 2;
halo1.position.set(0, 0.38, 0);
var halo2 = addPartMesh(gwGrp, new THREE.TorusGeometry(0.34, 0.016, 12, 32), glassRingMat, 'gateway_core');
halo2.rotation.x = Math.PI / 2;
halo2.position.set(0, 0.06, 0);
addPartMesh(gwGrp, new THREE.CylinderGeometry(0.19, 0.19, 0.14, 16), glassRingMat, 'gateway_core').position.set(0, 0.66, 0);

// 3. 双 GPU 推理引擎集群 (inference_nodes)
var infGrp = new THREE.Group();
root.add(infGrp);
var infPositions = [
  [-0.78 - ex * 0.28, -0.14 + ex * 0.28, -0.26 - ex * 0.14],
  [-0.78 - ex * 0.28, -0.14 + ex * 0.28, 0.36 + ex * 0.14],
];
for (var ni = 0; ni < infPositions.length; ni++) {
  var np = infPositions[ni];
  addRoundedBox(infGrp, np[0], np[1], np[2], 0.44, 0.44, 0.42, 0.035, infMat, 'inference_nodes');
  for (var fi = 0; fi < 3; fi++) {
    addPartMesh(infGrp, new THREE.BoxGeometry(0.46, 0.025, 0.36), darkSlateMat, 'inference_nodes').position.set(
      np[0],
      np[1] - 0.10 + fi * 0.10,
      np[2]
    );
  }
  addPartMesh(infGrp, new THREE.BoxGeometry(0.06, 0.06, 0.24), glassRingMat, 'inference_nodes').position.set(
    np[0] + 0.22,
    np[1] + 0.12,
    np[2]
  );
}

// 4. 三层向量数据库 (vector_db)
var dbGrp = new THREE.Group();
dbGrp.position.set(0.78 + ex * 0.28, ex * 0.30, 0);
root.add(dbGrp);
for (var ti = 0; ti < 3; ti++) {
  var dy = -0.22 + ti * 0.24;
  addPartMesh(dbGrp, new THREE.CylinderGeometry(0.28, 0.28, 0.16, 28), dbMat, 'vector_db').position.set(0, dy, 0);
  var dbRing = addPartMesh(dbGrp, new THREE.TorusGeometry(0.286, 0.012, 10, 28), glassRingMat, 'vector_db');
  dbRing.rotation.x = Math.PI / 2;
  dbRing.position.set(0, dy + 0.04, 0);
}

// 5. 立体拱形光纤链路与流动数据包 (data_links)
var linkSpecs = [
  [
    new THREE.Vector3(-0.56 - ex * 0.24, -0.02 + ex * 0.28, -0.22 - ex * 0.12),
    new THREE.Vector3(-0.30, 0.46 + ex * 0.40, -0.11),
    new THREE.Vector3(-0.18, 0.28 + ex * 0.48, 0),
  ],
  [
    new THREE.Vector3(-0.56 - ex * 0.24, -0.02 + ex * 0.28, 0.32 + ex * 0.12),
    new THREE.Vector3(-0.30, 0.46 + ex * 0.40, 0.16),
    new THREE.Vector3(-0.18, 0.28 + ex * 0.48, 0),
  ],
  [
    new THREE.Vector3(0.20, 0.24 + ex * 0.48, 0),
    new THREE.Vector3(0.48, 0.56 + ex * 0.40, 0),
    new THREE.Vector3(0.72 + ex * 0.24, 0.34 + ex * 0.30, 0),
  ],
];

var curves = [];
var packets = [];
for (var li = 0; li < linkSpecs.length; li++) {
  var pts = linkSpecs[li];
  var curve = new THREE.CatmullRomCurve3(pts);
  curves.push(curve);
  addPartMesh(root, new THREE.TubeGeometry(curve, 24, 0.016, 10, false), linkMat, 'data_links');
  var pkt = addPartMesh(root, new THREE.SphereGeometry(0.036, 14, 12), pulseMat, 'data_links');
  packets.push(pkt);
}

scene.userData.animate = function (t) {
  for (var pi = 0; pi < packets.length; pi++) {
    var u = (t * 0.45 + pi * 0.31) % 1;
    var p = curves[pi].getPoint(u);
    packets[pi].position.set(p.x, p.y, p.z);
  }
};

${viewMode === 'ar' ? 'addArDeskSurface(-0.515);' : ''}
`;
}

export function buildStudioSceneScript(params: BuildStudioScriptParams): string {
  if (params.presetId === 'valve') {
    return buildValveScript(params);
  }
  if (params.presetId === 'topology') {
    return buildTopologyScript(params);
  }
  return buildEspressoScript(params);
}

export function hexToLinearRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [0.5, 0.5, 0.5];
  const srgb = [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
  return [
    srgb[0] <= 0.04045 ? srgb[0] / 12.92 : ((srgb[0] + 0.055) / 1.055) ** 2.4,
    srgb[1] <= 0.04045 ? srgb[1] / 12.92 : ((srgb[1] + 0.055) / 1.055) ** 2.4,
    srgb[2] <= 0.04045 ? srgb[2] / 12.92 : ((srgb[2] + 0.055) / 1.055) ** 2.4,
  ];
}
