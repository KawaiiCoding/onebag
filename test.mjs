// Smoke test for the state logic: node test.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const ctx = vm.createContext({});
for (const f of ["data.js", "logic.js"]) vm.runInContext(readFileSync(new URL(f, import.meta.url), "utf8"), ctx);
const { OB, OB_SEED } = ctx;
const s = OB.seedState(OB_SEED, "2026-12-06");
const id = (name) => s.items.find((i) => i.name === name).id;

let st = OB.stats(s, "2026-12-06");
assert.ok(st.litres > 0 && st.litres <= OB.BAG_L, `seed kit fits: ${st.litres}`);
assert.equal(st.daysUntilStart, 26);
assert.equal(st.day, 0);
assert.equal(OB.stats(s, "2027-01-01").day, 1);
assert.equal(OB.stats(s, "2027-12-31").day, 365);
assert.equal(OB.stats(s, "2027-12-31").year, 1);

// moves
assert.equal(OB.move(s, id("Altra shoes, grey (good-looking)"), "packed", "", "2027-01-02").ok, false, "shoes never go in the bag");
assert.equal(OB.move(s, id("Mug"), "packed", "", "2027-01-02").ok, false, "cup stays at base");
assert.equal(OB.move(s, id("Montbell down jacket"), "strapped", "cold snap", "2027-01-02").ok, true);
assert.equal(OB.move(s, id("Mac in a Sac rain jacket"), "strapped", "", "2027-01-02").ok, true);
assert.equal(OB.move(s, id("Buff merino 2 (spare)"), "strapped", "", "2027-01-02").ok, false, "only two outside slots");
assert.equal(OB.move(s, id("MacBook Pro"), "packed", "", "2027-01-02").ok, false, "already there");
const over = OB.move(s, id("Flannel shirt, red check"), "worn", "cold day", "2027-01-03");
assert.equal(over.ok, true);
assert.equal(over.warn, "");

// undo takes back only the latest move
const beforeUndo = s.log.length;
assert.equal(OB.move(s, id("Buff merino 1"), "worn", "", "2027-01-03").ok, true);
assert.equal(OB.undoMove(s).ok, true);
assert.equal(OB.find(s, id("Buff merino 1")).zone, "packed");
assert.equal(s.log.length, beforeUndo);
assert.equal(OB.undoMove(s).ok, true, "the shirt move is now the latest and can be undone too");
assert.equal(OB.move(s, id("Flannel shirt, red check"), "worn", "cold day", "2027-01-03").ok, true);

// replace needs a reason and shows on the timeline
assert.equal(OB.replace(s, id("Levi's 501 jeans, light blue"), "Lululemon ABC", "", "2027-03-04").ok, false);
assert.equal(OB.replace(s, id("Levi's 501 jeans, light blue"), "Lululemon ABC", "Old pair tore", "2027-03-04").ok, true);
const tl = OB.timeline(s, { today: "2027-03-04", year: 2027 });
const row = tl.rows.find((r) => r.slot === "Trousers");
assert.equal(tl.columns.length, 12);
assert.deepEqual([...row.start], ["Levi's 501 jeans, light blue"]);
assert.equal(row.cells[2][0].text, "Lululemon ABC");
assert.equal(row.cells[2][0].why, "Old pair tore");

// add / let go
const added = OB.add(s, { name: "Bowl", slot: "Cookware", zone: "base", litres: 1 }, "Rental has none", "2027-02-01");
assert.equal(added.ok, true);
assert.equal(OB.letGo(s, added.id, "", "2027-02-02").ok, false);
assert.equal(OB.letGo(s, added.id, "Never used", "2027-05-02").ok, true);
assert.equal(OB.move(s, added.id, "base", "", "2027-05-03").ok, false, "gone items cannot move");

