/* assets/js/calc.js —— 站内所有「会算数」的纯函数（v16）
 *
 * 抽出来的理由：这些公式此前内联在 app.js 的闭包里，只能用端到端冒烟「点一遍」来验证，
 * 边界值（r=15、碳水为负、周日/周一跨周）没有任何断言。现在 app.js 与 tools/unit-tests.mjs
 * 共用同一份实现，改公式会被单测立刻抓到。
 *
 * 浏览器：window.IG_CALC；Node：require('./assets/js/calc.js')。零依赖。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.IG_CALC = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  /* Mifflin-St Jeor 基础代谢 */
  function bmr(o) {
    var sex = o && o.sex === "m" ? 5 : -161;
    return 10 * (+o.wt || 0) + 6.25 * (+o.ht || 0) - 5 * (+o.age || 0) + sex;
  }

  /* 目标热量：维持 1.0 / 减脂 0.8 / 增肌 1.12（对应 -20% 与 +12%） */
  function targetKcal(tdee, goal) {
    var f = goal === "cut" ? 0.8 : goal === "bulk" ? 1.12 : 1;
    return Math.round(tdee * f);
  }

  /* 三大宏量：蛋白 2.2（减脂）/1.8（其他）g/kg；脂肪 0.9/1.0 g/kg；碳水吃剩余热量，最低 0 */
  function macros(kcal, wt, goal) {
    var cut = goal === "cut";
    var protein = Math.round(wt * (cut ? 2.2 : 1.8));
    var fat = Math.round(wt * (cut ? 0.9 : 1.0));
    var carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return {
      feasible: protein * 4 + fat * 9 <= kcal,
      protein: protein,
      fat: fat,
      carb: carb,
      pKcal: protein * 4,
      fKcal: fat * 9,
      cKcal: carb * 4,
      cut: cut
    };
  }

  /* Epley 1RM 估算：w × (1 + r/30) */
  function epley(w, r) {
    var W = +w || 0, R = +r || 0;
    if (!W || !R) return 0;
    return W * (1 + R / 30);
  }

  /* 常用百分比训练重量（相对 1RM） */
  function percentages(oneRm, list) {
    var pcts = list || [95, 90, 85, 80, 75, 70];
    return pcts.map(function (p) {
      return { pct: p, w: Math.round((+oneRm || 0) * p / 100 * 10) / 10 };
    });
  }

  /* 该日期所在周的周一（本地时间；周一为一周之始）。返回 Date，非法输入返回 null。 */
  function weekStart(dateStr) {
    var d = new Date((dateStr || "") + "T00:00:00");
    if (isNaN(d.getTime())) return null;
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }

  /* Date → 'YYYY-MM-DD'（本地，不用 toISOString，避免 UTC 偏移把日期拨到前一天） */
  function isoLocal(d) {
    if (!d || isNaN(d.getTime())) return "";
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  // 老版本可含只填重量的占位行。保留源数据，统计、历史建议和导出跳过占位。
  function recorded(x) { return !!x && !x.copied && (x.done === true || x.r > 0 || x.sec > 0); }
  function timedTarget(target) {
    return /秒/.test(String(target || "").replace(/（[^）]*）|\([^)]*\)/g, ""));
  }
  function setLabel(x) {
    if (x.sec > 0) return (x.w ? x.w + " kg · " : "") + x.sec + " 秒";
    if (!x.r) return (x.w ? x.w + " kg" : "") + (x.done ? " 已完成" : " 预填");
    return x.w ? x.w + "×" + x.r : x.r + " 次";
  }
  function sessionStats(s) {
    var sets = 0, vol = 0;
    ((s && s.entries) || []).forEach(function (en) {
      (en.sets || []).forEach(function (x) {
        if (!recorded(x)) return;
        sets++;
        vol += (+x.w || 0) * (+x.r || 0);
      });
    });
    return { sets: sets, vol: Math.round(vol) };
  }

  // 次数可用于徒手训练，计时组不参加重量 × 次数的负荷计算。
  function isEffectiveSet(x) { return recorded(x); }

  /* ?day= 使用可记录训练日的下标。休息和说明行不占位置。 */
  function trainingDays(plan) {
    return (plan.schedule || []).filter(function (d) { return d.items && d.items.length; });
  }
  function dayTitle(d) { return d.day + " · " + d.label; }

  /* 同日保留保存顺序，补录旧训练不改变“上次”的含义。 */
  function recentFirst(sessions) {
    return sessions.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  }

  function nextDay(plan, sessions) {
    var days = trainingDays(plan);
    if (!days.length) return -1;
    var last = recentFirst(sessions).find(function (s) { return s.plan === plan.id && sessionStats(s).sets > 0; });
    var i = last ? days.findIndex(function (d) { return dayTitle(d) === last.day; }) : -1;
    if (plan.id === "strength-5x5" && i === 2) return 1;
    return (i + 1) % days.length;
  }

  /* 只提取一个动作；同日多次训练逐条保留，记录的自重次数也可回看。 */
  function exerciseHistory(sessions, id, today) {
    var rows = [];
    recentFirst(sessions).forEach(function (s) {
      if (!s.date || s.date > today) return;
      var sets = [];
      (s.entries || []).forEach(function (e) {
        if (e.ex === id) (e.sets || []).forEach(function (x) {
          if (recorded(x)) sets.push(x);
        });
      });
      if (sets.length) rows.push({ date:s.date, sets:sets, volume:sessionStats({entries:[{sets:sets}]}).vol });
    });
    return rows;
  }

  function initialRows(target) {
    var match = String(target || "").match(/^\s*(\d+)\s*[×xX]|秒[^×]*×\s*(\d+)\s*$/);
    var n = match && Number(match[1] || match[2]);
    return n > 0 && n <= 20 ? n : 3;
  }

  /* ---- 双重渐进建议（v1.1）----
   * 计划里「先把每组做到区间上限次数，再加重」的规则，做成可单测的纯函数。
   * 目标串形如 "3×8–12" / "5×5" / "3×8–10/侧"，带备注（"3×8–10（轻）"）可解析；
   * 计时类（"3×45 秒"、"30–40 秒/侧 ×3"）与 RPE 类（"3×力竭前 2"）返回 null，不瞎建议。 */
  function parseTargetSets(str) {
    var s = String(str || "").replace(/（[^）]*）/g, "").replace(/\([^)]*\)/g, "").trim();
    if (!s || /秒/.test(s)) return null;
    var m = s.match(/^(\d+)\s*[×xX]\s*(\d+)(?:\s*[–—-]\s*(\d+))?/);
    if (!m) return null;
    var min = +m[2], max = m[3] ? +m[3] : min;
    if (!min || !+m[1] || max < min) return null;
    return { sets: +m[1], min: min, max: max };
  }

  // 只为写明数值规则的模板给出具体重量。复制课表保留来源，按实际目标重新判断。
  function ruleFor(plan, ex, target) {
    var source = plan.sourcePlan || plan.id;
    if (source === "beginner") return { mode:"percent", failures:2 };
    if (source !== "strength-5x5") return null;
    var spec = parseTargetSets(target);
    if (!spec || spec.min !== 5 || spec.max !== 5 || spec.sets !== (ex === "deadlift" ? 1 : 5)) return null;
    if (["squat","deadlift","bench-press","ohp"].indexOf(ex) < 0) return null;
    return { mode:"fixed", failures:3, increment:2.5 };
  }
  function nextWeight(w, rule) {
    var W = +w || 0;
    if (W <= 0) return 0;
    if (rule && rule.mode === "fixed") return Math.round((W + rule.increment) * 100) / 100;
    // 从常见档位中取处于模板 2.5–5% 区间内的最小值。
    var step = [0.5, 1, 1.25, 2.5, 5].find(function (n) { return n >= W * 0.025 && n <= W * 0.05; });
    return step ? Math.round((W + step) * 100) / 100 : 0;
  }

  function deloadWeight(w) {
    var W = +w || 0;
    var lower = Math.round(W * 0.9 / 2.5) * 2.5;
    return lower > 0 && lower < W ? lower : 0;
  }

  function progression(target, lastSets, prevSets, rule, thirdSets) {
    if (rule === undefined) rule = { mode:"percent", failures:2 };
    if (!rule) return null;
    var tgt = parseTargetSets(target);
    if (!tgt) return null;
    var sets = (lastSets || []).filter(function (x) { return x && (+x.r || 0) > 0; });
    if (!sets.length && lastSets && lastSets.length) return null;
    if (!sets.length) {
      return { kind: "first", w: 0, msg: "首次练这个动作：从能标准完成 " + tgt.min + " 次的重量起步，每组留 2–3 次余力" };
    }
    var wSets = sets.filter(function (x) { return (+x.w || 0) > 0; });
    if (!wSets.length) {
      var bestR = 0;
      sets.forEach(function (x) { if ((+x.r || 0) > bestR) bestR = +x.r; });
      var allMax = sets.length >= tgt.sets && sets.every(function (x) { return (+x.r || 0) >= tgt.max; });
      if (allMax) {
        return { kind: "bw-up", w: 0, msg: "自重已全部到上限 " + tgt.max + " 次：可加负重（背包/弹力带）或换更难的变式" };
      }
      return { kind: "bw", w: 0, msg: "自重目标每组 " + tgt.min + "–" + tgt.max + " 次，上次最多 " + bestR + " 次：沿用即可，往上限推" };
    }
    var W = 0;
    wSets.forEach(function (x) { if ((+x.w || 0) > W) W = +x.w; });
    if (wSets.length !== sets.length || wSets.some(function (x) { return +x.w !== W; })) {
      return { kind:"mixed", w:0, msg:"上次各组负重不同，请逐组对照记录。" };
    }
    var allUp = wSets.length >= tgt.sets && wSets.every(function (x) { return +x.w === W && +x.r >= tgt.max; });
    var allMin = wSets.every(function (x) { return (+x.r || 0) >= tgt.min; });
    if (allUp) {
      var nw = nextWeight(W, rule);
      if (!nw) return { kind:"manual", w:0, msg:"已达到目标上限，常用档位不匹配，请核对器械后自行调整。" };
      return { kind: "up", w: nw, msg: "上次 " + W + " kg 全部到上限 " + tgt.max + " 次：本次可加重到 " + nw + " kg" };
    }
    if (!allMin) {
      function missed(rows) {
        var actual = (rows || []).filter(recorded);
        if (!actual.length || !actual.every(function (x) { return +x.w === W && x.r > 0; })) return false;
        if (rule.mode === "fixed") return actual.length >= tgt.sets && actual.some(function (x) { return x.r < tgt.min; });
        return actual.every(function (x) { return x.r < tgt.min; });
      }
      if (missed(lastSets) && missed(prevSets) && (rule.failures === 2 || missed(thirdSets))) {
        var dw = deloadWeight(W);
        return { kind:"deload", w:dw, msg:"同一重量连续 " + rule.failures + " 次未达标。" +
          (dw ? "按课表减到 " + dw + " kg 重新爬坡" : "暂无合适的减重档位，请核对器械。") };
      }
      return { kind:"grind", w:W, msg:"上次未达目标，暂不加重。上次记录 " + W + " kg" };
    }
    return { kind: "push", w: W, msg: "沿用 " + W + " kg：每组往上限 " + tgt.max + " 次推，全到了再加重" };
  }

  /* ---- 个人纪录（v1.2）----
   * 从全部训练会话里给每个动作算「历史最佳一组」：
   * 估算 1RM（Epley）只统计 1–12 次的组——高次数下 Epley 会明显高估，不冒充精确；
   * 全是自重（无负重）或没录入重量的动作不参与排名；返回数组，不排序（展示端自行排）。 */
  function personalRecords(sessions) {
    var by = Object.create(null);
    ((sessions || [])).forEach(function (s) {
      var date = String((s && s.date) || "");
      ((s && s.entries) || []).forEach(function (en) {
        if (!en || !en.ex) return;
        var rec = by[en.ex] || (by[en.ex] = { ex: en.ex, name: en.name || en.ex, count: 0, lastDate: "", best: null, maxW: 0, maxWr: 0 });
        var hasWeighted = false;
        (en.sets || []).forEach(function (x) {
          var w = +x.w || 0, r = +x.r || 0;
          if (w <= 0 || r <= 0) return;
          hasWeighted = true;
          if (w > rec.maxW) { rec.maxW = w; rec.maxWr = r; }
          if (r <= 12) {
            var e = Math.round(epley(w, r) * 10) / 10;
            if (!rec.best || e > rec.best.e1rm) {
              rec.best = { w: w, r: r, e1rm: e, date: date };
            }
          }
        });
        if (hasWeighted) {
          rec.count++;
          if (date > rec.lastDate) rec.lastDate = date;
        }
      });
    });
    return Object.keys(by).map(function (k) { return by[k]; }).filter(function (r) { return r.count > 0; });
  }

  /* ---- 周复盘（v1.4）----
   * 本周 vs 上周：训练天数 / 有效组 / 总容量，以及每个肌群的组数落在循证区间的哪一档。
   * muscleOf(exId) 由页面传入（肌群映射在 data-muscles-map.js，不塞进纯函数）；
   * 返回 { cur, prev, deltaPct, rows, tips }，空数据也返回结构完整的对象，便于渲染端直接画。 */
  var MUSCLE_TARGET = { low: 10, high: 20 };   /* 每肌群每周 10–20 组的循证区间 */

  function weekReview(sessions, todayIso, muscleOf) {
    var wk = weekStart(todayIso);
    var out = {
      cur: { days: 0, sets: 0, vol: 0, byMuscle: {} },
      prev: { days: 0, sets: 0, vol: 0 },
      deltaPct: null,
      rows: [],
      tips: []
    };
    if (!wk) return out;
    var prevStart = new Date(wk); prevStart.setDate(prevStart.getDate() - 7);
    var curKey = isoLocal(wk), prevKey = isoLocal(prevStart);
    var through = new Date(todayIso + "T00:00:00");
    var fullWeek = through.getDay() === 0;
    through.setDate(through.getDate() - 7);
    var prevEnd = isoLocal(through);
    out.complete = fullWeek;
    var seenCur = {}, seenPrev = {};

    ((sessions || [])).forEach(function (s) {
      var d = String((s && s.date) || "");
      if (d > todayIso) return;
      var st = weekStart(d);
      if (!st) return;
      var key = isoLocal(st);
      var isCur = key === curKey, isPrev = key === prevKey;
      if (!isCur && (!isPrev || d > prevEnd)) return;
      var sets = 0, vol = 0, counted = false;
      (s.entries || []).forEach(function (en) {
        var m = muscleOf ? String(muscleOf(en.ex) || "其他") : "其他";
        (en.sets || []).forEach(function (x) {
          if (!isEffectiveSet(x)) return;
          sets++;
          vol += (+x.w || 0) * (+x.r || 0);
          if (isCur) out.cur.byMuscle[m] = (out.cur.byMuscle[m] || 0) + 1;
        });
      });
      if (!sets) return;
      if (isCur) {
        out.cur.sets += sets; out.cur.vol += vol;
        seenCur[d] = 1;
      } else {
        out.prev.sets += sets; out.prev.vol += vol;
        seenPrev[d] = 1;
      }
    });
    out.cur.days = Object.keys(seenCur).length;
    out.prev.days = Object.keys(seenPrev).length;
    out.cur.vol = Math.round(out.cur.vol);
    out.prev.vol = Math.round(out.prev.vol);
    if (out.prev.vol > 0) {
      out.deltaPct = Math.round((out.cur.vol - out.prev.vol) / out.prev.vol * 100);
    }
    Object.keys(out.cur.byMuscle).forEach(function (m) {
      var n = out.cur.byMuscle[m];
      out.rows.push({ muscle: m, sets: n, level: n < MUSCLE_TARGET.low ? "low" : n <= MUSCLE_TARGET.high ? "ok" : "high" });
    });
    out.rows.sort(function (a, b) { return b.sets - a.sets; });

    if (!fullWeek) {
      out.tips.push("本周进行中，数据与上周同期比较。周日再查看整周训练分布。");
      if (out.deltaPct === null) out.tips.push("上周同期无负重容量，暂不计算变化率。");
      return out;
    }
    /* 建议：频率 → 容量变化 → 单肌群过高/偏低（都与站内证据主张同一口径） */
    if (out.cur.days < 2) {
      out.tips.push("本周练了 " + out.cur.days + " 天：同一肌群每周 ≥2 次的频率更利于增长（证据等级 B），把训练拆开比一次练爆好。");
    }
    if (out.deltaPct !== null) {
      if (out.deltaPct <= -25) out.tips.push("总容量比上周降了 " + Math.abs(out.deltaPct) + "%：若是计划里的减载周属正常；否则先看睡眠与吃够没有。");
      else if (out.deltaPct >= 15) out.tips.push("总容量比上周涨了 " + out.deltaPct + "%：涨幅不错，注意别同时把强度和频率都拉满。");
    }
    var highs = out.rows.filter(function (r) { return r.level === "high"; });
    var lows = out.rows.filter(function (r) { return r.level === "low"; });
    if (highs.length) out.tips.push(highs.map(function (r) { return r.muscle; }).join("、") + " 本周超过 20 组：单肌群过高时边际收益递减，留出恢复。");
    if (lows.length) out.tips.push(lows.map(function (r) { return r.muscle; }).join("、") + " 本周不足 10 组：想练的肌群至少安排 2 个动作、每周 2 次。");
    if (!out.tips.length) out.tips.push("本周记录已汇总，可在历史中回看各组表现。");
    if (!out.cur.days && !out.prev.days) out.tips.push("本周还没有训练记录——先记一次，复盘才有东西可看。");
    return out;
  }

  /* ---- 训练频率热力图（v1.4）----
   * 近 weeks 周逐日的有效组数与容量，按周一起始补齐成整周（前端按 7 列排）。
   * 返回 [{ date, sets, vol }]，最早在前。 */
  function activityByDay(sessions, todayIso, weeks) {
    var n = Math.max(1, +weeks || 26);
    var wk = weekStart(todayIso);
    if (!wk) return [];
    var start = new Date(wk);
    start.setDate(start.getDate() - (n - 1) * 7);
    var days = [], index = {};
    for (var i = 0; i < n * 7; i++) {
      var d = new Date(start); d.setDate(d.getDate() + i);
      var key = isoLocal(d);
      var rec = { date: key, sets: 0, vol: 0 };
      days.push(rec); index[key] = rec;
    }
    ((sessions || [])).forEach(function (s) {
      var rec = index[String((s && s.date) || "")];
      if (!rec || rec.date > todayIso) return;
      (s.entries || []).forEach(function (en) {
        (en.sets || []).forEach(function (x) {
          if (!isEffectiveSet(x)) return;
          rec.sets++;
          rec.vol += (+x.w || 0) * (+x.r || 0);
        });
      });
    });
    days.forEach(function (r) { r.vol = Math.round(r.vol); });
    return days;
  }

  /* ---- CSV 导出（v1.4）----
   * 一行一组：日期/计划/训练日/动作/动作 id/组号/重量/次数/是否打勾/该组容量。
   * 字段按 RFC 4180 转义（含逗号、引号、换行就加引号，引号翻倍）；开头带 BOM 由调用方决定。 */
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (typeof v === "string" && /^\s*[=+@-]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function sessionsToCsv(sessions) {
    var head = ["日期", "计划", "训练日", "动作", "动作id", "组号", "重量kg", "次数", "完成", "容量kg", "时长秒"];
    var rows = [head.map(csvCell).join(",")];
    ((sessions || [])).forEach(function (s) {
      ((s && s.entries) || []).forEach(function (en) {
        (en.sets || []).forEach(function (x, i) {
          if (!recorded(x)) return;
          rows.push([
            s.date || "", s.planName || s.plan || "", s.day || "", en.name || "", en.ex || "",
            i + 1, +x.w || 0, +x.r || 0, x.done ? "1" : "", Math.round((+x.w || 0) * (+x.r || 0)), x.sec || ""
          ].map(csvCell).join(","));
        });
      });
    });
    return rows.join("\r\n") + "\r\n";
  }

  return {
    bmr: bmr,
    targetKcal: targetKcal,
    macros: macros,
    epley: epley,
    percentages: percentages,
    weekStart: weekStart,
    isoLocal: isoLocal,
    trainingDays: trainingDays,
    dayTitle: dayTitle,
    recentFirst: recentFirst,
    nextDay: nextDay,
    initialRows: initialRows,
    exerciseHistory: exerciseHistory,
    recorded: recorded, timedTarget: timedTarget, setLabel: setLabel, ruleFor: ruleFor,
    sessionStats: sessionStats,
    isEffectiveSet: isEffectiveSet,
    parseTargetSets: parseTargetSets,
    nextWeight: nextWeight,
    deloadWeight: deloadWeight,
    progression: progression,
    personalRecords: personalRecords,
    weekReview: weekReview,
    activityByDay: activityByDay,
    sessionsToCsv: sessionsToCsv,
    MUSCLE_TARGET: MUSCLE_TARGET
  };
});
