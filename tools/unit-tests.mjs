#!/usr/bin/env node
/* tools/unit-tests.mjs —— 纯函数单元测试（零框架，node:assert）
 *
 * 覆盖 assets/js/calc.js：BMR / 目标热量 / 宏量分配 / Epley 1RM / 周起始 / 容量统计。
 * 这些公式以前只能靠端到端冒烟「点一遍」，边界值（碳水为负、周日跨周、r=15）完全没有断言。
 *
 * 用法：node tools/unit-tests.mjs     退出码 0 = 全过
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const C = require(path.join(root, "assets/js/calc.js"));

let passed = 0, failed = 0;
function t(name, fn) {
  try { fn(); passed++; console.log("  ✓ " + name); }
  catch (e) { failed++; console.log("  ✗ " + name + " — " + e.message); }
}
const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `期望 ${b}，实际 ${a}`);

console.log("calc.js 单元测试\n" + "─".repeat(50));

/* ---- Mifflin-St Jeor ---- */
t("BMR：男 70kg / 175cm / 25 岁 = 1673.75", () => near(C.bmr({ sex: "m", wt: 70, ht: 175, age: 25 }), 1673.75));
t("BMR：女 55kg / 162cm / 30 岁 = 1246.5", () => near(C.bmr({ sex: "f", wt: 55, ht: 162, age: 30 }), 55 * 10 + 162 * 6.25 - 30 * 5 - 161));
t("BMR：缺参数不产生 NaN", () => { const v = C.bmr({}); assert.ok(Number.isFinite(v)); });
t("BMR：男女差 = 166 kcal", () => near(C.bmr({ sex: "m", wt: 60, ht: 170, age: 20 }) - C.bmr({ sex: "f", wt: 60, ht: 170, age: 20 }), 166));

/* ---- 目标热量 ---- */
t("目标热量：维持不变", () => assert.equal(C.targetKcal(2000, "maintain"), 2000));
t("目标热量：减脂 = -20%", () => assert.equal(C.targetKcal(2000, "cut"), 1600));
t("目标热量：增肌 = +12%", () => assert.equal(C.targetKcal(2000, "bulk"), 2240));
t("目标热量：四舍五入", () => assert.equal(C.targetKcal(2001.6, "cut"), 1601));

/* ---- 宏量 ---- */
t("宏量：减脂蛋白 2.2 g/kg、脂肪 0.9 g/kg", () => {
  const m = C.macros(1800, 70, "cut");
  assert.equal(m.protein, 154);
  assert.equal(m.fat, 63);
});
t("宏量：维持蛋白 1.8 g/kg、脂肪 1.0 g/kg", () => {
  const m = C.macros(2200, 70, "maintain");
  assert.equal(m.protein, 126);
  assert.equal(m.fat, 70);
});
t("宏量：碳水吃剩余热量", () => {
  const m = C.macros(2200, 70, "maintain");
  assert.equal(m.carb, Math.round((2200 - 126 * 4 - 70 * 9) / 4));
});
t("宏量：热量很低时碳水不为负（clamp 到 0）", () => {
  const m = C.macros(600, 120, "cut");
  assert.equal(m.carb, 0);
  assert.ok(m.protein * 4 + m.fat * 9 > 600, "此例蛋白+脂肪本身已超过目标热量");
});
t("宏量：三大宏量热量与目标热量一致（正常输入）", () => {
  const m = C.macros(2400, 75, "maintain");
  near(m.pKcal + m.fKcal + m.cKcal, 2400, 4.5); /* 碳水取整带来的误差不超过 2 kcal */
});

/* ---- Epley 1RM ---- */
t("Epley：100kg × 5 = 116.67", () => near(C.epley(100, 5), 116.6667, 0.001));
t("Epley：100kg × 1 = 103.33", () => near(C.epley(100, 1), 103.3333, 0.001));
t("Epley：100kg × 15 = 150（提示上限）", () => near(C.epley(100, 15), 150));
t("Epley：缺参数返回 0", () => { assert.equal(C.epley(0, 5), 0); assert.equal(C.epley(100, 0), 0); });
t("百分比表：95% 与 70% 对应关系正确", () => {
  const p = C.percentages(100);
  assert.equal(p.length, 6);
  assert.equal(p[0].pct, 95); near(p[0].w, 95);
  assert.equal(p[5].pct, 70); near(p[5].w, 70);
});