// pack test, wish list, badges
OB.packTest(s, { closed: true, kg: "5.2", note: "" }, "2027-01-01");
OB.addWish(s, "Second trousers", "For washing days", "2027-01-10");
const w = s.wishlist[0].id;
assert.equal(OB.resolveWish(s, w, "bought", "2027-01-20").ok, false, "must wait 30 days");
assert.equal(OB.wishDaysLeft(s.wishlist[0], "2027-01-20"), 20);
assert.equal(OB.resolveWish(s, w, "bought", "2027-02-09").ok, true);
const earned = OB.badges(s, "2027-02-09").filter((b) => b.earned).map((b) => b.id);
for (const b of ["test1", "lighter", "patient", "day1"]) assert.ok(earned.includes(b), `badge ${b}`);
// trips
const carried = s.items.filter((i) => ["worn", "packed", "strapped"].includes(i.zone)).map((i) => i.id);
assert.equal(OB.saveTrip(s, { name: "", start: "2027-03-01", itemIds: carried }, "2027-03-09").ok, false);
assert.equal(OB.saveTrip(s, { name: "Trip A", start: "2027-03-05", end: "2027-03-01", itemIds: carried }, "2027-03-09").ok, false);
assert.equal(OB.saveTrip(s, { name: "Trip A", start: "2027-03-01", end: "2027-03-05", itemIds: [] }, "2027-03-09").ok, false);
const trip = OB.saveTrip(s, { name: "Trip A", start: "2027-03-01", end: "2027-03-05", itemIds: carried, note: "Note" }, "2027-03-09");
assert.equal(trip.ok, true);
assert.equal(OB.tripNights(s.trips[0]), 4);
assert.equal(OB.tripsWith(s, id("MacBook Pro")), 1);
assert.equal(OB.tripsWith(s, id("Mug")), 0);
const pockets = [id("iPhone 13 mini, black"), id("German passport"), id("Slim wallet with cards, ID and first aid")];
assert.equal(OB.saveTrip(s, { name: "Day trip B", start: "2027-04-02", itemIds: pockets }, "2027-04-02").ok, true);
assert.equal(OB.saveTrip(s, { id: trip.id, name: "Trip A, extended", start: "2027-03-01", end: "2027-03-06", itemIds: carried }, "2027-03-10").ok, true);
assert.equal(s.trips.length, 2);
assert.equal(OB.sortedTrips(s)[0].name, "Day trip B");
assert.equal(OB.stats(s, "2027-04-03").nights, 5);
const tripBadges = OB.badges(s, "2027-04-03").filter((b) => b.earned).map((b) => b.id);
assert.ok(tripBadges.includes("trip1") && tripBadges.includes("pockets"));
assert.equal(OB.deleteTrip(s, s.trips[1].id).ok, true);
assert.equal(s.trips.length, 1);

// prices
assert.equal(OB.parsePrice(""), null);
assert.equal(OB.parsePrice("39,90"), 39.9);
assert.equal(OB.parsePrice("-3"), null);
assert.equal(OB.parsePrice("0"), 0, "free is a real price");
assert.equal(OB.gotIt(s, id("Wilkinson Intuition razor with trimmer"), "2027-01-05", "39.90").ok, true);
assert.equal(OB.find(s, id("Wilkinson Intuition razor with trimmer")).price, 39.9);
const pan = OB.add(s, { name: "Bowl 2", slot: "Cookware", zone: "base", price: "4" }, "Needed one", "2027-06-01");
assert.equal(OB.replace(s, pan.id, "Steel bowl", "Broke", "2028-02-01", "12.5").ok, true);
assert.equal(OB.find(s, pan.id).price, 12.5);
OB.addWish(s, "Second shirt", "", "2027-07-01");
assert.equal(OB.resolveWish(s, s.wishlist[1].id, "bought", "2027-08-15", "30").ok, true);
OB.edit(s, id("MacBook Pro"), { price: "2000" });
const money = OB.spending(s);
assert.equal(money.total, 86.4, "39.90 + 4 + 12.50 + 30");
assert.deepEqual({ ...money.byYear }, { 2027: 73.9, 2028: 12.5 });
assert.equal(money.kitValue, 2052.4, "razor + bowl + MacBook");
OB.edit(s, id("MacBook Pro"), { price: "" });
assert.equal(OB.find(s, id("MacBook Pro")).price, undefined, "clearing a price removes it");
assert.ok(OB.spending(s).unpriced > 0);

// weight
OB.edit(s, id("MacBook Pro"), { grams: "1550" });
OB.edit(s, id("Mammut gloves"), { grams: "60.4" });
assert.equal(OB.stats(s, "2027-08-20").packedGrams, 1610);
assert.equal(OB.stats(s, "2027-08-20").packedWeighed, 2);

// correcting the record
const entry = s.log.find((e) => e.t === "got");
assert.equal(OB.editEntry(s, entry.n, { date: "nope" }).ok, false);
assert.equal(OB.editEntry(s, entry.n, { date: "2027-01-04", why: "Uniqlo, Berlin", price: "35" }).ok, true);
assert.deepEqual([entry.date, entry.why, entry.price], ["2027-01-04", "Uniqlo, Berlin", 35]);
assert.equal(OB.spending(s).total, 81.5, "the corrected price flows into spending");
const doomed = s.log.find((e) => e.t === "move").n;
const logSize = s.log.length;
assert.equal(OB.deleteEntry(s, doomed).ok, true);
assert.equal(OB.deleteEntry(s, doomed).ok, false);
assert.equal(s.log.length, logSize - 1);
OB.move(s, id("Buff merino 1"), "worn", "", "2027-08-21");
assert.equal(new Set(s.log.map((e) => e.n)).size, s.log.length, "entry numbers stay unique after a deletion");
OB.move(s, id("Buff merino 1"), "packed", "", "2027-08-21");

