/* 训练日志的输入行与备份预览。只在日志页加载。 */
window.IG_LOG = (() => {
  "use strict";
  const q = (el, css) => el.querySelector(css);

  function setUnit(row, timed) {
    row.classList.toggle("timed", timed);
    q(row, ".measure").textContent = timed ? "秒" : "次";
    q(row, ".load-unit").textContent = timed ? "kg ·" : "kg ×";
    q(row, ".r").placeholder = timed ? "秒数" : "次数";
  }

  function addRow(box) {
    const wrap = q(box, ".sets");
    const prior = box.dataset.last ? JSON.parse(decodeURIComponent(box.dataset.last))[wrap.children.length] : null;
    const row = document.createElement("div");
    row.className = "setrow";
    row.innerHTML = '<span class="idx"></span>'
      + '<input type="number" class="w" step="any" inputmode="decimal" min="0" placeholder="kg">'
      + '<span class="u load-unit"></span>'
      + '<input type="number" class="r" inputmode="numeric" min="0" max="9007199254740991" step="1">'
      + '<span class="u measure"></span>'
      + '<button class="done" type="button" title="标记这组完成">✓</button>'
      + '<button class="del" type="button" title="删除这组">✕</button>';
    const timed = box.hasAttribute("data-timed");
    setUnit(row, timed);
    if (prior) {
      if (prior.w) q(row,".w").placeholder = prior.w;
      const value = timed ? prior.sec : prior.r;
      if (value) q(row,".r").placeholder = value;
    }
    wrap.append(row);
  }

  function fill(row, set, copy) {
    // 旧版计时动作可能填过次数，编辑时按原单位回显，避免把次数改写成秒数。
    if (set.sec > 0 || set.r > 0) setUnit(row, set.sec > 0);
    q(row, ".w").value = set.w || "";
    q(row, ".r").value = set.sec || set.r || "";
    q(row, ".done").classList.toggle("on", !copy && !!set.done);
    row.classList.toggle("copied", copy ? !!(set.r || set.sec) : !!set.copied);
  }

  function read(row) {
    const timed = row.classList.contains("timed");
    const amount = q(row,".r").valueAsNumber || 0;
    const data = {w:q(row,".w").valueAsNumber || 0, r:timed ? 0 : amount, done:q(row,".done").classList.contains("on")};
    if (timed) data.sec = amount;
    if (row.classList.contains("copied")) data.copied = true;
    return data;
  }

  function invalidMessage(input) {
    const name = q(input.closest(".lgitem"),".h b").textContent;
    return name + " · " + input.getAttribute("aria-label") + "无效。请填写非负" +
      (input.matches(".w") ? "重量" : "整数") + "。";
  }

  function reviewFile(data, restore) {
    const dialog = document.getElementById("restoreDialog");
    const rows = IG_BACKUP.inspect(data);
    const valid = rows.filter(row => row.valid);
    const list = q(dialog,"#restoreList");
    const submit = q(dialog,"#restoreApply");
    const selected = () => Array.from(list.querySelectorAll("input:checked"), el => el.value);
    const update = () => {
      const n = selected().length;
      submit.disabled = !n;
      submit.textContent = n ? "恢复所选 " + n + " 类" : "请选择类别";
    };
    q(dialog,"#restoreInfo").textContent = "文件中 " + valid.length + " / " + rows.length + " 类通过格式检查" +
      (rows.length > valid.length ? "，异常类别已禁用。" : "。") + "未勾选的本机数据将保留。";
    list.replaceChildren();
    for (const row of rows) {
      const label = document.createElement("label");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.disabled = !row.valid;
      check.checked = row.valid && row.count > 0;
      check.value = row.name;
      const count = document.createElement("span");
      count.textContent = !row.valid ? "格式异常" : row.count ? row.count + " 项" : "清空";
      label.append(check, row.label, count);
      list.append(label);
    }
    list.onchange = update;
    update();
    q(dialog,"#restoreClose").onclick = q(dialog,"#restoreCancel").onclick = () => dialog.close();
    const form = q(dialog,"form");
    form.onsubmit = event => {
      event.preventDefault();
      if (restore(IG_BACKUP.select(data, selected()))) dialog.close();
    };
    dialog.onclose = () => { form.onsubmit = null; };
    dialog.showModal();
  }
  return { addRow, fill, read, invalidMessage, reviewFile };
})();
