import type { NodeCaseMotionSpec } from './types.ts';

export const fe04RichContentUiMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '半截语法狂闪难复制',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 68, y: 46, labelX: 70, labelY: 14, label: '吐半截代码与加粗引发版面狂闪', tone: 'red' },
          { x: 78, y: 56, labelX: 30, labelY: 14, label: '页面跳动导致没法边看边复制', tone: 'amber' },
        ],
      },
      {
        badge: '未闭合语法反复横跳',
        camera: { scale: 1.24, x: 70, y: 46, drift: 'right' },
        spotlight: { x: 70, y: 46, rx: 26, ry: 32 },
        focusBox: { x: 70, y: 46, w: 38, h: 48, tone: 'red', label: '未闭合语法反复横跳' },
        callouts: [
          { x: 60, y: 34, labelX: 46, labelY: 18, label: '未闭合符号把后文全吸进粗体框', tone: 'red' },
          { x: 78, y: 56, labelX: 76, labelY: 80, label: '闭合瞬又缩回表格列宽乱跳', tone: 'amber' },
        ],
      },
      {
        badge: 'remend 自动扣临时闭合帽',
        camera: { scale: 1.22, x: 70, y: 46, drift: 'right' },
        spotlight: { x: 71, y: 46, rx: 28, ry: 30 },
        arrow: { fromX: 58, fromY: 40, toX: 82, toY: 52, label: 'remend 自动扣临时闭合帽', tone: 'blue' },
        callouts: [
          { x: 64, y: 38, labelX: 48, labelY: 18, label: '换成流式专用引擎稳住渲染', tone: 'blue' },
          { x: 82, y: 52, labelX: 76, labelY: 80, label: '半截语法自动扣临时闭合帽', tone: 'teal' },
        ],
      },
      {
        badge: '高速推流零闪烁',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 71, y: 46, w: 38, h: 48, tone: 'green', label: '高速推流零闪烁' },
        callouts: [
          { x: 70, y: 46, labelX: 70, labelY: 14, label: '高速推流下排版依然纹丝不动', tone: 'green' },
          { x: 82, y: 52, labelX: 76, labelY: 82, label: '自带平滑复制按钮阅读更顺眼', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '渗透测试亮外泄红灯',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 70, y: 34, labelX: 70, labelY: 12, label: '网页暗藏隐形指令诱导大模型', tone: 'amber' },
          { x: 70, y: 59, labelX: 74, labelY: 82, label: '暗中向陌生外链发带密图片请求', tone: 'red' },
        ],
      },
      {
        badge: '高危数据外泄请求',
        camera: { scale: 1.24, x: 70, y: 54, drift: 'right' },
        spotlight: { x: 70, y: 58, rx: 26, ry: 18 },
        focusBox: { x: 70, y: 59, w: 38, h: 18, tone: 'red', label: '高危数据外泄请求' },
        callouts: [
          { x: 56, y: 59, labelX: 46, labelY: 24, label: '浏览器忠实加载第三方图片地址', tone: 'amber' },
          { x: 84, y: 59, labelX: 76, labelY: 82, label: '敏感上下文参数被定为高危外泄', tone: 'red' },
        ],
      },
      {
        badge: '清洗加白名单双道安检',
        camera: { scale: 1.2, x: 68, y: 44, drift: 'right' },
        spotlight: { x: 68, y: 44, rx: 32, ry: 28 },
        arrow: { fromX: 56, fromY: 42, toX: 74, toY: 42, label: '过白名单安检进隔离框', tone: 'blue' },
        callouts: [
          { x: 50, y: 40, labelX: 46, labelY: 18, label: '渲染管线叠加清洗与白名单插件', tone: 'blue' },
          { x: 77, y: 20, labelX: 78, labelY: 80, label: '图片限自家域名链接限安全协议', tone: 'teal' },
        ],
      },
      {
        badge: '渗透复测全屏蔽消项',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 77, y: 45, w: 36, h: 52, tone: 'green', label: '恶意暗链全屏蔽' },
        callouts: [
          { x: 50, y: 40, labelX: 48, labelY: 14, label: '恶意图片外链渲染前当场被屏蔽', tone: 'green' },
          { x: 77, y: 20, labelX: 78, labelY: 82, label: '渗透复测通过安全漏洞消项上线', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：裸贴 HTML 毫无防备',
        camera: { scale: 1.24, x: 25, y: 48, drift: 'left' },
        spotlight: { x: 25, y: 48, rx: 24, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 48, tone: 'red', label: '危险脚本直通主站' },
        callouts: [
          { x: 25, y: 18, labelX: 26, labelY: 22, label: '图省事直接原生注入贴入网页', tone: 'red' },
          { x: 24, y: 54, labelX: 26, labelY: 78, label: '隐藏脚本直接盗走登录态与存储', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：洗净节点进隔离沙箱',
        camera: { scale: 1.24, x: 75, y: 48, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 75, y: 52, w: 44, h: 52, tone: 'green', label: '无同源防爆沙箱' },
        callouts: [
          { x: 75, y: 17, labelX: 74, labelY: 22, label: '图表节点先经解析洗净再挂载', tone: 'teal' },
          { x: 75, y: 54, labelX: 74, labelY: 78, label: '网页预览关进无同源隔离沙箱', tone: 'green' },
        ],
      },
      {
        badge: '物理隔离守住登录凭证',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 38, fromY: 52, toX: 62, toY: 52, label: '先消毒再关进防爆箱', tone: 'teal' },
        callouts: [
          { x: 24, y: 48, labelX: 25, labelY: 14, label: '无沙箱时暗藏代码可盗主站凭证', tone: 'red' },
          { x: 75, y: 48, labelX: 75, labelY: 14, label: '去掉同源权限才真正锁住隔离箱', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：放行任意外链图片',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 22, ry: 38 },
        focusBox: { x: 26, y: 50, w: 38, h: 72, tone: 'red', label: '任意外链泄密通道' },
        callouts: [
          { x: 26, y: 24, labelX: 25, labelY: 20, label: '以为禁掉脚本就能放行任意图片', tone: 'red' },
          { x: 26, y: 74, labelX: 25, labelY: 80, label: '黑客借图片链接暗中偷传隐私', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：白名单严控可信源',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 50, rx: 22, ry: 38 },
        focusBox: { x: 76, y: 50, w: 38, h: 72, tone: 'green', label: '自有域名白名单' },
        callouts: [
          { x: 74, y: 26, labelX: 74, labelY: 20, label: '图片仅放行自家可信图床域名', tone: 'green' },
          { x: 74, y: 74, labelX: 74, labelY: 80, label: '超链接仅允许安全协议阻断暗链', tone: 'teal' },
        ],
      },
      {
        badge: '断绝外链暗渡陈仓',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 38, fromY: 50, toX: 62, toY: 50, label: '白名单拦截陌生源', tone: 'teal' },
        callouts: [
          { x: 26, y: 50, labelX: 25, labelY: 14, label: '浏览器一载陌生图就发出机密', tone: 'red' },
          { x: 74, y: 50, labelX: 75, labelY: 14, label: '白名单门前扣下杜绝暗度陈仓', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '裸用解析器闪烁又漏安检',
        camera: { scale: 1.08, x: 54, y: 48, drift: 'in' },
        spotlight: { x: 68, y: 48, rx: 30, ry: 30 },
        callouts: [
          { x: 54, y: 44, labelX: 50, labelY: 14, label: '裸用旧解析器易闪屏且无外链拦', tone: 'amber' },
        ],
      },
      {
        badge: 'remend 稳排版 + harden 守安全',
        camera: { scale: 1.2, x: 70, y: 46, drift: 'right' },
        spotlight: { x: 70, y: 46, rx: 28, ry: 28 },
        focusBox: { x: 81, y: 48, w: 30, h: 48, tone: 'blue', label: '流式安检一体化' },
        arrow: { fromX: 54, fromY: 48, toX: 74, toY: 48, label: '补帽稳版 + 白名单校验', tone: 'blue' },
        callouts: [
          { x: 52, y: 44, labelX: 46, labelY: 18, label: '内置临时闭合策略稳住版面不跳', tone: 'blue' },
          { x: 86, y: 24, labelX: 76, labelY: 80, label: '内建安全插件严控协议与域名', tone: 'teal' },
        ],
      },
      {
        badge: '一站解决防闪烁与防泄密',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 46, w: 54, h: 52, tone: 'green', label: 'Streamdown 一站搞定' },
        callouts: [
          { x: 86, y: 22, labelX: 60, labelY: 14, label: '换用流式引擎一站解决防闪防漏', tone: 'green' },
        ],
      },
    ],
  },
};