/* ---- 周起始（周一为一周之始） ---- */
t("周起始：周日 → 前一个周一", () => assert.equal(C.isoLocal(C.weekStart("2026-10-18")), "2026-10-12"));
t("周起始：周一 → 自身", () => assert.equal(C.isoLocal(C.weekStart("2026-10-12")), "2026-10-12"));
t("周起始：周三 → 本周周一", () => assert.equal(C.isoLocal(C.weekStart("2026-10-14")), "2026-10-12"));
t("周起始：跨年（2026-01-01 周四）→ 2025-12-29", () => assert.equal(C.isoLocal(C.weekStart("2026-01-01")), "2025-12-29"));
t("周起始：非法输入返回 null", () => assert.equal(C.weekStart("不是日期"), null));

/* ---- 训练统计 ---- */
t("sessionStats：三组各自计容量", () => {
  const s = { entries: [{ sets: [{ w: 60, r: 10 }, { w: 60, r: 8 }, { w: 57.5, r: 8 }] }] };
  const st = C.sessionStats(s);
  assert.equal(st.sets, 3);
  assert.equal(st.vol, 600 + 480 + 460);
});
t("sessionStats：空记录返回 0", () => assert.deepEqual(C.sessionStats({}), { sets: 0, vol: 0 }));
t("sessionStats：空行不计入正式组", () => {
  const st = C.sessionStats({ entries: [{ sets: [{ w: 0, r: 0 }] }] });
  assert.equal(st.sets, 0);
  assert.equal(st.vol, 0);
});
t("isEffectiveSet：打勾算有效，全空不算", () => {
  assert.equal(C.isEffectiveSet({ done: true }), true);
  assert.equal(C.isEffectiveSet({ w: 60, r: 10 }), true);
  assert.equal(C.isEffectiveSet({ w: 0, r: 10 }), true);
  assert.equal(C.isEffectiveSet({}), false);
});

