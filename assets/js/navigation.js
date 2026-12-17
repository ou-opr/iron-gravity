/* 跨页导航。目录链接取自构建生成的主导航，动作数据在第一次搜索时按需载入。 */
(function () {
  "use strict";
  const paths = {
    home: "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
    lift: "M3 9v6m4-9v12m10-12v12m4-9v6M3 12h18",
    plan: "M4 5h16v16H4zM8 3v5m8-5v5M4 11h16m-11 5 2 2 4-4",
    log: "M7 3h10v4H7zM6 5H4v16h16V5h-2M8 12h8m-8 4h5",
    menu: "M3 5h18M3 12h18M3 19h18",
    search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5",
    close: "M5 5l14 14M5 19 19 5",
    muscles:"M8 3q4 5 8 0l5 4-3 5-2-1v10H8V11l-2 1-3-5ZM12 7v9m-4-5h8",
    nutrition:"M12 8C3 3 1 12 6 19Q9 23 12 20Q16 23 18 19C23 12 21 3 12 8ZM12 7Q12 2 17 2Q17 6 12 7Z",
    videos:"M3 5h18v14H3ZM10 9l5 3-5 3Z",
    glossary:"M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14",
    evidence:"M14 3H5v18h14V8zm0 0v5h5M8 12h8m-8 4h6"
  };
  function icon(id) {
    return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[id] + '"/></svg>';
  }
  const bar = document.querySelector(".topbar .in");
  if (!bar) return;
  const links = [...bar.querySelectorAll(".nav a")];
  for (const a of links) {
    const slug = a.getAttribute("href").split(".")[0];
    a.insertAdjacentHTML("afterbegin",icon(({index:"home",exercises:"lift",plans:"plan"})[slug] || slug));
  }
  const current = document.body.dataset.page === "detail" ? "exercises.html" : location.pathname.split("/").pop() || "index.html";
  const dock = document.createElement("nav");
  dock.className = "mobile-dock";
  dock.setAttribute("aria-label", "快捷导航");
  [["index","home","首页"],["exercises","lift","动作"],["plans","plan","计划"],["log","log","日志"]].forEach(([id,key,name]) => {
    const a = document.createElement("a");
    a.href = id + ".html";
    a.innerHTML = icon(key) + name;
    if (id + ".html" === current) a.setAttribute("aria-current","page");
    dock.append(a);
  });
  function launcher(host, name, symbol, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = name;
    button.setAttribute("aria-haspopup","dialog");
    button.setAttribute("aria-label",label);
    button.innerHTML = icon(symbol) + (host === dock ? "更多" : "");
    button.title = label;
    host.append(button);
    return button;
  }
  const more = launcher(dock,"open-directory","menu","更多页面");
  if (!dock.querySelector("[aria-current]")) more.classList.add("active");
  const search = launcher(bar,"open-search","search","搜索页面或动作 (Ctrl K)");
  document.body.append(dock);
  const dialog = document.createElement("dialog");
  dialog.className = "directory";
  dialog.setAttribute("aria-labelledby","dirTitle");
  dialog.innerHTML = '<div class="dir-head"><h2 id="dirTitle">快速查找</h2><button type="button" aria-label="关闭">' + icon("close")
    + '</button></div><label class="search">' + icon("search") + '<input type="search" aria-label="搜索页面或动作" placeholder="搜索页面、动作名或器械" autocomplete="off"></label>'
    + '<div class="dir-list"></div>';
  document.body.append(dialog);
  const input = dialog.querySelector("input"), list = dialog.querySelector(".dir-list");
  let loading;
  function loadExercises() {
    if (!loading) {
      if (window.FIT_EXERCISES?.length) return Promise.resolve();
      loading = Promise.all([..."abcdef"].map(part => new Promise(resolve => {
        const script = document.createElement("script");
        script.src = "assets/js/data-exercises-" + part + ".js";
        script.async = false;
        script.onload = script.onerror = resolve;
        document.head.append(script);
      })));
    }
    return loading;
  }
  function result(label, href, small) {
    const a = document.createElement("a"), sub = document.createElement("small");
    a.href = href;
    a.textContent = label;
    sub.textContent = small;
    a.append(sub);
    if (current === href) a.setAttribute("aria-current","page");
    list.append(a);
  }
  async function render() {
    const q = input.value.trim().toLowerCase();
    list.replaceChildren();
    list.scrollTop = 0;
    for (const a of links) {
      const href = a.getAttribute("href");
      if (!q || (a.textContent + href).includes(q)) result(a.textContent, href, current === href ? "当前" : "↗");
    }
    if (!q) return;
    await loadExercises();
    if (q !== input.value.trim().toLowerCase() || !dialog.open) return;
    list.querySelectorAll('a[href^="detail.html"]').forEach(a => a.remove());
    for (const e of window.FIT_EXERCISES || []) {
      if ([e.name,e.en,e.equip,...e.parts].join(" ").toLowerCase().includes(q)) {
        result(e.name,"detail.html?id=" + encodeURIComponent(e.id),e.equip);
      }
    }
    if (!list.childElementCount) list.textContent = "没有匹配结果，试试「深蹲」或「哑铃」。";
  }
  function openDirectory(focus) {
    if (document.querySelector("dialog[open],.overlay.open")) return;
    input.value = "";
    render();
    dialog.showModal();
    if (focus) input.focus();
  }
  more.onclick = () => openDirectory(false);
  search.onclick = () => openDirectory(true);
  input.oninput = render;
  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.addEventListener("click", e => {
    if (e.target === dialog || e.target.closest("a")) dialog.close();
  });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openDirectory(true); }
    if (!e.isComposing && e.key === "Enter" && e.target === input) list.querySelector("a")?.click();
  });
})();
