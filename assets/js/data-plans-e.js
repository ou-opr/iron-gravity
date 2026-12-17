/* v2.0 · 供一般成年人选用的示例课表，可复制调整。组次是编排示例。 */
window.FIT_PLANS = window.FIT_PLANS || [];
window.FIT_PLANS.push({
  id:"dumbbell-duo", name:"双日哑铃全身", en:"Dumbbell Duo",
  level:"入门", freq:"每周 2 天", duration:"4 周", goal:"熟悉全身基本动作",
  desc:"一对哑铃、一张稳固的训练凳和一块空地。两节课轮换练习蹲、推、拉与髋部动作。",
  fit:"每周能安排两天、有哑铃和训练凳的成年人",
  schedule:[
    {day:"周二",label:"全身 A · 蹲与水平推",items:[
      {ex:"goblet-squat",sets:"2×8–10"},{ex:"db-bench",sets:"2×8–10"},
      {ex:"db-row",sets:"2×8–10/侧"},{ex:"glute-bridge",sets:"2×10–12"},
      {ex:"dead-bug",sets:"2×8/侧"}]},
    {day:"周六",label:"全身 B · 肩推与单腿",items:[
      {ex:"reverse-lunge",sets:"2×8/侧"},{ex:"db-shoulder-press",sets:"2×8–10"},
      {ex:"db-row",sets:"2×8–10/侧"},{ex:"pushup",sets:"2×8"},
      {ex:"bird-dog",sets:"2×8/侧"}]}
  ],
  progress:["第 1 周先熟悉动作和器械，记录实际完成的次数。","第 2–3 周在动作稳定的前提下逐步接近次数上限。","第 4 周对比日志，再决定是否调整负重。"],
  notes:["日期可调整，避免把两次全身训练挤到同一天。","使用稳固的训练凳。没有合适的支撑时，先在动作详情中查看替代动作。"]
},{
  id:"machine-basics",name:"器械起步",en:"Machine Foundations",
  level:"入门",freq:"每周 2 天",duration:"4 周",goal:"熟悉器械与动作控制",
  desc:"围绕腿举、下拉、划船和夹胸安排两次全身训练。每次只用少量器械，配合徒手核心动作。",
  fit:"想在健身房从固定器械和绳索开始的成年人",
  schedule:[
    {day:"周一",label:"器械 A · 腿举与下拉",items:[
      {ex:"leg-press",sets:"2×8–12"},{ex:"lat-pulldown",sets:"2×8–12"},
      {ex:"pec-deck",sets:"2×8–12"},{ex:"face-pull",sets:"2×10–12"},
      {ex:"dead-bug",sets:"2×8/侧"}]},
    {day:"周四",label:"器械 B · 屈膝与划船",items:[
      {ex:"leg-press",sets:"2×8–12"},{ex:"leg-curl",sets:"2×8–12"},
      {ex:"seated-row",sets:"2×8–12"},{ex:"pec-deck",sets:"2×8–12"},
      {ex:"bird-dog",sets:"2×8/侧"}]}
  ],
  progress:["第 1 周用备注记下座椅、靠背与滚垫的位置。","第 2–3 周优先保持动作幅度一致，再逐渐增加次数。","第 4 周复盘同一台器械上的训练记录。"],
  notes:["器械型号和配重刻度各有差异，不同机器的数字不宜直接比较。","首次使用请查看器械说明，不确定时请场馆人员演示。"]
});
