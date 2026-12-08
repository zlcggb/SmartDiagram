import {
  Children,
  isValidElement,
  useId,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  ChevronDown,
  Code2,
  ExternalLink,
  Flag,
  Flame,
  Lightbulb,
  Square,
} from 'lucide-react';
import { type Components } from 'react-markdown';
import { getCurriculumIllustration } from '../lib/curriculumIllustrations';
import { formatCodeLanguageLabel, normalizeLearnMarkdown } from '../lib/markdown';
import type {
  LearningNodeDetail,
  LearningNodeSummary,
  NodeDifficulty,
  ResourceType,
} from '../lib/types';
import { CodeBlock } from './CodeBlock';
import { InteractiveVisualizerCard } from './InteractiveVisualizerCard';
import { KineticMarkdownDeck } from './KineticMarkdownDeck';
import { KineticStoryTheater } from './KineticStoryTheater';
import { MermaidDiagramCard } from './MermaidDiagramCard';
import { PlainGlossarySection, StoryIllustrationCard } from './StoryIllustrationCard';
import {
  ActionPlaybookSection,
  CaseStudyList,
  PitfallCompareSection,
  RealScenarioCasesSection,
  WhenToUseSection,
} from './VisualGuideCards';

export interface NodeNextStepOption {
  node: LearningNodeSummary;
  branchLabel?: string | null;
}

export interface NodeContentTabProps {
  node: LearningNodeDetail;
  pathTitle?: string;
  prevNode?: LearningNodeSummary | null;
  nextNodes?: NodeNextStepOption[];
  otherBranches?: Array<{ node: LearningNodeSummary; branchLabel: string }>;
  onSelectNode?: (nodeId: string) => void;
}

const DIFFICULTY_LABELS: Record<NodeDifficulty, string> = {
  beginner: '入门',
  intermediate: '进阶',
  advanced: '高阶',
};

function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafeMarkdownImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/learn/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\');
  }
  if (/^https:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
  return false;
}

const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  docs: '文档',
  repo: '仓库',
  course: '视频',
  guide: '指南',
};

function extractReactText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractReactText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractReactText(node.props.children);
  }
  return '';
}