/* ---- 双重渐进建议（v1.1）---- */
t("parseTargetSets：区间 / 定次 / 单侧 / 带备注", () => {
  assert.deepEqual(C.parseTargetSets("3×8–12"), { sets: 3, min: 8, max: 12 });
  assert.deepEqual(C.parseTargetSets("5×5"), { sets: 5, min: 5, max: 5 });
  assert.deepEqual(C.parseTargetSets("3×8–10/侧"), { sets: 3, min: 8, max: 10 });
  assert.deepEqual(C.parseTargetSets("3×8–10（轻）"), { sets: 3, min: 8, max: 10 });
  assert.deepEqual(C.parseTargetSets("3×15（慢速离心 3 秒）"), { sets: 3, min: 15, max: 15 });
});
t("parseTargetSets：计时与 RPE 类不解析（返回 null）", () => {
  assert.equal(C.parseTargetSets("3×45 秒"), null);
  assert.equal(C.parseTargetSets("3×20–30 秒/侧"), null);
  assert.equal(C.parseTargetSets("30–40 秒/侧 ×3"), null);
  assert.equal(C.parseTargetSets("3×力竭前 2"), null);
  assert.equal(C.parseTargetSets("6 天版按 A 轮再来一次，可换变式"), null);
  assert.equal(C.parseTargetSets(""), null);
});
t("新手模板只在 2.5–5% 范围内给出增量，无档位时返回 0", () => {
  assert.equal(C.nextWeight(5), 0);
  assert.equal(C.nextWeight(0), 0);
  for (const w of [10,15,30,40,60,100,150]) {
    const next = C.nextWeight(w);
    assert.ok(next >= 1.025*w && next <= 1.05*w);
  }
});
t("progression：无历史 → 首次提示", () => {
  const s = C.progression("3×8–12", []);
  assert.equal(s.kind, "first");
  assert.ok(s.msg.indexOf("8") > -1);
});
t("progression：全到上限 → 建议加重到下一档", () => {
  const s = C.progression("3×8–12", [{ w: 60, r: 12 }, { w: 60, r: 12 }, { w: 60, r: 12 }]);
  assert.equal(s.kind, "up");
  assert.equal(s.w, 62.5);
});
t("progression：到下限未到上限 → 沿用重量推次数", () => {
  const s = C.progression("3×8–12", [{ w: 65, r: 8 }, { w: 65, r: 10 }]);
  assert.equal(s.kind, "push");
  assert.equal(s.w, 65);
});
t("progression：有组低于下限 → 稳质量提示", () => {
  const s = C.progression("3×8–12", [{ w: 60, r: 6 }, { w: 60, r: 8 }]);
  assert.equal(s.kind, "grind");
  assert.equal(s.w, 60);
});
t("progression：自重动作只谈次数（全部到上限给进阶提示）", () => {
  const up = C.progression("3×8–12", [{ w: 0, r: 12 }, { w: 0, r: 12 }, { w: 0, r: 12 }]);
  const mid = C.progression("3×8–12", [{ w: 0, r: 10 }]);
  assert.equal(up.kind, "bw-up");
  assert.equal(up.w, 0);
  assert.equal(mid.kind, "bw");
  assert.ok(mid.msg.indexOf("10") > -1);
});
t("progression：未完成目标组数不提示加重", () => {
  assert.equal(C.progression("3×8–12", [{ w: 0, r: 12 }]).kind, "bw");
  assert.equal(C.progression("5×5", [{ w: 50, r: 5 }]).kind, "push");
});
t("progression：重量不一致、只有预填重量时不误报", () => {
  assert.equal(C.progression("2×8", [{ w: 30, r: 8 }, { w: 60, r: 8 }]).kind, "mixed");
  assert.equal(C.progression("3×8", [{ w: 50, r: 0 }]), null);
});
t("progression：目标解析不了 → 不建议（返回 null）", () => {
  assert.equal(C.progression("3×45 秒", [{ w: 60, r: 10 }]), null);
  assert.equal(C.progression("3×力竭前 2", []), null);
});
t("progression：空组被过滤，不当作无历史", () => {
  const s = C.progression("3×8–12", [{ w: 0, r: 0 }, { w: 60, r: 9 }]);
  assert.equal(s.kind, "push");
  assert.equal(s.w, 60);
});
t("progression：同一重量连续两次不到下限 → 减载到 2.5kg 档", () => {
  const last = [{ w: 40, r: 6 }, { w: 40, r: 6 }, { w: 40, r: 6 }];
  const prev = [{ w: 40, r: 7 }, { w: 40, r: 6 }];
  const s = C.progression("3×8–12", last, prev);
  assert.equal(s.kind, "deload");
  assert.equal(s.w, 35);
});
t("progression：只有一次不到下限 → 不减载（grind）", () => {
  const s = C.progression("3×8–12", [{ w: 40, r: 6 }], []);
  assert.equal(s.kind, "grind");
  assert.equal(s.w, 40);
});
t("progression：两次不到下限但重量不同 → 不减载（grind）", () => {
  const s = C.progression("3×8–12", [{ w: 42.5, r: 6 }], [{ w: 40, r: 6 }]);
  assert.equal(s.kind, "grind");
});
t("progression：上次到了下限 → 减载条件不成立（push）", () => {
  const last = [{ w: 40, r: 9 }];
  const prev = [{ w: 40, r: 5 }];
  const s = C.progression("3×8–12", last, prev);
  assert.equal(s.kind, "push");
});
t("deloadWeight：10% 减重取 2.5kg 档", () => {
  assert.equal(C.deloadWeight(40), 35);
  assert.equal(C.deloadWeight(60), 55);
  assert.equal(C.deloadWeight(100), 90);
  assert.equal(C.deloadWeight(0), 0);
});
t("personalRecords：跨会话取最佳一组（Epley）", () => {
  const recs = C.personalRecords([
    { date: "2026-10-01", entries: [{ ex: "squat", name: "杠铃深蹲", sets: [{ w: 80, r: 5 }, { w: 80, r: 5 }] }] },
    { date: "2026-10-15", entries: [{ ex: "squat", name: "杠铃深蹲", sets: [{ w: 85, r: 3 }] }] },
  ]);
  assert.equal(recs.length, 1);
  const r = recs[0];
  assert.equal(r.count, 2);
  assert.equal(r.lastDate, "2026-10-15");
  /* 85×3 的 Epley（93.5）略高于 80×5（93.3）——按公式谁高算谁 */
  assert.equal(r.best.w, 85);
  assert.equal(r.best.r, 3);
  assert.equal(r.best.e1rm, 93.5);
  assert.equal(r.maxW, 85);
});
t("personalRecords：13 次以上的组不算 1RM（Epley 高估），只记最大重量", () => {
  const recs = C.personalRecords([
    { date: "2026-10-10", entries: [{ ex: "bench", name: "杠铃卧推", sets: [{ w: 60, r: 15 }] }] },
  ]);
  assert.equal(recs[0].best, null);
  assert.equal(recs[0].maxW, 60);
  assert.equal(recs[0].maxWr, 15);
});
t("personalRecords：自重动作与空记录不参与", () => {
  const recs = C.personalRecords([
    { date: "2026-10-10", entries: [{ ex: "plank", name: "平板支撑", sets: [{ w: 0, r: 0 }] }, { ex: "pushup", name: "俯卧撑", sets: [{ w: 0, r: 20 }] }] },
    { date: "2026-10-11", entries: [{ ex: "plank", name: "平板支撑", sets: [] }] },
  ]);
  assert.deepEqual(recs, []);
});
t("personalRecords：空输入返回空数组", () => assert.deepEqual(C.personalRecords([]), []));

