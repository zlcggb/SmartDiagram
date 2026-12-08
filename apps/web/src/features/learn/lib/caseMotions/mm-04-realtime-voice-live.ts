import type { NodeCaseMotionSpec } from './types.ts';

export const mm04RealtimeVoiceLiveMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '串行四段接力像卫星电话',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 24, y: 44, labelX: 26, labelY: 20, label: '英语陪练走四段串行语音链路', tone: 'amber' },
          { x: 76, y: 36, labelX: 72, labelY: 18, label: '说完干等三秒多才出声音', tone: 'red' },
        ],
      },
      {
        badge: '延迟3.4秒且打断还要傻等',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 50, w: 44, h: 64, tone: 'red', label: '串行高延时煞不住' },
        callouts: [
          { x: 66, y: 36, labelX: 56, labelY: 22, label: '首音延迟高达三点四秒卡顿', tone: 'red' },
          { x: 74, y: 66, labelX: 68, labelY: 78, label: '打断纠正必须等长点评念完', tone: 'amber' },
        ],
      },
      {
        badge: '全双工+秒清播放+截断',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 46, label: '双向流清队列报实播', tone: 'blue' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '迁移到全双工双向实时会话', tone: 'blue' },
          { x: 74, y: 46, labelX: 72, labelY: 76, label: '毫秒清队列并报实播毫秒截断', tone: 'teal' },
        ],
      },
      {
        badge: '首音380ms百毫秒静音',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 66, tone: 'green', label: '丝滑抢话会话翻倍' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '首音延迟压进三百八十毫秒', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '插话百五毫秒静音时长翻倍', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '车载免提外放引发回声',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '车载客厅免提外放无耳机聊', tone: 'amber' },
          { x: 74, y: 40, labelX: 72, labelY: 18, label: '喇叭声立刻回流进麦克风里', tone: 'red' },
        ],
      },
      {
        badge: '刚吐两字就自断陷入死寂',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 52, w: 44, h: 62, tone: 'red', label: '回声误触发自打断' },
        callouts: [
          { x: 68, y: 36, labelX: 58, labelY: 22, label: '把自个喇叭声当成真人插话', tone: 'red' },
          { x: 72, y: 68, labelX: 66, labelY: 80, label: '刚念两个字瞬间闭嘴死寂', tone: 'amber' },
        ],
      },
      {
        badge: '开AEC降噪并抬高播音门限',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 34, fromY: 50, toX: 74, toY: 48, label: '硬件消回声加双态门限', tone: 'teal' },
        callouts: [
          { x: 34, y: 50, labelX: 30, labelY: 22, label: '采集强开硬件AEC消回声', tone: 'blue' },
          { x: 74, y: 48, labelX: 72, labelY: 76, label: '播音期间动态抬高唤醒门槛', tone: 'teal' },
        ],
      },
      {
        badge: '误打断率从45%降至1%内',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 64, tone: 'green', label: '外放稳健且真人秒停' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '回声误打断压到百分之一内', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '真人真开口照样一秒拦停', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：只停后端不清队列',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '旧队列继续播叠音' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '打断只发取消没清本地队列', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '喇叭继续念出两秒残留声音', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：开口毫秒先清队列',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '端侧先静音再报中断' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '端侧触发立即清空播放缓冲', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '丢弃旧轮次迟到包再报截断', tone: 'blue' },
        ],
      },
      {
        badge: '开口即静音才算真打断',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '先清本地播放再通知', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '本地缓存不清空听着没反应', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '秒清队列实现零叠音瞬停', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：未播台词留进记忆',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '上下文记忆假装已听' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '没放出的后半截全留进历史', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '下轮误以为听过造成逻辑乱', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：按实播毫秒裁历史',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '只记真正放进耳的话' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '传实播毫秒数精准截断记忆', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '只把真播出的字留进上下文', tone: 'blue' },
        ],
      },
      {
        badge: '截断未播维持多轮对齐',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '上报实播截断未听部分', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '保留未播内容致下轮认知错', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '精确裁齐上下文保逻辑一致', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '纯WebSocket弱网抖动难控',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '纯TCP传音频弱网丢包卡顿', tone: 'amber' },
        ],
      },
      {
        badge: 'WebRTC抗丢包配VAD调度',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'blue', label: 'WebRTC实时音轨底座' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 36, label: 'UDP抗丢包内置打断', tone: 'blue' },
        callouts: [
          { x: 70, y: 32, labelX: 66, labelY: 20, label: '走WebRTC底层抗公网丢包', tone: 'blue' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '内置Silero抢话与回声控制', tone: 'teal' },
        ],
      },
      {
        badge: '严肃语音首选WebRTC',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '低抖稳连实时通道' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '实时语音优先WebRTC扛弱网', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '手写异步状态机耦合易崩',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '手写音视频中断状态机易错', tone: 'amber' },
        ],
      },
      {
        badge: 'Frame管线统一广播控制帧',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'teal', label: '双向Frame流编排器' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 40, label: '高优打断帧贯穿管线', tone: 'teal' },
        callouts: [
          { x: 70, y: 34, labelX: 66, labelY: 20, label: '音频帧与控制帧串成双向流', tone: 'teal' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '打断控制帧高优广播清缓冲', tone: 'blue' },
        ],
      },
      {
        badge: '高优打断帧解耦状态重置',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '解耦清缓冲与截断' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '打断帧高优广播解耦状态机', tone: 'green' },
        ],
      },
    ],
  },
};