// let go by mistake, then bring back
assert.equal(OB.letGo(s, id("Mammut gloves"), "Lost them", "2027-09-01").ok, true);
assert.equal(OB.restore(s, id("Mammut gloves"), "2027-09-03").ok, true);
assert.equal(OB.find(s, id("Mammut gloves")).zone, "packed", "it returns to where it was");
assert.equal(OB.restore(s, id("Mammut gloves"), "2027-09-03").ok, false);
assert.ok(OB.namesAt(s, "2028-01-01").get("Gloves").includes("Mammut gloves"), "a restored item carries into later years");

// export
const md = OB.exportMarkdown(s, "2027-09-05");
for (const part of ["# One Bag 2027", "## In numbers", "### In the bag", "## Timeline", "## Trips", "## Log", "| MacBook Pro | Laptop | 1.3 | 1550 g |", "Trip A, extended", "Lululemon ABC (Old pair tore)"]) assert.ok(md.includes(part), `export has: ${part}`);
assert.ok(!/\| \|\s*$/m.test(md.split("\n")[0]));
assert.ok(OB.exportMarkdown(OB.seedState(OB_SEED, "2026-12-06"), "2026-12-06").includes("_Nothing yet._"), "an empty record still exports");

// the starting list changes after a kit has been saved
{
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const kit = OB.seedState(OB_SEED, "2026-12-06");
  assert.equal(OB.syncSeed(kit, OB_SEED, "2026-12-07").changed, false, "nothing to do when the list is unchanged");
  const jeans = kit.items.find((i) => i.slot === "Trousers").id;
  const shirt = kit.items.find((i) => i.name === "Flannel shirt, red check").id;
  const gloves = kit.items.find((i) => i.slot === "Gloves").id;
  OB.move(kit, shirt, "worn", "cold", "2026-12-08"); // the owner touched the shirt
  OB.replace(kit, jeans, "Dark chinos", "Jeans too slow to dry", "2026-12-09"); // and swapped the jeans
  const next = clone(OB_SEED).filter((i) => i.id !== gloves); // the list drops the gloves,
  next.find((i) => i.id === shirt).img = "img/flannel.jpg"; // gives the shirt a picture,
  next.find((i) => i.id === shirt).zone = "base"; // (a place change the owner's move must override)
  next.find((i) => i.id === jeans).img = "img/jeans.jpg"; // gives the old jeans a picture,
  next.find((i) => i.slot === "Beanie").name = "Renamed beanie"; // renames an untouched item,
  next.push({ id: "tin-9", slot: "First aid", name: "Extra tin", icon: "🩹", zone: "packed", litres: 0.1, owned: true, zones: ["packed", "base"] }); // and adds one
  const logBefore = kit.log.length;
  const res = OB.syncSeed(kit, next, "2026-12-10");
  assert.deepEqual([res.changed, res.added, res.removed], [true, 1, 1]);
  assert.equal(kit.log.length, logBefore, "the log is untouched");
  assert.equal(OB.find(kit, gloves), undefined, "an untouched item the list dropped is gone");
  assert.equal(OB.find(kit, "tin-9").zone, "packed");
  assert.equal(kit.items.find((i) => i.slot === "Beanie").name, "Renamed beanie");
  assert.deepEqual([OB.find(kit, shirt).zone, OB.find(kit, shirt).img], ["worn", "img/flannel.jpg"], "a moved item keeps its place and gains the picture");
  assert.deepEqual([OB.find(kit, jeans).name, OB.find(kit, jeans).img], ["Dark chinos", undefined], "a swapped item keeps its new name and does not get the old item's picture");
  assert.equal(OB.syncSeed(kit, next, "2026-12-11").changed, false);

  const old = OB.seedState(OB_SEED, "2026-12-01");
  delete old.seedHash;
  old.items = [{ id: "i1", name: "Merino sweater", slot: "Sweater", zone: "worn", zones: ["worn"], owned: false, first: "Merino sweater" }];
  old.log.push({ n: 1, t: "test", name: "Pack test passed", date: "2026-12-02" });
  const up = OB.syncSeed(old, OB_SEED, "2026-12-06");
  assert.equal(up.legacy, true);
  assert.equal(old.items.length, OB_SEED.length, "a kit from before permanent ids starts again from the list");
  assert.ok(!old.items.some((i) => i.name === "Merino sweater"));
  assert.equal(old.log.length, 1, "its record is kept");
}

