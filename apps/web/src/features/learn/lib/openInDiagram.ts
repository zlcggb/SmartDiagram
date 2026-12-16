import type { NavigateFunction } from 'react-router-dom';
import { useChatStore } from '@/features/diagram/model/chatStore';
import type { DiagramEngineType, DiagramTaskType } from '@/types/diagram';

export interface OpenInDiagramPayload {
  kind: 'mermaid' | 'charts';
  code: string;
  title?: string;
  nodeTitle: string;
}

/**
 * 将 AI 学习导师气泡中的 Mermaid 或 ECharts 图表移交至 `/diagram` 智能画布做深度编辑与导出。
 */
export function openDiagramFromLearnTutor(
  navigate: NavigateFunction,
  payload: OpenInDiagramPayload,
): void {
  const code = (payload.code || '').trim();
  if (!code) return;

  const engine: DiagramEngineType = payload.kind === 'mermaid' ? 'mermaid' : 'charts';
  const task: DiagramTaskType = payload.kind === 'mermaid' ? 'document' : 'data_chart';
  const label = payload.title?.trim() || (payload.kind === 'mermaid' ? '架构与流程图' : '数据对比图');

  const store = useChatStore.getState();
  store.clearMessages();
  store.clearPendingElements();
  store.clearInputImages();
  store.setSelectedNode(null);
  store.setCanvasDiagramId(null);
  store.setCanvasDiagramVersionId(null);
  store.setIsStreaming(false);
  store.setStreamStartTime(null);
  store.setStreamingCode('');
  store.setCanvasEngine(engine);
  store.setCanvasTask(task);
  store.setCurrentEngine(engine);
  store.setCurrentTask(task);
  store.setDesignConcept(`来自 AI 学习路径节点《${payload.nodeTitle}》— ${label}`);
  store.setCanvasCode(code);
  store.setCanvasPhase('done');
  store.setMobileActivePanel('canvas');
  store.requestCanvasRenderRetry();
  store.addMessage({
    id: `a_learn_import_${Date.now()}`,
    role: 'assistant',
    content: `已从 AI 学习路径节点《${payload.nodeTitle}》导入「${label}」。你可以直接在右侧继续追问修改，或切换图表类型与导出高清文件。`,
    taskType: task,
    engineType: engine,
    designConcept: `来自 AI 学习路径节点《${payload.nodeTitle}》— ${label}`,
    code,
    timestamp: Date.now(),
  });

  navigate('/diagram');
}

export interface OpenInfographicInDiagramPayload {
  code: string;
  title: string;
  sourceLabel: string;
  summaryNote?: string;
}

/**
 * 将 AI 开源日报或团队项目分享编译后的 AntV Infographic DSL 移交至 `/diagram` 画布进行编辑与高清导出。
 */
export function openInfographicInDiagram(
  navigate: NavigateFunction,
  payload: OpenInfographicInDiagramPayload,
): void {
  const code = (payload.code || '').trim();
  if (!code) return;

  const title = payload.title.trim() || '信息图';
  const sourceLabel = payload.sourceLabel.trim() || '学习中心开源雷达';
  const concept = `来自${sourceLabel}《${title}》`;

  const store = useChatStore.getState();
  store.clearMessages();
  store.clearPendingElements();
  store.clearInputImages();
  store.setSelectedNode(null);
  store.setCanvasDiagramId(null);
  store.setCanvasDiagramVersionId(null);
  store.setIsStreaming(false);
  store.setStreamStartTime(null);
  store.setStreamingCode('');
  store.setCanvasEngine('infographic');
  store.setCanvasTask('infographic');
  store.setCurrentEngine('infographic');
  store.setCurrentTask('infographic');
  store.setDesignConcept(concept);
  store.setCanvasCode(code);
  store.setCanvasPhase('done');
  store.setMobileActivePanel('canvas');
  store.requestCanvasRenderRetry();
  store.addMessage({
    id: `a_radar_infographic_${Date.now()}`,
    role: 'assistant',
    content: [
      `已从${sourceLabel}导入信息图「${title}」。`,
      payload.summaryNote?.trim() ? payload.summaryNote.trim() : '',
      '你可以直接在右侧画布缩放预览、继续对话修改文案或模板样式，并导出高清 PNG / 矢量 SVG。',
    ]
      .filter(Boolean)
      .join(' '),
    taskType: 'infographic',
    engineType: 'infographic',
    designConcept: concept,
    code,
    timestamp: Date.now(),
  });

  navigate('/diagram');
}
