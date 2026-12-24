/**
 * 模块注册表 — SmartDiagram 平台的统一模块声明。
 *
 * 导航栏（AppShell）和首页（HomePage）都从这里渲染模块入口。
 * 接入新模块：在这里加一条记录 + 在路由里挂它的组件，无需改动导航与首页。
 */
import type { LucideIcon } from 'lucide-react';
import { BookOpen, BrainCircuit, GraduationCap, Presentation, UsersRound, Video } from 'lucide-react';

export interface ModuleRegistration {
  /** 路由路径（如 /diagram），导航高亮以此为前缀匹配 */
  path: string;
  /** 导航栏显示名 */
  navLabel: string;
  /** 首页卡片标题 */
  title: string;
  /** 一句话定位 */
  tagline: string;
  /** 首页卡片描述 */
  description: string;
  /** 核心能力点（首页展示 3~4 条） */
  highlights: string[];
  icon: LucideIcon;
  /** 主题色（用于图标底色与 CTA 渐变） */
  accent: {
    gradientFrom: string;
    gradientTo: string;
    glowColor: string;
  };
}

export const moduleRegistry: ModuleRegistration[] = [
  {
    path: '/diagram',
    navLabel: '智能图表',
    title: '智能图表',
    tagline: '对话即绘图',
    description:
      '独立业务模块：用自然语言生成思维导图、流程图、架构图、时序图与数据可视化，生成后可在画布继续编辑、版本管理与导出。',
    highlights: ['自然语言生成图表', '多引擎智能路由', '画布实时编辑与导出'],
    icon: BrainCircuit,
    accent: {
      gradientFrom: '#6366f1',
      gradientTo: '#22d3ee',
      glowColor: 'rgba(99, 102, 241, 0.35)',
    },
  },
  {
    path: '/recruit',
    navLabel: 'AI 招聘',
    title: 'AI 招聘 ATS',
    tagline: '岗位到 Offer 的完整闭环',
    description:
      '独立业务模块：围绕岗位中心、候选人档案、AI 初筛、面试记录与统计分析，构建正式可持久化的招聘 ATS 子系统。',
    highlights: ['岗位与 JD 管理', '候选人档案 + AI 初筛', '面试流程与统计分析'],
    icon: UsersRound,
    accent: {
      gradientFrom: '#14b8a6',
      gradientTo: '#22c55e',
      glowColor: 'rgba(20, 184, 166, 0.28)',
    },
  },
  {
    path: '/ppt',
    navLabel: 'PPT 制作',
    title: 'PPT Agent 制作引擎',
    tagline: '资料进，演示出',
    description:
      '把项目资料变成一份演示文稿。事实确认、大纲便利贴、单页策划、AI 页面设计五步成稿，导出的 PPTX 是原生可编辑对象，文字和卡片都能继续改。',
    highlights: ['资料驱动的五步工作流', 'AI 页面设计与预览', '导出可编辑 PPTX'],
    icon: Presentation,
    accent: {
      gradientFrom: '#f59e0b',
      gradientTo: '#f43f5e',
      glowColor: 'rgba(245, 158, 11, 0.3)',
    },
  },
  {
    path: '/video',
    navLabel: '视频学习',
    title: '视频学习助手',
    tagline: '视频即认知',
    description:
      '独立业务模块：支持本地上传或粘贴 Bilibili / YouTube / 抖音等链接，自动提取字幕并生成深度研报、思维导图、双语字幕与互动测验。',
    highlights: ['深度研报与思维导图', '双语字幕对照与导出', 'AI 视频问答与互动测验'],
    icon: Video,
    accent: {
      gradientFrom: '#3b82f6',
      gradientTo: '#1d4ed8',
      glowColor: 'rgba(59, 130, 246, 0.32)',
    },
  },
  {
    path: '/learn',
    navLabel: '学习中心',
    title: '学习中心',
    tagline: 'AI 学习路径图谱 · 开源项目日报 · 团队项目分享',
    description:
      '独立业务模块：汇集交互式 AI 学习路径图谱与 AI 导师伴学、每日 AI 开源项目精选与结构化分享图，以及团队项目分享墙与同款模板复用。',
    highlights: [
      '交互式 AI 学习路径图谱',
      'AI 开源项目日报与分享图',
      '团队项目分享墙与同款模板',
      'AI 导师伴学与智能测验闭环',
    ],
    icon: GraduationCap,
    accent: {
      gradientFrom: '#6366f1',
      gradientTo: '#8b5cf6',
      glowColor: 'rgba(99, 102, 241, 0.34)',
    },
  },
  {
    path: '/popup',
    navLabel: 'AI 立体书',
    title: 'AI 立体书',
    tagline: '上传图片 · AI 自动分层 · 实时折纸 3D',
    description:
      '独立业务模块：上传照片或输入主题，AI 自动规划章节并生成透明立牌图层，支持本地交互抠图、手动调整景深热点与实时 24 折痕翻页。',
    highlights: [
      '真实 24 折痕 3D 翻页引擎',
      '上传图片 + AI 自动规划分层',
      '本地浏览器交互抠图与透明立牌',
      '可视化调整位置、动效与热点故事',
    ],
    icon: BookOpen,
    accent: {
      gradientFrom: '#b45309',
      gradientTo: '#9e3628',
      glowColor: 'rgba(180, 83, 9, 0.34)',
    },
  },
];
