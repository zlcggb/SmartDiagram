import type { NodeCaseMotionSpec } from './types.ts';

export const mem01ContextCompactionMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '长聊三十轮后违约改表',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 54, labelX: 28, labelY: 22, label: '前廿轮敲定严禁动数据库表', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '第卅轮塞四万字违约改表', tone: 'red' },
        ],
      },
      {
        badge: '全量拼接致红线中间迷失',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '红线沉底账单飙高' },
        callouts: [
          { x: 68, y: 36, labelX: 60, labelY: 24, label: '老约定被报错日志淹没中段', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '全量重算让单轮账单飙升', tone: 'amber' },
        ],
      },
      {
        badge: '四分桶置顶红线加保锚压缩',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '红线置顶旧日志压卡', tone: 'blue' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '项目红线置顶核心事实桶', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '压缩留住文件与禁改锚点', tone: 'teal' },
        ],
      },
      {
        badge: '返工降八成费砍至四分一',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '稳控六千词低费不返工' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '窗口稳在六千词内防迷失', tone: 'teal' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '返工降八成单轮省四分三', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '满十轮同步压缩致界面白屏',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 52, labelX: 28, labelY: 22, label: '每满十轮触发历史对话压缩', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '压缩请求硬串在主回复之前', tone: 'red' },
        ],
      },
      {
        badge: '先等摘要四秒经常超时',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '同步堵车六秒超时' },
        callouts: [
          { x: 68, y: 38, labelX: 60, labelY: 24, label: '先卡四秒做摘要再等三秒答', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '白屏六秒常触发前端超时', tone: 'amber' },
        ],
      },
      {
        badge: '超七成水位后台异步压摘要',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '主链路直发后台异步压', tone: 'teal' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '安全线直发主请求保首字', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '后台异步生成摘要下轮用', tone: 'teal' },
        ],
      },
      {
        badge: '首字稳在零点七秒零感知',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '首字稳破秒级零卡顿' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '首字延迟始终稳在零点七秒', tone: 'green' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '历史压缩对用户彻底零感知', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：全量硬塞迷信大窗口',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '中段盲区反复烧钱' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '全部对话原样拼接塞进窗口', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '指望超大窗口全记住反漏看', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：四分桶配额加置顶',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '四分桶分层稳预算' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '系统规矩与核心事实置顶放', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '早期闲聊折成结构化薄卡片', tone: 'green' },
        ],
      },
      {
        badge: '大窗口也会中段失明烧钱',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '四桶配额替代全量硬塞', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '中段废话越厚越漏核心红线', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '首尾高注意力配额省钱稳记', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：泛泛摘要加同步堵车',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '丢报错码还卡首字' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '自由概括把关键编号全擦掉', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '发问当场同步总结卡死界面', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：锁锚点加后台异步',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '保锚异步零等待' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '模板点名留住目标决定编码', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '后台异步队列悄悄更新摘要', tone: 'green' },
        ],
      },
      {
        badge: '无锚丢细节，同步拖首字',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '锁死锚点移入后台队列', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '泛写摘要抹平精确故障编码', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '异步更新保住首字秒级体验', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '上下文如有限物理内存易爆',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '窗口如有限内存超限即失忆', tone: 'amber' },
        ],
      },
      {
        badge: '虚拟内存分页冷热换出',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'blue', label: '工作区与归档区换页' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '超阈值自动归纳换出', tone: 'blue' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '划分核心工作区与归档区', tone: 'blue' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '超限自动归纳换出旧对话', tone: 'teal' },
        ],
      },
      {
        badge: '像内存管家一样做冷热置换',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '主动配额冷热置换' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '像系统内存管家主动控配额', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '按字符数估算常突遭超窗',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '按字数粗估折算不准常超窗', tone: 'amber' },
        ],
      },
      {
        badge: '分词器微秒级精确算账',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'teal', label: '发前逐桶精确计量' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '一致分词器核算触发线', tone: 'teal' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '发前同款分词微秒算清占用', tone: 'teal' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '按精确计数卡住压缩触发线', tone: 'blue' },
        ],
      },
      {
        badge: '预算是算术题绝不靠猜',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '发前精确核算配额' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '发前用精确分词器算清配额', tone: 'green' },
        ],
      },
    ],
  },
};
