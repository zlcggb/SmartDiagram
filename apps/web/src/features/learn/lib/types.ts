export type LearningTrack =
  | "prologue"
  | "core"
  | "frontend"
  | "backend"
  | "multimodal"
  | "evals"
  | "ops";

export type NodeDifficulty = "beginner" | "intermediate" | "advanced";

export type NodeStatus = "not_started" | "in_progress" | "completed" | "skipped";

export type TutorMode = "explain" | "code_review" | "interview" | "free";

export type ResourceType = "docs" | "repo" | "course" | "guide";

export type CodeLanguage = "typescript" | "python" | "json" | "bash";

export interface NodeProgress {
  status: NodeStatus;
  notes: string;
  submission_url: string;
  best_quiz_score: number | null;
  quiz_attempts_count: number;
  completed_at: string | null;
  updated_at: string | null;
}

export interface LearningPathSummary {
  id: string;
  title: string;
  subtitle: string;
  track: LearningTrack;
  level: string;
  estimated_hours: number;
  tags: string[];
  accent_color: string;
  summary: string;
  node_count: number;
  completed_count: number;
  in_progress_count: number;
  completion_rate: number;
}

export interface LearningNodeSummary {
  id: string;
  title: string;
  subtitle: string;
  stage: string;
  stage_order: number;
  difficulty: NodeDifficulty;
  estimated_minutes: number;
  tags: string[];
  prerequisites: string[];
  summary: string;
  branch_label?: string | null;
  branch_outcome?: string | null;
  progress: NodeProgress;
}

export interface CodeExample {
  title: string;
  language: CodeLanguage;
  code: string;
  explanation: string;
}

export interface HandsOnTask {
  title: string;
  goal: string;
  deliverable: string;
  checklist: string[];
}

export interface LearningResource {
  title: string;
  url: string;
  type: ResourceType;
  note: string;
}

export interface VisualAnalogy {
  headline: string;
  metaphor: string;
  pain_point: string;
}

export interface VisualDiagram {
  title: string;
  caption: string;
  mermaid: string;
}

export interface VisualCaseStudy {
  name: string;
  repo_or_url: string;
  problem: string;
  solution: string;
  takeaway: string;
}

export interface VisualDecisionGuide {
  use_when: string[];
  avoid_when: string[];
}

export interface VisualPitfallCompare {
  bad: string;
  good: string;
  why: string;
}

export interface VisualAiPlaybook {
  steps: string[];
  prompt_title: string;
  prompt_template: string;
}

export type StoryPinTone = "blue" | "green" | "amber" | "red" | "teal";

export interface VisualStoryPin {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  labelY?: number;
  tone?: StoryPinTone;
  frameIndex?: number;
}

export interface VisualStoryBeam {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color?: string;
  label?: string;
}

export interface VisualStoryBubble {
  x: number;
  y: number;
  speaker: string;
  text: string;
  statusTag?: string;
  tone?: "bad" | "good" | "info";
}

export interface VisualStoryAlertBox {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  tone: "bad" | "good";
}

export interface VisualStoryFrame {
  id: string;
  act_label: string;
  short_tab: string;
  narration: string;
  active_pin_ids?: string[];
  camera?: {
    scale: number;
    originX: number;
    originY: number;
  };
  spotlight?: {
    x: number;
    y: number;
    rx: number;
    ry: number;
  };
  bubble?: VisualStoryBubble;
  beams?: VisualStoryBeam[];
  alert_box?: VisualStoryAlertBox;
}

export interface VisualIllustration {
  src: string;
  alt: string;
  caption: string;
  highlights?: string[];
  pins?: VisualStoryPin[];
  story_frames?: VisualStoryFrame[];
}

export interface VisualGlossaryItem {
  term: string;
  plain: string;
  analogy?: string;
}

export interface VisualRealCase {
  title: string;
  scene: string;
  before: string;
  after: string;
  result: string;
}

export type InteractiveDemoKind =
  | "tool-dispatch-sim"
  | "ui-unslop-sim"
  | "fastapi-concurrency-sim"
  | "pipeline-sandbox-sim"
  | "three-live-studio-sim";

export interface PipelineSandboxStep {
  label: string;
  detail: string;
  state?: "ok" | "fail" | "warn";
}

