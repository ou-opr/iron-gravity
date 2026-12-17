/* 仅日志页加载。先校验整份备份，再确认要覆盖的类别，最后集中写入。 */
(function (root) {
  "use strict";
  const record = x => !!x && typeof x === "object" && !Array.isArray(x);
  const text = x => typeof x === "string";
  const optional = fn => x => x == null || fn(x);
  const list = fn => x => Array.isArray(x) && x.every(fn);
  const id = x => text(x) && /^[a-z0-9_-]+$/i.test(x) && !(x in Object.prototype);
  const key = x => id(x) || Number.isSafeInteger(x);
  const number = x => Number.isFinite(x) && x >= 0;
  function date(x) {
    if (!text(x) || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
    const day = new Date(x + "T00:00:00Z");
    return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === x;
  }
  const unique = rows => {
    const ids = rows.filter(row => row.id != null).map(row => String(row.id));
    return new Set(ids).size === ids.length;
  };
  const set = x => record(x) && optional(number)(x.w) && optional(number)(x.r)
    && optional(v => Number.isSafeInteger(v) && v >= 0)(x.sec) && !(x.sec > 0 && x.r > 0)
    && optional(v => typeof v === "boolean")(x.copied)
    && optional(v => typeof v === "boolean")(x.done) && (x.w != null || x.r != null || x.sec != null || x.done === true);
  const entries = list(e => record(e) && id(e.ex) && optional(text)(e.name) && list(set)(e.sets));
  const session = s => record(s) && optional(key)(s.id) && date(s.date) && entries(s.entries)
    && optional(text)(s.plan) && optional(text)(s.planName) && optional(text)(s.day) && optional(text)(s.note);
  const day = d => record(d) && text(d.day) && text(d.label)
    && list(it => record(it) && id(it.ex) && text(it.sets))(d.items);
  const custom = p => record(p) && id(p.id) && text(p.name) && list(day)(p.schedule)
    && optional(id)(p.sourcePlan) && optional(list(text))(p.progress) && optional(list(text))(p.notes);
  const body = b => record(b) && optional(key)(b.id) && date(b.d)
    && [b.w, b.waist, b.bf].every(optional(number));
  const target = t => record(t) && number(t.weight) && [t.age, t.height].every(optional(number))
    && [t.gender, t.goal].every(optional(text)) && optional(x => text(x) || number(x))(t.act);
  const draft = d => record(d) && d.v === 1 && (date(d.date) || d.date === "")
    && text(d.plan) && Number.isInteger(d.day) && d.day >= 0 && entries(d.entries)
    && optional(list(id))(d.extra) && optional(text)(d.note) && optional(number)(d.at)
    && optional(e => record(e) && key(e.id))(d.editing);

  const fields = {
    sessions: ["训练记录", x => list(session)(x) && unique(x)],
    favExercises: ["收藏动作", list(text)],
    favCreators: ["收藏创作者", list(text)],
    customs: ["自定义课表", x => list(custom)(x) && unique(x)],
    body: ["体测记录", x => list(body)(x) && unique(x)],
    target: ["饮食目标", optional(target)],
    activePlan: ["常用计划", x => x === "" || id(x)],
    draft: ["未保存草稿", optional(draft)]
  };
  function inspect(data) {
    if (!record(data) || (data.app != null && data.app !== "iron-gravity")) throw new Error("无法识别备份来源");
    const names = Object.keys(fields).filter(name => Object.hasOwn(data, name));
    if (!names.length) throw new Error("缺少可导入的数据");
    return names.map(name => {
      const value = data[name], [label, valid] = fields[name];
      const n = Array.isArray(value) ? value.length : value ? 1 : 0;
      return {name, label, valid:valid(value), count:n};
    });
  }

  function prepare(data) {
    const rows = inspect(data);
    const summary = rows.map(({label, valid, count}) => {
      if (!valid) throw new Error(label + "格式有误");
      return label + (count ? " " + count + " 项" : "（清空）");
    });
    return { names:rows.map(row => row.name), summary:summary.join("、") };
  }

  // 仅显式选择的合法类别进入写入阶段。忽略文件中的其他字段。
  function select(data, names) {
    const selected = {};
    for (const row of inspect(data)) {
      if (names.includes(row.name)) selected[row.name] = data[row.name];
    }
    prepare(selected);
    return selected;
  }

  // localStorage 无多键事务。先释放缩小的项，失败时按相反顺序复原已写入的原文。
  function commit(storage, updates) {
    const changes = Object.entries(updates).map(([key, value]) => {
      const before = storage.getItem(key), after = value == null ? null : JSON.stringify(value);
      return { key, before, after, delta: (after || "").length - (before || "").length };
    }).filter(x => x.before !== x.after).sort((a, b) => a.delta - b.delta);
    const write = (key, raw) => raw === null ? storage.removeItem(key) : storage.setItem(key, raw);
    const done = [];
    try {
      for (const item of changes) {
        write(item.key, item.after);
        done.push(item);
      }
    } catch {
      let restored = true;
      for (const item of done.reverse()) {
        try { write(item.key, item.before); } catch { restored = false; }
      }
      throw new Error(restored ? "存储空间或权限不足，原数据已保留" : "数据未能全部恢复，请检查浏览器存储和备份");
    }
  }

  // 用于提示内容变化，忽略草稿自动更新时间。
  function signature(data) {
    const raw = JSON.stringify(data, (k, v) => k === "at" ? undefined : v);
    let hash = 2166136261;
    for (let i = 0; i < raw.length; i++) hash = Math.imul(hash ^ raw.charCodeAt(i), 16777619);
    return raw.length + "-" + (hash >>> 0).toString(16);
  }
  const api = { inspect, select, prepare, commit, signature };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.IG_BACKUP = api;
})(typeof window !== "undefined" ? window : null);
