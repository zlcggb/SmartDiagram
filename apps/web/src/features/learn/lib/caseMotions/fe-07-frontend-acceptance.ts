import type { NodeCaseMotionSpec } from './types.ts';

export const fe07FrontendAcceptanceMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '构建全绿却上线翻车',
        camera: { scale: 1.03, x: 52, y: 52, drift: 'in' },
        callouts: [
          { x: 50, y: 42, labelX: 46, labelY: 16, label: '静态构建绿灯以为万事大吉', tone: 'amber' },
          { x: 78, y: 68, labelX: 76, labelY: 20, label: '手机窄屏发送按钮被浮层盖死', tone: 'red' },
        ],
      },
      {
        badge: '移动端遮挡盲区',
        camera: { scale: 1.24, x: 76, y: 68, drift: 'right' },
        spotlight: { x: 78, y: 68, rx: 22, ry: 28 },
        focusBox: { x: 79, y: 72, w: 28, h: 34, tone: 'red', label: '浮层遮住发送' },
        callouts: [
          { x: 83, y: 68, labelX: 74, labelY: 36, label: '快捷提示条飘起盖住按钮大半', tone: 'red' },
          { x: 79, y: 82, labelX: 46, labelY: 84, label: '从未在真手机窄屏点按过一次', tone: 'amber' },
        ],
      },
      {
        badge: '真浏览器双端巡检',
        camera: { scale: 1.2, x: 58, y: 68, drift: 'in' },
        spotlight: { x: 58, y: 72, rx: 26, ry: 26 },
        arrow: { fromX: 46, fromY: 77, toX: 57, toY: 76, label: '按语义实测点击', tone: 'teal' },
        callouts: [
          { x: 24, y: 32, labelX: 28, labelY: 16, label: '派巡检机器人打开真浏览器点', tone: 'blue' },
          { x: 59, y: 76, labelX: 66, labelY: 34, label: '实测手机窄屏按语义名能点中', tone: 'teal' },
        ],
      },
      {
        badge: '双端零红灯稳交付',
        camera: { scale: 1.03, x: 54, y: 54, drift: 'in' },
        focusBox: { x: 86, y: 58, w: 24, h: 42, tone: 'green', label: '双端验收过关' },
        callouts: [
          { x: 59, y: 76, labelX: 48, labelY: 20, label: '自测发现遮挡当场调好层级', tone: 'green' },
          { x: 86, y: 58, labelX: 80, labelY: 22, label: '桌面手机全通且零报错才交差', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '测试慢等 90 秒还烧钱',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 56, y: 44, labelX: 46, labelY: 14, label: '流水线每次直连真实云端模型', tone: 'amber' },
          { x: 87, y: 58, labelX: 80, labelY: 20, label: '单轮耗近两分钟还烧掉额度', tone: 'red' },
        ],
      },
      {
        badge: '又慢又贵还天天误报',
        camera: { scale: 1.2, x: 68, y: 56, drift: 'right' },
        spotlight: { x: 68, y: 58, rx: 32, ry: 28 },
        focusBox: { x: 87, y: 60, w: 24, h: 46, tone: 'red', label: '烧钱易误报' },
        callouts: [
          { x: 51, y: 64, labelX: 46, labelY: 82, label: '模型换个句式正则就随机挂红', tone: 'red' },
          { x: 87, y: 62, labelX: 78, labelY: 24, label: '烧费高又误报，被迫删光测试', tone: 'red' },
        ],
      },
      {
        badge: '本地拦截假吐字回放',
        camera: { scale: 1.2, x: 52, y: 56, drift: 'in' },
        spotlight: { x: 52, y: 56, rx: 30, ry: 30 },
        arrow: { fromX: 35, fromY: 64, toX: 46, toY: 54, label: '本地拦截响应', tone: 'blue' },
        callouts: [
          { x: 31, y: 68, labelX: 30, labelY: 22, label: '用路由拦截请求不连真实模型', tone: 'blue' },
          { x: 57, y: 52, labelX: 60, labelY: 20, label: '手写固定模拟分片稳定演习', tone: 'teal' },
        ],
      },
      {
        badge: '耗时从 90 秒降至 2 秒',
        camera: { scale: 1.03, x: 54, y: 52, drift: 'in' },
        focusBox: { x: 88, y: 58, w: 22, h: 42, tone: 'green', label: '2 秒零费通过' },
        callouts: [
          { x: 57, y: 52, labelX: 48, labelY: 16, label: '零额度支出稳测流式半截中断', tone: 'green' },
          { x: 88, y: 58, labelX: 80, labelY: 22, label: '单次验收九十秒降到两秒出果', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑做法：直连真模型',
        camera: { scale: 1.22, x: 26, y: 48, drift: 'left' },
        spotlight: { x: 26, y: 48, rx: 24, ry: 40 },
        focusBox: { x: 26, y: 68, w: 40, h: 36, tone: 'red', label: '直连飘红翻车' },
        callouts: [
          { x: 26, y: 24, labelX: 26, labelY: 10, label: '自动化测试直连真实收费模型', tone: 'amber' },
          { x: 15, y: 67, labelX: 28, labelY: 90, label: '回答随机变化靠猜意思必误报', tone: 'red' },
        ],
      },
      {
        badge: '稳妥做法：固定假吐字流',
        camera: { scale: 1.22, x: 76, y: 48, drift: 'right' },
        spotlight: { x: 77, y: 48, rx: 23, ry: 38 },
        focusBox: { x: 77, y: 27, w: 40, h: 20, tone: 'green', label: '固定流式分片' },
        callouts: [
          { x: 77, y: 27, labelX: 74, labelY: 12, label: '拦截请求返回固定模拟流事件', tone: 'blue' },
          { x: 66, y: 67, labelX: 74, labelY: 90, label: '断网零花费秒跑，边界全能测', tone: 'green' },
        ],
      },
      {
        badge: '假吐字演习快稳省钱',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 43, fromY: 27, toX: 59, toY: 27, label: '模拟流替代真调', tone: 'teal' },
        callouts: [
          { x: 26, y: 68, labelX: 25, labelY: 90, label: '真模型又慢又漂移天天误报', tone: 'red' },
          { x: 77, y: 68, labelX: 75, labelY: 90, label: '固定流式演习秒跑且零支出', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑做法：只看静态构建',
        camera: { scale: 1.22, x: 24, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 50, rx: 22, ry: 36 },
        focusBox: { x: 24, y: 66, w: 36, h: 16, tone: 'red', label: '静态构建盲区' },
        callouts: [
          { x: 14, y: 31, labelX: 26, labelY: 12, label: '只看构建通过提示就直接合并', tone: 'amber' },
          { x: 11, y: 66, labelX: 25, labelY: 88, label: '弹窗遮挡和白屏报错全查不出', tone: 'red' },
        ],
      },
      {
        badge: '稳妥做法：真浏览器走查',
        camera: { scale: 1.22, x: 74, y: 52, drift: 'right' },
        spotlight: { x: 74, y: 52, rx: 24, ry: 38 },
        focusBox: { x: 74, y: 73, w: 46, h: 32, tone: 'green', label: '控制台零红灯' },
        callouts: [
          { x: 84, y: 42, labelX: 74, labelY: 10, label: '派巡检工具在真浏览器实操点', tone: 'blue' },
          { x: 58, y: 78, labelX: 74, labelY: 92, label: '桌面手机无溢出且零报错亮灯', tone: 'green' },
        ],
      },
      {
        badge: '红灯归零才准交付',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 41, fromY: 50, toX: 54, toY: 38, label: '真店巡检替代盲信', tone: 'teal' },
        callouts: [
          { x: 24, y: 66, labelX: 24, labelY: 88, label: '静态编译只查拼写不管点不动', tone: 'red' },
          { x: 74, y: 73, labelX: 75, labelY: 10, label: '实操路径加零报错才算交差', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '看不见浏览器现场瞎交差',
        camera: { scale: 1.12, x: 48, y: 52, drift: 'in' },
        spotlight: { x: 56, y: 52, rx: 32, ry: 28 },
        callouts: [
          { x: 48, y: 59, labelX: 46, labelY: 14, label: 'AI 看不见遮挡与报错盲报完工', tone: 'amber' },
        ],
      },
      {
        badge: '无障碍树巡检双端界面',
        camera: { scale: 1.2, x: 64, y: 58, drift: 'right' },
        spotlight: { x: 64, y: 60, rx: 32, ry: 28 },
        focusBox: { x: 48, y: 59, w: 26, h: 26, tone: 'blue', label: '无障碍清单定位' },
        arrow: { fromX: 58, fromY: 62, toX: 78, toY: 70, label: '顺检手机端', tone: 'teal' },
        callouts: [
          { x: 48, y: 59, labelX: 44, labelY: 16, label: '拆出无障碍目录按人话名点击', tone: 'blue' },
          { x: 86, y: 74, labelX: 78, labelY: 28, label: '同时走查手机端并盯死控制台', tone: 'teal' },
        ],
      },
      {
        badge: '改完先自检巡店再交差',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 64, y: 56, w: 58, h: 66, tone: 'green', label: '自巡店十倍靠谱' },
        callouts: [
          { x: 48, y: 59, labelX: 50, labelY: 12, label: '先自己开门巡店比肉眼靠谱十倍', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '真调模型测交互又慢又贵',
        camera: { scale: 1.12, x: 46, y: 58, drift: 'in' },
        spotlight: { x: 46, y: 62, rx: 30, ry: 28 },
        callouts: [
          { x: 41, y: 70, labelX: 46, labelY: 14, label: '回归测真模型费钱且回答飘移', tone: 'amber' },
        ],
      },
      {
        badge: '本地拦截假吐字回归',
        camera: { scale: 1.2, x: 68, y: 44, drift: 'right' },
        spotlight: { x: 68, y: 42, rx: 28, ry: 30 },
        focusBox: { x: 68, y: 27, w: 50, h: 16, tone: 'blue', label: '可控模拟 SSE 流' },
        arrow: { fromX: 68, fromY: 36, toX: 68, toY: 46, label: '本地直喂假流', tone: 'blue' },
        callouts: [
          { x: 68, y: 27, labelX: 68, labelY: 10, label: '拦截模型请求直返可控假流', tone: 'blue' },
          { x: 68, y: 54, labelX: 68, labelY: 74, label: '零成本测遍打字半截卡和停止', tone: 'teal' },
        ],
      },
      {
        badge: '假吐字演习稳且不花一分钱',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 82, y: 77, w: 28, h: 30, tone: 'green', label: '秒级零费回归' },
        callouts: [
          { x: 68, y: 42, labelX: 56, labelY: 12, label: '假吐字演习测界面稳又不花钱', tone: 'green' },
        ],
      },
    ],
  },
};
