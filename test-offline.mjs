// Real offline check: serve the app, open it in a headless browser, stop the server, reload.
// Run: node test-offline.mjs            (uses a Playwright-installed Chromium if one is found)
//      CHROME=/path/to/chrome node test-offline.mjs
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { homedir, tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = fileURLToPath(new URL(".", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json" };

async function findBrowser() {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = join(homedir(), "Library/Caches/ms-playwright");
  if (!existsSync(cache)) return "";
  const shells = (await readdir(cache)).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse();
  for (const dir of shells) {
    for (const arch of ["chrome-headless-shell-mac-arm64", "chrome-headless-shell-mac-x64", "chrome-headless-shell-linux"]) {
      const bin = join(cache, dir, arch, "chrome-headless-shell");
      if (existsSync(bin)) return bin;
    }
  }
  return "";
}

const browserPath = await findBrowser();
if (!browserPath) {
  console.log("skipped: no Chromium found. Set CHROME=/path/to/chrome to run this test.");
  process.exit(0);
}

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  const file = join(root, path === "/" || path === "\\" ? "index.html" : path);
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

const debugPort = 9400 + Math.floor(Math.random() * 400);
const browser = spawn(browserPath, ["--no-sandbox", "--disable-gpu", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${join(tmpdir(), `one-bag-offline-${Date.now()}`)}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pageSocket() {
  for (let i = 0; i < 50; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json();
      const page = targets.find((t) => t.type === "page");
      if (page) return new WebSocket(page.webSocketDebuggerUrl);
    } catch {}
    await sleep(100);
  }
  throw new Error("the browser did not start");
}

let exitCode = 0;
try {
  const ws = await pageSocket();
  await new Promise((r) => (ws.onopen = r));
  let seq = 0;
  const waiting = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) waiting.get(msg.id)(msg);
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const id = ++seq;
    waiting.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "page error");
    return r.result.result.value;
  };
  const snapshot = () => evaluate(`(async () => {
    await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })));
    return {
      title: document.title,
      items: document.querySelectorAll("#main .item").length,
      pictures: [...document.images].filter((i) => i.naturalWidth > 0).length,
      broken: [...document.images].filter((i) => i.naturalWidth === 0).map((i) => i.getAttribute("src")),
      styled: getComputedStyle(document.querySelector(".tabs")).position,
      controlled: !!navigator.serviceWorker.controller,
    };
  })()`);

  await send("Page.enable");
  await send("Page.navigate", { url: `${origin}/index.html` });
  await sleep(1500);
  // Wait until the service worker is active and has stored every picture the page asked it to keep.
  const stored = await evaluate(`(async () => {
    await navigator.serviceWorker.ready;
    const wanted = [...new Set(window.OB_SEED.map((i) => i.img).filter(Boolean))];
    for (let i = 0; i < 100; i++) {
      const cache = await caches.open("one-bag-v1");
      const have = (await cache.keys()).map((r) => new URL(r.url).pathname.replace(/^\\//, ""));
      if (wanted.every((w) => have.includes(w))) return { wanted: wanted.length, files: have.length };
      await new Promise((r) => setTimeout(r, 100));
    }
    return { wanted: wanted.length, files: -1 };
  })()`);
  assert.ok(stored.files > 0, "the service worker stored the app shell and every item picture");

  const online = await snapshot();
  assert.ok(online.items > 20, "the kit renders while online");

  // Go truly offline: the server stops answering, exactly like having no signal.
  await new Promise((r) => server.close(r));
  server.closeAllConnections?.();
  await assert.rejects(fetch(`${origin}/index.html`), "the server is really down");

  await send("Page.reload");
  await sleep(1500);
  const offline = await snapshot();

  assert.equal(offline.title, "One Bag 2027", "the page loads with no server");
  assert.equal(offline.controlled, true, "the service worker serves the page");
  assert.equal(offline.styled, "fixed", "the stylesheet loads offline");
  assert.equal(offline.items, online.items, "every item is still shown");
  assert.deepEqual(offline.broken, [], "no picture is missing offline");
  assert.equal(offline.pictures, online.pictures, "the same pictures load offline");

  // Changes made offline must survive another reload.
  await evaluate(`document.querySelector('[data-act="theme-cycle"]').click()`);
  await send("Page.reload");
  await sleep(1000);
  assert.equal(await evaluate(`localStorage.getItem("onebag.theme")`), "light", "a change made offline is kept");

  console.log(`offline ok — ${stored.files} files kept on the device, ${offline.items} items and ${offline.pictures} pictures shown with the server stopped`);
} catch (err) {
  exitCode = 1;
  console.error(err);
} finally {
  browser.kill();
  server.close();
  process.exit(exitCode);
}