/* ---- 周复盘（v1.4） ---- */
const muscleOf = (id) => ({ "bench": "胸", "squat": "臀腿", "row": "背" }[id] || "其他");
t("weekReview：本周/上周天数、组数、容量与变化率", () => {
  const sessions = [
    { date: "2026-11-03", entries: [{ ex: "bench", sets: [{ w: 60, r: 10 }, { w: 60, r: 10 }] }] },
    { date: "2026-11-05", entries: [{ ex: "squat", sets: [{ w: 80, r: 5 }] }] },
    { date: "2026-10-29", entries: [{ ex: "bench", sets: [{ w: 60, r: 10 }, { w: 60, r: 10 }] }] },
  ];
  const r = C.weekReview(sessions, "2026-11-05", muscleOf);
  assert.equal(r.cur.days, 2);
  assert.equal(r.cur.sets, 3);
  assert.equal(r.cur.vol, 600 + 600 + 400);
  assert.equal(r.prev.days, 1);
  assert.equal(r.prev.vol, 1200);
  assert.equal(r.deltaPct, Math.round((1600 - 1200) / 1200 * 100));
});
t("weekReview：肌群行按组数分档（<10 low / 10–20 ok / >20 high）", () => {
  const mk = (n) => ({ date: "2026-11-04", entries: [{ ex: "bench", sets: Array.from({ length: n }, () => ({ w: 40, r: 10 })) }] });
  const low = C.weekReview([mk(8)], "2026-11-04", muscleOf);
  const ok = C.weekReview([mk(12)], "2026-11-04", muscleOf);
  const high = C.weekReview([mk(22)], "2026-11-04", muscleOf);
  assert.equal(low.rows[0].level, "low");
  assert.equal(ok.rows[0].level, "ok");
  assert.equal(high.rows[0].level, "high");
  assert.equal(high.rows[0].muscle, "胸");
});
t("weekReview：只统计有效组（次数、时长或打勾）", () => {
  const r = C.weekReview([
    { date: "2026-11-04", entries: [{ ex: "bench", sets: [{ w: 0, r: 0 }, { w: 60, r: 8 }, { done: true }] }] }
  ], "2026-11-04", muscleOf);
  assert.equal(r.cur.sets, 2);
  assert.equal(r.cur.vol, 480);
});
t("weekReview：无上周数据 → deltaPct 为 null", () => {
  const r = C.weekReview([{ date: "2026-11-04", entries: [{ ex: "bench", sets: [{ w: 50, r: 10 }] }] }], "2026-11-04", muscleOf);
  assert.equal(r.deltaPct, null);
});
t("weekReview：频率不足与容量下降给出建议", () => {
  const one = C.weekReview([{ date: "2026-11-04", entries: [{ ex: "bench", sets: [{ w: 50, r: 10 }] }] }], "2026-11-08", muscleOf);
  assert.ok(one.tips.some((t) => t.indexOf("≥2 次") > -1));
  const drop = C.weekReview([
    { date: "2026-11-04", entries: [{ ex: "bench", sets: [{ w: 50, r: 10 }] }] },
    { date: "2026-10-28", entries: [{ ex: "bench", sets: [{ w: 50, r: 10 }, { w: 50, r: 10 }, { w: 50, r: 10 }] }] },
  ], "2026-11-08", muscleOf);
  assert.ok(drop.tips.some((t) => t.indexOf("降了") > -1));
});
t("weekReview：空数据返回结构完整的空结果", () => {
  const r = C.weekReview([], "2026-11-04", muscleOf);
  assert.deepEqual(r.cur, { days: 0, sets: 0, vol: 0, byMuscle: {} });
  assert.equal(r.deltaPct, null);
  assert.ok(r.tips.length >= 1);
});