function NodeContentBody({
  node,
  prevNode = null,
  nextNodes = [],
  otherBranches = [],
  onSelectNode,
}: {
  node: LearningNodeDetail;
  prevNode?: LearningNodeSummary | null;
  nextNodes?: NodeNextStepOption[];
  otherBranches?: Array<{ node: LearningNodeSummary; branchLabel: string }>;
  onSelectNode?: (nodeId: string) => void;
}) {
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [codeDrawerOpen, setCodeDrawerOpen] = useState(false);
  const codePanelId = useId();

  const normalizedMarkdown = useMemo(
    () => normalizeLearnMarkdown(node.content_markdown || ''),
    [node.content_markdown],
  );

  const markdownComponents = useMemo<Components>(
    () => ({
      pre: ({ children }) => {
        const codeChild = Children.toArray(children).find(
          (child): child is ReactElement<{ className?: string; children?: ReactNode }> =>
            isValidElement(child),
        );
        if (codeChild) {
          const className = codeChild.props?.className ?? '';
          const langMatch = className.match(/language-([a-zA-Z0-9_+-]+)/);
          const rawCode = extractReactText(codeChild.props?.children).replace(/\n$/, '');
          return (
            <CodeBlock
              code={rawCode}
              language={langMatch ? langMatch[1] : 'text'}
              variant="embedded"
            />
          );
        }
        return <pre>{children}</pre>;
      },
      a: ({ href, children }) => {
        if (href && isSafeHttpUrl(href)) {
          return (
            <a href={href.trim()} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          );
        }
        return <span className="text-slate-600">{children}</span>;
      },
      img: ({ src, alt }) => {
        const safeSrc = typeof src === 'string' && isSafeMarkdownImageSrc(src) ? src.trim() : '';
        if (!safeSrc) return null;
        return (
          <span className="my-4 block">
            <img
              src={safeSrc}
              alt={alt || '讲义图解'}
              className="mx-auto max-h-96 w-auto rounded-xl border border-slate-200/80 bg-white object-contain shadow-xs"
            />
            {alt && (
              <span className="mt-1.5 block text-center text-[12px] text-slate-500">{alt}</span>
            )}
          </span>
        );
      },
    }),
    [],
  );

  const checklist = node.hands_on_task?.checklist ?? [];
  const completedChecklistCount = checklist.filter((_, idx) => Boolean(checkedItems[idx])).length;
  const visualGuide = node.visual_guide ?? null;
  const illustration = visualGuide?.illustration ?? getCurriculumIllustration(node.id);
  const hasMarkdown = normalizedMarkdown.trim().length > 0;
  const codeExamples = useMemo(
    () => (Array.isArray(node.code_examples) ? node.code_examples : []),
    [node.code_examples],
  );
  const resources = Array.isArray(node.resources) ? node.resources : [];

  const uniqueLanguages = useMemo(
    () =>
      Array.from(
        new Set(codeExamples.map((example) => formatCodeLanguageLabel(example.language))),
      ),
    [codeExamples],
  );

  const leadHeadline = visualGuide?.analogy?.headline?.trim() || '';
  const painPoint = visualGuide?.analogy?.pain_point?.trim() || '';
  const metaphor = visualGuide?.analogy?.metaphor?.trim() || '';
  const summaryFallback =
    !metaphor && node.summary?.trim() && node.summary.trim() !== leadHeadline
      ? node.summary.trim()
      : '';

  const glossaryItems = Array.isArray(visualGuide?.glossary) ? visualGuide.glossary : [];
  const realCases = Array.isArray(visualGuide?.real_cases) ? visualGuide.real_cases : [];
  const pitfallCompares = Array.isArray(visualGuide?.pitfall_compare)
    ? visualGuide.pitfall_compare
    : [];
  const caseStudies = Array.isArray(visualGuide?.case_studies) ? visualGuide.case_studies : [];

  return (
    <article className="learn-panel-scroll @container min-h-0 flex-1 space-y-8 px-6 py-5">
      {/* 第 1 步：导读故事卡（痛点共鸣 + 一句话大白话比喻，先立感觉再看图） */}
      <header className="space-y-3.5">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-slate-500 tabular-nums">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
            {node.stage}
          </span>
          <span>·</span>
          <span>{DIFFICULTY_LABELS[node.difficulty] ?? node.difficulty}</span>
          <span>·</span>
          <span>约 {node.estimated_minutes} 分钟</span>
        </div>

        {(leadHeadline || painPoint || metaphor || summaryFallback) && (
          <div className="overflow-hidden rounded-2xl border border-[#0071e3]/20 bg-gradient-to-b from-[#f4f9ff] to-white p-4 shadow-[0_2px_10px_rgba(0,113,227,0.05)]">
            {leadHeadline && (
              <p className="text-[16px] font-bold leading-snug tracking-tight text-slate-900">
                {leadHeadline}
              </p>
            )}

            <div className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed">
              {painPoint && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/65 px-3 py-2 text-slate-700">
                  <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <span className="font-semibold text-amber-900">你可能遇过这种抓狂时刻：</span>
                    <span>{painPoint}</span>
                  </div>
                </div>
              )}

              {(metaphor || summaryFallback) && (
                <div className="flex items-start gap-2 rounded-xl border border-slate-200/75 bg-white px-3 py-2 text-slate-700">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#0071e3]" />
                  <div>
                    <span className="font-semibold text-slate-900">打个生活比方：</span>
                    <span>{metaphor || summaryFallback}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {illustration?.src ? (
        <StoryIllustrationCard key={node.id} illustration={illustration} />
      ) : visualGuide ? (
        <KineticStoryTheater key={node.id} nodeTitle={node.title} guide={visualGuide} />
      ) : null}

      {visualGuide ? (
        <>
          {glossaryItems.length > 0 && (
            <div className="border-t border-slate-100 pt-6">
              <PlainGlossarySection items={glossaryItems} />
            </div>
          )}

          {/* 第 3 步：可动手点按的原理可视化实验台 + 电流动态流程图 */}
          {visualGuide.interactive_demo && (
            <div className="border-t border-slate-100 pt-6">
              <InteractiveVisualizerCard key={node.id} demo={visualGuide.interactive_demo} />
            </div>
          )}

          {visualGuide.diagram && (
            <div className={visualGuide.interactive_demo ? '' : 'border-t border-slate-100 pt-6'}>
              <MermaidDiagramCard diagram={visualGuide.diagram} />
            </div>
          )}

          {/* 第 4 步：分步动态荧光笔微课幻灯卡 */}
          {hasMarkdown && (
            <div className="border-t border-slate-100 pt-6">
              <KineticMarkdownDeck markdown={normalizedMarkdown} components={markdownComponents} />
            </div>
          )}

          {/* 第 5 步：身边真实案例 + ❌/✅ 正反对比 + 适用边界 + 成熟项目参考 */}
          {realCases.length > 0 && (
            <div className="border-t border-slate-100 pt-6">
              <RealScenarioCasesSection nodeId={node.id} cases={realCases} />
            </div>
          )}

          {pitfallCompares.length > 0 && (
            <div className="border-t border-slate-100 pt-6">
              <PitfallCompareSection nodeId={node.id} compares={pitfallCompares} />
            </div>
          )}

          {visualGuide.when_to_use && (
            <div className="border-t border-slate-100 pt-6">
              <WhenToUseSection decision={visualGuide.when_to_use} />
            </div>
          )}

          {caseStudies.length > 0 && (
            <div className="border-t border-slate-100 pt-6">
              <CaseStudyList nodeId={node.id} cases={caseStudies} />
            </div>
          )}

          {/* 第 6 步：手把手照着做 + 动手验收清单 + 可折叠参考代码 */}
          {visualGuide.ai_playbook && (
            <div className="border-t border-slate-100 pt-6">
              <ActionPlaybookSection playbook={visualGuide.ai_playbook} />
            </div>
          )}

          {node.hands_on_task && (
            <section aria-label="动手自检" className="space-y-3 border-t border-slate-100 pt-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[15px] font-semibold text-slate-900">
                  动手验收：{node.hands_on_task.title}
                </h3>
                {checklist.length > 0 && (
                  <span className="shrink-0 text-[12px] font-semibold text-[#0071e3] tabular-nums">
                    {completedChecklistCount} / {checklist.length}
                  </span>
                )}
              </div>

              <div className="space-y-1 text-[13px] leading-relaxed text-slate-600">
                {node.hands_on_task.goal && (
                  <p>
                    <span className="font-medium text-slate-800">目标：</span>
                    <span>{node.hands_on_task.goal}</span>
                  </p>
                )}
                {node.hands_on_task.deliverable && (
                  <p>
                    <span className="font-medium text-slate-800">产出：</span>
                    <span>{node.hands_on_task.deliverable}</span>
                  </p>
                )}
              </div>

              {checklist.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {checklist.map((item, idx) => {
                    const checked = Boolean(checkedItems[idx]);
                    return (
                      <li key={`${node.id}-chk-${idx}`}>
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                          }
                          className={`flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13.5px] transition ${
                            checked
                              ? 'bg-emerald-50/60 text-emerald-800'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                          )}
                          <span className={checked ? 'line-through decoration-emerald-400/70' : ''}>
                            {item}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {codeExamples.length > 0 && (
            <section aria-label="参考代码" className="overflow-hidden rounded-lg border border-slate-200/80">
              <button
                type="button"
                aria-expanded={codeDrawerOpen}
                aria-controls={codePanelId}
                onClick={() => setCodeDrawerOpen((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 bg-slate-50/75 px-3.5 py-2.5 text-left transition hover:bg-slate-100/80"
              >
                <div className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-slate-700">
                  <Code2 className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="truncate">
                    查看参考代码（{codeExamples.length} 份 · {uniqueLanguages.join(' / ')}）
                  </span>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-slate-500">
                  <span>{codeDrawerOpen ? '收起' : '展开'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      codeDrawerOpen ? 'rotate-180' : 'rotate-0'
                    }`}
                  />
                </span>
              </button>

              <div
                id={codePanelId}
                className="learn-collapsible"
                data-open={codeDrawerOpen ? 'true' : 'false'}
                inert={!codeDrawerOpen}
              >
                <div>
                  <div className="space-y-3.5 border-t border-slate-200/80 bg-white p-4">
                    {codeExamples.map((example, idx) => (
                      <CodeBlock
                        key={`${node.id}-code-${idx}`}
                        title={example.title}
                        language={example.language}
                        code={example.code}
                        explanation={example.explanation}
                        variant="card"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}
        </>
      ) : (
        <>
          {/* 无 visual_guide 时的流畅动态微课降级路径 */}
          {hasMarkdown && (
            <KineticMarkdownDeck markdown={normalizedMarkdown} components={markdownComponents} />
          )}

          {codeExamples.length > 0 && (
            <section aria-label="工程代码示例" className="space-y-3 border-t border-slate-100 pt-6">
              <h2 className="text-[16px] font-semibold text-slate-900">
                参考代码（{codeExamples.length}）
              </h2>
              <div className="space-y-3.5">
                {codeExamples.map((example, idx) => (
                  <CodeBlock
                    key={`${node.id}-code-${idx}`}
                    title={example.title}
                    language={example.language}
                    code={example.code}
                    explanation={example.explanation}
                    variant="card"
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* 延伸阅读（极简无框分割列表） */}
      {resources.length > 0 && (
        <section aria-label="延伸阅读" className="space-y-2 border-t border-slate-100 pt-6 pb-2">
          <h2 className="text-[14px] font-semibold text-slate-800">延伸阅读</h2>

          <ul className="divide-y divide-slate-100">
            {resources.map((res, idx) => {
              const typeLabel = RESOURCE_TYPE_LABELS[res.type] ?? '参考';
              const safeUrl = isSafeHttpUrl(res.url);

              return (
                <li key={`${node.id}-res-${idx}`} className="py-2.5 first:pt-1 last:pb-1">
                  {safeUrl ? (
                    <a
                      href={res.url.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-baseline justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="shrink-0 text-[11px] font-medium text-slate-400">
                            [{typeLabel}]
                          </span>
                          <span className="truncate text-[13.5px] font-medium text-slate-800 transition group-hover:text-[#0071e3]">
                            {res.title}
                          </span>
                        </div>
                        {res.note && (
                          <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
                            {res.note}
                          </p>
                        )}
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:text-[#0071e3]" />
                    </a>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2 text-[13.5px] text-slate-600">
                        <span className="text-[11px] text-slate-400">[{typeLabel}]</span>
                        <span>{res.title}</span>
                      </div>
                      {res.note && <p className="mt-0.5 text-[12.5px] text-slate-500">{res.note}</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 路线推进导航：顺着电路走下一步或挑选分支 */}
      {onSelectNode && (prevNode || nextNodes.length > 0 || node.branch_outcome) && (
        <nav
          aria-label="路线推进导航"
          className="space-y-3 border-t border-slate-100 pt-6 pb-2"
        >
          {nextNodes.length > 1 ? (
            <div className="space-y-3">
              <div className="text-[13px] font-semibold text-slate-800">
                接下来选择一条专精路线
              </div>
              <div className="grid grid-cols-1 gap-2.5 @[420px]:grid-cols-2">
                {nextNodes.map(({ node: targetNode, branchLabel }) => (
                  <button
                    key={targetNode.id}
                    type="button"
                    onClick={() => onSelectNode(targetNode.id)}
                    className="group flex cursor-pointer flex-col justify-between rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 text-left transition hover:border-[#0071e3] hover:bg-[#f4f9ff]/60"
                  >
                    {branchLabel && (
                      <span className="text-[11px] font-semibold text-[#0071e3]">
                        {branchLabel}
                      </span>
                    )}
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-slate-900 group-hover:text-[#0071e3]">
                        {targetNode.title}
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0071e3]" />
                    </div>
                  </button>
                ))}
              </div>
              {prevNode && (
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectNode(prevNode.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-slate-500 transition hover:text-slate-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>上一节：{prevNode.title}</span>
                  </button>
                </div>
              )}
            </div>
          ) : nextNodes.length === 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {prevNode ? (
                <button
                  type="button"
                  onClick={() => onSelectNode(prevNode.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>上一节：{prevNode.title}</span>
                </button>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={() => onSelectNode(nextNodes[0].node.id)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0071e3] px-4 py-2 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0062c4]"
              >
                <span>下一节：{nextNodes[0].node.title}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {node.branch_outcome && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-[13px] font-medium text-emerald-800">
                  <Flag className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>已抵达本路线终点 · {node.branch_outcome}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                {prevNode ? (
                  <button
                    type="button"
                    onClick={() => onSelectNode(prevNode.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>上一节：{prevNode.title}</span>
                  </button>
                ) : (
                  <span />
                )}

                {otherBranches.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectNode(otherBranches[0].node.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-800 transition hover:border-[#0071e3] hover:text-[#0071e3]"
                  >
                    <span>
                      去学{otherBranches[0].branchLabel}：{otherBranches[0].node.title}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </nav>
      )}
    </article>
  );
}

export function NodeContentTab({
  node,
  prevNode,
  nextNodes,
  otherBranches,
  onSelectNode,
}: NodeContentTabProps) {
  return (
    <NodeContentBody
      key={node.id}
      node={node}
      prevNode={prevNode}
      nextNodes={nextNodes}
      otherBranches={otherBranches}
      onSelectNode={onSelectNode}
    />
  );
}
