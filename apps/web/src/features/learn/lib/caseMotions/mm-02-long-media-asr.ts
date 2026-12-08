import type { NodeCaseMotionSpec } from './types.ts';

export const mm02LongMediaAsrMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '1.4GB录播课整包硬拖',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 24, y: 44, labelX: 26, labelY: 20, label: '千兆级两小时课要出讲义', tone: 'amber' },
          { x: 76, y: 36, labelX: 72, labelY: 18, label: '整包下载单线程硬等转写', tone: 'red' },
        ],
      },
      {
        badge: '下载超时爆盘耗时18分',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 50, w: 44, h: 64, tone: 'red', label: '单线程拖包卡死区' },
        callouts: [
          { x: 66, y: 36, labelX: 56, labelY: 22, label: '大文件频频下载超时爆磁盘', tone: 'red' },
          { x: 74, y: 66, labelX: 68, labelY: 78, label: '单路跑完两小时竟等十八分', tone: 'amber' },
        ],
      },
      {
        badge: '流式抽音+VAD八路并发',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 46, label: '16k单声道八路并发', tone: 'blue' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '流式抽出16k单声道音轨', tone: 'blue' },
          { x: 74, y: 46, labelX: 72, labelY: 76, label: 'Silero静音切片八路并发', tone: 'teal' },
        ],
      },
      {
        badge: '带宽省93%缩到45秒',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 66, tone: 'green', label: '45秒对齐入库' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '传输带宽直降九成三不占盘', tone: 'teal' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '两小时课四十五秒对齐完成', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '60秒死切劈中型号剂量',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '讲座整分处常连续报型号', tone: 'amber' },
          { x: 74, y: 40, labelX: 72, labelY: 18, label: '死写每六十秒机械砍一刀', tone: 'red' },
        ],
      },
      {
        badge: '15%切点腰斩词汇听歪',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 52, w: 44, h: 62, tone: 'red', label: '边界腰斩错字区' },
        callouts: [
          { x: 68, y: 36, labelX: 58, labelY: 22, label: '一成半边界直接劈中单词', tone: 'red' },
          { x: 72, y: 68, labelX: 66, labelY: 80, label: '前后两片各自听歪人肉校对', tone: 'amber' },
        ],
      },
      {
        badge: '弹性±15秒搜静音凹槽',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 34, fromY: 50, toX: 74, toY: 48, label: '静音谷下刀加偏移还原', tone: 'teal' },
        callouts: [
          { x: 34, y: 50, labelX: 30, labelY: 22, label: '弹性窗专找三百毫秒静音谷', tone: 'blue' },
          { x: 74, y: 48, labelX: 72, labelY: 76, label: '局部时刻加上切片起始偏移', tone: 'teal' },
        ],
      },
      {
        badge: '零断词且误差0.1秒内',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 64, tone: 'green', label: '型号剂量一字不差' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '跨切片腰斩断词彻底归零', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '全局进度条误差零点一秒内', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：整包拖1GB高清视频',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '画面冗余撑爆接口' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '先下千兆完整视频占满盘', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '超25兆载荷限制直接报错', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：流式剥离16k单声道',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '轻量纯音轨管道' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: 'FFmpeg流式直接丢画面', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '只抽16kHz单声道瘦身', tone: 'blue' },
        ],
      },
      {
        badge: '甩掉九成冗余再转写',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '剥离视频瘦身九成', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '语音识别根本不看视频画面', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '流式抽单声道省下九成体积', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：死切60s漏加偏移',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '断词兼时间轴叠0秒' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '写死每六十秒硬切必断词', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '拼稿忘加偏移全叠回零分钟', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：静音谷切加偏移累加',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '完整语句严丝合缝' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '弹性窗内专挑静音凹槽剪', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '每段局部时间全加上起始秒', tone: 'blue' },
        ],
      },
      {
        badge: '不腰斩也不错位',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '静音切分加偏移还原', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '硬切腰斩且丢全局时间刻度', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '凹槽切加偏移对齐双人轴', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '音量阈值遇底噪切得碎',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '固定切腰斩且音量阈值抗噪差', tone: 'amber' },
        ],
      },
      {
        badge: '2MB轻模型毫秒找停顿',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'blue', label: '轻量流式人声检测' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 36, label: '边读边找静音停顿', tone: 'blue' },
        callouts: [
          { x: 70, y: 32, labelX: 66, labelY: 20, label: '两兆轻量模型毫秒找准人声', tone: 'blue' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '支持流式边读边切出静音谷', tone: 'teal' },
        ],
      },
      {
        badge: '零算力成本保住边界词',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '先过VAD再分片' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '切长音前先用VAD找停顿', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '原版推理慢吃显存易排队',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '原版显存大并发任务易阻塞', tone: 'amber' },
        ],
      },
      {
        badge: 'CTranslate2量化批推理',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'teal', label: '批处理高并发后端' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 40, label: '滤静音提速扛高并发', tone: 'teal' },
        callouts: [
          { x: 70, y: 34, labelX: 66, labelY: 20, label: '量化重写提速数倍省显存', tone: 'teal' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '内置VAD滤空白加批推理', tone: 'blue' },
        ],
      },
      {
        badge: '选量化批推后端扛吞吐',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '并发ASR稳定吞吐' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '自建并发选量化批推后端', tone: 'green' },
        ],
      },
    ],
  },
};
