// Included only in the Windows build. Browser and desktop data stay in separate profiles.
(() => {
  'use strict';
  const bar = document.querySelector('.topbar .in');
  const tools = document.createElement('div');
  tools.className = 'app-tools';
  tools.innerHTML = '<button type="button" title="后退 (Alt + ←)" aria-label="后退">←</button>'
    + '<button type="button" title="前进 (Alt + →)" aria-label="前进">→</button>'
    + '<button type="button" title="备份与迁移">数据</button>'
    + '<button type="button" title="关于铁引力" aria-label="关于铁引力">•••</button>';
  bar.append(tools);
  const [back,forward,data,more] = tools.children;
  back.onclick = () => history.back();
  forward.onclick = () => history.forward();
  function syncNavigation() {
    back.disabled = !navigation.canGoBack;
    forward.disabled = !navigation.canGoForward;
  }
  if (window.navigation) {
    syncNavigation();
    navigation.addEventListener('currententrychange', syncNavigation);
  }
  function openData() {
    if (document.querySelector('.overlay.open, dialog[open]')) return;
    if (document.getElementById('backup')) document.getElementById('backup').scrollIntoView({block:'start'});
    else location.assign('log.html#backup');
  }
  data.onclick = openData;
  const migration = document.querySelector('#backup .desc');
  if (migration) migration.textContent = '桌面版与网页分别保存数据。要迁移记录，请在原网页导出 JSON，再在这里选择「检查与导入备份」。导入前请核对覆盖范围。';
  const info = document.createElement('dialog');
  info.className = 'directory app-info';
  info.setAttribute('aria-label','关于铁引力');
  info.innerHTML = '<div class="dir-head"><h2>铁引力 · Windows</h2><button type="button" aria-label="关闭">×</button></div>'
    + '<p>IRON GRAVITY　/　v' + '__APP_VERSION__' + '</p>'
    + '<p>训练数据保存在这台电脑的当前 Windows 账户中。复制程序不会复制个人记录。请在「数据」中导出 JSON，妥善保存。</p>'
    + '<p>动作、课表和日志可离线使用。视频和外部文献需要网络。内容仅供一般健身科普。</p>'
    + '<p>Alt + ← / →　后退或前进<br>Ctrl + K　快速搜索<br>Ctrl + Shift + B　数据管理<br>Ctrl + P　打印当前页面<br>F11　全屏或退出全屏</p>'
    + '<details><summary>许可与第三方组件</summary><pre></pre></details>';
  info.querySelector('button').onclick = () => info.close();
  info.querySelector('details').ontoggle = async function () {
    const pre = this.querySelector('pre');
    if (this.open && !pre.textContent) pre.textContent = await (await fetch('credits.txt')).text();
  };
  document.body.append(info);
  more.onclick = () => info.showModal();
  document.addEventListener('keydown', e => {
    if (e.code === 'F11' && !e.repeat) { e.preventDefault(); window.chrome.webview.postMessage('fullscreen'); }
    if (e.altKey && e.code === 'ArrowLeft') { e.preventDefault(); history.back(); }
    if (e.altKey && e.code === 'ArrowRight') { e.preventDefault(); history.forward(); }
    if (e.ctrlKey && e.code === 'KeyP') { e.preventDefault(); window.print(); }
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyB') { e.preventDefault(); openData(); }
  });

  // Only local JSON, CSV and SVG downloads created by the app go through Save As.
  document.addEventListener('click', async e => {
    const link = e.target.closest('a[download]');
    if (!link || !link.href.startsWith('blob:' + location.origin + '/')) return;
    e.preventDefault();
    const name = link.download;
    try {
      const blob = await (await fetch(link.href)).blob();
      const reader = new FileReader();
      reader.onload = () => window.chrome.webview.postMessage('save|' + name + '|' + reader.result.split(',')[1]);
      reader.onerror = () => { if (name.endsWith('.json')) saved = null; window.alert('导出文件读取失败，请重试。'); };
      reader.readAsDataURL(blob);
    } catch { if (name.endsWith('.json')) saved = null; window.alert('导出文件生成失败，请重试。'); }
  },true);
  let saved;
  window.IGDesktop = {
    afterBackup(callback) { if (saved) return false; saved = callback; return true; }
  };
  window.chrome.webview.addEventListener('message', ({data}) => {
    if (data === 'backup-saved' && saved) saved();
    if (data.startsWith('file-') && document.getElementById('lgCsvState')) {
      document.getElementById('lgCsvState').textContent = data === 'file-saved' ? 'CSV 已保存' : 'CSV 未保存';
    }
    if (data.startsWith('backup-')) saved = null;
    const status = document.getElementById('appStatus');
    if (data.endsWith('-saved')) status.textContent = '文件已保存';
    else if (data.endsWith('-failed')) status.textContent = '文件未保存，请检查磁盘空间和目录权限。';
    else return;
    status.hidden = false;
    clearTimeout(status.timeout);
    status.timeout = setTimeout(() => status.hidden = true,3500);
  });
  const status = document.createElement('div');
  status.id = 'appStatus';
  status.hidden = true;
  status.setAttribute('role','status');
  document.body.append(status);
})();
