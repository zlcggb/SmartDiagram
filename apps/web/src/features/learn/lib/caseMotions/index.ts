import { be01FastapiServiceMotions } from './be-01-fastapi-service.ts';
import { be02ModelRoutingMotions } from './be-02-model-routing.ts';
import { be03StructuredOutputMotions } from './be-03-structured-output.ts';
import { be04EnterpriseRagMotions } from './be-04-enterprise-rag.ts';
import { be05AgentOrchestrationMotions } from './be-05-agent-orchestration.ts';
import { be06InternalMcpMotions } from './be-06-internal-mcp.ts';
import { be07ProdOpsMotions } from './be-07-prod-ops.ts';
import { fe01AiUiWorkflowMotions } from './fe-01-ai-ui-workflow.ts';
import { fe02ReactStateMindsetMotions } from './fe-02-react-state-mindset.ts';
import { fe03StreamingUxMotions } from './fe-03-streaming-ux.ts';
import { fe04RichContentUiMotions } from './fe-04-rich-content-ui.ts';
import { fe05GenerativeUiMotions } from './fe-05-generative-ui.ts';
import { fe06CopilotHitlMotions } from './fe-06-copilot-hitl.ts';
import { fe07FrontendAcceptanceMotions } from './fe-07-frontend-acceptance.ts';
import { mem01ContextCompactionMotions } from './mem-01-context-compaction.ts';
import { mem02LayeredMemoryMotions } from './mem-02-layered-memory.ts';
import { mem03GoldenDatasetEvalMotions } from './mem-03-golden-dataset-eval.ts';
import { mem04KnowledgeGraphMemoryMotions } from './mem-04-knowledge-graph-memory.ts';
import { mem05LlmJudgeFlywheelMotions } from './mem-05-llm-judge-flywheel.ts';
import { mem06MemoryPrivacyDecayMotions } from './mem-06-memory-privacy-decay.ts';
import { mem07DistillationFinetuneMotions } from './mem-07-distillation-finetune.ts';
import { mm01VisionDocParseMotions } from './mm-01-vision-doc-parse.ts';
import { mm02LongMediaAsrMotions } from './mm-02-long-media-asr.ts';
import { mm03VisualVideoRagMotions } from './mm-03-visual-video-rag.ts';
import { mm04RealtimeVoiceLiveMotions } from './mm-04-realtime-voice-live.ts';
import { mm05ConsistentMediaGenMotions } from './mm-05-consistent-media-gen.ts';
import { mm06EdgeVisionCoachMotions } from './mm-06-edge-vision-coach.ts';
import { mm07NarrationVideoDirectorMotions } from './mm-07-narration-video-director.ts';
import { mm08ThreeLive3dMotions } from './mm-08-three-live-3d.ts';
import { pro01DesignEmpathyMotions } from './pro-01-design-empathy.ts';
import { pro02IdeatePrototypeMotions } from './pro-02-ideate-prototype.ts';
import { pro03EditorGithubMotions } from './pro-03-editor-github.ts';
import { pro04DataStorageMotions } from './pro-04-data-storage.ts';
import { pro05DeployNetlifyMotions } from './pro-05-deploy-netlify.ts';
import { pro06DeployAliyunMotions } from './pro-06-deploy-aliyun.ts';
import { sec01IndirectInjectionMotions } from './sec-01-indirect-injection.ts';
import { sec02PiiDlpGatewayMotions } from './sec-02-pii-dlp-gateway.ts';
import { sec03DurableAsyncQueueMotions } from './sec-03-durable-async-queue.ts';
import { sec04CodeBrowserSandboxMotions } from './sec-04-code-browser-sandbox.ts';
import { sec05FinopsQuotaLedgerMotions } from './sec-05-finops-quota-ledger.ts';
import { sec06ResilienceChaosReleaseMotions } from './sec-06-resilience-chaos-release.ts';
import { sec07RedteamComplianceMotions } from './sec-07-redteam-compliance.ts';
import type { CaseFrameMotion, NodeCaseMotionSpec } from './types.ts';
import { work01ToolMapMotions } from './work-01-tool-map.ts';
import { work02ContextRuleMotions } from './work-02-context-rule.ts';
import { work03SpecPromptMotions } from './work-03-spec-prompt.ts';
import { work04PlanVerifyMotions } from './work-04-plan-verify.ts';
import { work05RagVsPromptMotions } from './work-05-rag-vs-prompt.ts';
import { work06McpToolsMotions } from './work-06-mcp-tools.ts';
import { work07WorkflowVsAgentMotions } from './work-07-workflow-vs-agent.ts';
import { work08EvalGuardrailMotions } from './work-08-eval-guardrail.ts';
import { work09OrcaMultiAgentMotions } from './work-09-orca-multi-agent.ts';