export interface PipelineSandboxBranch {
  title: string;
  badge: string;
  steps: PipelineSandboxStep[];
  outcome: string;
}

export interface PipelineSandboxScenario {
  id: string;
  label: string;
  input_prompt: string;
  bad: PipelineSandboxBranch;
  good: PipelineSandboxBranch;
}

export interface VisualInteractiveDemo {
  kind: InteractiveDemoKind;
  title: string;
  subtitle?: string;
  scenarios?: PipelineSandboxScenario[];
}

export interface NodeVisualGuide {
  analogy: VisualAnalogy;
  illustration?: VisualIllustration | null;
  glossary?: VisualGlossaryItem[];
  interactive_demo?: VisualInteractiveDemo | null;
  diagram: VisualDiagram;
  real_cases?: VisualRealCase[];
  case_studies: VisualCaseStudy[];
  when_to_use: VisualDecisionGuide;
  pitfall_compare: VisualPitfallCompare[];
  ai_playbook: VisualAiPlaybook;
}

export interface LearningNodeDetail extends LearningNodeSummary {
  content_markdown: string;
  code_examples: CodeExample[];
  hands_on_task: HandsOnTask;
  resources: LearningResource[];
  visual_guide?: NodeVisualGuide | null;
}

export interface TutorCitation {
  source_id?: string;
  document_id?: string;
  source_locator?: string;
  snippet?: string;
}

export interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: TutorCitation[];
  created_at: string;
}

export interface QuizAttemptSummary {
  id: string;
  source: "ai" | "builtin";
  status?: string;
  score: number;
  passed: boolean;
  question_count?: number;
  created_at: string;
  submitted_at?: string | null;
}

export interface PathEdge {
  id: string;
  source: string;
  target: string;
  label?: string | null;
}

export interface PathGraphResponse {
  path: LearningPathSummary;
  nodes: LearningNodeSummary[];
  edges: PathEdge[];
  recommended_node_ids: string[];
}

export interface NodeDetailResponse {
  node: LearningNodeDetail;
  progress: NodeProgress;
  tutor_messages: TutorMessage[];
  recent_attempts: QuizAttemptSummary[];
}

export interface ProgressUpdatePayload {
  status?: NodeStatus;
  notes?: string;
  submission_url?: string;
}

export interface ProgressUpdateResponse {
  progress: NodeProgress;
  path_summary: LearningPathSummary;
}

export interface NextRecommendedItem {
  path_id: string;
  path_title: string;
  node_id: string;
  node_title: string;
  stage: string;
  estimated_minutes: number;
}

export interface ProgressOverviewResponse {
  total_nodes: number;
  completed_nodes: number;
  in_progress_nodes: number;
  completion_rate: number;
  average_quiz_score: number | null;
  paths: LearningPathSummary[];
  next_recommended: NextRecommendedItem[];
}

export interface QuizQuestionPublic {
  index: number;
  question: string;
  options: string[];
}

export interface QuizGenerateResponse {
  attempt_id: string;
  source: "ai" | "builtin";
  questions: QuizQuestionPublic[];
}

export interface QuizQuestionResult {
  index: number;
  selected_index: number;
  correct_index: number;
  is_correct: boolean;
  explanation: string;
}

export interface QuizSubmitResponse {
  attempt_id: string;
  score: number;
  passed: boolean;
  correct_count: number;
  total_count: number;
  results: QuizQuestionResult[];
  progress: NodeProgress;
}

export interface TutorStreamPayload {
  question: string;
  mode?: TutorMode;
  use_knowledge_base?: boolean;
  code_snippet?: string;
}

export type TutorStreamEvent =
  | { type: "citations"; citations: TutorCitation[] }
  | { type: "delta"; delta?: string; content?: string }
  | { type: "done"; message_id?: string; content?: string; message?: TutorMessage }
  | { type: "error"; message: string };

export interface LocalProgressSyncItem {
  path_id: string;
  node_id: string;
  status?: NodeStatus;
  notes?: string;
  submission_url?: string;
  best_quiz_score?: number | null;
  quiz_attempts_count?: number;
}

export interface LocalProgressSyncResponse {
  synced_count: number;
}
