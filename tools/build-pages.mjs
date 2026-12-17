#!/usr/bin/env node
/* tools/build-pages.mjs —— 最小构建层：把 nav / head 元信息 / footer 从 partials 同步进 9+ 个页面。
 *
 * 解决的问题：此前 head、nav、footer 在 9 个 HTML 里各复制一份，改导航要改 9 处。
 * 设计取舍：**不引入 src→dist**——根目录的 HTML 始终是完整、可双击打开的成品
 *          （这是本站「零依赖、双击即用」的核心卖点），脚本只重写其中三段：
 *            · <meta charset="utf-8"> … </head>   （title/description/canonical/og/icon/manifest/主题色）
 *            · <nav class="nav"> … </nav>
 *            · <footer> … </footer>
 *          页面正文（hero / main / scripts）一个字都不碰。
 *
 * 用法：
 *   node tools/build-pages.mjs           写入（幂等）
 *   node tools/build-pages.mjs --check   只校验是否与生成结果一致（CI 用，不一致退出码 1）
 *   node tools/build-pages.mjs --dry     只打印哪些页会变
 */
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = new Set(process.argv.slice(2));
const CHECK = args.has("--check");
const DRY = args.has("--dry");

const cfg = JSON.parse(fs.readFileSync(path.join(root, "pages.config.json"), "utf8"));
const navRaw = fs.readFileSync(path.join(root, "partials/nav.part.html"), "utf8").replace(/\r\n/g, "\n").replace(/\s+$/, "");
const footerTpl = fs.readFileSync(path.join(root, "partials/footer.part.html"), "utf8").replace(/\r\n/g, "\n");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function headHTML(p) {
  const url = cfg.baseUrl.replace(/\/$/, "") + "/" + p.slug + ".html";
  const og = p.ogImage || cfg.defaultOgImage;
  return [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width,initial-scale=1">`,
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.desc)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:title" content="${esc(p.title)}">`,
    `<meta property="og:description" content="${esc(p.desc)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:image" content="${og}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">`,
    `<link rel="manifest" href="assets/manifest.json">`,
    `<meta name="theme-color" content="#101112">`,
    `<link rel="apple-touch-icon" href="assets/img/icon-192.png">`,
    `<meta name="apple-mobile-web-app-capable" content="yes">`,
    `<meta name="apple-mobile-web-app-title" content="铁引力">`,
    ...(p.extraHead ? [p.extraHead] : []),
    `<link rel="stylesheet" href="assets/css/style.css">`,
    `<link rel="stylesheet" href="assets/css/interface.css">`,
    `<link rel="stylesheet" href="assets/css/studio.css">`,
    `<script defer src="assets/js/navigation.js"></script>`,
  ].join("\n") + "\n";
}

function footerHTML(p) {
  const list = (p.col3 || []).map((x) => `<li>${x}</li>`).join("");
  return footerTpl
    .replace("{{COL3_TITLE}}", p.col3Title || "说明")
    .replace("{{COL3_LIST}}", list)
    .replace("{{VERIFY_MONTH}}", cfg.verifyMonth || "")
    .replace(/\s+$/, "");   /* 末尾不留换行：锚点区间外已有换行，否则每跑一次多一个空行（幂等性） */
}

const HEAD_RE = /<meta charset="utf-8">[\s\S]*?(?=<\/head>)/;
const NAV_RE = /[ \t]*<nav class="nav"[\s\S]*?<\/nav>/;
const FOOT_RE = /<footer>[\s\S]*?<\/footer>/;

let changed = [], skipped = [], missing = [];
for (const p of cfg.pages) {
  const f = path.join(root, p.slug + ".html");
  if (!fs.existsSync(f)) { missing.push(p.slug); continue; }
  const before = fs.readFileSync(f, "utf8");
  let after = before;

  if (!HEAD_RE.test(after)) { console.error(`✗ ${p.slug}.html 找不到 head 锚点`); process.exitCode = 1; continue; }
  after = after.replace(HEAD_RE, headHTML(p));

  if (!NAV_RE.test(after)) { console.error(`✗ ${p.slug}.html 找不到 nav 锚点`); process.exitCode = 1; continue; }
  after = after.replace(NAV_RE, navRaw);

  if (!FOOT_RE.test(after)) { console.error(`✗ ${p.slug}.html 找不到 footer 锚点`); process.exitCode = 1; continue; }
  after = after.replace(FOOT_RE, footerHTML(p));

  if (after === before) { skipped.push(p.slug); continue; }
  changed.push(p.slug);
  if (!CHECK && !DRY) fs.writeFileSync(f, after, "utf8");
}

