import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Columns2,
  Cpu,
  LayoutGrid,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { PipelineSandboxScenario, VisualInteractiveDemo } from '../lib/types';
import { ThreeLiveStudioSim } from './ThreeLiveStudioSim';

export interface InteractiveVisualizerCardProps {
  demo: VisualInteractiveDemo;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 模拟器 1：AI 工具派单沙盒（对应 work-01-tool-map）
 * ═══════════════════════════════════════════════════════════════════════════ */

interface DispatchScenario {
  id: string;
  label: string;
  taskTitle: string;
  bad: {
    tool: string;
    flow: string[];
    waitScore: number;
    waitLabel: string;
    costScore: number;
    costLabel: string;
    riskScore: number;
    riskLabel: string;
    sceneText: string;
  };
  good: {
    tool: string;
    flow: string[];
    waitScore: number;
    waitLabel: string;
    costScore: number;
    costLabel: string;
    riskScore: number;
    riskLabel: string;
    sceneText: string;
  };
}

const DISPATCH_SCENARIOS: DispatchScenario[] = [
  {
    id: 'page-preview',
    label: '做新页面并看效果',
    taskTitle: '要新建一个用户管理弹窗，还要在真浏览器里点开测试布局',
    bad: {
      tool: '全靠网页聊天框手工复制粘贴',
      flow: ['网页聊天框写一段', '手动复制进本地文件', '打开浏览器发现报错', '截图回去继续贴代码'],
      waitScore: 78,
      waitLabel: '慢 · 来回复制 15 轮',
      costScore: 82,
      costLabel: '高 · 每次都要重贴上下文',
      riskScore: 85,
      riskLabel: '高 · 经常粘漏括号或改坏旧文件',
      sceneText:
        '你当起了“人工搬运工”，浏览器里按钮歪了得自己写 200 字描述给网页 AI，来回折腾一小时代码还没对齐。',
    },
    good: {
      tool: 'Antigravity（总控台 + 内置浏览器验收）',
      flow: ['先出设计方案与改动清单', '子代理精准改文件', '自动打开内置浏览器截屏查错'],
      waitScore: 22,
      waitLabel: '快 · 一次联调到位',
      costScore: 28,
      costLabel: '省 · 按需读取关联文件',
      riskScore: 15,
      riskLabel: '低 · 改完直接真浏览器验过',
      sceneText:
        '就像把总设计师和验收员请到同一个办公室：先核对草图再动工，画完当场在浏览器点一遍确认没问题再交差。',
    },
  },
  {
    id: 'parallel-bugs',
    label: '同时修 4 个模块 Bug',
    taskTitle: '登录页、导出接口、账单表、后台日志 4 个互不相干的模块同时报 Bug',
    bad: {
      tool: '同一个文件夹里开 3 个终端抢着改',
      flow: ['3 个 AI 同时读同一份代码', 'A 刚写完被 B 顺手覆盖', 'Git 冲突红成一片', '全部推倒重来'],
      waitScore: 90,
      waitLabel: '极慢 · 越修越乱甚至返工',
      costScore: 92,
      costLabel: '爆表 · 重复解冲突烧干额度',
      riskScore: 95,
      riskLabel: '极高 · 代码互相覆盖丢失',
      sceneText:
        '3 个装修工挤进同一间 10 平米屋子同时刷墙铺砖，刚贴好的瓷砖被另一个人踩碎，最后谁也交不了工。',
    },
    good: {
      tool: 'Orca 指挥台 + Claude Code / Codex 并行分身',
      flow: ['按目录拆成 4 张独立派工单', '各开 1 个透明隔间（Worktree）', '各自跑通测试后汇总审核合并'],
      waitScore: 26,
      waitLabel: '极快 · 4 路同步推进耗时缩为 1/4',
      costScore: 42,
      costLabel: '可控 · 只跑各自目录不互相踩踏',
      riskScore: 18,
      riskLabel: '低 · 每路带独立测试与 Diff',
      sceneText:
        'Orca 给 4 位工兵每人配一间互不干扰的透明工作房，写完各自自检通过再合到主分支，又快又稳。',
    },
  },
  {
    id: 'saas-notify',
    label: '问卷自动同步飞书群',
    taskTitle: '客户提交预约表单后，自动写入表格并在飞书群里 @ 对应销售同事',
    bad: {
      tool: '反过来拿 n8n 硬写复杂核心代码 / 或专门手写整套后端工程',
      flow: ['用低代码画布硬塞 50 个连线节点', '或为了发一条通知起整套微服务', '出 Bug 看不见堆栈也测不了'],
      waitScore: 74,
      waitLabel: '别扭 · 排查连线节点极耗时',
      costScore: 65,
      costLabel: '偏高 · 维护成本远超需求本身',
      riskScore: 72,
      riskLabel: '偏高 · 没法做版本回滚和单测',
      sceneText:
        '明明只需要请跑腿小哥送一封信，结果要么非要建一座高速公路（杀鸡用牛刀），要么用积木强行拼发动机（一碰就散）。',
    },
    good: {
      tool: 'n8n / Dify 轻胶水连接器（3 个节点搞定）',
      flow: ['Webhook 接收问卷表单', '写入多维表格归档', '飞书群机器人自动发提醒'],
      waitScore: 14,
      waitLabel: '10 分钟搭完直接上线',
      costScore: 12,
      costLabel: '极省 · 几乎零维护与零研发成本',
      riskScore: 10,
      riskLabel: '极低 · 仅做传递，不碰核心业务库',
      sceneText:
        '让行政跑腿的归跑腿：3 个标准连接器 10 分钟串好，核心软件代码安安静静留在 Git 仓库里，各自清清爽爽。',
    },
  },
];

function MeterBar({
  label,
  percent,
  valueText,
  tone,
}: {
  label: string;
  percent: number;
  valueText: string;
  tone: 'bad' | 'good';
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <span className="font-medium text-slate-600">{label}</span>
        <span className={tone === 'good' ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
          {valueText}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            tone === 'good' ? 'bg-emerald-500' : 'bg-rose-500'
          }`}
          style={{ width: `${Math.min(100, Math.max(8, percent))}%` }}
        />
      </div>
    </div>
  );
}

function ToolDispatchSim() {
  const [scenarioId, setScenarioId] = useState<string>(DISPATCH_SCENARIOS[0].id);
  const [mode, setMode] = useState<'bad' | 'good'>('good');

  const currentScenario =
    DISPATCH_SCENARIOS.find((item) => item.id === scenarioId) ?? DISPATCH_SCENARIOS[0];
  const active = mode === 'good' ? currentScenario.good : currentScenario.bad;

  return (
    <div className="space-y-4">
      {/* 1. 选择日常剧本 */}
      <div className="space-y-1.5">
        <div className="text-[12px] font-medium text-slate-500">第 1 步：点选一个团队真实任务</div>
        <div className="flex flex-wrap gap-2">
          {DISPATCH_SCENARIOS.map((item) => {
            const selected = item.id === currentScenario.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScenarioId(item.id)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-[12.5px] font-medium transition ${
                  selected
                    ? 'border-[#0071e3] bg-[#0071e3]/10 text-[#0071e3]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. 切换糊涂派单 vs 聪明派单 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
        <p className="text-[12.5px] text-slate-700">
          <span className="font-semibold text-slate-900">任务：</span>
          {currentScenario.taskTitle}
        </p>

        <div className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setMode('bad')}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
              mode === 'bad'
                ? 'bg-rose-50 text-rose-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            ❌ 糊涂干法
          </button>
          <button
            type="button"
            onClick={() => setMode('good')}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
              mode === 'good'
                ? 'bg-emerald-50 text-emerald-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            ✅ 聪明派单
          </button>
        </div>
      </div>

      {/* 3. 动态结果卡片 */}
      <div
        className={`rounded-xl border p-4 transition-colors duration-300 ${
          mode === 'good'
            ? 'border-emerald-200/90 bg-emerald-50/35'
            : 'border-rose-200/90 bg-rose-50/35'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {mode === 'good' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span className="text-[13.5px] font-semibold text-slate-900">{active.tool}</span>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              mode === 'good'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-rose-100 text-rose-800'
            }`}
          >
            {mode === 'good' ? '推荐分工' : '常见踩坑'}
          </span>
        </div>

        {/* 流转链路步骤条 */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {active.flow.map((step, idx) => (
            <div key={`${active.tool}-${idx}`} className="flex items-center gap-1.5">
              <span className="rounded-md border border-slate-200/80 bg-white px-2.5 py-1 text-[12px] font-medium text-slate-700 shadow-2xs">
                {idx + 1}. {step}
              </span>
              {idx < active.flow.length - 1 && (
                <span className="text-[12px] font-bold text-slate-400">→</span>
              )}
            </div>
          ))}
        </div>

        {/* 三维体感条 */}
        <div className="mt-4 grid grid-cols-1 gap-3 @[480px]:grid-cols-3">
          <MeterBar
            label="等待耗时"
            percent={active.waitScore}
            valueText={active.waitLabel}
            tone={mode}
          />
          <MeterBar
            label="额度消耗"
            percent={active.costScore}
            valueText={active.costLabel}
            tone={mode}
          />
          <MeterBar
            label="翻车风险"
            percent={active.riskScore}
            valueText={active.riskLabel}
            tone={mode}
          />
        </div>

        <p className="mt-3.5 rounded-lg border border-slate-200/70 bg-white/90 px-3 py-2 text-[12.5px] leading-relaxed text-slate-700">
          <span className="font-semibold text-slate-900">真实结果现场：</span>
          {active.sceneText}
        </p>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 模拟器 2：“去 AI 味”实时变身器（对应 fe-01-ai-ui-workflow）
 * ═══════════════════════════════════════════════════════════════════════════ */

function UiUnslopSim() {
  const [fixedPalette, setFixedPalette] = useState(false);
  const [cleanComponents, setCleanComponents] = useState(false);
  const [structuredLayout, setStructuredLayout] = useState(false);

  const activeCount = [fixedPalette, cleanComponents, structuredLayout].filter(Boolean).length;
  const qualityScore = activeCount === 0 ? 24 : activeCount === 1 ? 52 : activeCount === 2 ? 78 : 98;
  const qualityText =
    activeCount === 0
      ? '浓重“AI 塑料味”（紫渐变 + 霓虹发光 + 三卡片大字报）'
      : activeCount === 1
        ? '配色冷静了，但零件和排版还有些粗糙'
        : activeCount === 2
          ? '很接近专业团队作品了，还差一步空间布局收口'
          : '100% 专业软件质感（克制色卡 + 标准组件 + 清晰双栏）';

  const activeRulesSummary = [
    fixedPalette && '颜色仅使用 bg-background / bg-card / border-border，禁用紫蓝霓虹渐变',
    cleanComponents && '仅调用标准 @/components/ui 组件与线性图标，严禁发光按钮和装饰 Emoji',
    structuredLayout && '参照目标工作台图，先搭左侧导航 + 右侧白底工作区的双栏骨架',
  ].filter(Boolean) as string[];

  const applyAll = () => {
    setFixedPalette(true);
    setCleanComponents(true);
    setStructuredLayout(true);
  };

  const resetAll = () => {
    setFixedPalette(false);
    setCleanComponents(false);
    setStructuredLayout(false);
  };

  return (
    <div className="space-y-4">
      {/* 1. 驯化开关控制区 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-slate-600">
          依次打开下面 3 个规矩，看右侧小网页如何当场“去 AI 味”：
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3 w-3" />
            <span>看原样</span>
          </button>
          <button
            type="button"
            onClick={applyAll}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#0071e3] px-2.5 py-1 text-[11.5px] font-medium text-white transition hover:bg-[#0062c4]"
          >
            <Sparkles className="h-3 w-3" />
            <span>一键驯化</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 @[480px]:grid-cols-3">
        {[
          {
            active: fixedPalette,
            toggle: () => setFixedPalette((prev) => !prev),
            title: '① 递上固定色卡',
            desc: '禁用紫蓝渐变，锁死浅灰白底',
          },
          {
            active: cleanComponents,
            toggle: () => setCleanComponents((prev) => !prev),
            title: '② 限定标准零件',
            desc: '拿掉炫光阴影与乱飞 Emoji',
          },
          {
            active: structuredLayout,
            toggle: () => setStructuredLayout((prev) => !prev),
            title: '③ 按参考图分块',
            desc: '告别居中大字报，变双栏工作台',
          },
        ].map((ctrl) => (
          <button
            key={ctrl.title}
            type="button"
            aria-pressed={ctrl.active}
            onClick={ctrl.toggle}
            className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 text-left transition ${
              ctrl.active
                ? 'border-[#0071e3] bg-[#0071e3]/8 text-slate-900'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <span
              className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border text-[10px] ${
                ctrl.active
                  ? 'border-[#0071e3] bg-[#0071e3] text-white'
                  : 'border-slate-300 bg-white text-transparent'
              }`}
            >
              <Check className="h-3 w-3" />
            </span>
            <span className="min-w-0">
              <span className="block text-[12.5px] font-semibold text-slate-900">{ctrl.title}</span>
              <span className="mt-0.5 block text-[11.5px] text-slate-500">{ctrl.desc}</span>
            </span>
          </button>
        ))}
      </div>

      {/* 2. 迷你网页实时预览舞台 */}
      <div
        className={`overflow-hidden rounded-xl border transition-all duration-300 ${
          fixedPalette
            ? 'border-slate-200 bg-[#f8fafc] text-slate-900'
            : 'border-purple-400/50 bg-gradient-to-br from-indigo-600 via-purple-600 to-fuchsia-600 text-white'
        }`}
      >
        {/* 迷你浏览器顶条 */}
        <div
          className={`flex items-center justify-between border-b px-3 py-1.5 text-[11px] ${
            fixedPalette
              ? 'border-slate-200/80 bg-white text-slate-500'
              : 'border-white/15 bg-black/20 text-purple-100'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="ml-1 font-medium">实时效果预览窗</span>
          </div>
          <span className="font-semibold tabular-nums">质感得分：{qualityScore} / 100</span>
        </div>

        {/* 迷你网页内容区 */}
        <div className="p-4 transition-all duration-300">
          {structuredLayout ? (
            <div className="grid grid-cols-[120px_1fr] gap-3">
              {/* 左侧克制导航栏 */}
              <div
                className={`space-y-1.5 rounded-lg border p-2.5 text-[11.5px] ${
                  fixedPalette
                    ? 'border-slate-200 bg-white text-slate-700'
                    : 'border-white/25 bg-white/10 text-white'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {cleanComponents ? <Columns2 className="h-3.5 w-3.5 text-[#0071e3]" /> : <span>🚀</span>}
                  <span>工作台</span>
                </div>
                <div
                  className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                    fixedPalette ? 'bg-[#0071e3]/10 text-[#0071e3]' : 'bg-white/20 text-white'
                  }`}
                >
                  文档总览
                </div>
                <div className="px-2 py-1 text-[11px] opacity-75">团队模板</div>
                <div className="px-2 py-1 text-[11px] opacity-75">外观设置</div>
              </div>

              {/* 右侧干净主画布 */}
              <div
                className={`space-y-2.5 rounded-lg border p-3 ${
                  fixedPalette
                    ? 'border-slate-200 bg-white text-slate-800'
                    : 'border-white/25 bg-white/10 text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[13px] font-semibold">项目需求文档中心</div>
                  <span
                    className={`px-2.5 py-1 text-[11px] font-medium ${
                      cleanComponents
                        ? fixedPalette
                          ? 'rounded-md bg-[#0071e3] text-white'
                          : 'rounded-md bg-white text-indigo-700'
                        : 'rounded-full bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow-[0_0_12px_rgba(236,72,153,0.7)]'
                    }`}
                  >
                    {cleanComponents ? '+ 新建文档' : '✨ 立即起飞'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {['季度产品规划.md', '接口联调说明.md'].map((docTitle) => (
                    <div
                      key={docTitle}
                      className={`p-2 text-[11px] ${
                        cleanComponents
                          ? fixedPalette
                            ? 'rounded-lg border border-slate-200/80 bg-slate-50/70 text-slate-700'
                            : 'rounded-lg border border-white/20 bg-white/10 text-white'
                          : 'rounded-2xl border border-white/30 bg-white/15 shadow-lg backdrop-blur-sm'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-medium">
                        {cleanComponents ? (
                          <LayoutGrid className="h-3 w-3 shrink-0 opacity-70" />
                        ) : (
                          <span>🔥</span>
                        )}
                        <span className="truncate">{docTitle}</span>
                      </div>
                      <div className="mt-1 opacity-65">3 分钟前更新</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-center">
              <div className="space-y-1">
                <div className="text-[14px] font-bold">
                  {cleanComponents ? '智能文档协作平台' : '✨ 超酷炫下一代 AI 神器 🚀'}
                </div>
                <p className={`text-[11.5px] ${fixedPalette ? 'text-slate-500' : 'text-purple-100'}`}>
                  {cleanComponents
                    ? '没有导航与层次分区的居中大字报模板'
                    : '一键赋能全宇宙团队 · 体验前所未有的未来科技感 🔥'}
                </p>
              </div>

              <div className="flex justify-center">
                <span
                  className={`px-3.5 py-1 text-[11.5px] font-semibold ${
                    cleanComponents
                      ? fixedPalette
                        ? 'rounded-lg bg-[#0071e3] text-white'
                        : 'rounded-lg bg-white text-indigo-700'
                      : 'rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 text-white shadow-[0_0_18px_rgba(217,70,239,0.75)]'
                  }`}
                >
                  {cleanComponents ? '开始使用' : '⚡ 马上免费开启 ✨'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-left">
                {[
                  { emoji: '🧠', title: '极速智能' },
                  { emoji: '⚡', title: '无缝协作' },
                  { emoji: '💎', title: '超级安全' },
                ].map((card) => (
                  <div
                    key={card.title}
                    className={`p-2 text-[11px] ${
                      cleanComponents
                        ? fixedPalette
                          ? 'rounded-lg border border-slate-200 bg-white text-slate-700'
                          : 'rounded-lg border border-white/20 bg-white/10 text-white'
                        : 'rounded-2xl border border-white/30 bg-white/15 shadow-lg backdrop-blur-md'
                    }`}
                  >
                    <div className="font-semibold">
                      {cleanComponents ? card.title : `${card.emoji} ${card.title}`}
                    </div>
                    <div className="mt-0.5 opacity-70">千篇一律三卡片</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. 当前诊断与生效约束条 */}
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-3.5 py-2.5 text-[12.5px]">
        <div className="font-semibold text-slate-800">当前界面诊断：{qualityText}</div>
        {activeRulesSummary.length > 0 && (
          <ul className="mt-1.5 space-y-1 text-slate-600">
            {activeRulesSummary.map((rule, idx) => (
              <li key={`rule-hint-${idx}`} className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 模拟器 3：餐厅点菜防卡死模拟器（对应 be-01-fastapi-service）
 * ═══════════════════════════════════════════════════════════════════════════ */

type ConcurrencyMode = 'blocking' | 'threadpool' | 'async_pool';

const CONCURRENCY_MODES: Array<{
  id: ConcurrencyMode;
  label: string;
  headline: string;
  explanation: string;
}> = [
  {
    id: 'blocking',
    label: '❌ 服务员前台剥蒜（async 调同步）',
    headline: '1 号客人点完菜，服务员亲自站前台剥 3 分钟大蒜，全店 8 人一起干瞪眼！',
    explanation:
      '因为 async 路由只有 1 个事件循环调度员，你在里面写了同步阻塞请求（如 requests），他就彻底被卡死，连“门店还活着吗”的心跳检查都没法回！',
  },
  {
    id: 'threadpool',
    label: '⚠️ 卡座全占满干等（全改普通 def）',
    headline: '同时来 8 个人，前 4 张卡座被慢菜占死，第 5~8 位客人只能在门外冻着排队！',
    explanation:
      '把接口全改成普通 def 会占用默认有限的工作线程池（线上是 40 个名额）。几十个人同时等大模型回包 10 秒，后面的人全被挡在门外排队雪崩。',
  },
  {
    id: 'async_pool',
    label: '✅ 金牌服务员 + 叫号牌限流（异步+Semaphore）',
    headline: '前台 0.1 秒收完 8 张单，按“最多同时炒 4 盘”叫号牌有序下锅，心跳全程秒回！',
    explanation:
      '异步只负责接单和等回包，复用同一条后厨传菜通道（连接池），再用 Semaphore 叫号牌限制同时发给大模型的并发数，既不卡死全店也不把上游接口打爆。',
  },
];

function computeSimSnapshot(mode: ConcurrencyMode, tick: number) {
  // tick: 0..100
  const items = Array.from({ length: 8 }, (_, idx) => {
    if (mode === 'blocking') {
      if (idx === 0) {
        const pct = Math.min(100, tick);
        return {
          id: idx + 1,
          progress: pct,
          state: pct >= 100 ? 'done' : 'blocking',
          tag: pct >= 100 ? '终于上菜' : '正在霸占前台剥蒜…',
        } as const;
      }
      return {
        id: idx + 1,
        progress: 0,
        state: 'frozen',
        tag: '全店卡死，干等中',
      } as const;
    }

    if (mode === 'threadpool') {
      if (idx < 4) {
        const pct = Math.min(100, Math.round(tick * 1.15));
        return {
          id: idx + 1,
          progress: pct,
          state: pct >= 100 ? 'done' : 'busy',
          tag: pct >= 100 ? '出餐完成' : '占死 1 个卡座等大模型',
        } as const;
      }
      const wave2 = Math.max(0, tick - 72);
      const pct = Math.min(100, Math.round(wave2 * 3.5));
      return {
        id: idx + 1,
        progress: pct,
        state: pct === 0 ? 'queued' : pct >= 100 ? 'done' : 'busy',
        tag: pct === 0 ? '卡座满员，门外排队超时' : pct >= 100 ? '迟到上菜' : '终于排到空座',
      } as const;
    }

    // async_pool: Semaphore(4) 分两波平滑并行出餐
    if (idx < 4) {
      const pct = Math.min(100, Math.round(tick * 2.1));
      return {
        id: idx + 1,
        progress: pct,
        state: pct >= 100 ? 'done' : 'running',
        tag: pct >= 100 ? '秒速上菜' : '持号并行炒菜中',
      } as const;
    }
    const wave2 = Math.max(0, tick - 46);
    const pct = Math.min(100, Math.round(wave2 * 1.9));
    return {
      id: idx + 1,
      progress: pct,
      state: pct === 0 ? 'waiting_slot' : pct >= 100 ? 'done' : 'running',
      tag: pct === 0 ? '等叫号牌（不卡前台）' : pct >= 100 ? '丝滑上菜' : '拿到号牌并行中',
    } as const;
  });

  const healthStatus =
    mode === 'blocking' && tick < 95
      ? { ok: false, text: '/healthz 体检：❌ 超时无响应（全店卡死）', tone: 'bad' as const }
      : mode === 'threadpool' && tick < 85
        ? { ok: true, text: '/healthz 体检：⚠️ 勉强响应但线程池已打满', tone: 'warn' as const }
        : { ok: true, text: '/healthz 体检：✅ 6ms 秒回，服务稳如泰山', tone: 'good' as const };

  const activeSlots =
    mode === 'blocking'
      ? 1
      : items.filter((it) => it.state === 'busy' || it.state === 'running').length;

  return { items, healthStatus, activeSlots };
}

function FastApiConcurrencySim() {
  const [mode, setMode] = useState<ConcurrencyMode>('blocking');
  const [simState, setSimState] = useState<{ tick: number; playing: boolean }>({
    tick: 42,
    playing: false,
  });

  useEffect(() => {
    if (!simState.playing) return;
    const timer = window.setInterval(() => {
      setSimState((prev) => {
        const nextTick = Math.min(100, prev.tick + 4);
        return { tick: nextTick, playing: nextTick < 100 };
      });
    }, 110);
    return () => window.clearInterval(timer);
  }, [simState.playing]);

  const handleSelectMode = (nextMode: ConcurrencyMode) => {
    setMode(nextMode);
    setSimState({ tick: 42, playing: true });
  };

  const handleReplay = () => {
    setSimState({ tick: 4, playing: true });
  };

  const tick = simState.tick;
  const playing = simState.playing;
  const currentMeta = CONCURRENCY_MODES.find((item) => item.id === mode) ?? CONCURRENCY_MODES[0];
  const { items, healthStatus, activeSlots } = computeSimSnapshot(mode, tick);

  return (
    <div className="space-y-4">
      {/* 1. 三种餐厅做法切换 */}
      <div className="flex flex-wrap gap-2">
        {CONCURRENCY_MODES.map((item) => {
          const selected = item.id === mode;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectMode(item.id)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition ${
                selected
                  ? 'border-[#0071e3] bg-[#0071e3]/10 text-[#0071e3]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* 2. 健康检查心跳条 + 重播按钮 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-[12.5px] font-semibold">
          <Activity
            className={`h-4 w-4 shrink-0 ${
              healthStatus.tone === 'bad'
                ? 'text-rose-600'
                : healthStatus.tone === 'warn'
                  ? 'text-amber-600'
                  : 'text-emerald-600'
            }`}
          />
          <span
            className={
              healthStatus.tone === 'bad'
                ? 'text-rose-700'
                : healthStatus.tone === 'warn'
                  ? 'text-amber-800'
                  : 'text-emerald-700'
            }
          >
            {healthStatus.text}
          </span>
        </div>

        <button
          type="button"
          onClick={handleReplay}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0071e3] px-3 py-1 text-[12px] font-medium text-white transition hover:bg-[#0062c4]"
        >
          <Play className="h-3 w-3" />
          <span>{playing ? '正在模拟 8 人并发…' : '模拟 8 位同事同时提问'}</span>
        </button>
      </div>

      {/* 3. 8 位顾客并发进度网格 */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <Cpu className="h-3.5 w-3.5 text-[#0071e3]" />
            <span>
              当前同时处理槽位：{activeSlots} / {mode === 'blocking' ? '1（全店堵死）' : '4（模拟限流上限）'}
            </span>
          </span>
          <span className="tabular-nums">模拟进度 {tick}%</span>
        </div>

        <div className="grid grid-cols-1 gap-2 @[480px]:grid-cols-2">
          {items.map((req) => {
            const barColor =
              req.state === 'done'
                ? 'bg-emerald-500'
                : req.state === 'running'
                  ? 'bg-[#0071e3]'
                  : req.state === 'blocking'
                    ? 'bg-rose-500'
                    : req.state === 'busy'
                      ? 'bg-amber-500'
                      : 'bg-slate-300';

            const tagClass =
              req.state === 'done'
                ? 'text-emerald-700'
                : req.state === 'blocking' || req.state === 'frozen'
                  ? 'text-rose-600'
                  : req.state === 'queued' || req.state === 'busy'
                    ? 'text-amber-700'
                    : 'text-slate-600';

            return (
              <div
                key={req.id}
                className="rounded-lg border border-slate-200/75 bg-slate-50/60 px-2.5 py-2"
              >
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="font-semibold text-slate-800">同事 #{req.id} 提问</span>
                  <span className={`truncate font-medium ${tagClass}`}>{req.tag}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${barColor}`}
                    style={{ width: `${Math.max(4, req.progress)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 rounded-lg border border-slate-200/70 bg-slate-50/80 px-3 py-2 text-[12.5px] leading-relaxed text-slate-700">
          <div className="flex items-start gap-1.5 font-semibold text-slate-900">
            {mode === 'async_pool' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            <span>{currentMeta.headline}</span>
          </div>
          <p className="mt-1 text-slate-600">{currentMeta.explanation}</p>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 模拟器 4：通用逐站流光闯关沙盒（支撑全部 20 节扩展课）
 * ═══════════════════════════════════════════════════════════════════════════ */

export function PipelineSandboxSim({ scenarios }: { scenarios: PipelineSandboxScenario[] }) {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [mode, setMode] = useState<'bad' | 'good'>('good');
  const [litCount, setLitCount] = useState(1);
  const [runToken, setRunToken] = useState(0);

  const safeIdx = Math.min(scenarioIdx, Math.max(0, scenarios.length - 1));
  const current = scenarios[safeIdx];
  const branch = current ? (mode === 'good' ? current.good : current.bad) : null;
  const totalSteps = branch?.steps?.length ?? 0;

  useEffect(() => {
    if (totalSteps <= 1 || litCount >= totalSteps) return;
    const timer = window.setInterval(() => {
      setLitCount((prev) => Math.min(totalSteps, prev + 1));
    }, 360);
    return () => window.clearInterval(timer);
  }, [totalSteps, litCount, runToken]);

  if (!current || !branch) return null;

  const triggerReplay = (nextScenarioIdx = safeIdx, nextMode = mode) => {
    setScenarioIdx(nextScenarioIdx);
    setMode(nextMode);
    setLitCount(1);
    setRunToken((t) => t + 1);
  };

  const finished = litCount >= totalSteps;

  return (
    <div className="space-y-3.5">
      {/* 1. 场景切换 */}
      {scenarios.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {scenarios.map((item, idx) => {
            const active = idx === safeIdx;
            return (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => triggerReplay(idx, mode)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-[12px] font-medium transition ${
                  active
                    ? 'border-[#0071e3] bg-[#0071e3]/10 text-[#0071e3]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* 2. 示例输入 + 做法切换 + 重播 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/75 px-3.5 py-2.5">
        <p className="min-w-0 flex-1 text-[12.5px] leading-relaxed text-slate-700">
          <span className="font-semibold text-slate-900">模拟输入：</span>
          <span>{current.input_prompt}</span>
        </p>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => triggerReplay(safeIdx, 'bad')}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
                mode === 'bad'
                  ? 'bg-rose-50 text-rose-700'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              ❌ 踩坑跑法
            </button>
            <button
              type="button"
              onClick={() => triggerReplay(safeIdx, 'good')}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
                mode === 'good'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              ✅ 稳妥跑法
            </button>
          </div>

          <button
            type="button"
            onClick={() => triggerReplay(safeIdx, mode)}
            aria-label="重播逐站闯关动画"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3 w-3 text-[#0071e3]" />
            <span>重播</span>
          </button>
        </div>
      </div>

      {/* 3. 逐站流光关卡 */}
      <div
        className={`rounded-xl border p-3.5 transition-colors duration-300 ${
          mode === 'good'
            ? 'border-emerald-200/85 bg-emerald-50/30'
            : 'border-rose-200/85 bg-rose-50/30'
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {mode === 'good' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span className="text-[13.5px] font-semibold text-slate-900">{branch.title}</span>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              mode === 'good'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-rose-100 text-rose-800'
            }`}
          >
            {branch.badge}
          </span>
        </div>

        <ol className="space-y-2">
          {branch.steps.map((step, idx) => {
            const isLit = idx < litCount;
            const st = step.state ?? (mode === 'good' ? 'ok' : 'warn');
            const isFail = isLit && st === 'fail';
            const isWarn = isLit && st === 'warn';

            return (
              <li
                key={`${current.id}-${mode}-${idx}`}
                className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-all duration-300 ${
                  !isLit
                    ? 'border-slate-200/60 bg-white/50 opacity-45'
                    : isFail
                      ? 'learn-deck-card-enter learn-story-pulse border-rose-300 bg-rose-50/90 shadow-2xs'
                      : isWarn
                        ? 'learn-deck-card-enter border-amber-300 bg-amber-50/75 shadow-2xs'
                        : 'learn-deck-card-enter border-emerald-200/90 bg-white shadow-2xs'
                }`}
              >
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white tabular-nums ${
                    !isLit
                      ? 'bg-slate-300'
                      : isFail
                        ? 'bg-rose-600'
                        : isWarn
                          ? 'bg-amber-500'
                          : 'bg-emerald-600'
                  }`}
                >
                  {idx + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-slate-900">{step.label}</span>
                    {isLit && (
                      <span
                        className={`text-[11px] font-semibold ${
                          isFail
                            ? 'text-rose-700'
                            : isWarn
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {isFail ? '💥 翻车卡住' : isWarn ? '⚠️ 埋下隐患' : '✓ 通过'}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-600">
                    {step.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        {finished && branch.outcome && (
          <div
            className={`learn-deck-card-enter mt-3 rounded-xl border px-3.5 py-2.5 text-[12.5px] font-medium leading-relaxed ${
              mode === 'good'
                ? 'border-emerald-300 bg-emerald-100/60 text-emerald-900'
                : 'border-rose-300 bg-rose-100/60 text-rose-900'
            }`}
          >
            <span className="font-bold">最终结果：</span>
            <span>{branch.outcome}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 外壳容器：统一分发各课交互可视化沙盒
 * ═══════════════════════════════════════════════════════════════════════════ */

export function InteractiveVisualizerCard({ demo }: InteractiveVisualizerCardProps) {
  if (!demo?.kind) return null;

  return (
    <section
      aria-label={demo.title || '动手点一点交互可视化'}
      className="learn-motion-stage overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
    >
      <div className="border-b border-slate-100 bg-slate-50/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#0071e3]/12 text-[#0071e3]">
            <Sliders className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[14px] font-semibold text-slate-900">
              {demo.title || '动手点一点：交互式原理实验台'}
            </h3>
            {demo.subtitle && (
              <p className="mt-0.5 text-[12px] text-slate-500">{demo.subtitle}</p>
            )}
          </div>
        </div>
      </div>

      <div className="p-4">
        {demo.kind === 'tool-dispatch-sim' && <ToolDispatchSim />}
        {demo.kind === 'ui-unslop-sim' && <UiUnslopSim />}
        {demo.kind === 'fastapi-concurrency-sim' && <FastApiConcurrencySim />}
        {demo.kind === 'pipeline-sandbox-sim' &&
          Array.isArray(demo.scenarios) &&
          demo.scenarios.length > 0 && <PipelineSandboxSim scenarios={demo.scenarios} />}
        {demo.kind === 'three-live-studio-sim' && <ThreeLiveStudioSim />}
      </div>
    </section>
  );
}
