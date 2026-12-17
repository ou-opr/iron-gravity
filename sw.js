/* npm run build 根据页面、脚本和静态资源生成版本与离线清单。 */
const VERSION = "v2.1.0";
const REVISION = "cd3f532023295220";
const SHELL = [
  "assets/css/interface.css",
  "assets/css/studio.css",
  "assets/css/style.css",
  "assets/img/athlete.jpg",
  "assets/img/favicon.svg",
  "assets/img/icon-192.png",
  "assets/img/icon-512.png",
  "assets/img/journal.jpg",
  "assets/img/nutrition.jpg",
  "assets/img/timer.jpg",
  "assets/img/weight.jpg",
  "assets/js/anatomy-atlas.js",
  "assets/js/app.js",
  "assets/js/backup.js",
  "assets/js/calc.js",
  "assets/js/data-evidence.js",
  "assets/js/data-exercises-a.js",
  "assets/js/data-exercises-b.js",
  "assets/js/data-exercises-c.js",
  "assets/js/data-exercises-d.js",
  "assets/js/data-exercises-e.js",
  "assets/js/data-exercises-f.js",
  "assets/js/data-glossary-a.js",
  "assets/js/data-glossary-b.js",
  "assets/js/data-muscles-map.js",
  "assets/js/data-nutrition-a.js",
  "assets/js/data-nutrition-b.js",
  "assets/js/data-plans-a.js",
  "assets/js/data-plans-b.js",
  "assets/js/data-plans-c.js",
  "assets/js/data-plans-d.js",
  "assets/js/data-plans-e.js",
  "assets/js/data-portions.js",
  "assets/js/data-videos-a.js",
  "assets/js/data-videos-b.js",
  "assets/js/data-videos-c.js",
  "assets/js/data-videos-d.js",
  "assets/js/data-warmup.js",
  "assets/js/ex-art-atlas.js",
  "assets/js/ex-art-placard.js",
  "assets/js/ex-art.js",
  "assets/js/log-tools.js",
  "assets/js/navigation.js",
  "assets/js/recovery.js",
  "assets/js/studio.js",
  "assets/manifest.json",
  "detail.html",
  "evidence.html",
  "exercises.html",
  "glossary.html",
  "index.html",
  "log.html",
  "muscles.html",
  "nutrition.html",
  "plans.html",
  "videos.html"
];
const ROOT = self.registration.scope;
const PREFIX = "iron-gravity:" + ROOT + ":";
const CACHE = PREFIX + VERSION + "-" + REVISION;
const files = new Set(SHELL.map(file => new URL(file, ROOT).href));

self.addEventListener("install", event => {
  // 缺少任何一个必要文件时保持上一个可用版本。
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...files].map(url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  // 参数由页面脚本读取，只在缓存键中移除。目录首页与 index.html 共用一份。
  url.search = "";
  url.hash = "";
  if (url.href === ROOT) url.pathname += "index.html";
  if (!files.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(url.href) || fetch(req);
  })());
});
