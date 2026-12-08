import type { NodeCaseMotionSpec } from './types.ts';

export const mm05ConsistentMediaGenMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '23组插画图内嵌中文',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 24, y: 44, labelX: 26, labelY: 20, label: '工程课画廿三组场景分镜图', tone: 'amber' },
          { x: 76, y: 36, labelX: 72, labelY: 18, label: '中文标号气泡直接塞生图词', tone: 'red' },
        ],
      },
      {
        badge: '少笔画错字且改名噩梦',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 50, w: 44, h: 64, tone: 'red', label: '图内鬼画符返工区' },
        callouts: [
          { x: 66, y: 36, labelX: 56, labelY: 22, label: '汉字少笔画错字整张重抽', tone: 'red' },
          { x: 74, y: 66, labelX: 68, labelY: 78, label: '上线后改词耗时两天重绘', tone: 'amber' },
        ],
      },
      {
        badge: '无字四象限底图+矢量浮层',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 46, label: '底图复用叠SVG标签', tone: 'blue' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '模型只生纯无字四象限底图', tone: 'blue' },
          { x: 74, y: 46, labelX: 72, labelY: 76, label: '前端SVG浮层贴坐标与气泡', tone: 'teal' },
        ],
      },
      {
        badge: '零错字一分钟改完文案',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 66, tone: 'green', label: '锐利文字动效复用' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '改字只需一分钟零错字锐利', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '支持动画聚光与多语言切换', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '2K无损PNG直塞静态目录',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '七张分镜原图直放公开目录', tone: 'amber' },
          { x: 74, y: 40, labelX: 72, labelY: 18, label: '单图近四兆共吃廿七兆流量', tone: 'red' },
        ],
      },
      {
        badge: '加载慢且比例偏引发抖动',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 52, w: 44, h: 62, tone: 'red', label: '巨图卡顿排版跳动' },
        callouts: [
          { x: 68, y: 36, labelX: 58, labelY: 22, label: '四G移动端打开转圈等加载', tone: 'red' },
          { x: 72, y: 68, labelX: 66, labelY: 80, label: '画幅长宽略偏撑歪页面布局', tone: 'amber' },
        ],
      },
      {
        badge: '自动裁16:9转WebP84',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 34, fromY: 50, toX: 74, toY: 48, label: '安全裁切并转轻量格式', tone: 'teal' },
        callouts: [
          { x: 34, y: 50, labelX: 30, labelY: 22, label: '入库脚本当场裁准十六比九', tone: 'blue' },
          { x: 74, y: 48, labelX: 72, labelY: 76, label: '批量转码八四画质WebP', tone: 'teal' },
        ],
      },
      {
        badge: '体积缩到1.2MB提速6倍',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 64, tone: 'green', label: '百KB级毫秒秒开' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '单图缩至百七十K无损观感', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '移动端首屏提速六倍零抖动', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：中文标签画死在图里',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '畸形字无法改文案' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '要求生图把中文箭头画进图', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '缺笔乱码改一字就得全重抽', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：纯无字底图叠矢量层',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '图文分离随时可编' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '提示词严禁文字与气泡入画', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '前端矢量浮层叠加标题标注', tone: 'blue' },
        ],
      },
      {
        badge: '底画归AI文字归代码',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '底图文字彻底解耦', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '位图汉字难防畸形且没法改', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '矢量浮层高分锐利一键切换', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：4MB原图直接上线',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '拖慢首屏比例错位' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '四兆原始PNG直放公开目录', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '体积大廿倍且长宽比不齐', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：裁准16:9转轻量WebP',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '标准画幅百K上线' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '自动安全裁切统一十六比九', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '转存高质量WebP压缩九成', tone: 'blue' },
        ],
      },
      {
        badge: '封装质检才进生产库',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '裁切压缩进百K级', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '原图塞网白屏转圈布局跳动', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '自动裁切转码网页秒开不歪', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '原图体积庞大比例不规范',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '生图数兆巨图拖垮排版加载', tone: 'amber' },
        ],
      },
      {
        badge: 'libvips安全裁切高速转码',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'blue', label: '高速裁剪转码流水线' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 36, label: '注意力裁切转WebP', tone: 'blue' },
        callouts: [
          { x: 70, y: 32, labelX: 66, labelY: 20, label: '支持注意力安全裁切与缩图', tone: 'blue' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '批量高效转WebP轻量图', tone: 'teal' },
        ],
      },
      {
        badge: '出图必过自动质检压缩门',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '入库最后一道质检门' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '生图结尾必加裁切压缩门', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '纯文本抽盲盒角色总变脸',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '纯文字连抽五官画风随机飘', tone: 'amber' },
        ],
      },
      {
        badge: '节点工作流固化三视图约束',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'teal', label: '参考图与种子节点流' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 40, label: '固化色板构图可复现', tone: 'teal' },
        callouts: [
          { x: 70, y: 34, labelX: 66, labelY: 20, label: '节点固化角色三视图与色卡', tone: 'teal' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '构图控制与统一种子可复现', tone: 'blue' },
        ],
      },
      {
        badge: '模板契约胜过祷告调词',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '跨幕角色高度统一' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '参考图与色板写进模板契约', tone: 'green' },
        ],
      },
    ],
  },
};
