// Pure state logic: no DOM, no storage. Loaded as a classic script so the app opens straight from a file.
(function (g) {
  const BAG_L = 8.5;
  const STRAP_MAX = 2;
  const START = "2027-01-01";
  const WAIT_DAYS = 30;
  const ZONES = { worn: "Worn", packed: "In the bag", strapped: "Strapped outside", base: "Base cupboard" };

  const dayMs = 86400000;
  const toDay = (iso) => Math.floor(Date.parse(iso + "T00:00:00Z") / dayMs);
  const daysBetween = (a, b) => toDay(b) - toDay(a);

  // A fingerprint of the starting list, so a saved kit can tell when the list has changed since it was last synced.
  function seedHash(seed) {
    const text = JSON.stringify(seed);
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  const fromSeed = (s, today) => ({ ...s, zones: [...s.zones], seed: true, first: s.name, since: today });

  function seedState(seed, today) {
    return {
      v: 1,
      created: today,
      start: START,
      seedHash: seedHash(seed),
      items: seed.map((s) => fromSeed(s, today)),
      log: [],
      tests: [],
      wishlist: [],
      trips: [],
      seq: seed.length,
    };
  }

  // Brings changes in the starting list into a saved kit without losing anything the owner did.
  // An item the owner has moved, swapped, priced or edited keeps its own name and place; it only gains a picture.
  // An untouched item simply follows the list, including being removed when the list drops it.
  function syncSeed(state, seed, today) {
    const hash = seedHash(seed);
    if (state.seedHash === hash) return { changed: false };
    if (!state.seedHash) {
      // A kit saved before items had permanent ids cannot be matched one to one. The record (log, trips, tests,
      // wish list) is kept as history; the items start again from the current list.
      state.items = seed.map((s) => fromSeed(s, today));
      state.seedHash = hash;
      return { changed: true, legacy: true };
    }
    const touched = new Set(state.log.map((e) => e.id).filter(Boolean));
    const mine = (item) => touched.has(item.id) || item.edited;
    const byId = new Map(seed.map((s) => [s.id, s]));
    let added = 0, updated = 0, removed = 0;
    state.items = state.items.filter((item) => {
      if (!item.seed || byId.has(item.id) || mine(item) || item.zone === "gone") return true;
      removed++;
      return false;
    });
    const have = new Map(state.items.map((i) => [i.id, i]));
    for (const s of seed) {
      const item = have.get(s.id);
      if (!item) {
        state.items.push(fromSeed(s, today));
        added++;
      } else if (!mine(item)) {
        const before = JSON.stringify(item);
        Object.assign(item, fromSeed(s, item.since), { since: item.since });
        for (const k of ["img", "ownPhoto"]) if (!(k in s)) delete item[k];
        if (JSON.stringify(item) !== before) updated++;
      } else if (item.name === s.name && s.img && item.img !== s.img) {
        item.img = s.img;
        if (s.ownPhoto) item.ownPhoto = true;
        else delete item.ownPhoto;
        updated++;
      }
    }
    state.seedHash = hash;
    return { changed: true, added, updated, removed };
  }

  const find = (state, id) => state.items.find((i) => i.id === id);
  const live = (state) => state.items.filter((i) => i.zone !== "gone");
  const inZone = (state, zone) => live(state).filter((i) => i.zone === zone);
  const round1 = (x) => Math.round(x * 10) / 10;
  const packedLitres = (state) => round1(inZone(state, "packed").reduce((s, i) => s + (Number(i.litres) || 0), 0));

  // A price is optional everywhere. Empty or invalid input means "not recorded", which is different from free (0).
  function parsePrice(v) {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(String(v).replace(",", "."));
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
  }
  function parseGrams(v) {
    const n = parsePrice(v);
    return n === null ? null : Math.round(n);
  }
  const withPrice = (entry, price) => (price === null ? entry : { ...entry, price });

  function push(state, entry) {
    const n = state.log.reduce((max, e) => Math.max(max, e.n || 0), 0) + 1;
    state.log.push({ n, ...entry });
  }

  function move(state, id, zone, why, date) {
    const item = find(state, id);
    if (!item || item.zone === "gone") return { ok: false, error: "That item is no longer in the kit." };
    if (!ZONES[zone]) return { ok: false, error: "Unknown place." };
    if (item.zone === zone) return { ok: false, error: "It is already there." };
    if (!item.zones.includes(zone)) return { ok: false, error: `${item.name} cannot go there.` };
    if (zone === "strapped" && inZone(state, "strapped").length >= STRAP_MAX)
      return { ok: false, error: "Both outside slots are taken. Move one item off first." };
    const from = item.zone;
    item.zone = zone;
    const reason = (why || "").trim();
    push(state, { t: "move", id, slot: item.slot, name: item.name, from, to: zone, why: reason, date });
    const litres = packedLitres(state);
    return { ok: true, warn: litres > BAG_L ? `The bag is over its limit: ${litres} of ${BAG_L} litres.` : "" };
  }

  // Takes back the most recent move, for the Undo button after a drag. Only a move that is still the last log entry can be undone.
  function undoMove(state) {
    const last = state.log[state.log.length - 1];
    if (!last || last.t !== "move") return { ok: false, error: "Nothing to undo." };
    const item = find(state, last.id);
    if (!item || item.zone !== last.to) return { ok: false, error: "Nothing to undo." };
    item.zone = last.from;
    state.log.pop();
    return { ok: true };
  }

  function replace(state, id, newName, why, date, price) {
    const item = find(state, id);
    const name = (newName || "").trim();
    const reason = (why || "").trim();
    if (!item || item.zone === "gone") return { ok: false, error: "That item is no longer in the kit." };
    if (!name) return { ok: false, error: "Give the new item a name." };
    if (!reason) return { ok: false, error: "Say why you are replacing it. The timeline is built from these reasons." };
    const paid = parsePrice(price);
    push(state, withPrice({ t: "replace", id, slot: item.slot, name, from: item.name, to: name, why: reason, date }, paid));
    if (paid === null) delete item.price;
    else item.price = paid;
    item.name = name;
    item.since = date;
    item.owned = true;
    delete item.img;
    delete item.ownPhoto;
    delete item.grams;
    return { ok: true, clearPhoto: true };
  }

  function letGo(state, id, why, date) {
    const item = find(state, id);
    const reason = (why || "").trim();
    if (!item || item.zone === "gone") return { ok: false, error: "That item is no longer in the kit." };
    if (!reason) return { ok: false, error: "Say why it is leaving." };
    push(state, { t: "remove", id, slot: item.slot, name: item.name, from: item.zone, why: reason, date });
    item.zone = "gone";
    return { ok: true };
  }

  function add(state, fields, why, date) {
    const name = (fields.name || "").trim();
    const slot = (fields.slot || "").trim() || "Other";
    const reason = (why || "").trim();
    const zone = fields.zone || "packed";
    if (!name) return { ok: false, error: "Give the item a name." };
    if (!reason) return { ok: false, error: "Say why it is joining the kit." };
    if (!ZONES[zone]) return { ok: false, error: "Unknown place." };
    if (zone === "strapped" && inZone(state, "strapped").length >= STRAP_MAX)
      return { ok: false, error: "Both outside slots are taken." };
    const litres = Math.max(0, Number(fields.litres) || 0);
    const id = "i" + ++state.seq;
    const paid = parsePrice(fields.price);
    const grams = parseGrams(fields.grams);
    const fresh = withPrice({ id, slot, name, icon: fields.icon || "📦", zone, litres, owned: true, zones: Object.keys(ZONES), first: "", since: date }, paid);
    if (grams !== null) fresh.grams = grams;
    if (fields.consumable) fresh.consumable = true;
    state.items.push(fresh);
    push(state, withPrice({ t: "add", id, slot, name, to: zone, why: reason, date }, paid));
    const litresNow = packedLitres(state);
    return { ok: true, id, warn: litresNow > BAG_L ? `The bag is over its limit: ${litresNow} of ${BAG_L} litres.` : "" };
  }

  function gotIt(state, id, date, price) {
    const item = find(state, id);
    if (!item || item.owned) return { ok: false, error: "Nothing to tick." };
    item.owned = true;
    const paid = parsePrice(price);
    if (paid !== null) item.price = paid;
    push(state, withPrice({ t: "got", id, slot: item.slot, name: item.name, date }, paid));
    return { ok: true };
  }

  function edit(state, id, fields) {
    const item = find(state, id);
    if (!item) return { ok: false, error: "Item not found." };
    item.edited = true;
    if (fields.litres !== undefined) item.litres = Math.max(0, Number(fields.litres) || 0);
    if (fields.icon) item.icon = fields.icon;
    if (fields.consumable !== undefined) {
      if (fields.consumable) item.consumable = true;
      else delete item.consumable;
    }
    if (fields.grams !== undefined) {
      const grams = parseGrams(fields.grams);
      if (grams === null) delete item.grams;
      else item.grams = grams;
    }
    if (fields.price !== undefined) {
      const paid = parsePrice(fields.price);
      if (paid === null) delete item.price;
      else item.price = paid;
    }
    return { ok: true };
  }

  function packTest(state, fields, date) {
    const closed = !!fields.closed;
    const kg = fields.kg === "" || fields.kg == null ? null : Math.max(0, Number(fields.kg) || 0);
    const note = (fields.note || "").trim();
    state.tests.push({ date, closed, kg, note, litres: packedLitres(state) });
    push(state, { t: "test", name: closed ? "Pack test passed" : "Pack test failed", why: note, kg, date });
    return { ok: true };
  }

  function addWish(state, name, why, date) {
    const n = (name || "").trim();
    if (!n) return { ok: false, error: "What do you want to buy?" };
    state.wishlist.push({ id: "w" + ++state.seq, name: n, why: (why || "").trim(), added: date, status: "waiting" });
    return { ok: true };
  }

  function wishDaysLeft(wish, today) {
    return Math.max(0, WAIT_DAYS - daysBetween(wish.added, today));
  }

  function resolveWish(state, id, outcome, today, price) {
    const wish = state.wishlist.find((w) => w.id === id);
    if (!wish || wish.status !== "waiting") return { ok: false, error: "That wish is already settled." };
    if (outcome === "bought" && wishDaysLeft(wish, today) > 0)
      return { ok: false, error: `Wait ${wishDaysLeft(wish, today)} more days before buying.` };
    wish.status = outcome === "bought" ? "bought" : "dropped";
    wish.settled = today;
    const paid = outcome === "bought" ? parsePrice(price) : null;
    if (paid !== null) wish.price = paid;
    push(state, withPrice({ t: "wish", name: wish.name, to: wish.status, why: wish.why, date: today }, paid));
    return { ok: true };
  }

  // Money: what was paid for things bought during the challenge (from the log), and what the current kit cost in total.
  function spending(state) {
    const entries = state.log.filter((e) => typeof e.price === "number").map((e) => ({ date: e.date, name: e.to && e.t === "replace" ? e.to : e.name, price: e.price, t: e.t }));
    const byYear = {};
    for (const e of entries) byYear[e.date.slice(0, 4)] = Math.round(((byYear[e.date.slice(0, 4)] || 0) + e.price) * 100) / 100;
    const items = live(state).filter((i) => i.owned);
    const priced = items.filter((i) => typeof i.price === "number");
    const sum = (list) => Math.round(list.reduce((n, x) => n + x.price, 0) * 100) / 100;
    return { entries, byYear, total: sum(entries), consumables: sum(entries.filter((e) => e.t === "restock")), kitValue: sum(priced), priced: priced.length, unpriced: items.filter((i) => !i.consumable).length - priced.filter((i) => !i.consumable).length };
  }

  // ── Consumables: used up and bought again ──
  function restock(state, id, date, price) {
    const item = find(state, id);
    if (!item || item.zone === "gone") return { ok: false, error: "That item is no longer in the kit." };
    if (!item.consumable) return { ok: false, error: `${item.name} is not marked as a consumable.` };
    const paid = parsePrice(price);
    item.owned = true;
    push(state, withPrice({ t: "restock", id, slot: item.slot, name: item.name, date }, paid));
    return { ok: true };
  }
  // One line per consumable: where it is, when it was last restocked, how often this year and what it has cost in total.
  function consumables(state, today) {
    const year = today.slice(0, 4);
    return live(state).filter((i) => i.consumable).map((item) => {
      const buys = state.log.filter((e) => e.t === "restock" && e.id === item.id);
      const last = buys.reduce((d, e) => (e.date > d ? e.date : d), "");
      return {
        item,
        last,
        thisYear: buys.filter((e) => e.date.slice(0, 4) === year).length,
        times: buys.length,
        cost: Math.round(buys.reduce((n, e) => n + (e.price || 0), 0) * 100) / 100,
      };
    });
  }

  // ── Correcting the record ──
  const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
  function editEntry(state, n, fields) {
    const entry = state.log.find((e) => e.n === n);
    if (!entry) return { ok: false, error: "That entry no longer exists." };
    if (fields.date !== undefined) {
      if (!ISO_DAY.test(fields.date)) return { ok: false, error: "Pick a valid date." };
      entry.date = fields.date;
    }
    if (fields.why !== undefined) entry.why = String(fields.why).trim();
    if (fields.price !== undefined) {
      const paid = parsePrice(fields.price);
      if (paid === null) delete entry.price;
      else entry.price = paid;
    }
    return { ok: true };
  }
  // Removes the line from the record only. It does not move, restore or delete any item.
  function deleteEntry(state, n) {
    const before = state.log.length;
    state.log = state.log.filter((e) => e.n !== n);
    return state.log.length < before ? { ok: true } : { ok: false, error: "That entry no longer exists." };
  }
  // Brings back something that was let go by mistake, to where it was.
  function restore(state, id, date) {
    const item = find(state, id);
    if (!item || item.zone !== "gone") return { ok: false, error: "That item is still in the kit." };
    const left = [...state.log].reverse().find((e) => e.t === "remove" && e.id === id);
    let zone = left && ZONES[left.from] ? left.from : "base";
    if (zone === "strapped" && inZone(state, "strapped").length >= STRAP_MAX) zone = "base";
    if (!item.zones.includes(zone)) zone = item.zones[0];
    item.zone = zone;
    push(state, { t: "restore", id, slot: item.slot, name: item.name, to: zone, date });
    return { ok: true };
  }

  // A trip records a snapshot of what came along, so later renames or removals do not rewrite history.
  function saveTrip(state, fields, today) {
    const name = (fields.name || "").trim();
    const start = fields.start || "";
    const end = fields.end || "";
    const iso = /^\d{4}-\d{2}-\d{2}$/;
    if (!name) return { ok: false, error: "Where did you go? Give the trip a name." };
    if (!iso.test(start)) return { ok: false, error: "Pick the day the trip starts." };
    if (end && (!iso.test(end) || end < start)) return { ok: false, error: "The end date is before the start date." };
    const ids = [...new Set(fields.itemIds || [])];
    const items = ids.map((id) => find(state, id)).filter((i) => i && i.zone !== "gone");
    if (!items.length) return { ok: false, error: "Pick at least one item that came along." };
    const snapshot = items.map((i) => ({ id: i.id, name: i.name, icon: i.icon, slot: i.slot, img: i.img || "", ownPhoto: !!i.ownPhoto }));
    const note = (fields.note || "").trim();
    state.trips = state.trips || [];
    const existing = fields.id ? state.trips.find((t) => t.id === fields.id) : null;
    if (existing) {
      Object.assign(existing, { name, start, end, note, items: snapshot });
      return { ok: true, id: existing.id };
    }
    const id = "t" + ++state.seq;
    state.trips.push({ id, name, start, end, note, items: snapshot });
    push(state, { t: "trip", name, why: note, count: snapshot.length, date: start, end, logged: today });
    return { ok: true, id };
  }

  function deleteTrip(state, id) {
    const before = (state.trips || []).length;
    state.trips = (state.trips || []).filter((t) => t.id !== id);
    return { ok: state.trips.length < before };
  }

  const tripNights = (trip) => (trip.end ? Math.max(0, daysBetween(trip.start, trip.end)) : 0);
  const tripsWith = (state, itemId) => (state.trips || []).filter((t) => t.items.some((i) => i.id === itemId)).length;
  const sortedTrips = (state) => [...(state.trips || [])].sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : 0));

  function stats(state, today) {
    const items = live(state);
    const owned = items.filter((i) => i.owned).length;
    const start = state.start || START;
    const before = daysBetween(today, start);
    const day = before > 0 ? 0 : daysBetween(start, today) + 1;
    return {
      litres: packedLitres(state),
      bag: BAG_L,
      packedGrams: inZone(state, "packed").reduce((n, i) => n + (i.grams || 0), 0),
      packedWeighed: inZone(state, "packed").filter((i) => typeof i.grams === "number").length,
      strapped: inZone(state, "strapped").length,
      strapMax: STRAP_MAX,
      counts: Object.fromEntries(Object.keys(ZONES).map((z) => [z, inZone(state, z).length])),
      total: items.filter((i) => !i.consumable).length,
      consumables: items.filter((i) => i.consumable).length,
      owned,
      toGet: items.length - owned,
      daysUntilStart: Math.max(0, before),
      day,
      year: day ? Number(today.slice(0, 4)) - Number(start.slice(0, 4)) + 1 : 0,
      trips: (state.trips || []).length,
      nights: (state.trips || []).reduce((n, t) => n + tripNights(t), 0),
    };
  }

  // The twelve months of a year as pack-test results: "passed", "failed" or "" for no test. The last test in a month counts.
  function testsByMonth(state, year) {
    const months = Array.from({ length: 12 }, () => "");
    for (const t of [...state.tests].sort((a, b) => (a.date < b.date ? -1 : 1))) {
      if (Number(t.date.slice(0, 4)) === year) months[Number(t.date.slice(5, 7)) - 1] = t.closed ? "passed" : "failed";
    }
    return months;
  }

  // What needs doing now, most pressing first. Each entry has a kind the screen turns into a button.
  function nextUp(state, today) {
    const s = stats(state, today);
    const out = [];
    if (s.litres > BAG_L) out.push({ kind: "over", text: `The bag is over its limit: ${s.litres} of ${BAG_L} litres. Something has to come out.` });
    if (s.day) {
      const month = today.slice(0, 7);
      const tested = state.tests.some((t) => t.date.slice(0, 7) === month && t.closed);
      if (!tested) out.push({ kind: "test", text: "This month's pack test is not done yet." });
    } else {
      out.push({ kind: "start", text: `The challenge starts in ${s.daysUntilStart} ${s.daysUntilStart === 1 ? "day" : "days"}. Do one full pack test before then.` });
    }
    if (s.toGet) out.push({ kind: "toget", text: `${s.toGet} ${s.toGet === 1 ? "thing is" : "things are"} still to get.` });
    const ready = state.wishlist.filter((w) => w.status === "waiting" && wishDaysLeft(w, today) === 0).length;
    if (ready) out.push({ kind: "wish", text: `${ready} wish list ${ready === 1 ? "item has" : "items have"} waited ${WAIT_DAYS} days. Buy or drop.` });
    const sinceBackup = state.lastBackup ? daysBetween(state.lastBackup, today) : null;
    if (state.log.length && (sinceBackup === null || sinceBackup >= 30)) {
      out.push({ kind: "backup", text: sinceBackup === null ? "No backup has been made yet. The record exists only on this device." : `The last backup was ${sinceBackup} days ago.` });
    }
    return out;
  }

  function badges(state, today) {
    const s = stats(state, today);
    const passed = state.tests.filter((t) => t.closed);
    const months = new Set(passed.map((t) => t.date.slice(0, 7)));
    const count = (t) => state.log.filter((e) => e.t === t).length;
    const reasons = state.log.filter((e) => (e.why || "").length > 0).length;
    const patient = state.wishlist.some((w) => w.status === "bought");
    const resisted = state.wishlist.filter((w) => w.status === "dropped").length;
    return [
      { id: "ready", icon: "check", name: "Kit complete", desc: "Everything on the list is owned.", earned: s.toGet === 0 },
      { id: "fits", icon: "backpack", name: "It fits", desc: `The bag holds ${BAG_L} litres or less.`, earned: s.litres <= BAG_L && s.counts.packed > 0 },
      { id: "test1", icon: "flask", name: "First pack test", desc: "Pass one full pack test.", earned: passed.length >= 1 },
      { id: "test3", icon: "calendar", name: "Three months", desc: "Pass a pack test in three different months.", earned: months.size >= 3 },
      { id: "test12", icon: "trophy", name: "Twelve months", desc: "Pass a pack test in twelve different months.", earned: months.size >= 12 },
      { id: "lighter", icon: "feather", name: "Lighter", desc: "Let one item go for good.", earned: count("remove") >= 1 },
      { id: "lighter5", icon: "feather", name: "Much lighter", desc: "Let five items go.", earned: count("remove") >= 5 },
      { id: "why10", icon: "pencil", name: "Reasons", desc: "Write a reason for ten changes.", earned: reasons >= 10 },
      { id: "patient", icon: "hourglass", name: "Patient", desc: `Wait the full ${WAIT_DAYS} days before buying something.`, earned: patient },
      { id: "resist", icon: "ban", name: "Did not need it", desc: "Drop three things from the wish list.", earned: resisted >= 3 },
      { id: "trip1", icon: "luggage", name: "First trip", desc: "Log one trip.", earned: (state.trips || []).length >= 1 },
      { id: "trip5", icon: "map", name: "Five trips", desc: "Log five trips.", earned: (state.trips || []).length >= 5 },
      { id: "pockets", icon: "wallet", name: "Pockets only", desc: "Take a trip without the backpack.", earned: (state.trips || []).some((t) => !t.items.some((i) => i.slot === "Backpack")) },
      { id: "day1", icon: "flag", name: "Day one", desc: "The challenge has started.", earned: s.day >= 1 },
      { id: "day100", icon: "star", name: "Day 100", desc: "One hundred days in.", earned: s.day >= 100 },
      { id: "day365", icon: "award", name: "One year", desc: "All 365 days.", earned: s.day >= 365 },
      { id: "day730", icon: "trophy", name: "Two years", desc: "Still living from one bag after 730 days.", earned: s.day >= 730 },
    ];
  }

  // What each slot held on a given day, rebuilt from the log.
  function namesAt(state, date) {
    const bySlot = new Map();
    for (const item of state.items) {
      const mine = state.log.filter((e) => e.id === item.id && e.date < date);
      const lastInOut = [...mine].reverse().find((e) => e.t === "remove" || e.t === "restore");
      if (lastInOut && lastInOut.t === "remove") continue;
      let name = item.first;
      if (!name) {
        const added = mine.find((e) => e.t === "add");
        if (!added) continue;
        name = added.name;
      }
      for (const e of mine) if (e.t === "replace") name = e.to;
      if (!bySlot.has(item.slot)) bySlot.set(item.slot, []);
      bySlot.get(item.slot).push(name);
    }
    return bySlot;
  }

  function timelineYears(state, today) {
    const years = [Number((state.start || START).slice(0, 4)), Number(state.created.slice(0, 4)), Number(today.slice(0, 4))];
    for (const e of state.log) years.push(Number(e.date.slice(0, 4)));
    const out = [];
    for (let y = Math.min(...years); y <= Math.max(...years); y++) out.push(y);
    return out;
  }

  // One row per slot, like Jeremy Maluf's sheet: a Start column, then a cell only where something changed.
  // opts.year set: twelve month columns for that year. Otherwise: one column per year.
  function timeline(state, opts) {
    const years = timelineYears(state, opts.today);
    const byMonth = !!opts.year;
    const columns = byMonth ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] : years.map(String);
    const startDate = byMonth && opts.year > years[0] ? `${opts.year}-01-01` : "0000-00-00";
    const rows = new Map();
    const row = (slot) => {
      if (!rows.has(slot)) rows.set(slot, { slot, start: [], cells: columns.map(() => []) });
      return rows.get(slot);
    };
    if (startDate === "0000-00-00") {
      for (const item of state.items) if (item.first) row(item.slot).start.push(item.first);
    } else {
      for (const [slot, names] of namesAt(state, startDate)) row(slot).start.push(...names);
    }
    for (const e of state.log) {
      if (!["replace", "add", "remove", "restore"].includes(e.t)) continue;
      const y = Number(e.date.slice(0, 4));
      const col = byMonth ? (y === opts.year ? Number(e.date.slice(5, 7)) - 1 : -1) : years.indexOf(y);
      if (col < 0) continue;
      const text = e.t === "replace" ? e.to : e.t === "remove" ? `− ${e.name}` : `+ ${e.name}`;
      row(e.slot || "Other").cells[col].push({ text, why: e.why, date: e.date, from: e.from || "" });
    }
    return { columns, years, rows: [...rows.values()] };
  }

  // ── Export for writing it up ──
  function describe(e) {
    const z = (id) => (ZONES[id] || id || "").toLowerCase();
    switch (e.t) {
      case "move": return `${e.name}: ${z(e.from)} → ${z(e.to)}`;
      case "replace": return `${e.from} replaced by ${e.to}`;
      case "remove": return `${e.name} left the kit`;
      case "add": return `${e.name} joined (${z(e.to)})`;
      case "restore": return `${e.name} came back (${z(e.to)})`;
      case "got": return `${e.name} is now owned`;
      case "restock": return `${e.name} restocked`;
      case "test": return `${e.name}${e.kg ? ` at ${e.kg} kg` : ""}`;
      case "wish": return `${e.name}: ${e.to === "bought" ? "bought after waiting" : "dropped from the wish list"}`;
      case "trip": return `Trip: ${e.name} with ${e.count} items`;
      default: return e.name || "";
    }
  }
  function exportMarkdown(state, today) {
    const cell = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ").trim();
    const table = (head, rows) => (rows.length ? [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join("\n") : "_Nothing yet._");
    const eur = (n) => (typeof n === "number" ? `€${Number.isInteger(n) ? n : n.toFixed(2)}` : "");
    const s = stats(state, today);
    const money = spending(state);
    const out = [`# One Bag ${(state.start || START).slice(0, 4)}`, "", `Exported on ${today}.`, ""];
    out.push("## In numbers", "");
    out.push(table(["Measure", "Value"], [
      ["Day of the challenge", s.day ? `${s.day}${s.year > 1 ? ` (year ${s.year})` : ""}` : `starts in ${s.daysUntilStart} days`],
      ["Items in the kit", s.total],
      ["Consumables, not counted as items", s.consumables],
      ["Worn / in the bag / outside / at base", `${s.counts.worn} / ${s.counts.packed} / ${s.counts.strapped} / ${s.counts.base}`],
      ["Bag, by estimate", `${s.litres} of ${s.bag} litres`],
      ["Bag weight, items weighed so far", s.packedWeighed ? `${(s.packedGrams / 1000).toFixed(2)} kg from ${s.packedWeighed} of ${s.counts.packed} items` : "not recorded"],
      ["Still to get", s.toGet],
      ["Trips / nights away", `${s.trips} / ${s.nights}`],
      ["Pack tests passed", `${state.tests.filter((t) => t.closed).length} of ${state.tests.length}`],
      ["Bought since the start", eur(money.total)],
      ["What the kit cost, items priced so far", `${eur(money.kitValue)} from ${money.priced} items`],
    ]), "");
    out.push("## The kit", "");
    for (const zone of Object.keys(ZONES)) {
      const list = inZone(state, zone);
      out.push(`### ${ZONES[zone]}`, "", table(["Item", "Kind", "Litres", "Weight", "Price", "Status"], list.map((i) => [i.name, i.slot, i.litres || "", typeof i.grams === "number" ? `${i.grams} g` : "", eur(i.price), i.owned ? "" : "to get"])), "");
    }
    const tl = timeline(state, { today });
    out.push("## Timeline", "", "One row per kind of item. A cell is filled only in the year something changed.", "");
    out.push(table(["Item", "Start", ...tl.columns], tl.rows.map((r) => [r.slot, r.start.join("; "), ...r.cells.map((c) => c.map((x) => (x.why ? `${x.text} (${x.why})` : x.text)).join("; "))])), "");
    const used = consumables(state, today);
    out.push("## Consumables", "", table(["What", "Where", "Restocked", "Last time", "Cost"], used.map((c) => [c.item.name, ZONES[c.item.zone], `${c.times}×`, c.last, c.cost ? eur(c.cost) : ""])), "");
    out.push("## Trips", "", table(["From", "To", "Where", "Nights", "Items", "Note"], sortedTrips(state).reverse().map((t) => [t.start, t.end || t.start, t.name, tripNights(t), t.items.length, t.note])), "");
    out.push("## Pack tests", "", table(["Date", "Closed", "Weight", "Litres by estimate", "Note"], state.tests.map((t) => [t.date, t.closed ? "yes" : "no", t.kg ? `${t.kg} kg` : "", t.litres, t.note])), "");
    out.push("## Wish list", "", table(["Added", "What", "Why", "Outcome", "Price"], state.wishlist.map((w) => [w.added, w.name, w.why, w.status, eur(w.price)])), "");
    const log = [...state.log].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.n - b.n));
    out.push("## Log", "", table(["Date", "What happened", "Why", "Price"], log.map((e) => [e.date, describe(e), e.why, eur(e.price)])), "");
    return out.join("\n");
  }

  g.OB = {
    BAG_L, STRAP_MAX, START, WAIT_DAYS, ZONES,
    seedState, seedHash, syncSeed, find, live, inZone, packedLitres,
    move, undoMove, replace, letGo, add, gotIt, edit, packTest,
    addWish, wishDaysLeft, resolveWish, spending, parsePrice, restock, consumables, editEntry, deleteEntry, restore, describe, exportMarkdown, saveTrip, deleteTrip, tripNights, tripsWith, sortedTrips, stats, badges, testsByMonth, nextUp, timeline, namesAt, daysBetween,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
