#!/usr/bin/env node
/* 使用系统分配的回环端口，验证实际发布文件及子目录部署时的安装路径。 */
import { fork } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8");
const server = fork(fileURLToPath(new URL("tools/serve.mjs", root)), ["0"], { cwd: root });
try {
  const [{ port }] = await once(server, "message", { signal: AbortSignal.timeout(8000) });
  const origin = "http://127.0.0.1:" + port;
  const scope = origin + "/iron-gravity/";
  const manifestUrl = new URL("assets/manifest.json", scope);
  const manifest = JSON.parse(read("assets/manifest.json"));
  assert.equal(new URL(manifest.scope, manifestUrl).href, scope);
  assert.equal(new URL(manifest.start_url, manifestUrl).href, scope + "index.html");

  const handlers = {}, urls = new Set(), removed = [];
  let currentCache, activated = false;
  const cache = {
    async addAll(requests) {
      for (const request of requests) {
        assert.ok(request.url.startsWith(scope));
        const asset = request.url.slice(scope.length);
        const res = await fetch(origin + "/" + asset, { signal: AbortSignal.timeout(5000) });
        assert.equal(res.status, 200, asset);
        assert.ok((await res.arrayBuffer()).byteLength, asset);
        urls.add(request.url);
      }
    },
    async match(url) { return urls.has(url) ? url : undefined; }
  };
  const oldKey = "iron-gravity:" + scope + ":old";
  const sandbox = {
    URL, Request,
    self: {
      registration: { scope },
      addEventListener(name, fn) { handlers[name] = fn; },
      async skipWaiting() { activated = true; },
      clients: { async claim() {} }
    },
    caches: {
      async open(key) { currentCache = key; return cache; },
      async keys() { return [oldKey, currentCache, "unrelated", "iron-gravity:" + origin + "/other/:old"]; },
      async delete(key) { removed.push(key); }
    },
    fetch() { throw new Error("离线测试不允许回源"); }
  };
  const sw = await fetch(origin + "/sw.js", { signal: AbortSignal.timeout(5000) });
  assert.equal(sw.status, 200);
  vm.runInNewContext(await sw.text(), sandbox);
  function dispatch(name, request) {
    let promise;
    function save(result) { promise = result; }
    handlers[name]({ request, waitUntil: save, respondWith: save });
    return promise;
  }
  await dispatch("install");
  assert.ok(activated);
  await dispatch("activate");
  assert.deepEqual(removed, [oldKey]);
  for (const icon of manifest.icons) assert.ok(urls.has(new URL(icon.src, manifestUrl).href), icon.src);
  for (const { slug } of JSON.parse(read("pages.config.json")).pages) {
    const url = scope + slug + ".html";
    assert.equal(await dispatch("fetch", new Request(url + "?plan=beginner&day=1&id=squat")), url);
  }
  assert.equal(await dispatch("fetch", new Request(scope)), scope + "index.html");
  for (const url of [scope + "unknown.html", origin + "/other/index.html", "https://example.org/"]) {
    assert.equal(dispatch("fetch", new Request(url)), undefined);
  }
  assert.equal(dispatch("fetch", new Request(scope, { method: "POST" })), undefined);
  activated = false;
  cache.addAll = async () => { throw new Error("安装不完整"); };
  await assert.rejects(dispatch("install"), /安装不完整/);
  assert.equal(activated, false);
  console.log("本地服务器与离线策略通过 · " + urls.size + " 个预缓存文件 + sw.js");
} finally {
  server.kill();
}
