// Drives every screen with a stand-in DOM to catch runtime errors in app.js: node test-ui.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const els = new Map();
const handlers = {};
function el(sel) {
  if (!els.has(sel)) {
    const node = {
      sel, innerHTML: "", textContent: "", className: "", value: "", dataset: {}, files: [], open: false,
      addEventListener() {}, setAttribute() {}, click() {},
      showModal() { node.open = true; }, close() { node.open = false; },
      querySelector: (s) => fieldIn(node, s),
      querySelectorAll: () => [],
      closest: () => null, matches: () => false,
    };
    els.set(sel, node);
  }
  return els.get(sel);
}
// Inside the dialog, form fields are read by id; ".dlg" carries data-id / data-trip parsed from the markup.
const fields = {};
function fieldIn(node, s) {
  if (s === ".dlg") {
    const m = /class="dlg" data-(id|trip|entry)="([^"]*)"/.exec(node.innerHTML);
    return { dataset: m ? { [m[1]]: m[2] } : {} };
  }
  if (s in fields) return { value: fields[s], textContent: "" };
  return node.innerHTML.includes(`id="${s.slice(1)}"`) ? { value: "", textContent: "" } : null;
}
const tabs = ["kit", "trips", "timeline", "log", "progress"].map((t) => ({ dataset: { tab: t }, setAttribute() {} }));
const store = {};
const ctx = vm.createContext({
  console, setTimeout: () => 0, clearTimeout() {}, confirm: () => true, URL, Blob,
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: (k) => delete store[k] },
  navigator: {},
  location: { protocol: "file:" },
  matchMedia: () => ({ matches: false }),
  document: {
    documentElement: { dataset: {} },
    body: { classList: { add() {}, remove() {} }, appendChild() {} },
    querySelector: (s) => (s in fields ? { value: fields[s] } : el(s)),
    querySelectorAll: () => tabs,
    addEventListener: (type, fn) => (handlers[type] = fn),
    createElement: () => ({ click() {}, getContext: () => ({ drawImage() {} }) }),
  },
  scrollTo() {},
});
ctx.window = ctx;
for (const f of ["data.js", "logic.js", "app.js"]) vm.runInContext(readFileSync(new URL(f, import.meta.url), "utf8"), ctx);

const idOf = (name) => ctx.OB_SEED.find((i) => i.name === name).id;
const main = el("#main");
const dlg = el("#dlg");
const click = (target) => handlers.click({ target });
const tab = (name) => click({ closest: (s) => (s === ".tabs button" ? { dataset: { tab: name } } : null) });
const act = (name, data = {}) => click({ closest: (s) => (s === "[data-act]" ? { dataset: { act: name, ...data }, closest: () => ({ querySelectorAll: () => [] }) } : null) });

assert.match(el("#day").textContent, /In \d+ days|Day \d+/);
assert.match(el("#meters").innerHTML, /\/ 8\.5 L/);
assert.match(main.innerHTML, /img\/aer\.jpg/, "kit shows shipped product photos");
assert.match(main.innerHTML, /to get/);

for (const t of ["trips", "timeline", "log", "progress", "kit"]) {
  tab(t);
  assert.ok(main.innerHTML.length > 100, `${t} renders`);
}
for (const f of ["worn", "packed", "strapped", "base", "toget", "all"]) act("filter", { id: f });

// item dialog and a move
act("open", { id: idOf("MacBook Pro") });
assert.match(dlg.innerHTML, /MacBook Pro/);
assert.ok(dlg.open);
fields["#f-why"] = "testing";
act("move", { zone: "base" });
assert.equal(dlg.open, false, "dialog closes after a move");
assert.match(el("#toast").innerHTML, /Moved/);
act("open", { id: idOf("Altra shoes, grey (good-looking)") });
act("move", { zone: "packed" });
assert.match(el("#toast").innerHTML, /cannot go there/, "shoes are refused");
dlg.close();

// undo from the toast
act("open", { id: idOf("Mammut gloves") });
act("move", { zone: "base" });
act("undo");
assert.match(el("#toast").innerHTML, /Move undone/);
tab("kit");
assert.match(main.innerHTML, /data-drop="packed"/, "places are drop targets");
assert.match(main.innerHTML, /Still to get/);
act("tip-close");
assert.doesNotMatch(main.innerHTML, /Hold and drag/, "the tip stays hidden once closed");

