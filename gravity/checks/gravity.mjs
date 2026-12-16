// Drives the built Excalidraw app in headless Chrome with a small drawing, and reads the
// drawing back from where Excalidraw saves it.
//
//   node gravity.mjs still   a drawing stays put, and moving a shape can be undone      (guard)
//   node gravity.mjs falls   "Gravity" makes shapes fall, stack and hang; one undo step
//                            brings the drawing back                                    (proof)
//
// Needs the app built into $APEX_BUILD/app (the build command does that) and Google
// Chrome or Chromium (set CHROME to its path if it is somewhere unusual).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (mode !== "still" && mode !== "falls") {
  console.error("usage: node gravity.mjs still|falls");
  process.exit(2);
}
const ROOT = path.join(process.env.APEX_BUILD || "", "app");
if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error(`no built app at ${ROOT} (run the build first)`);
  process.exit(2);
}

const findChrome = () => {
  const candidates = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((c) => fs.existsSync(c));
  if (!found) {
    console.error("no Chrome/Chromium found; set CHROME");
    process.exit(2);
  }
  return found;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  cleanup();
  process.exit(1);
};

// ---- a tiny static server for the build ------------------------------------------------
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json", ".wasm": "application/wasm",
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const appUrl = `http://127.0.0.1:${server.address().port}/`;

// ---- headless Chrome over the DevTools protocol ----------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "gravity-chrome-"));
const chrome = spawn(
  findChrome(),
  [
    // --no-sandbox: the check already runs inside the operating-system sandbox, and Chrome
    // cannot start its own sandbox nested inside that one
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter",
    "--disable-breakpad", "--no-first-run", "--no-default-browser-check",
    "--disable-extensions", "--disable-background-networking", "--disable-sync",
    "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,800",
    `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
setTimeout(() => fail("timed out"), 240_000);
chrome.on("exit", (code, sig) => {
  if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`);
});
let done = false;

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let nextId = 1;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`no answer from Chrome to ${method}`));
    }, 20_000);
    pending.set(id, {
      resolve: (v) => { clearTimeout(timer); resolve(v); },
      reject: (e) => { clearTimeout(timer); reject(e); },
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(expr)) return; } catch {}
    await sleep(250);
  }
  fail(`waited ${ms / 1000}s for ${what}`);
};
const mouse = async (type, x, y, button = "left") =>
  send("Input.dispatchMouseEvent", { type, x, y, button, clickCount: 1 });

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });

const load = async () => {
  await send("Page.navigate", { url: appUrl });
  await waitFor(`!!document.querySelector("canvas.excalidraw__canvas.static") && !document.querySelector(".LoadingMessage")`, "the canvas");
  // the welcome screen draws nothing on the static canvas, but give fonts/layout a moment
  await sleep(1500);
};

