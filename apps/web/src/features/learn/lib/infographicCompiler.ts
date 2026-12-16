import type { DailyIssueDetail, DailyIssueItem, DailyIssueUseCase, ProjectShareItem } from './radarTypes.ts';
import { isSafeHttpUrl } from './radarTypes.ts';

export type InfographicPresetId =
  | 'list-grid-badge-card'
  | 'list-column-vertical-icon-arrow'
  | 'sequence-roadmap-vertical-simple';

export interface InfographicTemplatePreset {
  id: InfographicPresetId;
  title: string;
  description: string;
  dataField: 'lists' | 'sequences';
}

export const INFOGRAPHIC_TEMPLATE_PRESETS: readonly InfographicTemplatePreset[] = [
  {
    id: 'list-grid-badge-card',
    title: '卡片网格精选',
    description: '适合 1 推荐 + 2 备选或 Top 6 横向网格展示',
    dataField: 'lists',
  },
  {
    id: 'list-column-vertical-icon-arrow',
    title: '纵向深度解读清单',
    description: '适合竖版顺序逐条梳理项目价值与亮点',
    dataField: 'lists',
  },
  {
    id: 'sequence-roadmap-vertical-simple',
    title: '开源趋势路线图',
    description: '适合按阶段路线串联项目演化与技术脉络',
    dataField: 'sequences',
  },
] as const;

function getTemplateDataField(templateId: InfographicPresetId): 'lists' | 'sequences' {
  if (templateId.startsWith('sequence-')) return 'sequences';
  return 'lists';
}

/**
 * 清洗并截断进入 AntV Infographic DSL 的文本，避免换行、制表符、前导 `- `/注释符号破坏缩进解析。
 */
