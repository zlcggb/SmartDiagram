import type { NodeCaseMotionSpec } from './types.ts';

export const mm06EdgeVisionCoachMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '连续视频直传云端大模型',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 24, y: 44, labelX: 26, labelY: 20, label: '网页端姿态手部实时教练', tone: 'amber' },
          { x: 76, y: 36, labelX: 72, labelY: 18, label: '摄像头抽帧持续直推云端看', tone: 'red' },
        ],
      },
      {
        badge: '烧钱且建议滞后两三个节拍',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 50, w: 44, h: 64, tone: 'red', label: '高带宽高费用堵车区' },
        callouts: [
          { x: 66, y: 36, labelX: 56, labelY: 22, label: '每分钟消耗巨量视觉账单', tone: 'red' },
          { x: 74, y: 66, labelX: 68, labelY: 78, label: '网络微波动反馈滞后两三拍', tone: 'amber' },
        ],
      },
      {
        badge: '端侧30fps算角+2×2拼图',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 46, label: '峰值截四帧拼图上云', tone: 'blue' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '本地MediaPipe算骨骼角', tone: 'blue' },
          { x: 74, y: 46, labelX: 72, labelY: 76, label: '峰值窗口拼四格附角度上云', tone: 'teal' },
        ],
      },
      {
        badge: '省95%费用每次几分钱',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 66, tone: 'green', label: '踩准节拍流式纠偏' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '砍掉九成五带宽与模型账单', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '流式点评踩准节奏实时弹出', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '单张静态图审康复抬臂',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '康复程序需抓代偿与早落', tone: 'amber' },
          { x: 74, y: 40, labelX: 72, labelY: 18, label: '每次只传一张静态图问模型', tone: 'red' },
        ],
      },
      {
        badge: '分不清正在抬还是已下落',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 52, w: 44, h: 62, tone: 'red', label: '缺失运动方向频繁误报' },
        callouts: [
          { x: 68, y: 36, labelX: 58, labelY: 22, label: '静态手臂悬空看不清起落向', tone: 'red' },
          { x: 72, y: 68, labelX: 66, labelY: 80, label: '频误报没举到位困惑患者', tone: 'amber' },
        ],
      },
      {
        badge: '1秒环形缓冲拼2×2网格',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 34, fromY: 50, toX: 74, toY: 48, label: '折返取四帧带号拼图', tone: 'teal' },
        callouts: [
          { x: 34, y: 50, labelX: 30, labelY: 22, label: '本地留存一秒环形历史帧池', tone: 'blue' },
          { x: 74, y: 48, labelX: 72, labelY: 76, label: '折返抽四帧标序号拼2×2', tone: 'teal' },
        ],
      },
      {
        badge: '单图价格信息密度升4倍',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 64, tone: 'green', label: '看穿起落轨迹零误判' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '看准起落折返准确率飙升', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '单次信息增四倍价格却不变', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：半秒截图狂推云端',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '九五成废帧白烧费' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '每半秒截高清原图直推云端', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '站立休息平庸帧全交视觉费', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：本地算角达峰上报',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '零费追踪低频精诊' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '端侧免费跑满三十帧骨骼角', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '只达峰或越界才拼图上云', tone: 'blue' },
        ],
      },
      {
        badge: '端侧过滤砍掉数量级成本',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '骨骼门控省九五成费', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '无脑推流九五成帧无价值', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '本地门控兼顾零延与强隐私', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：孤零零传1张瞬态照',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '丢运动方向误判率高' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '触发后只截单张瞬间照送审', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '看不出正在下蹲还是已起身', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：四帧编号2×2时序图',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '单图价带全过程轨迹' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '取前中峰后四帧拼带号网格', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '一次调用看穿完整发力轨迹', tone: 'blue' },
        ],
      },
      {
        badge: '四格过程图补齐时序语境',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '单图价补齐动作时序', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '静态单帧缺方向和转折过程', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '时序拼图精准判动作好坏', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '高频骨骼表情上云扛不住',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '高频骨骼与手势上云成本炸', tone: 'amber' },
        ],
      },
      {
        badge: '浏览器本地跑满30fps关键点',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'blue', label: '端侧WebGPU关键点' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 36, label: '本地零元算三维关键点', tone: 'blue' },
        callouts: [
          { x: 70, y: 32, labelX: 66, labelY: 20, label: '浏览器本地三十帧算关键点', tone: 'blue' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '零服务器算力算出夹角速度', tone: 'teal' },
        ],
      },
      {
        badge: '确定性端侧指标别花钱猜',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '本地免费算坐标角度' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '本地能算清的角绝不问云端', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '除骨骼外还需本地目标预筛',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '端侧常缺本地目标检测滤网', tone: 'amber' },
        ],
      },
      {
        badge: 'ONNX与WebGPU端侧推',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'teal', label: '浏览器WebGPU推理沙箱' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 40, label: '浏览器内跑轻量视觉网', tone: 'teal' },
        callouts: [
          { x: 70, y: 34, labelX: 66, labelY: 20, label: '借助WebGPU浏览器跑模型', tone: 'teal' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '先做本地目标与特征预筛门', tone: 'blue' },
        ],
      },
      {
        badge: '本地WebGPU做第一道滤网',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '端侧过滤云端精诊' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '浏览器算力滤网减负云旗舰', tone: 'green' },
        ],
      },
    ],
  },
};