const mode = CHECK ? "检查" : DRY ? "预演" : "构建";
console.log(`[${mode}] 配置 ${cfg.pages.length} 页 · 有变化 ${changed.length} · 无变化 ${skipped.length}${missing.length ? " · 未创建 " + missing.length : ""}`);
if (changed.length) console.log("  变更：" + changed.join(", "));
if (missing.length) console.log("  尚未创建（跳过）：" + missing.join(", "));
if (CHECK && changed.length) {
  console.error("✗ 页面与 partials/pages.config.json 不一致 —— 请运行 `node tools/build-pages.mjs` 后提交");
  process.exitCode = 1;
}

/* ---- 首页统计数字烘焙（v1.2）----
   index.html 不再装载 data-videos-* / data-glossary-*（省约 30KB），但首页要显示
   「创作者/视频/术语/FAQ」四个计数。这里在构建期把数据文件在 Node 里跑一遍，
   把真实计数写进首页 stat 区的占位（幂等）；改了数据没重跑构建会被 --check 抓住。 */
{
  const win = {};
  globalThis.window = win;
  for (const f of ["data-videos-a", "data-videos-b", "data-videos-c", "data-videos-d", "data-glossary-a", "data-glossary-b"]) {
    createRequire(path.join(root, "package.json"))(path.join(root, "assets/js", f + ".js"));
  }
  const creators = (win.FIT_VIDEOS || { creators: [] }).creators || [];
  const nVideos = creators.reduce((n, c) => n + (c.videos || []).length, 0);
  const g = win.FIT_GLOSSARY || {};
  const stats = {
    stCreators: creators.length + " 位",
    stVideos: nVideos + " 条",
    stTerms: (g.terms || []).length + " 条",
    stFaq: (g.faqs || []).length + " 条",
  };
  const f = path.join(root, "index.html");
  let src = fs.readFileSync(f, "utf8");
  let touched = 0;
  for (const [id, val] of Object.entries(stats)) {
    const re = new RegExp('(<div class="v num" id="' + id + '">)[^<]*(</div>)');
    if (!re.test(src)) { console.error(`✗ index.html 找不到统计位 #${id}`); process.exitCode = 1; continue; }
    const out = src.replace(re, `$1${val}$2`);
    if (out !== src) touched++;
    src = out;
  }
  if (touched) {
    if (CHECK) { console.error("✗ index.html 的统计数字与数据文件不一致 —— 请运行 `node tools/build-pages.mjs` 后提交"); process.exitCode = 1; }
    else if (!DRY) { fs.writeFileSync(f, src, "utf8"); console.log(`  首页统计烘焙：${Object.entries(stats).map(([k, v]) => `${k}=${v}`).join(" · ")}`); }
  }
}

/* 最后计算清单和内容摘要，包含同一轮刚生成的首页。 */
{
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "assets/manifest.json"), "utf8"));
  const files = new Set(cfg.pages.map(p => p.slug + ".html"));
  files.add("assets/manifest.json");
  for (const icon of manifest.icons) files.add(path.posix.join("assets", icon.src));
  for (const p of cfg.pages) {
    const html = fs.readFileSync(path.join(root, p.slug + ".html"), "utf8");
    for (const [, src] of html.matchAll(/(?:src|href)="(assets\/[^"?#]+)"/g)) files.add(src);
  }
  const shell = [...files].sort();
  const hash = createHash("sha256");
  for (const file of shell) {
    const bytes = fs.readFileSync(path.join(root, file));
    hash.update(file + ":" + bytes.length + ":").update(bytes);
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const swPath = path.join(root, "sw.js");
  const src = fs.readFileSync(swPath, "utf8");
  const block = 'const VERSION = "v' + pkg.version + '";\nconst REVISION = "' + hash.digest("hex").slice(0, 16)
    + '";\nconst SHELL = ' + JSON.stringify(shell, null, 2) + ';';
  const marker = /const VERSION = "[^"]+";[\s\S]*?const SHELL = \[[\s\S]*?\];/;
  if (!marker.test(src)) throw new Error("sw.js 缺少离线清单");
  const out = src.replace(marker, block);
  if (out !== src) {
    if (CHECK) { console.error("✗ 离线清单或摘要已过期，请运行 npm run build"); process.exitCode = 1; }
    else if (!DRY) fs.writeFileSync(swPath, out, "utf8");
    if (!CHECK) console.log("  sw.js → v" + pkg.version + " · 离线资源 " + shell.length + " 项");
  }
}