export function sanitizeDslText(text: string, maxLen: number): string {
  let cleaned = String(text ?? '')
    .replace(/```+/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 清除前导可能误触发列表、注释或内联 KV 分隔符的字符
  cleaned = cleaned.replace(/^(?:[-*#:=\s]|\/\/)+/, '').trim();
  // 避免行尾或词间 "//" 被注释剥离器误判
  cleaned = cleaned.replace(/\/\//g, ' / ');

  if (!cleaned) return '';

  const chars = Array.from(cleaned);
  if (maxLen <= 0) return '';
  if (chars.length <= maxLen) return cleaned;
  if (maxLen === 1) return '…';
  return `${chars.slice(0, maxLen - 1).join('').trimEnd()}…`;
}

function mapCategoryToLucideIcon(category: string): string {
  const normalized = (category || '').toLowerCase();
  if (/agent|智能体|multi-agent|workflow|编排|copilot|assistant/.test(normalized)) {
    return 'lucide/bot';
  }
  if (/rag|vector|data|db|database|memory|知识|检索|存储|图谱/.test(normalized)) {
    return 'lucide/database';
  }
  if (/ui|frontend|design|multimodal|vision|audio|video|生成|创意|多模态/.test(normalized)) {
    return 'lucide/sparkles';
  }
  if (/cli|tool|sdk|dev|code|infra|framework|开发|工具|框架|工程/.test(normalized)) {
    return 'lucide/wrench';
  }
  if (/llm|model|train|infer|eval|runtime|算力|推理|模型|评测/.test(normalized)) {
    return 'lucide/cpu';
  }
  return 'lucide/rocket';
}

function formatStarsCompact(stars: number): string {
  const safe = Number.isFinite(stars) ? Math.max(0, stars) : 0;
  if (safe >= 1000) {
    const k = safe / 1000;
    return k >= 100 ? `${Math.round(k)}k` : `${k.toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(Math.round(safe));
}

function formatItemGainShort(item: DailyIssueItem): string {
  const label = (item.gain_metric_label ?? '').trim();
  if (label) return label;
  if (item.gain_verified && typeof item.daily_stars_gain === 'number') {
    return `日榜 +${item.daily_stars_gain}`;
  }
  return '日增未核实';
}

function selectDailyItems(issue: DailyIssueDetail, scope: 'top3' | 'top6'): DailyIssueItem[] {
  const limit = scope === 'top6' ? 6 : 3;
  const ordered: DailyIssueItem[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: DailyIssueItem | null | undefined) => {
    if (!item || seen.has(item.repo_key)) return;
    seen.add(item.repo_key);
    ordered.push(item);
  };

  pushUnique(issue.featured_item);
  for (const runner of issue.runner_up_items ?? []) {
    pushUnique(runner);
  }
  for (const item of issue.items ?? []) {
    pushUnique(item);
  }

  return ordered.slice(0, limit);
}

interface CompiledDslItem {
  label: string;
  desc: string;
  icon: string;
}

function buildInfographicDsl(
  templateId: InfographicPresetId,
  title: string,
  desc: string,
  items: CompiledDslItem[],
): string {
  const dataField = getTemplateDataField(templateId);
  const safeTitle = sanitizeDslText(title, 36) || 'SmartDiagram 开源精选';
  const safeDesc = sanitizeDslText(desc, 80) || 'AI 开源雷达精选';
  const safeItems =
    items.length > 0
      ? items
      : [{ label: '暂无数据', desc: '当前暂无可展示的项目条目', icon: 'lucide/rocket' }];

  const lines: string[] = [
    `infographic ${templateId}`,
    'data',
    `  title ${safeTitle}`,
    `  desc ${safeDesc}`,
    `  ${dataField}`,
  ];

  for (const item of safeItems) {
    lines.push(`    - label ${sanitizeDslText(item.label, 28) || '未命名项目'}`);
    lines.push(`      desc ${sanitizeDslText(item.desc, 72) || '暂无简介'}`);
    lines.push(`      icon ${item.icon}`);
  }

  lines.push('theme light');
  lines.push('  palette antv');

  return lines.join('\n');
}

/**
 * 将 AI 开源日报详情编译为可直接在 `/diagram` InfographicCanvas 渲染的 AntV Infographic DSL。
 */
export function compileDailyIssueToInfographicDsl(
  issue: DailyIssueDetail,
  templateId: InfographicPresetId,
  scope: 'top3' | 'top6' = 'top3',
): string {
  const selected = selectDailyItems(issue, scope);
  const compiledItems: CompiledDslItem[] = selected.map((item, idx) => {
    const rankNum = item.rank > 0 ? item.rank : idx + 1;
    const starText = formatStarsCompact(item.total_stars);
    const gainText = formatItemGainShort(item);
    const label = `#${rankNum} ${item.name}`;
    const desc = `⭐ ${starText} · ${gainText} · ${item.one_liner || item.solves}`;
    return {
      label,
      desc,
      icon: mapCategoryToLucideIcon(item.category),
    };
  });

  const title = issue.title?.trim() || `AI 开源日报 · ${issue.issue_date || '精选'}`;
  const desc =
    issue.subtitle?.trim() ||
    issue.summary?.trim() ||
    `期号 ${issue.issue_date} · ${scope === 'top6' ? 'Top 6 精选榜' : '1 推荐 + 2 备选'}`;

  return buildInfographicDsl(templateId, title, desc, compiledItems);
}

function safeHostDisplay(projectUrl: string, repoFullName: string): string {
  if (repoFullName?.trim()) return repoFullName.trim();
  if (isSafeHttpUrl(projectUrl)) {
    try {
      const parsed = new URL(projectUrl.trim());
      return `${parsed.hostname}${parsed.pathname.replace(/\/+$/, '')}`;
    } catch {
      return '开源项目';
    }
  }
  return '开源项目';
}

/**
 * 将单条或多条团队项目分享编译为 AntV Infographic DSL。
 * 单条分享自动展开为 3 个核心视角卡片：项目概览 / 核心解决场景 / 推荐理由与地址。
 */
export function compileProjectShareToInfographicDsl(
  shares: ProjectShareItem[],
  templateId: InfographicPresetId,
  title?: string,
): string {
  const validShares = Array.isArray(shares) ? shares.filter(Boolean) : [];

  if (validShares.length === 1) {
    const share = validShares[0]!;
    const tagsText = Array.isArray(share.tags) && share.tags.length > 0 ? share.tags.slice(0, 3).join(' / ') : share.category;
    const hostDisplay = safeHostDisplay(share.project_url, share.repo_full_name);

    const items: CompiledDslItem[] = [
      {
        label: '1. 项目概览',
        desc: `${share.title} · ${share.one_liner}`,
        icon: mapCategoryToLucideIcon(share.category),
      },
      {
        label: '2. 核心解决场景',
        desc: `${share.category || '实战工具'} · ${tagsText || '工程实践'} · ${hostDisplay}`,
        icon: 'lucide/wrench',
      },
      {
        label: '3. 推荐理由与地址',
        desc: `${share.why_recommend || share.one_liner} · 推荐人 ${share.author_name || '团队成员'}`,
        icon: 'lucide/rocket',
      },
    ];

    return buildInfographicDsl(
      templateId,
      title?.trim() || share.title || '团队项目分享',
      share.one_liner || `由 ${share.author_name || '团队成员'} 分享推荐`,
      items,
    );
  }

  const items: CompiledDslItem[] = validShares.slice(0, 8).map((share, idx) => ({
    label: `${idx + 1}. ${share.title}`,
    desc: `${share.category || '精选'} · ${share.one_liner} · 推荐人 ${share.author_name || '团队成员'}`,
    icon: mapCategoryToLucideIcon(share.category),
  }));

  return buildInfographicDsl(
    templateId,
    title?.trim() || '团队项目分享精选',
    `共收录 ${validShares.length} 项团队推荐开源项目与工具实践`,
    items,
  );
}

function formatUseCaseDesc(useCase: DailyIssueUseCase): string {
  const title = (useCase.title ?? '').trim();
  const scenario = (useCase.scenario ?? '').trim();
  const workflow = (useCase.workflow ?? '').trim();
  const outcome = (useCase.outcome ?? '').trim();
  const detail = [scenario, workflow, outcome].filter(Boolean).join(' · ');
  if (title && detail) {
    return `${title}：${detail}`;
  }
  return title || detail || '结合项目核心能力快速落地业务场景';
}

/**
 * 将单条 AI 开源日报项目及其实战案例拆解编译为 4~5 节点的 AntV Infographic DSL。
 */
export function compileRadarItemCaseToInfographicDsl(
  item: DailyIssueItem,
  templateId: InfographicPresetId,
): string {
  const whatItIs = (item.what_it_is ?? '').trim() || (item.one_liner ?? '').trim() || item.name;
  const solves = (item.solves ?? '').trim() || (item.one_liner ?? '').trim() || '降低工程研发与集成复杂度';
  const tryScenario =
    (item.try_scenario ?? '').trim() ||
    (Array.isArray(item.highlights) ? item.highlights[0]?.trim() : '') ||
    '从官方示例仓库起步完成端到端跑通验证';

  const useCases = Array.isArray(item.use_cases) ? item.use_cases.filter(Boolean).slice(0, 2) : [];

  const nodes: CompiledDslItem[] = [
    {
      label: '1. 它是什么',
      desc: whatItIs,
      icon: mapCategoryToLucideIcon(item.category),
    },
    {
      label: '2. 解决痛点',
      desc: solves,
      icon: 'lucide/wrench',
    },
  ];

  if (useCases.length > 0) {
    useCases.forEach((useCase, idx) => {
      nodes.push({
        label: `${idx + 3}. 实战案例 ${idx + 1}`,
        desc: formatUseCaseDesc(useCase),
        icon: 'lucide/sparkles',
      });
    });
  } else {
    const fallbackCase =
      (Array.isArray(item.highlights) && item.highlights.length > 0
        ? item.highlights.slice(0, 2).join(' · ')
        : '') || whatItIs;
    nodes.push({
      label: '3. 实战案例 1',
      desc: fallbackCase,
      icon: 'lucide/sparkles',
    });
  }

  nodes.push({
    label: `${nodes.length + 1}. 立即试玩`,
    desc: tryScenario,
    icon: 'lucide/rocket',
  });

  const starText = formatStarsCompact(item.total_stars);
  const title = `${item.name?.trim() || '开源项目'} · 实战案例拆解`;
  const desc = `⭐ ${starText} · ${item.category || 'AI 开源'} · ${item.one_liner || whatItIs}`;

  return buildInfographicDsl(templateId, title, desc, nodes);
}
