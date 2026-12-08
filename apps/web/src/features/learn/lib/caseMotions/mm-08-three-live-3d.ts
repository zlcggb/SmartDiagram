import type { NodeCaseMotionSpec } from './types.ts';

export const mm08ThreeLive3dMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '电商商品页静态多图展台',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '咖啡机电商页只挂静态图', tone: 'amber' },
          { x: 74, y: 38, labelX: 72, labelY: 18, label: '金属与烤漆质感完全看不清', tone: 'red' },
        ],
      },
      {
        badge: '多色切换与材质质感不直观',
        camera: { scale: 1.22, x: 68, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 50, w: 44, h: 64, tone: 'red', label: '色差质感不清致犹豫流失' },
        callouts: [
          { x: 66, y: 36, labelX: 56, labelY: 22, label: '静态照片分不出拉丝与磨砂', tone: 'red' },
          { x: 74, y: 66, labelX: 68, labelY: 78, label: '顾客反复对比后仍犹豫放弃', tone: 'amber' },
        ],
      },
      {
        badge: '开启棚拍光并绑meshclick换肤',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 30, fromY: 50, toX: 74, toY: 46, label: '点选部件实时调色换肤', tone: 'blue' },
        callouts: [
          { x: 30, y: 50, labelX: 28, labelY: 22, label: '一行标签点亮棚拍环境柔光', tone: 'blue' },
          { x: 74, y: 46, labelX: 72, labelY: 76, label: '点击机身实时切色卡与金属度', tone: 'teal' },
        ],
      },
      {
        badge: '360°把玩试配降退货率',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 66, tone: 'green', label: '棚拍高光与换肤丝滑联动' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '拉丝冲煮头高光细节真实可感', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '边转边换色大幅降低退货率', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '工业装配依赖厚重PDF图纸',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '多通阀内部结构层层嵌套', tone: 'amber' },
          { x: 74, y: 40, labelX: 72, labelY: 18, label: '静态二维剖面图看不清装序', tone: 'red' },
        ],
      },
      {
        badge: '密封环与阀芯装向极易看错',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 52, w: 44, h: 62, tone: 'red', label: '内部装配盲区与改版隐患' },
        callouts: [
          { x: 68, y: 36, labelX: 58, labelY: 22, label: '新人常把高压密封环方向装反', tone: 'red' },
          { x: 72, y: 68, labelX: 66, labelY: 80, label: '改模型坐标易穿模难肉眼察觉', tone: 'amber' },
        ],
      },
      {
        badge: 'toggleTransform拆解加四视图',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 48, label: '一键轴向拆解并出四视图', tone: 'teal' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '调用动作一键平滑炸开装配体', tone: 'blue' },
          { x: 74, y: 48, labelX: 72, labelY: 76, label: '命令行无头出前顶右透四视图', tone: 'teal' },
        ],
      },
      {
        badge: '零穿模出库且巡检效率翻倍',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 64, tone: 'green', label: '爆炸拆解与四视图双重过检' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '点选阀芯法兰立刻显示结构名', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '四视图自动验收挡住穿模错位', tone: 'teal' },
        ],
      },
    ],
    'case-3': [
      {
        badge: 'PC端想试摆真实桌面尺寸',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '网页挑好配色想看放桌效果', tone: 'amber' },
          { x: 74, y: 38, labelX: 72, labelY: 18, label: '双端AR导流各自重写极易断链', tone: 'red' },
        ],
      },
      {
        badge: '导出静态模型进AR点击哑火',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 50, w: 44, h: 64, tone: 'red', label: '桌面AR哑火与比例漂移区' },
        callouts: [
          { x: 66, y: 36, labelX: 56, labelY: 22, label: '另导静态文件后交互全丢失', tone: 'red' },
          { x: 74, y: 66, labelX: 68, labelY: 78, label: '安卓苹果还要拆两套跳转逻辑', tone: 'amber' },
        ],
      },
      {
        badge: '开启ar属性并编入交互行为图',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 46, label: '一行属性直达真实桌面AR', tone: 'blue' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '标签加上ar覆盖双端原生模式', tone: 'blue' },
          { x: 74, y: 46, labelX: 72, labelY: 76, label: '交互行为编进标准模型扩展图', tone: 'teal' },
        ],
      },
      {
        badge: '1:1落桌投影且依然可点选',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 66, tone: 'green', label: '真实桌面AR光影尺寸精准' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '手机一键摆上真实工位桌面', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: 'AR实景里照样点按切换状态', tone: 'teal' },
        ],
      },
    ],
    'case-4': [
      {
        badge: '2D架构框线密集成蜘蛛网',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '网关与多GPU推理集群拓扑', tone: 'amber' },
          { x: 74, y: 40, labelX: 72, labelY: 18, label: '平面连线交叉挤在一起看不清', tone: 'red' },
        ],
      },
      {
        badge: '讲不清层级纵深与调用流向',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 52, w: 44, h: 62, tone: 'red', label: '汇报演示缺少立体分层感' },
        callouts: [
          { x: 68, y: 36, labelX: 58, labelY: 22, label: '接入网关存储三层全挤在平面', tone: 'red' },
          { x: 72, y: 68, labelX: 66, labelY: 80, label: '汇报时点不开单个节点看指标', tone: 'amber' },
        ],
      },
      {
        badge: '立体分层拓扑加meshclick联动',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 48, label: 'Z轴分层拓扑接通节点点击', tone: 'teal' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '用立体塔台与光点标出请求流', tone: 'blue' },
          { x: 74, y: 48, labelX: 72, labelY: 76, label: '点中网关或向量库联动右卡片', tone: 'teal' },
        ],
      },
      {
        badge: '自由旋转讲解架构一目了然',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 64, tone: 'green', label: '3D网关拓扑可转可点可拆' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '自由推拉视角讲清扇出链路', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '点哪个集群节点就亮对应指标', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：缺棚拍光变死黑塑料模',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '死黑灰暗塑料感白模区' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '没挂环境贴图表面死黑一片', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '粗糙度默认拉满像廉价塑料', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：棚拍HDR柔光加PBR调校',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '棚拍HDRI金属高光立现' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '开启studio柔光出自然反射带', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '区分金属度粗糙度显真实质感', tone: 'blue' },
        ],
      },
      {
        badge: '环境光配PBR参数才出真质感',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '棚拍HDR加PBR材质升级', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '无环境光和高粗糙度像塑料块', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '棚拍柔光加金属度立现高级感', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：手写200行胶水与裸脚本',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '200行胶水难护且缺AR出口' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '手动拼相机灯光射线易写炸', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '换手机AR还要从头重写一遍', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：一行标签配标准事件回调',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '声明式组件加meshclick联动' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '标签自带轨道柔光与沙盒保护', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '标准点击事件直接联动React', tone: 'blue' },
        ],
      },
      {
        badge: '声明式组件收口90%样板代码',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '声明式组件替代手写胶水', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '手写200行模板维护成本极高', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '一行标签接好点击拆解与AR', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: 'Google Live 3D Studio痛点',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '手写3D既重又不跨端难验收', tone: 'amber' },
        ],
      },
      {
        badge: '轻量组件+行为图+CLI四视图',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'blue', label: 'three-live实战交付全家桶' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 36, label: '声明式组件直出三端', tone: 'blue' },
        callouts: [
          { x: 70, y: 32, labelX: 66, labelY: 20, label: '零依赖PBR内核自带棚拍HDR', tone: 'blue' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '配行为图编译与CLI四视图验图', tone: 'teal' },
        ],
      },
      {
        badge: '从1行标签到CI回归一条龙',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '声明式展示与CLI验收闭环' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '业务只需管换肤与交互逻辑', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: 'Google XR Blocks解决空间交互',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '头显手势与空间UI缺轻基座', tone: 'amber' },
        ],
      },
      {
        badge: '手势追踪+空间UI+Gemini联动',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'teal', label: 'WebXR空间交互与桌面模拟器' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 40, label: '承接3D资产进入空间交互', tone: 'teal' },
        callouts: [
          { x: 70, y: 34, labelX: 66, labelY: 20, label: '内置手势追踪与空间面板UI', tone: 'teal' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '接通多模态感知跑AI空间原型', tone: 'blue' },
        ],
      },
      {
        badge: '展示展台与沉浸空间各司其职',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: 'three-live与xrblocks生态接力' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '先用three-live落展台再进XR', tone: 'green' },
        ],
      },
    ],
  },
};