// consumables
{
  const kit = OB.seedState(OB_SEED, "2026-12-06");
  const paste = kit.items.find((i) => i.name === "Natch toothpaste tabs").id;
  const st = OB.stats(kit, "2027-01-10");
  assert.equal(st.total + st.consumables, kit.items.length, "consumables are counted apart from possessions");
  assert.ok(st.consumables >= 9);
  assert.equal(OB.restock(kit, kit.items.find((i) => i.slot === "Laptop").id, "2027-01-10").ok, false, "only consumables restock");
  assert.equal(OB.restock(kit, paste, "2027-01-10", "8.90").ok, true);
  assert.equal(OB.restock(kit, paste, "2027-04-02", "8.90").ok, true);
  assert.equal(OB.restock(kit, paste, "2028-01-05").ok, true);
  const row = OB.consumables(kit, "2027-06-01").find((c) => c.item.id === paste);
  assert.deepEqual([row.last, row.thisYear, row.times, row.cost], ["2028-01-05", 2, 3, 17.8]);
  assert.equal(OB.spending(kit).consumables, 17.8);
  assert.ok(!OB.timeline(kit, { today: "2028-02-01" }).rows.some((r) => r.cells.flat().length), "restocking does not clutter the timeline");
  const tissues = OB.add(kit, { name: "Lip balm", slot: "Consumables", zone: "packed", consumable: true }, "Winter", "2027-01-11");
  assert.equal(OB.find(kit, tissues.id).consumable, true);
  OB.edit(kit, tissues.id, { consumable: false });
  assert.equal(OB.find(kit, tissues.id).consumable, undefined);
  assert.ok(OB.exportMarkdown(kit, "2028-02-01").includes("| Natch toothpaste tabs | In the bag | 3× | 2028-01-05 | €17.80 |"));
}

// the Progress screen's helpers
{
  const kit = OB.seedState(OB_SEED, "2026-12-06");
  const kinds = (day) => Array.from(OB.nextUp(kit, day), (x) => x.kind);
  assert.deepEqual(kinds("2026-12-06"), ["start", "toget"], "before the start: prepare, and buy what is missing");
  assert.deepEqual(kinds("2027-02-03"), ["test", "toget"], "during the year: this month's test is due");
  OB.packTest(kit, { closed: false, kg: "", note: "" }, "2027-02-03");
  assert.ok(kinds("2027-02-04").includes("test"), "a failed test does not settle the month");
  OB.packTest(kit, { closed: true, kg: "5", note: "" }, "2027-02-05");
  assert.deepEqual(kinds("2027-02-06"), ["toget", "backup"], "test done; a record now exists and has never been backed up");
  kit.lastBackup = "2027-02-06";
  assert.deepEqual(kinds("2027-02-20"), ["toget"]);
  assert.ok(kinds("2027-03-10").includes("backup") && kinds("2027-03-10").includes("test"), "a new month, and 30 days since the backup");
  assert.deepEqual([...OB.testsByMonth(kit, 2027)].slice(0, 3), ["", "passed", ""]);
  assert.deepEqual([...OB.testsByMonth(kit, 2028)].filter(Boolean), []);
  OB.addWish(kit, "Tripod", "", "2027-01-01");
  assert.ok(kinds("2027-02-20").includes("wish"));
  for (const i of kit.items) if (i.zone === "base" && i.zones.includes("packed")) i.zone = "packed";
  assert.equal(kinds("2027-02-20")[0], "over", "an over-full bag comes first");
}

// several years
assert.equal(OB.stats(s, "2028-02-05").day, 401);
assert.equal(OB.stats(s, "2028-02-05").year, 2);
assert.equal(OB.replace(s, id("Lululemon ABC"), "Outlier trousers", "Second pair wore out", "2028-06-10").ok, true);
const byYear = OB.timeline(s, { today: "2029-01-15" });
assert.deepEqual([...byYear.columns], ["2026", "2027", "2028", "2029"]);
const yr = byYear.rows.find((r) => r.slot === "Trousers");
assert.equal(yr.cells[1][0].text, "Lululemon ABC");
assert.equal(yr.cells[2][0].text, "Outlier trousers");
const y28 = OB.timeline(s, { today: "2029-01-15", year: 2028 }).rows.find((r) => r.slot === "Trousers");
assert.deepEqual([...y28.start], ["Lululemon ABC"], "a later year starts from what was held on 1 January");
assert.equal(y28.cells[5][0].text, "Outlier trousers");
const y29 = OB.timeline(s, { today: "2029-01-15", year: 2029 }).rows;
assert.deepEqual([...y29.find((r) => r.slot === "Trousers").start], ["Outlier trousers"]);
assert.ok(!y29.some((r) => r.start.includes("Bowl")), "items let go do not carry into later years");
assert.ok(OB.badges(s, "2029-01-15").find((b) => b.id === "day730").earned);

assert.equal(JSON.parse(JSON.stringify(s)).items.length, s.items.length, "state survives JSON");
console.log("ok —", s.log.length, "log entries, bag", OB.packedLitres(s), "L");
