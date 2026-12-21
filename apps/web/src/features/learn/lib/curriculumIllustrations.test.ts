import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { getCurriculumIllustration } from "./curriculumIllustrations.ts";

const EXPECTED_WEBP_NODE_IDS = [
  "pro-01-design-empathy",
  "pro-02-ideate-prototype",
  "pro-03-editor-github",
  "pro-04-data-storage",
  "pro-05-deploy-netlify",
  "pro-06-deploy-aliyun",
  "work-02-context-rule",
  "work-03-spec-prompt",
  "work-04-plan-verify",
  "work-05-rag-vs-prompt",
  "work-06-mcp-tools",
  "work-07-workflow-vs-agent",
  "work-08-eval-guardrail",
  "work-09-orca-multi-agent",
  "fe-02-react-state-mindset",
  "fe-03-streaming-ux",
  "fe-04-rich-content-ui",
  "fe-05-generative-ui",
  "fe-06-copilot-hitl",
  "fe-07-frontend-acceptance",
  "be-02-model-routing",
  "be-03-structured-output",
  "be-04-enterprise-rag",
  "be-05-agent-orchestration",
  "be-06-internal-mcp",
  "be-07-prod-ops",
  "mm-01-vision-doc-parse",
  "mm-02-long-media-asr",
  "mm-03-visual-video-rag",
  "mm-04-realtime-voice-live",
  "mm-05-consistent-media-gen",
  "mm-06-edge-vision-coach",
  "mm-07-narration-video-director",
  "mm-08-three-live-3d",
  "mem-01-context-compaction",
  "mem-02-layered-memory",
  "mem-03-golden-dataset-eval",
  "mem-04-knowledge-graph-memory",
  "mem-05-llm-judge-flywheel",
  "mem-06-memory-privacy-decay",
  "mem-07-distillation-finetune",
  "sec-01-indirect-injection",
  "sec-02-pii-dlp-gateway",
  "sec-03-durable-async-queue",
  "sec-04-code-browser-sandbox",
  "sec-05-finops-quota-ledger",
  "sec-06-resilience-chaos-release",
  "sec-07-redteam-compliance",
] as const;

const ROOT_HERO_WEBP_FILES = [
  "work-01-tool-map.webp",
  "fe-01-ai-ui-workflow.webp",
  "be-01-fastapi-service.webp",
] as const;

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_ROOT = path.resolve(CURRENT_DIR, "../../../../public");

test("all 51 illustration assets exist on disk and 48 webp nodes have full 5-act storyboards", () => {
  for (const webpFile of ROOT_HERO_WEBP_FILES) {
    const absPath = path.join(PUBLIC_ROOT, "learn/illustrations", webpFile);
    assert.ok(fs.existsSync(absPath), `Missing hero WebP asset: ${absPath}`);
  }

  for (const nodeId of EXPECTED_WEBP_NODE_IDS) {
    const illustration = getCurriculumIllustration(nodeId);
    assert.ok(illustration, `Missing illustration story for node: ${nodeId}`);
    assert.equal(
      illustration.src,
      `/learn/illustrations/${nodeId}.webp`,
      `Unexpected src for ${nodeId}`,
    );

    const diskPath = path.join(PUBLIC_ROOT, illustration.src.replace(/^\/+/, ""));
    assert.ok(fs.existsSync(diskPath), `Illustration file not found on disk: ${diskPath}`);

    const pins = illustration.pins ?? [];
    assert.equal(pins.length, 4, `${nodeId} must define exactly 4 pins`);

    for (const pin of pins) {
      assert.ok(pin.x >= 6 && pin.x <= 94, `${nodeId}/${pin.id} x out of safe bounds: ${pin.x}`);
      assert.ok(pin.y >= 6 && pin.y <= 94, `${nodeId}/${pin.id} y out of safe bounds: ${pin.y}`);
      const ly = pin.labelY ?? pin.y;
      assert.ok(ly >= 6 && ly <= 94, `${nodeId}/${pin.id} labelY out of safe bounds: ${ly}`);
    }

    for (let i = 0; i < pins.length; i += 1) {
      for (let j = i + 1; j < pins.length; j += 1) {
        const dist = Math.hypot(pins[i].x - pins[j].x, pins[i].y - pins[j].y);
        assert.ok(
          dist >= 28,
          `${nodeId} pins ${pins[i].id} & ${pins[j].id} too close (${dist.toFixed(1)})`,
        );
      }
    }

    const frames = illustration.story_frames ?? [];
    assert.equal(frames.length, 5, `${nodeId} must have 5 story_frames`);

    for (let i = 0; i < 4; i += 1) {
      const frame = frames[i];
      assert.ok(frame.camera, `${nodeId} frame ${i + 1} missing camera`);
      assert.ok(
        frame.camera.scale >= 1.18,
        `${nodeId} frame ${i + 1} camera scale too small: ${frame.camera.scale}`,
      );
      assert.ok(frame.spotlight, `${nodeId} frame ${i + 1} missing spotlight`);
      assert.ok(frame.bubble, `${nodeId} frame ${i + 1} missing bubble`);
      assert.ok(frame.bubble.speaker.trim().length > 0, `${nodeId} frame ${i + 1} empty speaker`);
      assert.ok(frame.bubble.text.trim().length > 0, `${nodeId} frame ${i + 1} empty speech text`);

      if (i >= 1) {
        const beams = frame.beams ?? [];
        assert.ok(beams.length >= 1, `${nodeId} frame ${i + 1} must include at least 1 beam`);
        assert.ok(
          beams.every((b) => Boolean(b.label && b.label.trim().length > 0)),
          `${nodeId} frame ${i + 1} beam missing label`,
        );
      }

      if (frame.alert_box) {
        const ab = frame.alert_box;
        assert.ok(ab.x - ab.w / 2 >= 3.9, `${nodeId} alert_box left edge overflows`);
        assert.ok(ab.x + ab.w / 2 <= 96.1, `${nodeId} alert_box right edge overflows`);
        assert.ok(ab.y - ab.h / 2 >= 3.9, `${nodeId} alert_box top edge overflows`);
        assert.ok(ab.y + ab.h / 2 <= 96.1, `${nodeId} alert_box bottom edge overflows`);
      }
    }

    assert.ok(
      frames.some((frame) => Boolean(frame.alert_box)),
      `${nodeId} must have at least 1 frame with alert_box`,
    );

    const finale = frames[4];
    assert.equal(finale.camera?.scale, 1, `${nodeId} finale must reset camera scale to 1`);
    assert.equal(
      finale.beams?.length,
      3,
      `${nodeId} finale must connect all 4 scenes with 3 relay beams`,
    );
    assert.ok(finale.bubble?.speaker.trim(), `${nodeId} finale missing speaker`);
    assert.ok(finale.bubble?.text.trim(), `${nodeId} finale missing speech text`);
  }
});