// right-click an empty spot of the canvas, then click the context-menu item with this label
const contextMenu = async (label) => {
  await mouse("mouseMoved", 1100, 300);
  await mouse("mousePressed", 1100, 300, "right");
  await mouse("mouseReleased", 1100, 300, "right");
  await waitFor(`!!document.querySelector(".context-menu")`, "the context menu", 10_000);
  const box = await evaluate(`(() => {
    const items = [...document.querySelectorAll(".context-menu li")];
    const li = items.find((el) => (el.querySelector(".context-menu-item__label")?.textContent || "").trim() === ${JSON.stringify(label)});
    if (!li) return { missing: items.map((el) => el.textContent.trim()) };
    const r = li.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  if (box.missing) return { ok: false, items: box.missing };
  await mouse("mouseMoved", box.x, box.y);
  await mouse("mousePressed", box.x, box.y);
  await mouse("mouseReleased", box.x, box.y);
  await sleep(800);
  return { ok: true };
};


// ---- the drawing -----------------------------------------------------------------------
const base = {
  angle: 0, strokeColor: "#1e1e1e", backgroundColor: "#a5d8ff", fillStyle: "solid", strokeWidth: 2,
  strokeStyle: "solid", roughness: 1, opacity: 100, groupIds: [], frameId: null, roundness: null, seed: 1,
  version: 1, versionNonce: 1, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false,
};
const shape = (id, type, x, y, width, height, more = {}) => ({ ...base, id, type, x, y, width, height, ...more });
const rope = [{ id: "rope", type: "arrow" }];
const DRAWING = [
  shape("beam", "rectangle", 300, 120, 300, 40, { locked: true, boundElements: rope }),
  shape("lamp", "rectangle", 400, 260, 100, 60, { boundElements: rope }),
  shape("rope", "arrow", 450, 165, 0, 90, {
    points: [[0, 0], [0, 90]], lastCommittedPoint: null, startArrowhead: null, endArrowhead: "arrow", elbowed: false,
    startBinding: { elementId: "beam", focus: 0, gap: 5 }, endBinding: { elementId: "lamp", focus: 0, gap: 5 },
  }),
  shape("crate", "rectangle", 700, 420, 140, 80, { boundElements: [{ id: "word", type: "text" }] }),
  shape("word", "text", 740, 447.5, 60, 25, {
    text: "crate", originalText: "crate", fontSize: 20, fontFamily: 1, textAlign: "center", verticalAlign: "middle",
    containerId: "crate", autoResize: true, lineHeight: 1.25,
  }),
  shape("lid", "rectangle", 705, 250, 130, 60),
  shape("tilted", "rectangle", 100, 300, 120, 60, { angle: 0.5 }),
];
const read = () => evaluate(`JSON.parse(localStorage.getItem("excalidraw") || "[]").filter((e) => !e.isDeleted)`);
const byId = (elements) => Object.fromEntries(elements.map((e) => [e.id, e]));
const pose = (e) => [e.x, e.y, e.angle, e.width, e.height];
const far = (p, q) => Math.max(...pose(p).map((v, i) => Math.abs(v - pose(q)[i])));
// lowest point of a rectangle, turned around its centre
const bottom = (e) =>
  e.y + e.height / 2 + (Math.abs(Math.sin(e.angle)) * e.width + Math.abs(Math.cos(e.angle)) * e.height) / 2;
const check = (ok, what, detail = "") => {
  if (!ok) fail(`${what} ${detail}`);
  console.log("ok:", what);
};
// Saved positions, once they have stopped changing. Excalidraw saves only when a drawing has
// been quiet for a moment, so give it time to come to rest first.
const settled = async () => {
  await sleep(3000);
  let last = "";
  for (let i = 0; i < 40; i++) {
    await sleep(700);
    const now = JSON.stringify((await read()).map(pose));
    if (now === last) return byId(await read());
    last = now;
  }
  fail("the drawing never came to rest");
};
const key = async (name, code, modifiers = 0) => {
  const params = { key: name, code, modifiers, windowsVirtualKeyCode: { z: 90, Delete: 46 }[name] };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...params });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...params });
  await sleep(400);
};
const undo = () => key("z", "KeyZ", process.platform === "darwin" ? 4 : 2);
const click = async (x, y) => {
  await mouse("mouseMoved", x, y);
  await mouse("mousePressed", x, y);
  await mouse("mouseReleased", x, y);
  await sleep(300);
};

await load();
await evaluate(`localStorage.setItem("excalidraw", ${JSON.stringify(JSON.stringify(DRAWING))});
  localStorage.setItem("excalidraw-state", JSON.stringify({ scrollX: 0, scrollY: 0, zoom: { value: 1 } }))`);
await load();
const before = await settled();
check(Object.keys(before).length === DRAWING.length, "the drawing is loaded");
await sleep(1500);
const later = byId(await read());
check(DRAWING.every((e) => far(before[e.id], later[e.id]) === 0), "nothing moves by itself");

if (mode === "still") {
  await mouse("mouseMoved", 720, 440);
  await mouse("mousePressed", 720, 440);
  for (let i = 1; i <= 10; i++) { await mouse("mouseMoved", 720 + i * 6, 440 + i * 4); await sleep(30); }
  await mouse("mouseReleased", 780, 480);
  const dragged = await settled();
  check(Math.abs(dragged.crate.x - before.crate.x - 60) < 1 && Math.abs(dragged.crate.y - before.crate.y - 40) < 1, "a dragged shape stays where it is dropped");
  check(dragged.crate.angle === 0 && far(dragged.lid, before.lid) === 0, "the rest of the drawing is not touched");
  await undo();
  const back = await settled();
  check(far(back.crate, before.crate) < 0.01, "undo puts it back");
  cleanup();
  process.exit(0);
}

const on = await contextMenu("Gravity");
if (!on.ok) fail(`no "Gravity" in the canvas menu: ${JSON.stringify(on.items)}`);
const fallen = await settled();
const floor = 800;
const info = JSON.stringify(Object.fromEntries(Object.entries(fallen).map(([k, e]) => [k, pose(e).map((v) => +v.toFixed(2))])));
console.log(info);
check(Math.abs(bottom(fallen.crate) - floor) < 2, "the crate fell to the bottom of the window", info);
check(Math.abs(bottom(fallen.tilted) - floor) < 2 && Math.abs(Math.sin(2 * fallen.tilted.angle)) < 0.02, "the tilted box fell and came to lie flat", info);
check(Math.abs(bottom(fallen.lid) - fallen.crate.y) < 2, "the lid landed on top of the crate", info);
check(Math.abs(fallen.word.y - before.word.y - (fallen.crate.y - before.crate.y)) < 0.5, "text falls with its shape", info);
check(far(fallen.beam, before.beam) === 0, "a locked shape does not move", info);
check(Math.abs(fallen.lamp.y - before.lamp.y) < 3, "a shape hangs from a locked one by its arrow", info);

await undo();
const restored = await settled();
// Excalidraw itself measures a shape's text again on undo, so for text compare the centre
const centre = (e) => [e.x + e.width / 2, e.y + e.height / 2];
const off = (p, q) => p.type === "text" ? Math.max(...centre(p).map((v, i) => Math.abs(v - centre(q)[i]))) : far(p, q);
check(DRAWING.every((e) => off(before[e.id], restored[e.id]) < 0.01), "one undo brings the whole drawing back", JSON.stringify(restored));

await contextMenu("Gravity");
await settled();
await click(450, 210); // the arrow
await key("Delete", "Delete");
const cut = await settled();
check(!cut.rope, "the arrow is deleted");
check(Math.abs(bottom(cut.lamp) - floor) < 2, "without its arrow the shape falls", JSON.stringify(cut.lamp));

await load();
const reloaded = await settled();
check(Object.values(cut).every((e) => far(e, reloaded[e.id]) < 0.01), "the result is an ordinary drawing: it is still there after a reload");
console.log("OK: shapes fall, stack and hang, and one undo brings the drawing back");
cleanup();
process.exit(0);