// consumables overview and restock
act("filter", { id: "used" });
assert.match(main.innerHTML, /Tempo tissues/);
assert.match(main.innerHTML, /not restocked yet/);
act("restock", { id: idOf("Tempo tissues") });
assert.match(el("#toast").innerHTML, /Restocked/);
assert.match(main.innerHTML, /1× this year|restocked \d+ \w+ \d{4}/);
act("filter", { id: "all" });

// replace → timeline
act("open", { id: idOf("Levi's 501 jeans, light blue") });
fields["#f-new"] = "Uniqlo Smart trousers";
fields["#f-new-why"] = "Jeans were too tight";
act("replace");
tab("timeline");
assert.match(main.innerHTML, /Uniqlo Smart trousers/);
assert.match(main.innerHTML, /Jeans were too tight/);
act("year", { id: "2027" });
assert.match(main.innerHTML, /1 Jan 2027/);
act("year", { id: "0" });

// trips
tab("trips");
act("new-trip");
assert.match(dlg.innerHTML, /Log a trip/);
assert.match(dlg.innerHTML, /type="checkbox"/);
dlg.close();

// add item, pack test, wish list, log
act("new-item");
Object.assign(fields, { "#n-name": "Bowl", "#n-slot": "Cookware", "#n-zone": "base", "#n-litres": "1", "#n-icon": "🥣", "#n-why": "Rental has none" });
act("add-item");
tab("progress");
Object.assign(fields, { "#p-closed": "1", "#p-kg": "5.4", "#p-note": "" , "#w-name": "Second trousers", "#w-why": "" });
act("pack-test");
act("wish-add");
assert.match(main.innerHTML, /days left/);
assert.match(main.innerHTML, /Closed/);
assert.match(main.innerHTML, /class="hero"/);
assert.match(main.innerHTML, /Next up/);
act("goto-toget");
assert.match(main.innerHTML, /Still to get/);
tab("progress");
act("export");
assert.ok(JSON.parse(store["onebag.v1"]).lastBackup, "exporting records the backup date");
assert.match(main.innerHTML, /Last backup:/);
act("theme", { id: "dark" });
assert.equal(ctx.document.documentElement.dataset.theme, "dark");
assert.equal(store["onebag.theme"], "dark");
assert.match(main.innerHTML, /data-id="dark" aria-pressed="true"/);
act("theme", { id: "auto" });
act("theme-cycle");
assert.equal(store["onebag.theme"], "light");
assert.match(el("#toast").innerHTML, /Appearance: Light/);
act("theme-cycle");
act("theme-cycle");
assert.equal(store["onebag.theme"], undefined, "three taps come back to automatic");
assert.equal(ctx.document.documentElement.dataset.theme, undefined);
// prices: buy the razor for 39.90 and see it in Spending and the log
tab("kit");
act("open", { id: idOf("Wilkinson Intuition razor with trimmer") });
assert.match(dlg.innerHTML, /Price paid in €/);
fields["#f-got-price"] = "39.90";
act("got");
tab("progress");
assert.match(main.innerHTML, /Bought since the start<\/small><strong>€39\.90/);
assert.match(main.innerHTML, /have no price yet/);
tab("log");
assert.match(main.innerHTML, /Bowl/);
assert.match(main.innerHTML, /<b>€39\.90<\/b>/, "the log shows what was paid");
assert.match(main.innerHTML, /Pack test passed/);
// correct a log entry
const first = JSON.parse(store["onebag.v1"]).log[0];
act("open-entry", { id: String(first.n) });
assert.match(dlg.innerHTML, /Correct the record/);
Object.assign(fields, { "#e-date": "2026-12-01", "#e-why": "corrected" });
act("save-entry");
assert.equal(JSON.parse(store["onebag.v1"]).log.find((e) => e.n === first.n).why, "corrected");
assert.match(main.innerHTML, /1 Dec 2026/);
tab("progress");
assert.match(main.innerHTML, /Export for the blog/);
assert.ok(JSON.parse(store["onebag.v1"]).log.length >= 4, "state is saved");
console.log("ui ok");
