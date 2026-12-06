// Rendering, events and storage. All state rules live in logic.js.
(function () {
  const OB = window.OB;
  const KEY = "onebag.v1";
  const PHOTO_KEY = "onebag.photos.v1";
  const TIP_KEY = "onebag.tip.v1";
  const THEME_KEY = "onebag.theme";
  const THEME_LABEL = { auto: "Automatic", light: "Light", dark: "Dark" };
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const ZONE_ORDER = ["worn", "packed", "strapped", "base"];
  const ZONE_VERB = { worn: "Wear", packed: "Pack", strapped: "Strap outside", base: "Leave at base" };
  const LOG_ICON = { restock: "refresh", restore: "plus", move: "swap", replace: "refresh", remove: "out", add: "plus", got: "check", test: "flask", wish: "hourglass", trip: "luggage" };
  // Line icons, drawn on a 24-unit grid and coloured by the surrounding text.
  const ICONS = {
      "backpack": "M8 7V6a4 4 0 0 1 8 0v1 M6 10a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z M9 14h6v3H9z",
      "luggage": "M7 7h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2 M9 11v5 M15 11v5",
      "calendar": "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z M4 10h16 M8 4v4 M16 4v4",
      "list": "M8 7h11 M8 12h11 M8 17h11 M4.5 7h.01 M4.5 12h.01 M4.5 17h.01",
      "award": "M12 3a5 5 0 1 0 0 10a5 5 0 0 0 0-10z M9 12.5 7.5 21 12 18.5 16.5 21 15 12.5",
      "shirt": "M9 4 4 7l2 4 2-1v10h8V10l2 1 2-4-5-3a3 3 0 0 1-6 0z",
      "link": "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
      "home": "M4 11 12 4l8 7 M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9 M10 20v-5h4v5",
      "swap": "M7 8h12l-3-3 M17 16H5l3 3",
      "refresh": "M19 12a7 7 0 0 1-12 5 M5 12a7 7 0 0 1 12-5 M17 3v4h-4 M7 21v-4h4",
      "out": "M14 8V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-2 M10 12h10 M17 9l3 3-3 3",
      "plus": "M12 5v14 M5 12h14",
      "check": "M5 12.5 10 17.5 19 7",
      "flask": "M9 3h6 M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3 M7.5 15h9",
      "hourglass": "M7 4h10 M7 20h10 M8 4v3a4 4 0 0 0 8 0V4 M8 20v-3a4 4 0 0 1 8 0v3",
      "pin": "M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z M12 9a2 2 0 1 0 0 4a2 2 0 0 0 0-4z",
      "feather": "M5 19 15 9 M20 4c-7 0-12 4-12 10v2h2c6 0 10-5 10-12z",
      "pencil": "M4 20l1-4L16 5l3 3L8 19z M14 7l3 3",
      "ban": "M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16z M6.5 6.5l11 11",
      "flag": "M6 21V4 M6 5h11l-2 4 2 4H6",
      "star": "M12 4l2.5 5 5.5.8-4 3.9.9 5.5L12 16.6 7.1 19.2 8 13.7 4 9.8 9.5 9z",
      "map": "M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2z M9 4v14 M15 6v14",
      "wallet": "M5 7h13a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10v3 M16 13h.01",
      "trophy": "M8 4h8v5a4 4 0 0 1-8 0z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M9 20h6 M10 17h4",
      "close": "M6 6l12 12 M18 6 6 18",
      "sun": "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6l1.4 1.4 M17 17l1.4 1.4 M5.6 18.4 7 17 M17 7l1.4-1.4",
      "moon": "M20 14.5A8 8 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5z",
      "auto": "M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16z M12 4v16 M12 9h7.4 M12 15h7.4"
  };
  const icon = (name) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name] || ICONS.check}"/></svg>`;

  const $ = (sel, root = document) => root.querySelector(sel);
  const main = $("#main");
  const dlg = $("#dlg");
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function addDays(iso, n) {
    const [y, m, d] = iso.split("-").map(Number);
    const t = new Date(Date.UTC(y, m - 1, d + n));
    return t.toISOString().slice(0, 10);
  }
  const money = (n) => `€${Number.isInteger(n) ? n : n.toFixed(2)}`;
  const priceField = (id, value = "") => `<label>Price paid in € (optional)<input type="number" id="${id}" min="0" step="0.01" inputmode="decimal" placeholder="0.00" value="${esc(value)}"></label>`;
  function niceDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
  }

  // ── Storage ──
  function readJson(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  }
  const validState = (s) => s && s.v === 1 && Array.isArray(s.items) && Array.isArray(s.log);
  let state = readJson(KEY);
  if (!validState(state)) state = OB.seedState(window.OB_SEED, today());
  state.trips = state.trips || [];
  state.tests = state.tests || [];
  state.wishlist = state.wishlist || [];
  let photos = readJson(PHOTO_KEY) || {};
  // Pick up changes to the starting list (new pictures, new items) without touching the log.
  const synced = OB.syncSeed(state, window.OB_SEED, today());
  if (synced.legacy) photos = {}; // photos were filed under the old item numbers
  const ui = { tab: "kit", filter: "all", year: 0 }; // year 0 = one column per year

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      localStorage.setItem(PHOTO_KEY, JSON.stringify(photos));
      return true;
    } catch {
      toast("Could not save: this browser's storage is full. Remove a few photos.", true);
      return false;
    }
  }

  // ── Appearance: follow the phone, or force light or dark ──
  function currentTheme() {
    let t = "auto";
    try { t = localStorage.getItem(THEME_KEY) || "auto"; } catch {}
    return t === "light" || t === "dark" ? t : "auto";
  }
  function applyTheme(theme) {
    try { theme === "auto" ? localStorage.removeItem(THEME_KEY) : localStorage.setItem(THEME_KEY, theme); } catch {}
    if (theme === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    const dark = theme === "dark" || (theme === "auto" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const meta = $('meta[name="theme-color"]');
    if (meta && meta.setAttribute) meta.setAttribute("content", dark ? "#141412" : "#f6f4ee");
  }

  // ── Small pieces ──
  let toastTimer;
  function toast(text, bad = false, undo = false) {
    const el = $("#toast");
    el.innerHTML = `<span>${esc(text)}</span>${undo ? `<button data-act="undo">Undo</button>` : ""}`;
    el.className = "show" + (bad ? " bad" : "") + (undo ? " action" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.className = ""), undo ? 6000 : bad ? 4200 : 2400);
  }
  const photoOf = (id) => (typeof photos[id] === "string" && photos[id].startsWith("data:image/") ? photos[id] : "");
  const shipped = (item) => (typeof item.img === "string" && /^img\/[\w.-]+$/.test(item.img) ? item.img : "");
  function pic(item) {
    const own = photoOf(item.id);
    const src = own || shipped(item);
    return `<span class="pic ${own || (src && item.ownPhoto) ? "own" : src ? "product" : ""}">${src ? `<img src="${esc(src)}" alt="" draggable="false">` : `<span aria-hidden="true">${esc(item.icon || "📦")}</span>`}</span>`;
  }
  function done(result, okText) {
    if (!result.ok) return toast(result.error, true), false;
    save();
    render();
    toast(result.warn || okText, !!result.warn);
    return true;
  }

  // ── Header ──
  function renderHeader() {
    const s = OB.stats(state, today());
    $("#day").textContent = !s.day ? `In ${s.daysUntilStart} days` : s.year > 1 ? `Day ${s.day} · Y${s.year}` : `Day ${s.day}`;
    const theme = currentTheme();
    const themeBtn = $("#theme-btn");
    themeBtn.innerHTML = icon({ auto: "auto", light: "sun", dark: "moon" }[theme]);
    themeBtn.title = `Appearance: ${THEME_LABEL[theme]}. Tap to change.`;
    const pct = Math.min(100, (s.litres / s.bag) * 100);
    const over = s.litres > s.bag;
    $("#meters").innerHTML = `<div class="bagline ${over ? "over" : ""}" title="Estimated litres in the bag">
        <span class="bar"><i style="width:${pct}%"></i></span>
        <strong>${s.litres} / ${s.bag} L</strong></div>`;
    for (const b of document.querySelectorAll(".tabs button")) b.setAttribute("aria-selected", String(b.dataset.tab === ui.tab));
  }

  // ── Kit ──
  const ZONE_SHORT = { worn: "Worn", packed: "Bag", strapped: "Outside", base: "Base" };
  const ZONE_ICON = { worn: "shirt", packed: "backpack", strapped: "link", base: "home" };
  function card(item) {
    return `<button class="item ${item.owned ? "" : "toget"}" data-act="open" data-id="${esc(item.id)}" title="${esc(item.name)}">
      ${item.owned ? "" : `<span class="tag">to get</span>`}${pic(item)}<span class="name">${esc(item.name)}</span></button>`;
  }
  function renderKit() {
    const s = OB.stats(state, today());
    const toGet = OB.live(state).filter((i) => !i.owned);
    const chips = [["all", "All", s.total + s.consumables], ...ZONE_ORDER.map((z) => [z, ZONE_SHORT[z], z === "strapped" ? `${s.strapped}/${s.strapMax}` : s.counts[z]]), ["used", "Consumables", s.consumables]];
    let html = `<div class="filters">${chips
      .map(([id, label, count]) => `<button data-act="filter" data-id="${id}" aria-pressed="${ui.filter === id}">${esc(label)} <i>${esc(count)}</i></button>`)
      .join("")}</div>`;
    if (!readJson(TIP_KEY)) {
      html += `<p class="tip"><span><b>Hold and drag</b> an item to move it. <b>Tap</b> it for details.</span><button data-act="tip-close" aria-label="Hide this tip">${icon("close")}</button></p>`;
    }
    // Things still to get come first, as one swipeable row, so the shopping list is always the first thing you see.
    if (toGet.length && ui.filter !== "used") {
      html += `<section class="zone toget"><div class="zone-head"><h2>Still to get</h2><small>${toGet.length}</small></div>
        <div class="strip-row">${toGet.map(card).join("")}</div></section>`;
    }
    if (ui.filter === "used") {
      // The overview: every consumable in one list, wherever it is kept, with a one-tap restock.
      const rows = OB.consumables(state, today());
      main.innerHTML = html + `<section class="zone used"><div class="zone-head"><h2>${icon("refresh")} Consumables</h2><small>${rows.length} · not counted as items</small></div>
        <p class="hint">Things that get used up. Each one is kept in the bag or at base like anything else; here you see them all and record when you buy more.</p>
        ${rows.length ? `<ul class="list used">${rows.map((c) => `<li>
          <button class="who" data-act="open" data-id="${esc(c.item.id)}" title="${esc(c.item.name)}">${pic(c.item)}<span><b>${esc(c.item.name)}</b>
            <small>${esc(ZONE_SHORT[c.item.zone])} · ${c.last ? `restocked ${esc(niceDate(c.last))}` : "not restocked yet"}${c.thisYear ? ` · ${c.thisYear}× this year` : ""}${c.cost ? ` · ${money(c.cost)}` : ""}</small></span></button>
          <span class="row"><input type="number" class="mini" data-price-for="${esc(c.item.id)}" min="0" step="0.01" inputmode="decimal" placeholder="€" aria-label="Price paid in euros"><button class="btn" data-act="restock" data-id="${esc(c.item.id)}">Restock</button></span></li>`).join("")}</ul>` : `<p class="empty">No consumables yet. Add one with the + button and tick "Gets used up".</p>`}</section>`;
      return;
    }
    html += `<div class="board ${ui.filter === "all" ? "all" : ""}">`;
    for (const zone of ZONE_ORDER) {
      if (ui.filter !== "all" && ui.filter !== zone) continue;
      const list = OB.inZone(state, zone).filter((i) => i.owned);
      const extra = zone === "packed" ? `${s.litres} of ${s.bag} L${s.packedWeighed ? ` · ${(s.packedGrams / 1000).toFixed(2)} kg` : ""}` : zone === "strapped" ? `${s.strapped} of ${s.strapMax} slots` : `${s.counts[zone]} items`;
      html += `<section class="zone ${zone}" data-drop="${zone}"><div class="zone-head"><h2>${icon(ZONE_ICON[zone])} ${esc(OB.ZONES[zone])}</h2><small>${extra}</small></div>
        ${list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<p class="empty">Nothing here. Drag something in.</p>`}</section>`;
    }
    main.innerHTML = html + `</div>`;
  }

  function openItem(id) {
    const item = OB.find(state, id);
    if (!item) return;
    const trips = OB.tripsWith(state, id);
    const zoneButtons = ZONE_ORDER.filter((z) => item.zones.includes(z))
      .map((z) => `<button class="btn ${item.zone === z ? "on" : ""}" data-act="move" data-zone="${z}" ${item.zone === z ? "disabled" : ""}>${esc(ZONE_VERB[z])}</button>`)
      .join("");
    dlg.innerHTML = `<div class="dlg" data-id="${esc(item.id)}">
      <div class="dlg-head">${pic(item)}
        <div><h2 id="dlg-title">${esc(item.name)}</h2>
          <p>${esc(item.slot)} · ${esc(OB.ZONES[item.zone])}</p>
          <p>${item.litres ? `${esc(item.litres)} L · ` : ""}${typeof item.grams === "number" ? `${esc(item.grams)} g · ` : ""}${typeof item.price === "number" ? `${money(item.price)} · ` : ""}on ${trips} ${trips === 1 ? "trip" : "trips"}</p></div>
        <button class="x" data-act="close" aria-label="Close">${icon("close")}</button></div>
      ${item.owned ? "" : `${priceField("f-got-price")}<button class="btn primary" data-act="got">I have it now</button>`}
      ${item.consumable && item.owned ? `<div class="two">${priceField("f-restock-price")}<button class="btn primary restock" data-act="restock" data-id="${esc(item.id)}">Restock</button></div>` : ""}
      ${zoneButtons ? `<div class="row">${zoneButtons}</div>
      <label>Why? (optional)<input type="text" id="f-why" maxlength="140" placeholder="Reason for the move"></label>` : ""}
      <div class="row">
        <button class="btn" data-act="photo">${photoOf(item.id) ? "Change photo" : "Add a photo"}</button>
        ${photoOf(item.id) ? `<button class="btn" data-act="photo-remove">Remove photo</button>` : ""}
      </div>
      <details><summary>Replace with something else</summary>
        <label>New item<input type="text" id="f-new" maxlength="80" placeholder="What replaces it"></label>
        <label>Why<input type="text" id="f-new-why" maxlength="140" placeholder="Reason for the swap"></label>
        ${priceField("f-new-price")}
        <button class="btn primary" data-act="replace">Replace</button></details>
      <details><summary>Let it go for good</summary>
        <label>Why<input type="text" id="f-go-why" maxlength="140" placeholder="Reason it is leaving"></label>
        <button class="btn danger" data-act="letgo">Let it go</button></details>
      <details><summary>Price, weight, size and icon</summary>
        <div class="two">${priceField("f-price", typeof item.price === "number" ? item.price : "")}
          <label>Weight in grams (optional)<input type="number" id="f-grams" min="0" step="1" inputmode="numeric" value="${esc(typeof item.grams === "number" ? item.grams : "")}"></label></div>
        <div class="two">
          <label>Litres in the bag<input type="number" id="f-litres" min="0" max="50" step="0.05" inputmode="decimal" value="${esc(item.litres)}"></label>
          <label>Icon<input type="text" id="f-icon" maxlength="4" value="${esc(item.icon)}"></label></div>
        <label class="check"><input type="checkbox" id="f-consumable" ${item.consumable ? "checked" : ""}> Gets used up and bought again (a consumable)</label>
        <button class="btn" data-act="edit">Save</button></details>
    </div>`;
    dlg.showModal();
  }

  function openNewItem() {
    const slots = [...new Set(state.items.map((i) => i.slot))].sort();
    dlg.innerHTML = `<div class="dlg">
      <div class="dlg-head"><div><h2 id="dlg-title">Add an item</h2><p>One in, one out: what is leaving to make room?</p></div>
        <button class="x" data-act="close" aria-label="Close">${icon("close")}</button></div>
      <label>Name<input type="text" id="n-name" maxlength="80"></label>
      <div class="two">
        <label>Kind<input type="text" id="n-slot" list="slots" maxlength="40" placeholder="Kind of item"><datalist id="slots">${slots.map((s) => `<option value="${esc(s)}">`).join("")}</datalist></label>
        <label>Where<select id="n-zone">${ZONE_ORDER.map((z) => `<option value="${z}" ${z === "packed" ? "selected" : ""}>${esc(OB.ZONES[z])}</option>`).join("")}</select></label></div>
      <div class="two">
        <label>Litres<input type="number" id="n-litres" min="0" max="50" step="0.05" inputmode="decimal" value="0.2"></label>
        <label>Icon<input type="text" id="n-icon" maxlength="4" value="📦"></label></div>
      <div class="two">${priceField("n-price")}
        <label>Weight in grams (optional)<input type="number" id="n-grams" min="0" step="1" inputmode="numeric"></label></div>
      <label class="check"><input type="checkbox" id="n-consumable"> Gets used up and bought again (a consumable)</label>
      <label>Why is it joining?<input type="text" id="n-why" maxlength="140"></label>
      <button class="btn primary" data-act="add-item">Add to the kit</button></div>`;
    dlg.showModal();
  }

  // ── Trips ──
  function tripDates(t) {
    const nights = OB.tripNights(t);
    return t.end && t.end !== t.start ? `${niceDate(t.start)} – ${niceDate(t.end)} · ${nights} ${nights === 1 ? "night" : "nights"}` : `${niceDate(t.start)} · day trip`;
  }
  function renderTrips() {
    const trips = OB.sortedTrips(state);
    const s = OB.stats(state, today());
    let html = `<button class="btn primary add" data-act="new-trip">+ Log a trip</button>`;
    if (!trips.length) html += `<div class="panel"><h2>No trips yet</h2><p class="hint">Log each trip with what came along. After a few, every item shows how many trips it has been on, which makes it easy to see what you never use.</p></div>`;
    else html += `<p class="empty">${s.trips} ${s.trips === 1 ? "trip" : "trips"} · ${s.nights} nights away</p>`;
    for (const t of trips) {
      const shown = t.items.slice(0, 12);
      html += `<button class="trip" data-act="open-trip" data-id="${esc(t.id)}">
        <span class="trip-head"><h3 title="${esc(t.name)}">${esc(t.name)}</h3><small>${t.items.length} items</small></span>
        <p>${esc(tripDates(t))}</p>
        <span class="strip">${shown.map((i) => `<span title="${esc(i.name)}">${pic(i)}</span>`).join("")}${t.items.length > shown.length ? `<span class="more">+${t.items.length - shown.length}</span>` : ""}</span>
        ${t.note ? `<p>${esc(t.note)}</p>` : ""}</button>`;
    }
    main.innerHTML = html;
  }

  function openTrip(id) {
    const trip = id ? state.trips.find((t) => t.id === id) : null;
    const chosen = new Set(trip ? trip.items.map((i) => i.id) : OB.live(state).filter((i) => i.owned && i.zone !== "base").map((i) => i.id));
    const groups = ZONE_ORDER.map((zone) => {
      const list = OB.inZone(state, zone).filter((i) => i.owned); // things not bought yet cannot come on a trip
      if (!list.length) return "";
      return `<div class="pick-group" data-zone="${zone}"><h3>${esc(OB.ZONES[zone])}<button type="button" data-act="toggle-group">all / none</button></h3>
        <div class="picks">${list
          .map((i) => `<label class="pick" title="${esc(i.name)}"><input type="checkbox" value="${esc(i.id)}" ${chosen.has(i.id) ? "checked" : ""}>${pic(i)}<span class="t">${esc(i.name)}</span></label>`)
          .join("")}</div></div>`;
    }).join("");
    dlg.innerHTML = `<div class="dlg" data-trip="${esc(trip ? trip.id : "")}">
      <div class="dlg-head"><div><h2 id="dlg-title">${trip ? "Edit trip" : "Log a trip"}</h2><p>Tick everything that came along.</p></div>
        <button class="x" data-act="close" aria-label="Close">${icon("close")}</button></div>
      <label>Where<input type="text" id="t-name" maxlength="80" placeholder="City or place" value="${esc(trip ? trip.name : "")}"></label>
      <div class="two">
        <label>From<input type="date" id="t-start" value="${esc(trip ? trip.start : today())}"></label>
        <label>To<input type="date" id="t-end" min="${esc(trip ? trip.start : today())}" value="${esc(trip ? trip.end : "")}"></label></div>
      <div class="quick" role="group" aria-label="Trip length">
        ${[[0, "Day trip"], [1, "1 night"], [2, "2 nights"], [3, "3 nights"], [7, "1 week"]].map(([n, label]) => `<button type="button" data-act="trip-len" data-n="${n}">${label}</button>`).join("")}</div>
      <p id="t-summary" class="empty"></p>
      <div class="dlg-scroll">${groups}</div>
      <label>Note<input type="text" id="t-note" maxlength="200" placeholder="Anything worth remembering" value="${esc(trip ? trip.note : "")}"></label>
      <div class="sticky-actions">
        ${trip ? `<button class="btn danger" data-act="delete-trip">Delete</button>` : `<span id="t-count" class="empty"></span>`}
        <button class="btn primary" data-act="save-trip">${trip ? "Save changes" : "Save trip"}</button></div>
    </div>`;
    dlg.showModal();
    updateTripCount();
    syncTripDates();
  }
  // Keeps the end date valid and shows the trip length in words, so the dates never need checking by eye.
  function syncTripDates() {
    const start = $("#t-start", dlg);
    const end = $("#t-end", dlg);
    const out = $("#t-summary", dlg);
    if (!start || !end || !out) return;
    if (start.value) end.min = start.value;
    if (end.value && start.value && end.value < start.value) end.value = "";
    if (!start.value) return void (out.textContent = "Pick the day the trip starts.");
    const nights = end.value ? OB.daysBetween(start.value, end.value) : 0;
    out.textContent = nights ? `${niceDate(start.value)} – ${niceDate(end.value)} · ${nights} ${nights === 1 ? "night" : "nights"}` : `${niceDate(start.value)} · day trip`;
    for (const b of dlg.querySelectorAll(".quick button")) b.setAttribute("aria-pressed", String(Number(b.dataset.n) === nights));
  }
  function updateTripCount() {
    const el = $("#t-count", dlg);
    if (el) el.textContent = `${dlg.querySelectorAll(".pick input:checked").length} items`;
  }

  // ── Timeline ──
  function renderTimeline() {
    const tl = OB.timeline(state, { today: today(), year: ui.year });
    const cell = (list) => list.map((c) => `<div class="chg"><b>${esc(c.text)}</b>${c.why ? `<small>${esc(c.why)}</small>` : ""}</div>`).join("");
    const views = [[0, "All years"], ...tl.years.map((y) => [y, String(y)])];
    main.innerHTML = `<div class="filters">${views
        .map(([y, label]) => `<button data-act="year" data-id="${y}" aria-pressed="${ui.year === y}">${esc(label)}</button>`)
        .join("")}</div>
      <p class="empty">One row per kind of item. A cell is filled only where something changed, with the reason. Replace, add or let go of an item and it appears here.</p>
      <div class="scroll"><table><thead><tr><th class="slot">Item</th><th>${ui.year ? `1 Jan ${ui.year}` : "Start"}</th>${tl.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
      <tbody>${tl.rows
        .map((r) => `<tr><th class="slot">${esc(r.slot)}</th><td class="start">${r.start.map(esc).join("<br>")}</td>${r.cells.map((c) => `<td>${cell(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>`;
  }

  // ── Log ──
  function renderLog() {
    const entries = [...state.log].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.n - a.n));
    main.innerHTML = entries.length
      ? `<p class="empty">Tap an entry to correct its date, reason or price.</p><ul class="log">${entries
          .map((e) => `<li><button data-act="open-entry" data-id="${esc(e.n)}"><span class="ico">${icon(LOG_ICON[e.t])}</span><span>${esc(OB.describe(e))}</span><span><time>${esc(niceDate(e.date))}</time>${typeof e.price === "number" ? ` · <b>${money(e.price)}</b>` : ""}${e.why ? ` · <span class="why">${esc(e.why)}</span>` : ""}</span></button></li>`)
          .join("")}</ul>`
      : `<div class="panel"><h2>Nothing logged yet</h2><p class="hint">Every move, swap, pack test and trip is recorded here with its date and reason.</p></div>`;
  }
  function openEntry(n) {
    const e = state.log.find((x) => x.n === n);
    if (!e) return;
    const item = e.id ? OB.find(state, e.id) : null;
    const canRestore = e.t === "remove" && item && item.zone === "gone";
    const hasPrice = ["got", "replace", "add", "wish"].includes(e.t);
    dlg.innerHTML = `<div class="dlg" data-entry="${esc(e.n)}">
      <div class="dlg-head"><div><h2 id="dlg-title">${esc(OB.describe(e))}</h2><p>Correct the record. This changes the entry only, not where things are.</p></div>
        <button class="x" data-act="close" aria-label="Close">${icon("close")}</button></div>
      <label>Date<input type="date" id="e-date" value="${esc(e.date)}"></label>
      <label>${e.t === "test" || e.t === "trip" ? "Note" : "Why"}<input type="text" id="e-why" maxlength="200" value="${esc(e.why || "")}"></label>
      ${hasPrice ? priceField("e-price", typeof e.price === "number" ? e.price : "") : ""}
      ${canRestore ? `<button class="btn" data-act="restore" data-id="${esc(e.id)}">Bring ${esc(e.name)} back</button>` : ""}
      <div class="sticky-actions"><button class="btn danger" data-act="delete-entry">Delete entry</button><button class="btn primary" data-act="save-entry">Save</button></div>
    </div>`;
    dlg.showModal();
  }

  // ── Progress ──
  const NEXT = {
    over: ["backpack", "Open the bag", "goto-bag"],
    test: ["flask", "Record it", "goto-test"],
    start: ["flag", "Record a test", "goto-test"],
    toget: ["plus", "See the list", "goto-toget"],
    wish: ["hourglass", "Open wish list", "goto-wish"],
    backup: ["out", "Back up now", "export"],
  };
  function renderProgress() {
    const now = today();
    const s = OB.stats(state, now);
    const year = Number(now.slice(0, 4));
    const badges = OB.badges(state, now);
    const earned = badges.filter((b) => b.earned);
    const open = badges.filter((b) => !b.earned);
    const waiting = state.wishlist.filter((w) => w.status === "waiting");
    const spend = OB.spending(state);
    const next = OB.nextUp(state, now);
    const months = OB.testsByMonth(state, year);
    const dayOfYear = OB.daysBetween(`${year}-01-01`, now) + 1;
    const yearPct = s.day ? Math.min(100, Math.round((dayOfYear / (OB.daysBetween(`${year}-01-01`, `${year}-12-31`) + 1)) * 100)) : 0;
    const badge = (b) => `<div class="badge ${b.earned ? "earned" : ""}"><span class="ico">${icon(b.icon)}</span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>`;

    main.innerHTML = `
      <section class="hero">
        <div class="hero-top">
          <div><small>${s.day ? `Year ${s.year} · ${year}` : "Not started yet"}</small>
            <strong>${s.day ? `Day ${s.day}` : `${s.daysUntilStart} days to go`}</strong></div>
          <div class="hero-badges" title="Badges earned">${icon("award")} ${earned.length}<small>/${badges.length}</small></div></div>
        <div class="bar"><i style="width:${yearPct}%"></i></div>
        <small>${s.day ? `${yearPct}% of ${year} done` : `Starts on 1 January ${OB.START.slice(0, 4)}`}</small>
        <div class="tiles">
          <div class="stat"><small>Items</small><strong>${s.total}<i> + ${s.consumables} consumables</i></strong></div>
          <div class="stat"><small>Bag</small><strong>${s.litres}<i> / ${s.bag} L</i></strong></div>
          <div class="stat"><small>Trips</small><strong>${s.trips}<i> · ${s.nights} ${s.nights === 1 ? "night" : "nights"}</i></strong></div>
          <div class="stat"><small>Spent</small><strong>${money(spend.total)}</strong></div></div>
      </section>

      <div class="panel"><h2>Next up</h2>
        ${next.length ? `<ul class="list next">${next.map((n) => `<li class="${n.kind === "over" ? "warn" : ""}"><span class="ico">${icon(NEXT[n.kind][0])}</span><span>${esc(n.text)}</span><button class="btn" data-act="${NEXT[n.kind][2]}">${NEXT[n.kind][1]}</button></li>`).join("")}</ul>` : `<p class="hint allgood">${icon("check")} Nothing is due. Enjoy the day.</p>`}</div>

      <div class="panel" id="p-test"><h2>Pack tests · ${year}</h2>
        <div class="months" role="img" aria-label="Pack tests by month">${months.map((m, i) => `<span class="${m} ${s.day && i === Number(now.slice(5, 7)) - 1 ? "now" : ""}" title="${MONTHS[i]}: ${m || "no test"}"><i>${m === "passed" ? icon("check") : m === "failed" ? icon("close") : ""}</i>${MONTHS[i][0]}</span>`).join("")}</div>
        <p class="hint">On the first of each month, pack everything and close the bag. It now holds ${s.litres} of ${s.bag} litres by estimate.</p>
        <details ${next.some((n) => n.kind === "test" || n.kind === "start") ? "open" : ""}><summary>Record a pack test</summary>
          <div class="two">
            <label>Did it close?<select id="p-closed"><option value="1">Yes</option><option value="0">No</option></select></label>
            <label>Weight in kg<input type="number" id="p-kg" min="0" max="40" step="0.1" inputmode="decimal" placeholder="optional"></label></div>
          <label>Note<input type="text" id="p-note" maxlength="140" placeholder="Anything worth remembering"></label>
          <button class="btn primary" data-act="pack-test">Record the test</button></details>
        ${state.tests.length ? `<ul class="list">${[...state.tests].reverse().slice(0, 6).map((t) => `<li><span>${t.closed ? "Closed" : "Did not close"}${t.kg ? ` · ${esc(t.kg)} kg` : ""}<small>${esc(niceDate(t.date))}${t.note ? ` · ${esc(t.note)}` : ""}</small></span></li>`).join("")}</ul>` : ""}</div>

      <div class="panel"><h2>Badges · ${earned.length} of ${badges.length}</h2>
        ${earned.length ? `<div class="badges">${earned.map(badge).join("")}</div>` : `<p class="hint">None yet. The first ones come quickly once the year starts.</p>`}
        <details><summary>${open.length} still to earn</summary><div class="badges">${open.map(badge).join("")}</div></details></div>

      <div class="panel" id="p-wish"><h2>Wish list · wait ${OB.WAIT_DAYS} days</h2>
        <p class="hint">Write down anything you want to buy. If you still want it after ${OB.WAIT_DAYS} days, buy it.</p>
        ${waiting.length ? `<ul class="list">${waiting.map((w) => {
          const left = OB.wishDaysLeft(w, now);
          return `<li><span>${esc(w.name)}<small>${left ? `${left} days left` : "Waited long enough"}${w.why ? ` · ${esc(w.why)}` : ""}</small></span>
            <span class="row">${left ? "" : `<input type="number" class="mini" data-price-for="${esc(w.id)}" min="0" step="0.01" inputmode="decimal" placeholder="€" aria-label="Price paid in euros">`}<button class="btn" data-act="wish-buy" data-id="${esc(w.id)}" ${left ? "disabled" : ""}>Bought</button><button class="btn" data-act="wish-drop" data-id="${esc(w.id)}">Drop</button></span></li>`;
        }).join("")}</ul>` : ""}
        <div class="two">
          <label>What<input type="text" id="w-name" maxlength="80"></label>
          <label>Why<input type="text" id="w-why" maxlength="140"></label></div>
        <button class="btn" data-act="wish-add">Add to the wish list</button></div>

      <div class="panel"><h2>Spending</h2>
        <div class="two">
          <div class="stat"><small>Bought since the start</small><strong>${money(spend.total)}</strong></div>
          <div class="stat"><small>What the kit cost</small><strong>${money(spend.kitValue)}</strong></div></div>
        ${spend.consumables ? `<p class="hint">Of that, ${money(spend.consumables)} went on consumables.</p>` : ""}
        ${Object.keys(spend.byYear).length > 1 ? `<p class="hint">${Object.entries(spend.byYear).map(([y, v]) => `${esc(y)}: ${money(v)}`).join(" · ")}</p>` : ""}
        <p class="hint">${spend.unpriced ? `${spend.unpriced} of your items have no price yet. Tap an item, then "Price, weight, size and icon", to add what it cost.` : "Every item has a price."}</p>
        ${spend.entries.length ? `<ul class="list">${[...spend.entries].reverse().map((e) => `<li><span>${esc(e.name)}<small>${esc(niceDate(e.date))}</small></span><b>${money(e.price)}</b></li>`).join("")}</ul>` : ""}</div>

      <h3 class="group">Settings</h3>
      <div class="panel"><h2>Appearance</h2>
        <div class="seg" role="group" aria-label="Appearance">${Object.entries(THEME_LABEL)
          .map(([id, label]) => `<button data-act="theme" data-id="${id}" aria-pressed="${currentTheme() === id}">${label}</button>`)
          .join("")}</div>
        <p class="hint">Automatic follows your phone's setting. The button at the top right of every screen switches between the three.</p></div>

      <div class="panel"><h2>Write it up</h2>
        <p class="hint">A Markdown file with the kit, the timeline, trips, pack tests, spending and the full log, ready to paste into a post.</p>
        <div class="row"><button class="btn primary" data-act="export-md">Export for the blog</button><button class="btn" data-act="copy-md">Copy as text</button></div></div>

      <div class="panel"><h2>Backup</h2>
        <p class="hint">Everything is stored only in this browser on this device. ${state.lastBackup ? `Last backup: ${esc(niceDate(state.lastBackup))}.` : "No backup has been made yet."}</p>
        <div class="row"><button class="btn" data-act="export">Export backup</button><button class="btn" data-act="import">Import backup</button><button class="btn danger" data-act="reset">Start over</button></div></div>`;
  }

  function focusPanel(sel, openSel) {
    const el = $(sel);
    if (!el || !el.scrollIntoView) return;
    const d = openSel && el.querySelector ? el.querySelector(openSel) : null;
    if (d) d.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function render() {
    renderHeader();
    ({ kit: renderKit, trips: renderTrips, timeline: renderTimeline, log: renderLog, progress: renderProgress })[ui.tab]();
  }

  // ── Photos and backup files ──
  let photoTarget = null;
  function resizePhoto(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const size = 360;
        const side = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => (URL.revokeObjectURL(url), reject(new Error("bad image")));
      img.src = url;
    });
  }
  $("#photo-input").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || !photoTarget) return;
    try {
      photos[photoTarget] = await resizePhoto(file);
    } catch {
      return toast("That file is not a picture this browser can read.", true);
    }
    if (!save()) delete photos[photoTarget];
    render();
    openItem(photoTarget);
  });
  $("#import-input").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      return toast("That file is not a backup from this app.", true);
    }
    if (!data || !validState(data.state)) return toast("That file is not a backup from this app.", true);
    if (!confirm("Replace everything on this device with the backup?")) return;
    state = data.state;
    state.trips = state.trips || [];
    state.tests = state.tests || [];
    state.wishlist = state.wishlist || [];
    photos = data.photos && typeof data.photos === "object" ? data.photos : {};
    save();
    render();
    toast("Backup restored.");
  });
  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function exportBackup() {
    state.lastBackup = today();
    save();
    download(new Blob([JSON.stringify({ app: "one-bag", exported: today(), state, photos })], { type: "application/json" }), `one-bag-${today()}.json`);
  }

  // ── Events ──
  const val = (sel) => ($(sel, dlg) ? $(sel, dlg).value : "");
  const actions = {
    filter: (el) => ((ui.filter = el.dataset.id), render()),
    year: (el) => ((ui.year = Number(el.dataset.id)), render()),
    open: (el) => openItem(el.dataset.id),
    close: () => dlg.close(),
    theme(el) {
      applyTheme(el.dataset.id);
      render();
    },
    "theme-cycle"() {
      const next = { auto: "light", light: "dark", dark: "auto" }[currentTheme()];
      applyTheme(next);
      render();
      toast(`Appearance: ${THEME_LABEL[next]}`);
    },
    undo() {
      if (!OB.undoMove(state).ok) return toast("Nothing to undo.", true);
      save();
      render();
      toast("Move undone.");
    },
    "tip-close"() {
      try { localStorage.setItem(TIP_KEY, "1"); } catch {}
      render();
    },
    "new-item": openNewItem,
    move(el) {
      const id = $(".dlg", dlg).dataset.id;
      if (done(OB.move(state, id, el.dataset.zone, val("#f-why"), today()), "Moved.")) dlg.close();
    },
    got() {
      const id = $(".dlg", dlg).dataset.id;
      if (done(OB.gotIt(state, id, today(), val("#f-got-price")), "Ticked as owned.")) openItem(id);
    },
    photo() {
      photoTarget = $(".dlg", dlg).dataset.id;
      $("#photo-input").click();
    },
    "photo-remove"() {
      const id = $(".dlg", dlg).dataset.id;
      delete photos[id];
      save();
      render();
      openItem(id);
    },
    replace() {
      const id = $(".dlg", dlg).dataset.id;
      const result = OB.replace(state, id, val("#f-new"), val("#f-new-why"), today(), val("#f-new-price"));
      if (result.ok) delete photos[id];
      if (done(result, "Replaced. It is on the timeline.")) dlg.close();
    },
    letgo() {
      const id = $(".dlg", dlg).dataset.id;
      const result = OB.letGo(state, id, val("#f-go-why"), today());
      if (result.ok) delete photos[id];
      if (done(result, "Gone. One thing fewer.")) dlg.close();
    },
    edit() {
      const id = $(".dlg", dlg).dataset.id;
      if (done(OB.edit(state, id, { litres: val("#f-litres"), icon: val("#f-icon").trim(), price: val("#f-price"), grams: val("#f-grams"), consumable: !!($("#f-consumable", dlg) && $("#f-consumable", dlg).checked) }), "Saved.")) openItem(id);
    },
    "add-item"() {
      const result = OB.add(state, { name: val("#n-name"), slot: val("#n-slot"), zone: val("#n-zone"), litres: val("#n-litres"), icon: val("#n-icon").trim(), price: val("#n-price"), grams: val("#n-grams"), consumable: !!($("#n-consumable", dlg) && $("#n-consumable", dlg).checked) }, val("#n-why"), today());
      if (done(result, "Added to the kit.")) dlg.close();
    },
    "open-entry": (el) => openEntry(Number(el.dataset.id)),
    "save-entry"() {
      const n = Number($(".dlg", dlg).dataset.entry);
      const fields = { date: val("#e-date"), why: val("#e-why") };
      if ($("#e-price", dlg)) fields.price = val("#e-price");
      if (done(OB.editEntry(state, n, fields), "Entry corrected.")) dlg.close();
    },
    "delete-entry"() {
      if (!confirm("Delete this entry from the record? Nothing is moved or restored.")) return;
      if (done(OB.deleteEntry(state, Number($(".dlg", dlg).dataset.entry)), "Entry deleted.")) dlg.close();
    },
    restore(el) {
      if (done(OB.restore(state, el.dataset.id, today()), "It is back in the kit.")) dlg.close();
    },
    restock(el) {
      const id = el.dataset.id;
      const inDialog = dlg.open && $("#f-restock-price", dlg);
      const field = inDialog || (main.querySelector ? main.querySelector(`[data-price-for="${id}"]`) : null);
      if (done(OB.restock(state, id, today(), field ? field.value : ""), "Restocked.") && dlg.open) dlg.close();
    },
    "new-trip": () => openTrip(""),
    "open-trip": (el) => openTrip(el.dataset.id),
    "toggle-group"(el) {
      const boxes = [...el.closest(".pick-group").querySelectorAll("input")];
      const allOn = boxes.every((b) => b.checked);
      for (const b of boxes) b.checked = !allOn;
      updateTripCount();
    },
    "trip-len"(el) {
      const start = $("#t-start", dlg);
      const end = $("#t-end", dlg);
      if (!start.value) start.value = today();
      const n = Number(el.dataset.n);
      end.value = n ? addDays(start.value, n) : "";
      syncTripDates();
    },
    "save-trip"() {
      const id = $(".dlg", dlg).dataset.trip;
      const itemIds = [...dlg.querySelectorAll(".pick input:checked")].map((b) => b.value);
      const result = OB.saveTrip(state, { id, name: val("#t-name"), start: val("#t-start"), end: val("#t-end"), note: val("#t-note"), itemIds }, today());
      if (done(result, id ? "Trip updated." : "Trip logged.")) dlg.close();
    },
    "delete-trip"() {
      if (!confirm("Delete this trip?")) return;
      OB.deleteTrip(state, $(".dlg", dlg).dataset.trip);
      save();
      render();
      dlg.close();
    },
    "pack-test"() {
      const closed = $("#p-closed").value === "1";
      done(OB.packTest(state, { closed, kg: $("#p-kg").value, note: $("#p-note").value }, today()), closed ? "Pack test passed." : "Recorded. Something has to go.");
    },
    "wish-add": () => done(OB.addWish(state, $("#w-name").value, $("#w-why").value, today()), `On the list. The ${OB.WAIT_DAYS} days start now.`),
    "wish-buy"(el) {
      const field = main.querySelector ? main.querySelector(`[data-price-for="${el.dataset.id}"]`) : null;
      done(OB.resolveWish(state, el.dataset.id, "bought", today(), field ? field.value : ""), "Bought after waiting.");
    },
    "wish-drop": (el) => done(OB.resolveWish(state, el.dataset.id, "dropped", today()), "Dropped. You did not need it."),
    export() {
      exportBackup();
      render();
      toast("Backup saved to your downloads.");
    },
    "goto-bag"() {
      ui.tab = "kit";
      ui.filter = "packed";
      render();
    },
    "goto-toget"() {
      ui.tab = "kit";
      ui.filter = "all";
      render();
      window.scrollTo(0, 0);
    },
    "goto-test": () => focusPanel("#p-test", "details"),
    "goto-wish": () => focusPanel("#p-wish"),
    "export-md"() {
      download(new Blob([OB.exportMarkdown(state, today())], { type: "text/markdown" }), `one-bag-${today()}.md`);
    },
    async "copy-md"() {
      try {
        await navigator.clipboard.writeText(OB.exportMarkdown(state, today()));
        toast("Copied. Paste it into your post.");
      } catch {
        toast("Could not copy here. Use Export for the blog instead.", true);
      }
    },
    import: () => $("#import-input").click(),
    reset() {
      if (!confirm("Erase everything on this device and start again from the original list?")) return;
      state = OB.seedState(window.OB_SEED, today());
      photos = {};
      save();
      render();
      toast("Started over.");
    },
  };

  document.addEventListener("click", (e) => {
    const tab = e.target.closest(".tabs button");
    if (tab) {
      ui.tab = tab.dataset.tab;
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (suppressClick) return;
    const el = e.target.closest("[data-act]");
    if (el && actions[el.dataset.act]) actions[el.dataset.act](el);
    else if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener("change", (e) => {
    if (e.target.matches(".pick input")) updateTripCount();
    if (e.target.matches("#t-start, #t-end")) syncTripDates();
  });

  // ── Drag and drop ──
  // Pointer events cover mouse and touch. On touch a short hold starts the drag, so a normal swipe still scrolls.
  const tray = $("#tray");
  let drag = null; // { id, item, el, x, y, pointerId, timer, active, ghost, target }
  let suppressClick = false;

  function dropTargetAt(x, y) {
    const el = document.elementFromPoint(x, y);
    const hit = el && el.closest ? el.closest("[data-drop]") : null;
    return hit ? hit.dataset.drop : "";
  }
  function paintTargets(zone) {
    for (const t of document.querySelectorAll("[data-drop]")) t.classList.toggle("over", !!zone && t.dataset.drop === zone);
  }
  function beginDrag() {
    if (!drag || drag.active) return;
    drag.active = true;
    const r = drag.el.getBoundingClientRect();
    const ghost = drag.el.cloneNode(true);
    ghost.className = "item ghost";
    Object.assign(ghost.style, { width: `${r.width}px`, left: `${drag.x - r.width / 2}px`, top: `${drag.y - r.height / 2}px` });
    document.body.appendChild(ghost);
    drag.ghost = ghost;
    drag.el.classList.add("lifted");
    const strapFull = OB.inZone(state, "strapped").length >= OB.STRAP_MAX;
    tray.innerHTML = ZONE_ORDER.map((z) => {
      const here = drag.item.zone === z;
      const blocked = !drag.item.zones.includes(z) || (z === "strapped" && strapFull && !here);
      return `<div class="slot ${here ? "here" : ""} ${blocked ? "blocked" : ""}" ${here || blocked ? "" : `data-drop="${z}"`}>
        ${icon(ZONE_ICON[z])}<b>${esc(ZONE_SHORT[z])}</b><small>${here ? "now" : blocked ? "not allowed" : "drop here"}</small></div>`;
    }).join("");
    document.body.classList.add("dragging");
    if (navigator.vibrate) navigator.vibrate(8);
  }
  function endDrag(drop) {
    if (!drag) return;
    clearTimeout(drag.timer);
    const d = drag;
    drag = null;
    if (!d.active) return;
    d.ghost.remove();
    d.el.classList.remove("lifted");
    document.body.classList.remove("dragging");
    paintTargets("");
    suppressClick = true;
    setTimeout(() => (suppressClick = false), 350);
    if (!drop || !d.target || d.target === d.item.zone) return;
    const result = OB.move(state, d.id, d.target, "", today());
    if (!result.ok) return toast(result.error, true);
    save();
    render();
    toast(result.warn || `${d.item.name} → ${ZONE_SHORT[d.target]}`, !!result.warn, true);
  }
  document.addEventListener("pointerdown", (e) => {
    if (ui.tab !== "kit" || dlg.open || (e.pointerType === "mouse" && e.button !== 0)) return;
    const el = e.target.closest ? e.target.closest("#main .item") : null;
    if (!el) return;
    const item = OB.find(state, el.dataset.id);
    if (!item || !item.owned) return; // things not owned yet have nowhere to be moved
    drag = { id: item.id, item, el, x: e.clientX, y: e.clientY, pointerId: e.pointerId, active: false, target: "" };
    if (e.pointerType !== "mouse") drag.timer = setTimeout(beginDrag, 260);
  });
  document.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    if (!drag.active) {
      if (e.pointerType === "mouse" ? moved > 6 : false) beginDrag();
      else if (moved > 10) return endDrag(false); // a swipe: let the page scroll
      if (!drag || !drag.active) return;
    }
    drag.ghost.style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y - 56}px) rotate(3deg) scale(1.06)`;
    drag.target = dropTargetAt(e.clientX, e.clientY);
    paintTargets(drag.target);
  });
  document.addEventListener("pointerup", (e) => drag && e.pointerId === drag.pointerId && endDrag(true));
  document.addEventListener("pointercancel", () => endDrag(false));
  // While an item is lifted, the page must not scroll under the finger or open the long-press menu.
  document.addEventListener("touchmove", (e) => drag && drag.active && e.preventDefault(), { passive: false });
  document.addEventListener("contextmenu", (e) => (drag || (e.target.closest && e.target.closest(".item"))) && e.preventDefault());

  // ── Offline ──
  // Served over http(s), the app installs a service worker that keeps every file on the device, so it opens with no signal.
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then((reg) => {
      const pictures = [...new Set(window.OB_SEED.map(shipped).filter(Boolean))];
      if (reg.active) reg.active.postMessage({ type: "keep", urls: pictures });
    }).catch(() => {});
  }

  applyTheme(currentTheme());
  if (synced.changed) save();
  render();
  if (synced.changed) toast("Your kit was updated with the latest list.");
})();
