import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  getAllCaseMotions,
  type CaseCallout,
  type CaseFrameMotion,
  type NodeCaseMotionSpec,
} from './caseMotions/index.ts';

interface NodeArtworkEntry {
  scenarios: string[];
  projects: string[];
  comparisons: Record<string, string>;
}

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ARTWORK_PATH = path.join(CURRENT_DIR, 'caseArtwork.json');
const PUBLIC_CASES_ROOT = path.resolve(CURRENT_DIR, '../../../../public/learn/cases');

function assertInSafeBounds(value: number, label: string) {
  assert.ok(
    Number.isFinite(value) && value >= 5 && value <= 95,
    `${label} coordinate out of safe bounds [5, 95]: ${value}`,
  );
}

function assertCalloutsValid(callouts: CaseCallout[] | undefined, context: string) {
  if (!callouts) return;
  assert.ok(callouts.length <= 3, `${context} has too many callouts (${callouts.length})`);
  for (let i = 0; i < callouts.length; i += 1) {
    const c = callouts[i];
    assert.ok(c.label.trim().length >= 3, `${context} callout #${i} label too short: "${c.label}"`);
    assertInSafeBounds(c.x, `${context} callout #${i}.x`);
    assertInSafeBounds(c.y, `${context} callout #${i}.y`);
    if (c.labelX !== undefined) assertInSafeBounds(c.labelX, `${context} callout #${i}.labelX`);
    if (c.labelY !== undefined) assertInSafeBounds(c.labelY, `${context} callout #${i}.labelY`);
  }
}

function assertFrameMotionValid(frame: CaseFrameMotion, context: string) {
  if (frame.camera) {
    assert.ok(
      frame.camera.scale >= 1 && frame.camera.scale <= 1.4,
      `${context} camera scale out of range [1, 1.4]: ${frame.camera.scale}`,
    );
    assertInSafeBounds(frame.camera.x, `${context} camera.x`);
    assertInSafeBounds(frame.camera.y, `${context} camera.y`);
  }
  if (frame.spotlight) {
    assertInSafeBounds(frame.spotlight.x, `${context} spotlight.x`);
    assertInSafeBounds(frame.spotlight.y, `${context} spotlight.y`);
    assert.ok(frame.spotlight.rx > 5 && frame.spotlight.rx <= 65, `${context} spotlight.rx out of range`);
    assert.ok(frame.spotlight.ry > 5 && frame.spotlight.ry <= 65, `${context} spotlight.ry out of range`);
  }
  if (frame.focusBox) {
    assertInSafeBounds(frame.focusBox.x, `${context} focusBox.x`);
    assertInSafeBounds(frame.focusBox.y, `${context} focusBox.y`);
    assert.ok(frame.focusBox.w > 5 && frame.focusBox.w <= 95, `${context} focusBox.w out of range`);
    assert.ok(frame.focusBox.h > 5 && frame.focusBox.h <= 95, `${context} focusBox.h out of range`);
  }
  if (frame.arrow) {
    assertInSafeBounds(frame.arrow.fromX, `${context} arrow.fromX`);
    assertInSafeBounds(frame.arrow.fromY, `${context} arrow.fromY`);
    assertInSafeBounds(frame.arrow.toX, `${context} arrow.toX`);
    assertInSafeBounds(frame.arrow.toY, `${context} arrow.toY`);
  }
  assertCalloutsValid(frame.callouts, context);
}

test('all 45 nodes and 274 stories have complete valid CaseFrameMotion specs matching disk webp assets', () => {
  const caseArtwork = JSON.parse(fs.readFileSync(ARTWORK_PATH, 'utf-8')) as Record<string, NodeArtworkEntry>;
  const artworkEntries = Object.entries(caseArtwork);
  const allMotions = getAllCaseMotions();

  assert.equal(artworkEntries.length, 45, 'Expected 45 curriculum nodes in caseArtwork.json');

  for (const [nodeId, art] of artworkEntries) {
    const spec: NodeCaseMotionSpec | undefined = allMotions[nodeId];
    assert.ok(spec, `Missing caseMotions spec for node: ${nodeId}`);

    for (let i = 0; i < art.scenarios.length; i += 1) {
      const key = `case-${i + 1}`;
      const beforePath = path.join(PUBLIC_CASES_ROOT, nodeId, `${key}-before.webp`);
      const afterPath = path.join(PUBLIC_CASES_ROOT, nodeId, `${key}-after.webp`);
      assert.ok(fs.existsSync(beforePath), `Missing image: ${beforePath}`);
      assert.ok(fs.existsSync(afterPath), `Missing image: ${afterPath}`);

      const frames = spec.cases[key];
      assert.ok(frames, `Missing ${nodeId}.cases['${key}']`);
      assert.equal(frames.length, 4, `${nodeId}.cases['${key}'] must have exactly 4 frames`);
      frames.forEach((f, idx) => assertFrameMotionValid(f, `${nodeId}/${key}#${idx}`));
    }

    const compareCount = Object.keys(art.comparisons).length;
    for (let i = 0; i < compareCount; i += 1) {
      const key = `compare-${i + 1}`;
      const imgPath = path.join(PUBLIC_CASES_ROOT, nodeId, `${key}.webp`);
      assert.ok(fs.existsSync(imgPath), `Missing image: ${imgPath}`);

      const frames = spec.compares[key];
      assert.ok(frames, `Missing ${nodeId}.compares['${key}']`);
      assert.equal(frames.length, 3, `${nodeId}.compares['${key}'] must have exactly 3 frames`);
      frames.forEach((f, idx) => assertFrameMotionValid(f, `${nodeId}/${key}#${idx}`));
    }

    for (let i = 0; i < art.projects.length; i += 1) {
      const key = `study-${i + 1}`;
      const imgPath = path.join(PUBLIC_CASES_ROOT, nodeId, `${key}.webp`);
      assert.ok(fs.existsSync(imgPath), `Missing image: ${imgPath}`);

      const frames = spec.studies[key];
      assert.ok(frames, `Missing ${nodeId}.studies['${key}']`);
      assert.equal(frames.length, 3, `${nodeId}.studies['${key}'] must have exactly 3 frames`);
      frames.forEach((f, idx) => assertFrameMotionValid(f, `${nodeId}/${key}#${idx}`));
    }
  }
});