/* ---- 训练频率热力图（v1.4） ---- */
t("activityByDay：26 周 = 182 天，周一起、覆盖到本周周日", () => {
  const days = C.activityByDay([], "2026-11-04", 26);
  assert.equal(days.length, 182);
  assert.equal(new Date(days[0].date + "T00:00:00").getDay(), 1);
  assert.equal(new Date(days[days.length - 1].date + "T00:00:00").getDay(), 0);
  assert.equal(days[days.length - 1].date, "2026-11-08");   /* 2026-11-04 是周三 → 本周周日 */
});
t("activityByDay：按日累计有效组与容量，范围外忽略", () => {
  const days = C.activityByDay([
    { date: "2026-11-02", entries: [{ ex: "bench", sets: [{ w: 60, r: 10 }, { w: 60, r: 8 }] }] },
    { date: "2025-01-01", entries: [{ ex: "bench", sets: [{ w: 60, r: 10 }] }] },
  ], "2026-11-04", 26);
  const hit = days.filter((d) => d.date === "2026-11-02")[0];
  assert.equal(hit.sets, 2);
  assert.equal(hit.vol, 1080);
  assert.equal(days.reduce((n, d) => n + d.sets, 0), 2);
});

/* ---- CSV 导出（v1.4） ---- */
t("sessionsToCsv：表头 + 每行一组，容量正确", () => {
  const csv = C.sessionsToCsv([
    { date: "2026-11-04", planName: "新手全身启航", day: "周一 · 全身 A",
      entries: [{ ex: "db-bench", name: "哑铃卧推", sets: [{ w: 30, r: 10, done: true }, { w: 30, r: 8 }] }] }
  ]);
  const lines = csv.trim().split("\r\n");
  assert.equal(lines[0], "日期,计划,训练日,动作,动作id,组号,重量kg,次数,完成,容量kg,时长秒");
  assert.equal(lines.length, 3);
  assert.equal(lines[1], "2026-11-04,新手全身启航,周一 · 全身 A,哑铃卧推,db-bench,1,30,10,1,300,");
  assert.equal(lines[2].split(",")[8], "");
});
t("sessionsToCsv：含逗号/引号/换行的字段按 RFC 4180 转义", () => {
  const csv = C.sessionsToCsv([
    { date: "2026-11-04", planName: 'A,"B"', day: "第 1 天\n早课",
      entries: [{ ex: "x", name: "卧推, 上斜", sets: [{ w: 1, r: 2 }] }] }
  ]);
  const lines = csv.trim().split("\r\n");
  assert.ok(lines[1].indexOf('"A,""B"""') > -1);
  assert.ok(lines[1].indexOf('"卧推, 上斜"') > -1);
  assert.ok(lines[1].indexOf('"第 1 天\n早课"') > -1);
});
t("sessionsToCsv：空输入只有表头", () => {
  assert.equal(C.sessionsToCsv([]).trim().split("\r\n").length, 1);
});

