import type { NodeCaseMotionSpec } from './types.ts';

export const mm07NarrationVideoDirectorMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '按每秒4.2字估分镜切点',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 24, y: 44, labelX: 26, labelY: 20, label: '系统图配四十五秒解说剪辑', tone: 'amber' },
          { x: 76, y: 36, labelX: 72, labelY: 18, label: '按每秒四点二字硬算切换点', tone: 'red' },
        ],
      },
      {
        badge: '末尾镜头提前4秒切走指歪',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 50, w: 44, h: 64, tone: 'red', label: '音画脱节指歪角落区' },
        callouts: [
          { x: 66, y: 36, labelX: 56, labelY: 22, label: '遇数字停顿误差越滚越大', tone: 'red' },
          { x: 74, y: 66, labelX: 68, labelY: 78, label: '末尾镜头提前四秒切走指空', tone: 'amber' },
        ],
      },
      {
        badge: '锁锚点+ASR词级对齐+降级',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 46, label: '真音反校过六成门禁', tone: 'blue' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '先锁图元坐标后TTS成音', tone: 'blue' },
          { x: 74, y: 46, labelX: 72, labelY: 76, label: 'ASR词级对齐配六成降级门', tone: 'teal' },
        ],
      },
      {
        badge: '音画咬合误差缩至±100ms',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 66, tone: 'green', label: '百毫秒咬合追光到位' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '音画节拍咬合至百毫秒级', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '彻底告别聚光指歪尴尬画面', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '高并发偶发TTS空音轨',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '高并发异步渲染偶发空配音', tone: 'amber' },
          { x: 74, y: 40, labelX: 72, labelY: 18, label: '脚本只查命令退出码等于零', tone: 'red' },
        ],
      },
      {
        badge: '3%无声哑巴视频悄悄导出',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 52, w: 44, h: 62, tone: 'red', label: '退出码零却放行哑片' },
        callouts: [
          { x: 68, y: 36, labelX: 58, labelY: 22, label: 'FFmpeg正常退出生成哑片', tone: 'red' },
          { x: 72, y: 68, labelX: 66, labelY: 80, label: '百分之三无声片流给用户', tone: 'amber' },
        ],
      },
      {
        badge: '尾部硬加ffprobe验双流',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 34, fromY: 50, toX: 74, toY: 48, label: '探针验音画双流与时长', tone: 'teal' },
        callouts: [
          { x: 34, y: 50, labelX: 30, labelY: 22, label: '成片尾部加双流探针硬门槛', tone: 'blue' },
          { x: 74, y: 48, labelX: 72, labelY: 76, label: '必须音视频双流齐且时长平', tone: 'teal' },
        ],
      },
      {
        badge: '哑巴坏片流出率半年归零',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 64, tone: 'green', label: '双流绿灯异常自愈' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '上线半年哑巴坏片流出归零', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '异常空音轨立刻自动重试愈', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：猜坐标按字算秒数',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '停顿改写致音画错开' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '写稿后再凭印象瞎猜坐标框', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '按字数算切换遇停顿全跑偏', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：锁锚点再反测真音',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '真波形驱动精确追光' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '先锁图元确定性锚点再写词', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '成音后ASR反测词级真时刻', tone: 'blue' },
        ],
      },
      {
        badge: '真锚点加真波形才对拍',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '锚点前置波形反校', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '盲估时序叠加误差越滚越大', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '确定性锚点配词级波形对齐', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：低覆盖硬切且不验流',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '错框乱跳且漏哑片' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '对不上词还硬等分瞎切聚光', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '退出码为零直接放行无声片', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：低覆盖降级+验双流',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '降级保底双流质检' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '覆盖率不满六成降级全幅播', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '探针过双流全验再交付', tone: 'blue' },
        ],
      },
      {
        badge: '宁降级全幅绝不乱聚焦',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '门禁降级加双流探针', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '瞎切错位且漏出无声废视频', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '过覆盖门禁配双流探针拦截', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '算字数估停顿拿不准词刻',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '估算字顿拿不准关键词发声', tone: 'amber' },
        ],
      },
      {
        badge: '音素强制对齐到百毫秒内',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'blue', label: '音素词级强制对齐' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 36, label: '反测每词真实起止时间', tone: 'blue' },
        callouts: [
          { x: 70, y: 32, labelX: 66, labelY: 20, label: '音素模型强制对齐真音频波', tone: 'blue' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '词级起止时间缩进百毫秒内', tone: 'teal' },
        ],
      },
      {
        badge: '真音频强制对齐最靠谱',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '音画同步金钥匙' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '对成音跑词级强制对齐最稳', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '散脚本拼动画闪烁跳帧',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '零散时钟驱动运镜易闪跳帧', tone: 'amber' },
        ],
      },
      {
        badge: '整数帧号唯一驱动缩放层',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'teal', label: '确定性帧编号驱动层' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 40, label: '帧号驱动告别时钟抖动', tone: 'teal' },
        callouts: [
          { x: 70, y: 34, labelX: 66, labelY: 20, label: '以整数帧号为唯一输入驱动', tone: 'teal' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '消除亚像素抖动与时钟跳帧', tone: 'blue' },
        ],
      },
      {
        badge: '动画以整数帧为唯一源',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '帧量化丝滑运镜' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '所有视频动画由整数帧驱动', tone: 'green' },
        ],
      },
    ],
  },
};
