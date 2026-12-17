/* 独立于外部 JSON 备份的本机恢复点。仅在用户开启后自动写入。 */
window.IG_RECOVERY = function (readData, restore, storage) {
  "use strict";
  const toggle = document.getElementById("autoRecovery");
  const list = document.getElementById("recoveryList");
  const status = document.getElementById("recoveryStatus");
  const clear = document.getElementById("clearRecovery");
  const key = "ig_auto_recovery";
  const limit = 5;
  let pending = Promise.resolve();

  // 使用独立事务完成写入和轮换，避免挤占训练日志的 localStorage 空间。
  function transaction(action, value) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("iron-gravity-recovery", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("points", {autoIncrement:true});
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("points", action === "read" ? "readonly" : "readwrite");
        const store = tx.objectStore("points");
        let points;
        tx.oncomplete = () => { db.close(); resolve(points); };
        tx.onabort = () => { db.close(); reject(tx.error); };
        if (action === "clear") store.clear();
        if (action === "add") store.add(value);
        const query = store.getAllKeys();
        query.onsuccess = () => {
          const keys = query.result;
          if (action === "add") {
            for (const id of keys.slice(0, -limit)) store.delete(id);
          }
          const all = store.getAll();
          all.onsuccess = () => { points = all.result.reverse(); };
        };
      };
    });
  }

  function show(points) {
    list.replaceChildren();
    for (const point of points) {
      const btn = document.createElement("button");
      btn.className = "btn sm";
      btn.type = "button";
      btn.textContent = new Date(point.at).toLocaleString("zh-CN", {hour12:false}) +
        " · " + point.data.sessions.length + " 次训练 · " + point.reason;
      btn.onclick = () => {
        try { IG_LOG.reviewFile(point.data, restore); }
        catch (err) { status.textContent = err.message; }
      };
      list.append(btn);
    }
    clear.hidden = !points.length;
    status.textContent = (toggle.checked ? "已开启" : "已关闭") + " · " + points.length + " 个恢复点" +
      (points.length ? "，点击日期可检查与恢复。" : "。");
  }

  function run(action, value) {
    pending = pending.then(() => transaction(action, value)).then(show).catch(() => {
      status.textContent = "本机恢复点不可用，请导出 JSON 并核对文件。";
    });
    return pending;
  }

  function capture(reason) {
    if (!storage.get(key,false)) return;
    try {
      const data = readData(true);
      if (Object.values(data).includes(undefined)) throw new Error();
      IG_BACKUP.prepare(data);
      return run("add", {at:Date.now(), reason, data});
    } catch {
      status.textContent = "恢复点未生成，请检查数据并导出有效类别。";
    }
  }
  toggle.checked = storage.get(key,false);
  toggle.onchange = () => {
    if (!storage.set(key,toggle.checked)) {
      toggle.checked = !toggle.checked;
      status.textContent = "无法保存设置，请检查本机存储。";
      return;
    }
    if (toggle.checked) capture("开启时");
    else run("read");
  };
  clear.onclick = () => {
    if (window.confirm("删除本机全部恢复点？正式记录和已导出的文件会保留。")) run("clear");
  };
  window.addEventListener("storage", e => {
    if (e.key === key) { toggle.checked = storage.get(key,false); run("read"); }
  });
  document.getElementById("recovery").ontoggle = e => { if (e.target.open) run("read"); };
  return capture;
};