/* ---- v1.5 课表和备份 ---- */
const B = require(path.join(root, "assets/js/backup.js"));
const plan = { id: "my-a", schedule: [
  { day: "周一", label: "A", items: [{ ex: "x" }] },
  { day: "周二", label: "休息", items: [] },
  { day: "周三", label: "B", items: [{ ex: "y" }] }
] };
const log = { id: 1, date: "2026-12-16", plan: plan.id, day: "周一 · A",
  entries: [{ ex: "x", sets: [{ w: 50, r: 8 }] }] };
t("下一节跳过休息日", () => {
  assert.equal(C.trainingDays(plan).length, 2);
  assert.equal(C.nextDay(plan, [log]), 1);
});
t("最后一节结束后回到开头，空课表可识别", () => {
  assert.equal(C.nextDay(plan, [{ ...log, day: "周三 · B" }]), 0);
  assert.equal(C.nextDay({ schedule: [] }, []), -1);
});
t("补录、其他计划都不影响下一节", () => {
  const stale = { ...log, date: "2026-12-15", day: "周三 · B" };
  const list = [stale, { ...stale, plan: "other", date: "2026-12-17" }, log];
  assert.equal(C.nextDay(plan, list), 1);
  assert.equal(list[0], stale);
});
t("同日记录保留原始先后顺序", () => assert.equal(C.recentFirst([log, { ...log, id: 2 }])[0].id, 1));
t("组数兼容固定、区间、计时和自由输入，限制异常值", () => {
  assert.deepEqual(["5×5", "1×5", "4×6–8", "30 秒/侧 ×4", "自选", "999×8"].map(C.initialRows), [5, 1, 4, 4, 3, 3]);
});
t("本周复盘与热力图都不提前计算未来记录", () => {
  assert.equal(C.weekReview([log], "2026-12-15").cur.sets, 0);
  assert.equal(C.activityByDay([log], "2026-12-15", 1)[2].sets, 0);
});
t("CSV 中自定义课表名按文本导出", () => assert.match(C.sessionsToCsv([{ ...log, planName: "=1+1" }]), /'=1\+1/));
t("旧备份只覆盖文件中出现的字段", () => {
  assert.deepEqual(B.prepare({ sessions: [log], favCreators: [] }).names, ["sessions", "favCreators"]);
});
t("完整备份和草稿校验通过，空类别有清空提示", () => {
  const data = { app: "iron-gravity", sessions: [log], favExercises: [], favCreators: [], target: null,
    customs: [{ id: "my-test", name: "副本", schedule: [] }], activePlan: "my-test",
    body: [{ d: log.date, w: 60, waist: null }], draft: { ...log, v: 1, day: 0, extra: [] } };
  assert.equal(B.prepare(data).names.length, 8);
  assert.match(B.prepare(data).summary, /饮食目标（清空）/);
});
t("拒绝错误应用或空文件", () => {
  for (const bad of [null, {}, { app: "other", sessions: [] }]) assert.throws(() => B.prepare(bad));
});
t("拒绝非法日期、重复记录编号和破损的组", () => {
  for (const sessions of [[log, log], [{ ...log, date: "2026-02-30" }], [{ ...log, entries: [{ ex: "x", sets: [{ w: "bad" }] }] }]]) {
    assert.throws(() => B.prepare({ sessions }));
  }
});
t("拒绝错误体测、课表或草稿结构", () => {
  for (const bad of [{ body: [{ d: log.date, w: "bad" }] }, { customs: [{ id: "my-a", name: "A", schedule: [null] }] }, { draft: { v: 1 } }]) {
    assert.throws(() => B.prepare(bad));
  }
});
t("检测等长修改及日志以外的变动，忽略草稿时间戳", () => {
  assert.notEqual(B.signature({ sessions: [log] }), B.signature({ sessions: [{ ...log, id: 2 }] }));
  assert.notEqual(B.signature({ body: [{ w: 65 }] }), B.signature({ body: [{ w: 66 }] }));
  assert.equal(B.signature({ draft: { at: 1 } }), B.signature({ draft: { at: 2 } }));
});
t("多项导入失败后还原已写的旧值和不存在的键", () => {
  const state = new Map([["a", "[1,2,3]"], ["b", "false"]]);
  const storage = { getItem: k => state.get(k) ?? null, removeItem: k => state.delete(k),
    setItem(k, v) { if (k === "fail") throw new Error("quota"); state.set(k, v); } };
  assert.throws(() => B.commit(storage, { a: null, b: true, c: 3, fail: [log] }), /原数据已保留/);
  assert.deepEqual(state, new Map([["a", "[1,2,3]"], ["b", "false"]]));
  B.commit(storage, { a: null, b: true, c: [log] });
  assert.deepEqual([...state], [["b", "true"], ["c", JSON.stringify([log])]]);
});

t("单动作历史：仅计算所选动作，不混入同次其他项目", () => {
  const rows = C.exerciseHistory([{ date:"2026-12-15", entries:[
    {ex:"squat",sets:[{w:50,r:8},{w:40,r:6}]}, {ex:"row",sets:[{w:30,r:6}]}] }],"squat","2026-12-16");
  assert.equal(rows.length,1);
  assert.equal(rows[0].volume,640);
});
t("单动作历史：过滤只有预填重量的组，保留自重和计时", () => {
  const sample = [{date:"2026-12-16", entries:[{ex:"pushup",sets:[{w:12,r:0},{w:0,r:10},{done:true}]}]}];
  assert.equal(C.exerciseHistory(sample,"pushup","2026-12-16")[0].sets.length,2);
  assert.deepEqual(C.exerciseHistory(sample,"pushup","2026-12-15"),[]);
});
t("单动作历史：同日多练逐次保留，补录归位", () => {
  const rows=["01","16","16"].map(x=>({date:"2026-12-"+x,entries:[{ex:"x",sets:[{done:true}]}]}));
  assert.deepEqual(C.exerciseHistory(rows,"x","2026-12-16").map(x=>x.date),["2026-12-16","2026-12-16","2026-12-01"]);
});
t("2.0 继续接受旧草稿和课表", () => {
  const old={v:1,date:"2026-12-15",plan:"beginner",day:0,entries:[{ex:"db-bench",sets:[{w:22.5,r:9}]}]};
  assert.deepEqual(B.prepare({draft:old,customs:[]}).names.sort(),["customs","draft"]);
});
t("2.0 图解覆盖完整且区分卧推变体", () => {
  require(path.join(root,"assets/js/studio.js"));
  const S=globalThis.IG_STUDIO;
  assert.equal(Object.keys(S.library).length,60);
  assert.equal(new Set(["bench-press","db-bench","incline-db-press"].map(id=>S.frames(id))).size,3);
  assert.notEqual(S.frames("inverted-row"),S.frames("pullup"));
  assert.equal(S.svg("unsupported"),"");
});

t("预填、仅重量都不推进课表或进入 CSV，保留自重和计时", () => {
  const pending = {...log,entries:[{ex:"x",sets:[{w:20},{w:20,r:8,copied:true}]}]};
  assert.equal(C.nextDay(plan,[pending]),0);
  assert.equal(C.sessionStats(pending).sets,0);
  assert.equal(C.sessionsToCsv([pending]).trim().split("\r\n").length,1);
  assert.equal(C.recorded({r:8}),true);
  assert.equal(C.recorded({sec:30}),true);
});
t("时长往返，无虚构次数或容量", () => {
  const timed = {...log, entries:[{ex:"plank",sets:[{sec:45,r:0,w:5}]}]};
  assert.equal(B.prepare({sessions:[timed]}).names.length,1);
  assert.deepEqual(C.sessionStats(timed),{sets:1,vol:0});
  assert.match(C.sessionsToCsv([timed]).trim(),/,0,45$/);
  assert.match(C.setLabel(timed.entries[0].sets[0]), /45 秒/);
  assert.equal(C.timedTarget("30–40 秒/侧 ×3"),true);
  assert.equal(C.timedTarget("3×15（慢速离心 3 秒）"),false);
  timed.entries[0].sets[0].r=1;
  assert.throws(()=>B.prepare({sessions:[timed]}));
});
t("经典 5×5 按动作选择增量，第三次失败才减载", () => {
  const p={id:"strength-5x5"}, rule=C.ruleFor(p,"bench-press","5×5");
  const win=Array(5).fill({w:40,r:5}), fail=win.slice(0,4).concat({w:40,r:4});
  assert.equal(C.progression("5×5",win,[],rule).w,42.5);
  assert.equal(C.progression("5×5",fail,fail,rule).kind,"grind");
  assert.equal(C.progression("5×5",fail,fail,rule,fail).kind,"deload");
  assert.equal(C.progression("5×5",fail,fail,rule,win).kind,"grind");
  assert.equal(C.ruleFor(p,"bb-row","5×5"),null);
  assert.equal(C.ruleFor(p,"deadlift","1×5").increment,2.5);
  assert.equal(C.ruleFor(p,"bench-press","3×10"),null);
  assert.deepEqual(C.ruleFor({id:"my-x",sourcePlan:p.id},"bench-press","5×5"),rule);
});
t("其余模板和自由训练不套用新手增量", () => {
  for (const id of ["upper-lower","ppl","fat-loss","home-bodyweight","dumbbell-duo","machine-basics","my-custom","ig-free"]) {
    const rule=C.ruleFor({id},"db-bench","3×8");
    assert.equal(C.progression("3×8",Array(3).fill({w:20,r:8}),[],rule),null);
  }
});
t("所有减载值严格低于原重量，不存在合适档位时不给具体数值", () => {
  for(let w=0.25;w<=200;w+=0.25) assert.ok(C.deloadWeight(w) >= 0 && C.deloadWeight(w)<w);
  for(const w of [1,2,5,10]) assert.equal(C.deloadWeight(w),0);
});
t("宏量分配超过目标时标记无解",()=>{
  assert.equal(C.macros(1525,100,"cut").feasible,false);
  assert.equal(C.macros(2400,75,"maintain").feasible,true);
});
t("周一同比只算上周一，跨年同样适用",()=>{
  const dates=["2026-12-28","2026-12-30","2027-01-01","2027-01-04"];
  const r=C.weekReview(dates.map(date=>({...log,date})),dates[3]);
  assert.equal(r.prev.days,1);assert.equal(r.deltaPct,0);assert.equal(r.complete,false);
  assert.ok(!r.tips.join("").includes("降了"));
});
t("损坏的旧草稿可跳过，禁止选中异常类别或伪造来源",()=>{
  const draft={...log,v:1,day:0,entries:[{ex:"x",sets:[{w:-1,r:10}]}]};
  const data={sessions:[log],draft,body:[]};
  assert.throws(()=>B.prepare(data));
  assert.equal(B.inspect(data).filter(row=>row.valid).length,2);
  assert.deepEqual(B.select(data,["sessions"]),{sessions:[log]});
  assert.throws(()=>B.select(data,["draft"]));
  assert.throws(()=>B.select(data,[]));
  assert.throws(()=>B.inspect({...data,app:"foreign"}));
});

console.log("─".repeat(50));
console.log(`合计 ${passed + failed} 项 · 通过 ${passed} · 失败 ${failed}`);
process.exit(failed ? 1 : 0);