export type {
  CaseArrow,
  CaseCallout,
  CaseCamera,
  CaseFocusBox,
  CaseFrameMotion,
  CaseSpotlight,
  CaseTone,
  NodeCaseMotionSpec,
} from './types.ts';

const CASE_MOTIONS: Record<string, NodeCaseMotionSpec> = {
  'pro-01-design-empathy': pro01DesignEmpathyMotions,
  'pro-02-ideate-prototype': pro02IdeatePrototypeMotions,
  'pro-03-editor-github': pro03EditorGithubMotions,
  'pro-04-data-storage': pro04DataStorageMotions,
  'pro-05-deploy-netlify': pro05DeployNetlifyMotions,
  'pro-06-deploy-aliyun': pro06DeployAliyunMotions,
  'work-01-tool-map': work01ToolMapMotions,
  'work-02-context-rule': work02ContextRuleMotions,
  'work-03-spec-prompt': work03SpecPromptMotions,
  'work-04-plan-verify': work04PlanVerifyMotions,
  'work-05-rag-vs-prompt': work05RagVsPromptMotions,
  'work-06-mcp-tools': work06McpToolsMotions,
  'work-07-workflow-vs-agent': work07WorkflowVsAgentMotions,
  'work-08-eval-guardrail': work08EvalGuardrailMotions,
  'work-09-orca-multi-agent': work09OrcaMultiAgentMotions,
  'fe-01-ai-ui-workflow': fe01AiUiWorkflowMotions,
  'fe-02-react-state-mindset': fe02ReactStateMindsetMotions,
  'fe-03-streaming-ux': fe03StreamingUxMotions,
  'fe-04-rich-content-ui': fe04RichContentUiMotions,
  'fe-05-generative-ui': fe05GenerativeUiMotions,
  'fe-06-copilot-hitl': fe06CopilotHitlMotions,
  'fe-07-frontend-acceptance': fe07FrontendAcceptanceMotions,
  'be-01-fastapi-service': be01FastapiServiceMotions,
  'be-02-model-routing': be02ModelRoutingMotions,
  'be-03-structured-output': be03StructuredOutputMotions,
  'be-04-enterprise-rag': be04EnterpriseRagMotions,
  'be-05-agent-orchestration': be05AgentOrchestrationMotions,
  'be-06-internal-mcp': be06InternalMcpMotions,
  'be-07-prod-ops': be07ProdOpsMotions,
  'mm-01-vision-doc-parse': mm01VisionDocParseMotions,
  'mm-02-long-media-asr': mm02LongMediaAsrMotions,
  'mm-03-visual-video-rag': mm03VisualVideoRagMotions,
  'mm-04-realtime-voice-live': mm04RealtimeVoiceLiveMotions,
  'mm-05-consistent-media-gen': mm05ConsistentMediaGenMotions,
  'mm-06-edge-vision-coach': mm06EdgeVisionCoachMotions,
  'mm-07-narration-video-director': mm07NarrationVideoDirectorMotions,
  'mm-08-three-live-3d': mm08ThreeLive3dMotions,
  'mem-01-context-compaction': mem01ContextCompactionMotions,
  'mem-02-layered-memory': mem02LayeredMemoryMotions,
  'mem-03-golden-dataset-eval': mem03GoldenDatasetEvalMotions,
  'mem-04-knowledge-graph-memory': mem04KnowledgeGraphMemoryMotions,
  'mem-05-llm-judge-flywheel': mem05LlmJudgeFlywheelMotions,
  'mem-06-memory-privacy-decay': mem06MemoryPrivacyDecayMotions,
  'mem-07-distillation-finetune': mem07DistillationFinetuneMotions,
  'sec-01-indirect-injection': sec01IndirectInjectionMotions,
  'sec-02-pii-dlp-gateway': sec02PiiDlpGatewayMotions,
  'sec-03-durable-async-queue': sec03DurableAsyncQueueMotions,
  'sec-04-code-browser-sandbox': sec04CodeBrowserSandboxMotions,
  'sec-05-finops-quota-ledger': sec05FinopsQuotaLedgerMotions,
  'sec-06-resilience-chaos-release': sec06ResilienceChaosReleaseMotions,
  'sec-07-redteam-compliance': sec07RedteamComplianceMotions,
};

export function getCaseFrameMotion(
  nodeId: string,
  kind: 'cases' | 'compares' | 'studies',
  assetKey: string,
  frameIndex: number,
): CaseFrameMotion | undefined {
  const spec = CASE_MOTIONS[nodeId];
  if (!spec) return undefined;
  const frames = spec[kind][assetKey];
  return frames?.[frameIndex];
}

export function getAllCaseMotions(): Readonly<Record<string, NodeCaseMotionSpec>> {
  return CASE_MOTIONS;
}
