import assert from 'node:assert/strict';
import test from 'node:test';
import {
  captureThreeLiveSnapshot,
  normalizeThreeLiveCodeClient,
  registerThreeLiveSnapshotProvider,
  validateThreeLiveCodeClient,
} from './threeLiveSafety.ts';

test('normalizeThreeLiveCodeClient strips markdown fences and script/code tags', () => {
  const fromFence = normalizeThreeLiveCodeClient(
    '```javascript\nconst geo = new THREE.BoxGeometry(1, 1, 1);\n```',
  );
  assert.equal(fromFence, 'const geo = new THREE.BoxGeometry(1, 1, 1);');

  const fromJsFence = normalizeThreeLiveCodeClient('```js\nscene.add(mesh);\n```');
  assert.equal(fromJsFence, 'scene.add(mesh);');

  const fromPlainFence = normalizeThreeLiveCodeClient('```\nscene.add(mesh);\n```');
  assert.equal(fromPlainFence, 'scene.add(mesh);');

  const fromNestedTags = normalizeThreeLiveCodeClient(
    '<script type="text/three"><code>\n```javascript\nconst m = new THREE.Mesh();\n```\n</code></script>',
  );
  assert.equal(fromNestedTags, 'const m = new THREE.Mesh();');

  const repairedHex = normalizeThreeLiveCodeClient(
    [
      '// comment 0f43f5e untouched',
      'const str = "0e2e8f0";',
      'const bin = 0b10101;',
      'const oct = 0o12345;',
      'const exp = 0e12345;',
      'const dec = 0123456;',
      'const m1 = new THREE.MeshStandardMaterial({ color: 0f43f5e });',
      'const m2 = new THREE.HemisphereLight(0xffffff, 0e2e8f0, 1.2);',
    ].join('\n'),
  );
  assert.ok(repairedHex.includes('// comment 0f43f5e untouched'));
  assert.ok(repairedHex.includes('const str = "0e2e8f0";'));
  assert.ok(repairedHex.includes('const bin = 0b10101;'));
  assert.ok(repairedHex.includes('const oct = 0o12345;'));
  assert.ok(repairedHex.includes('const exp = 0e12345;'));
  assert.ok(repairedHex.includes('const dec = 0123456;'));
  assert.ok(repairedHex.includes('color: 0xf43f5e'));
  assert.ok(repairedHex.includes('0xe2e8f0'));
});

test('validateThreeLiveCodeClient accepts clean Three.js scene script', () => {
  const validCode = `
    // Build a studio lamp with top cap and parent group
    const group = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.5, 0.1, 32),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
    );
    base.name = 'lamp_base';
    const topCap = { top: 1, parent: group };
    if (base.parent === topCap.parent) {
      group.add(base);
    }
    scene.add(group);
  `;
  const result = validateThreeLiveCodeClient(validCode);
  assert.deepEqual(result, {
    ok: true,
    blocked: false,
    errors: [],
    warnings: [],
  });
});

test('validateThreeLiveCodeClient rejects empty and oversized scripts', () => {
  const emptyResult = validateThreeLiveCodeClient('   \n  ');
  assert.equal(emptyResult.ok, false);
  assert.equal(emptyResult.blocked, false);
  assert.ok(emptyResult.errors.length > 0);

  const oversized = `const payload = "${'a'.repeat(128 * 1024 + 10)}";`;
  const sizeResult = validateThreeLiveCodeClient(oversized);
  assert.equal(sizeResult.ok, false);
  assert.equal(sizeResult.blocked, true);
  assert.equal(sizeResult.warnings.length, 0);
  assert.ok(sizeResult.errors[0]?.includes('128KB'));
});

test('validateThreeLiveCodeClient blocks all high-risk escape and network patterns', () => {
  const dangerousSnippets = [
    'const mod = import("./evil.js");',
    'import fs from "node:fs";',
    'const x = require("child_process");',
    'fetch("https://example.com");',
    'new XMLHttpRequest();',
    'new WebSocket("wss://example.com");',
    'new EventSource("/sse");',
    'navigator.sendBeacon("/collect", "1");',
    'window.location.href = "/";',
    'document.body.appendChild(el);',
    'globalThis.process = null;',
    'self.postMessage("x");',
    'parent.postMessage("x", "*");',
    'top.location = "/";',
    'localStorage.getItem("token");',
    'sessionStorage.setItem("a", "b");',
    'indexedDB.open("db");',
    'const c = cookie;',
    'eval("1+1");',
    'new Function("return 1")();',
    'setTimeout(() => {}, 0);',
    'setInterval(() => {}, 100);',
    'new Proxy({}, {});',
    'Reflect.construct(Object, []);',
    'const p = ({}).__proto__;',
    'const fn = ({}).constructor["constructor"];',
  ];

  for (const snippet of dangerousSnippets) {
    const res = validateThreeLiveCodeClient(snippet);
    assert.equal(res.ok, false, `Expected ok=false for: ${snippet}`);
    assert.equal(res.blocked, true, `Expected blocked=true for: ${snippet}`);
    assert.ok(res.errors.length > 0, `Expected errors for: ${snippet}`);
    assert.deepEqual(res.warnings, []);
  }
});

test('registerThreeLiveSnapshotProvider and captureThreeLiveSnapshot manage active provider', async () => {
  registerThreeLiveSnapshotProvider(null);
  assert.equal(await captureThreeLiveSnapshot(), null);

  const mockBlob = new Blob(['png-bytes'], { type: 'image/png' });
  registerThreeLiveSnapshotProvider(async () => mockBlob);
  const captured = await captureThreeLiveSnapshot();
  assert.equal(captured, mockBlob);

  registerThreeLiveSnapshotProvider(null);
  assert.equal(await captureThreeLiveSnapshot(), null);
});
