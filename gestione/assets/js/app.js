import { CONFIG } from "../../config/config.js";
import { translator } from "./i18n.js";
import {
  today,
  addDays,
  statuses,
  active,
  overlap,
  tableState,
  openHours,
  validateReservation,
} from "./domain.js";
const demo = CONFIG.MODE === "demo",
  api = demo
    ? new (await import("../../services/mock-api.js")).MockApi()
    : new window.LBN_API.Api(CONFIG);
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  modal = $("#modal");
let lang = "de",
  t = translator(lang),
  section = "overview",
  date = today(),
  view = "day",
  reservations = [],
  tables = [],
  settings = { hours: window.LBN_CONFIG.hours, durationMinutes: 90 },
  authenticated = false,
  syncing = false,
  syncTime = "",
  connection = "loading",
  filter = { q: "", status: "", time: "", table: "" },
  loginError = "",
  toastTimer,
  loaded = false,
  lastFocus,
  sessionEpoch = 0;
try {
  lang = localStorage.getItem("lbn-admin-language") || "de";
  if (!["de", "it", "en"].includes(lang)) lang = "de";
  document.documentElement.classList.toggle(
    "dark",
    localStorage.getItem("lbn-admin-theme") === "dark",
  );
} catch {}
t = translator(lang);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const tr = (k) => esc(t(k)),
  options = (items, current) =>
    items
      .map(
        ([v, label]) =>
          `<option value="${esc(v)}" ${v === current ? "selected" : ""}>${esc(label)}</option>`,
      )
      .join("");
const button = (key, action, cls = "") =>
  `<button type="button" class="${cls}" data-action="${action}">${tr(key)}</button>`;
const badge = (s) => `<span class="badge ${esc(s)}">${tr(s)}</span>`;
const fmt = (d) =>
  new Intl.DateTimeFormat(lang, {
    weekday: "short",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(d + "T12:00:00Z"));
const stamp = (s) =>
  new Intl.DateTimeFormat(lang, {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: CONFIG.TIMEZONE,
  }).format(new Date(s));
const names = [
  "overview",
  "reservations",
  "calendar",
  "tables",
  "guests",
  "takeaway",
  "stats",
  "settings",
];
const paths = [
  "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "M5 6h14M5 12h14M5 18h10",
  "M3 6h18v15H3zM3 10h18M7 3v6M17 3v6",
  "M4 9h16M6 9v11M18 9v11M9 5h6",
  "M8 8a4 4 0 1 0 8 0 4 4 0 0 0-8 0M4 21a8 8 0 0 1 16 0",
  "M5 8h14l-1 12H6zM9 8V5h6v3",
  "M5 20V11M12 20V4M19 20V8",
  "M4 7h16M4 17h16M9 4v6M15 14v6",
];
const icon = paths.map(
  (d) =>
    `<svg viewBox="0 0 24 24" class="nav-icon" aria-hidden="true"><path d="${d}"/></svg>`,
);
function toast(key) {
  $("#toast").textContent = t(key);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 3500);
}
function errorText(e) {
  return t(e.code || "server");
}
function preferences() {
  return `<div class="toolbar"><label><span class="sr-label">${tr("language")}</span><select id="language">${options(
    [
      ["de", "Deutsch"],
      ["it", "Italiano"],
      ["en", "English"],
    ],
    lang,
  )}</select></label>${button("theme", "theme")}</div>`;
}
function login() {
  authenticated = false;
  sessionEpoch++;
  reservations = [];
  tables = [];
  loaded = false;
  syncTime = "";
  connection = "loading";
  document.documentElement.lang = lang;
  root.innerHTML = `<div class="login"><div class="login-art"><img src="../assets/logos/logo-principale-chiaro.svg" alt="La Bella Napoli"><p>KONSTANZ · DETTINGEN</p><h1>${tr("service")}</h1></div><div class="login-form"><form id="login"><p class="eyebrow">LA BELLA NAPOLI</p><h1>${tr("title")}</h1>${preferences()}${demo ? `<p class="alert">${tr("demo")}</p>` : `<label>${tr("code")}<input name="code" type="password" required maxlength="128" autocomplete="current-password"></label>${button("show", "show")}`}${!demo && new URL(CONFIG.API_BASE_URL || location.origin).hostname.endsWith(".workers.dev") ? `<p class="alert">${tr("domainHint")}</p>` : ""}${!demo ? button("health", "health") : ""}<p class="error" role="alert">${esc(loginError)}</p><button class="primary" type="submit">${tr(demo ? "enterDemo" : "login")}</button></form></div></div>`;
}
function selected() {
  return reservations.filter((r) => r.date === date);
}
function filtered() {
  const q = filter.q.toLocaleLowerCase();
  return selected().filter(
    (r) =>
      (!q ||
        [r.customer.name, r.customer.phone, r.reference].some((s) =>
          s.toLocaleLowerCase().includes(q),
        )) &&
      (!filter.status || r.status === filter.status) &&
      (!filter.time || r.time === filter.time) &&
      (!filter.table || r.tableId === filter.table),
  );
}
function booking(r) {
  return `<button class="booking" data-res="${esc(r.id)}"><time>${esc(r.time)}</time><span>${esc(r.customer.name)}<small>${esc(r.reference)} · ${esc(r.partySize)} ${tr("partySize")} · ${esc(tables.find((x) => x.id === r.tableId)?.name || t("noTable"))}</small></span>${badge(r.status)}</button>`;
}
function list(rows) {
  return rows.length
    ? `<div class="list">${rows.map(booking).join("")}</div>`
    : `<p class="empty">${tr(loaded ? "empty" : "loading")}</p>`;
}
function metrics() {
  const rs = selected(),
    counts = [
      ["reservations", rs.length],
      [
        "covers",
        rs.filter(active).reduce((a, r) => a + Number(r.partySize), 0),
      ],
      ["pending", rs.filter((r) => r.status === "pending").length],
      ["confirmed", rs.filter((r) => r.status === "confirmed").length],
      [
        "available",
        tables.filter(
          (x) =>
            tableState(x, date, filter.time || "19:00", rs).state ===
            "available",
        ).length,
      ],
      [
        "seated",
        rs
          .filter((r) => r.status === "seated")
          .reduce((a, r) => a + Number(r.partySize), 0),
      ],
    ];
  return `<div class="metrics">${counts.map(([k, n]) => `<div class="metric"><small>${tr(k)}</small><b>${loaded ? n : "—"}</b></div>`).join("")}</div>`;
}
function conflicts() {
  return selected().filter(
    (r, i, a) =>
      active(r) &&
      r.tableId &&
      a.some(
        (x, j) =>
          j > i && active(x) && x.tableId === r.tableId && overlap(r, x),
      ),
  );
}
function dateControls() {
  return `<div class="toolbar">${button("previous", "prev")}<label>${tr("date")}<input id="date" type="date" value="${date}"></label>${button("next", "next")}${button("today", "today")}</div>`;
}
function filters() {
  return `<div class="filters"><label class="search">${tr("search")}<input id="search" type="search" value="${esc(filter.q)}"></label><label>${tr("status")}<select id="status-filter">${options([["", t("all")], ...statuses.map((s) => [s, t(s)])], filter.status)}</select></label><label>${tr("time")}<input id="time-filter" type="time" value="${esc(filter.time)}"></label><label>${tr("table")}<select id="table-filter">${options([["", t("all")], ...tables.map((x) => [x.id, x.name])], filter.table)}</select></label></div>`;
}
function calendar() {
  const rs = reservations;
  let body = "";
  if (view === "day") {
    const hours = openHours(date, settings);
    if (!hours) body = `<p class="alert">${tr("closed")}</p>`;
    const times = [
      ...new Set([
        ...(!hours
          ? []
          : Array.from(
              {
                length: Math.max(
                  0,
                  Math.ceil(
                    (Number(hours[1].slice(0, 2)) * 60 +
                      Number(hours[1].slice(3)) -
                      Number(hours[0].slice(0, 2)) * 60 -
                      Number(hours[0].slice(3))) /
                      30,
                  ),
                ),
              },
              (_, i) => {
                const m =
                  Number(hours[0].slice(0, 2)) * 60 +
                  Number(hours[0].slice(3)) +
                  i * 30;
                return (
                  String(Math.floor(m / 60)).padStart(2, "0") +
                  ":" +
                  String(m % 60).padStart(2, "0")
                );
              },
            )),
        ...selected().map((r) => r.time),
      ]),
    ].sort();
    body += `<div class="timeline">${times
      .map((time) => {
        const rows = selected().filter((r) => r.time === time);
        return `<div class="slot"><div><b>${esc(time)}</b><small>${rows.filter(active).reduce((n, r) => n + Number(r.partySize), 0)} ${tr("covers")}</small></div>${list(rows)}</div>`;
      })
      .join("")}</div>`;
  } else {
    const d = new Date(date + "T12:00:00Z"),
      start =
        view === "week"
          ? addDays(date, -((d.getUTCDay() + 6) % 7))
          : addDays(
              date.slice(0, 7) + "-01",
              -(
                (new Date(date.slice(0, 7) + "-01T12:00:00Z").getUTCDay() + 6) %
                7
              ),
            ),
      n = view === "week" ? 7 : 42;
    body = `<div class="calendar ${view === "week" ? "week-view" : ""}">${Array.from(
      { length: n },
      (_, i) => {
        const day = addDays(start, i),
          rows = rs.filter((r) => r.date === day);
        return `<div class="day-cell"><button data-date="${day}" ${day === today() ? 'aria-current="date"' : ""}>${view === "week" ? esc(fmt(day)) : Number(day.slice(-2))}</button><small>${!openHours(day, settings) ? tr("closed") : ""} · ${rows.filter(active).reduce((n, r) => n + Number(r.partySize), 0)}</small>${rows.map((r) => `<button class="event" data-res="${esc(r.id)}">${esc(r.time)} <span>${esc(r.customer.name)}</span> · ${esc(r.partySize)}</button>`).join("")}</div>`;
      },
    ).join("")}</div>`;
  }
  return `<div class="toolbar">${["day", "week", "month"].map((v) => `<button data-view="${v}" aria-pressed="${v === view}">${tr(v)}</button>`).join("")}</div><br>${body}`;
}
let slot = "19:00";
function tableView() {
  return `<div class="toolbar"><label>${tr("time")}<input id="table-time" type="time" value="${slot}"></label>${button("newTable", "newTable")}</div><p class="muted">${demo ? tr("demoTables") : tr("tables")}</p><br>${[
    "indoor",
    "terrace",
  ]
    .map(
      (area) =>
        `<h2>${tr(area)}</h2><br><div class="table-grid">${
          tables
            .filter((x) => x.area === area)
            .map((x) => {
              const state = tableState(x, date, slot, selected());
              return `<button class="table-card ${state.state}" data-table="${esc(x.id)}">${badge(state.state)}<strong>${esc(x.name)}</strong><small>${esc(x.minCapacity)}–${esc(x.maxCapacity)} ${tr("partySize")}</small>${(state.reservations || []).map((r) => `<small>${esc(r.time)} · ${esc(r.customer.name)}</small>`).join("")}</button>`;
            })
            .join("") || `<p class="empty">${tr("empty")}</p>`
        }</div><br>`,
    )
    .join("")}`;
}
const orders = [
  {
    id: "DEMO-A1",
    name: "Demo X",
    phone: "+49 000 000000",
    time: "19:15",
    products: [{ name: "Margherita", quantity: 2, price: 10 }],
    status: "newOrder",
  },
  {
    id: "DEMO-A2",
    name: "Demo Y",
    phone: "+49 000 000000",
    time: "19:30",
    products: [{ name: "Pizza Napoli", quantity: 1, price: 12 }],
    status: "preparing",
  },
];
function body() {
  if (section === "overview")
    return `${metrics()}<div class="columns"><section class="panel"><h2>${tr("upcoming")}</h2>${list(selected().filter((r) => active(r)))}</section><section class="panel"><h2>${tr("pending")}</h2>${list(selected().filter((r) => r.status === "pending"))}<br><h2>${tr("conflicts")}</h2>${list(conflicts())}</section></div>`;
  if (section === "reservations")
    return `${filters()}<div id="results">${list(filtered())}</div>`;
  if (section === "guests")
    return list(
      selected().filter((r) =>
        ["confirmed", "seated", "completed"].includes(r.status),
      ),
    );
  if (section === "calendar") return calendar();
  if (section === "tables") return tableView();
  if (section === "takeaway")
    return `<p class="alert">${tr("takeawayHint")}</p>${
      demo
        ? orders
            .map(
              (o, i) =>
                `<section class="panel"><h2>${o.id} · ${o.name}</h2><p>${o.phone} · ${o.time}</p><p>${o.products.map((p) => `${p.quantity} × ${esc(p.name)}`).join(", ")}</p><p>${tr("price")}: ${new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(o.products.reduce((n, p) => n + p.quantity * p.price, 0))}</p><label>${tr("status")}<select data-order="${i}">${options(
                  [
                    "newOrder",
                    "accepted",
                    "preparing",
                    "ready",
                    "delivered",
                    "cancelled",
                  ].map((s) => [s, t(s)]),
                  o.status,
                )}</select></label></section><br>`,
            )
            .join("")
        : `<p class="empty">${tr("unrun")}</p>`
    }`;
  if (section === "stats")
    return `<section class="panel"><h2>${esc(fmt(date))}</h2>${metrics()}${statuses
      .map((s) => {
        const n = selected().filter((r) => r.status === s).length;
        return `<div class="chart-row"><span>${tr(s)}</span><meter min="0" max="${Math.max(1, selected().length)}" value="${n}">${n}</meter><b>${n}</b></div>`;
      })
      .join("")}</section>`;
  return `<section class="panel settings"><h2>${tr("settings")}</h2><p>${tr("timezone")}: Europe/Berlin</p><p>${tr("API")}: ${tr(demo ? "demo" : "production")}</p><p class="muted">${tr("settingsHint")}</p><form id="settings-form"><label>${tr("duration")}<input name="durationMinutes" type="number" min="15" max="360" step="15" value="${esc(settings.durationMinutes)}"></label><button class="primary">${tr("save")}</button><p class="error" role="alert"></p></form></section>`;
}
function content() {
  $("#content").innerHTML =
    `<div class="heading"><div><p class="eyebrow">LA BELLA NAPOLI / KONSTANZ</p><h1>${tr(section)}</h1></div>${button("new", "new", "primary")}</div>${dateControls()}<br>${!openHours(date, settings) && section !== "calendar" ? `<p class="alert">${tr("closed")}</p>` : ""}${body()}`;
}
function shell() {
  document.documentElement.lang = lang;
  root.innerHTML = `<div class="shell"><aside class="sidebar"><a href="../"><img src="../assets/logos/logo-principale-chiaro.svg" alt="La Bella Napoli"></a><nav aria-label="${tr("title")}">${names.map((n, i) => `<button data-nav="${n}" ${n === section ? 'aria-current="page"' : ""}>${icon[i]} &nbsp; ${tr(n)}</button>`).join("")}</nav><small class="foot">Konstanz · Dettingen<br>Europe/Berlin</small></aside><div class="workspace"><header class="topbar"><div id="connection" role="status"></div><div class="toolbar">${preferences()}${button("refresh", "refresh")}${button("logout", "logout")}</div></header>${demo ? `<div class="demo">${tr("demo")}</div>` : ""}<main id="content" class="content" tabindex="-1"></main></div></div>`;
  content();
  connectionView();
}
function connectionView() {
  const el = $("#connection");
  if (el)
    el.innerHTML = `<span class="badge ${connection === "online" ? "available" : "pending"}">${tr(connection)}</span> <small>${tr("synced")}: ${syncTime ? esc(stamp(syncTime)) : "—"}</small>`;
}
async function sync() {
  if (!authenticated || syncing || document.hidden) return;
  syncing = true;
  const epoch = sessionEpoch;
  const previous = new Set(reservations.map((r) => r.id));
  try {
    const [r, ta, s] = await Promise.all([
      api.admin(
        `reservations?from=${addDays(date, -42)}&to=${addDays(date, 42)}`,
      ),
      api.admin("tables"),
      api.admin("settings"),
    ]);
    if (!authenticated || epoch !== sessionEpoch) return;
    if (
      !Array.isArray(r.reservations) ||
      !Array.isArray(ta.tables) ||
      !s.settings?.hours
    )
      throw new window.LBN_API.ApiError("response");
    reservations = r.reservations.sort((a, b) =>
      (a.date + a.time).localeCompare(b.date + b.time),
    );
    tables = ta.tables;
    settings = s.settings;
    connection = "online";
    syncTime = new Date().toISOString();
    if (
      loaded &&
      reservations.some((r) => r.status === "pending" && !previous.has(r.id))
    )
      toast("newRequests");
    loaded = true;
    // Never replace an active form, search field or dialog during polling.
    if (!modal.open && !$("#content")?.contains(document.activeElement))
      content();
  } catch (e) {
    if (epoch !== sessionEpoch) return;
    connection = "offline";
    if (e.status === 401) {
      modal.close();
      loginError = t("unauthorized");
      login();
    } else toast(e.code || "server");
  } finally {
    syncing = false;
    connectionView();
  }
}
function openDialog(html) {
  lastFocus = document.activeElement;
  modal.innerHTML = html;
  modal.showModal();
}
modal.addEventListener(
  "close",
  () => lastFocus?.isConnected && lastFocus.focus(),
);
const header = (title) =>
  `<header><h2 id="modal-title">${esc(title)}</h2>${button("close", "close")}</header>`;
const field = (key, type, value, extra = "") =>
  `<label>${tr(key)}<input name="${key}" type="${type}" value="${esc(value)}" ${extra}></label>`;
function reservationForm(r) {
  const isNew = !r;
  r = r || {
    customer: { name: "", phone: "", email: "" },
    date,
    time: "19:00",
    partySize: 2,
    seatingPreference: "any",
    tableId: null,
    status: "confirmed",
    notes: "",
    source: "telephone",
    durationMinutes: settings.durationMinutes,
  };
  const key = crypto.randomUUID();
  openDialog(
    `${header(isNew ? t("new") : r.reference)}<form id="reservation-form" data-id="${esc(r.id || "")}" data-version="${esc(r.version || 0)}" data-key="${key}"><div class="form-grid">${field("name", "text", r.customer.name, 'required minlength="2" maxlength="120" autocomplete="off"')}${field("phone", "tel", r.customer.phone, 'required maxlength="30"')}${field("email", "email", r.customer.email || "", 'maxlength="254"')}${field("partySize", "number", r.partySize, 'required min="1" max="20"')}${field("date", "date", r.date, "required")}${field("time", "time", r.time, "required")}${field("duration", "number", r.durationMinutes || 90, 'required min="15" max="360" step="15"')}<label>${tr("preference")}<select name="seatingPreference">${options(
      ["any", "indoor", "terrace"].map((x) => [x, t(x)]),
      r.seatingPreference,
    )}</select></label><label>${tr("table")}<select name="tableId">${options([["", t("noTable")], ...tables.map((x) => [x.id, `${x.name} · ${t(x.area)} · ${x.maxCapacity}`])], r.tableId || "")}</select></label><label>${tr("status")}<select name="status">${options(
      statuses.map((x) => [x, t(x)]),
      r.status,
    )}</select></label><label>${tr("source")}<select name="source" ${isNew ? "" : "disabled"}>${options(
      [...new Set(["telephone", "walk_in", "manual", r.source])].map((x) => [
        x,
        t(x),
      ]),
      r.source,
    )}</select></label><label class="full">${tr("notes")}<textarea name="notes" maxlength="1000">${esc(r.notes)}</textarea></label></div><p class="error" role="alert"></p><div class="actions">${!isNew ? button("cancel", `cancel:${r.id}`, "danger") : ""}<button class="primary">${tr("save")}</button></div></form>${!isNew ? `<br><dl><dt>${tr("created")}</dt><dd>${esc(stamp(r.createdAt))}</dd><dt>${tr("source")}</dt><dd>${r.source === "demo" ? "Demo" : tr(r.source)}</dd></dl><br><h3>${tr("history")}</h3>${(r.history || []).map((h) => `<p>${esc(stamp(h.at))} · ${tr(h.status)}</p>`).join("") || `<p class="muted">${tr("empty")}</p>`}` : ""}`,
  );
}
function tableForm(table) {
  const x = table || {
    name: "",
    minCapacity: 1,
    maxCapacity: 4,
    area: "indoor",
    enabled: true,
  };
  openDialog(
    `${header(table ? x.name : t("newTable"))}<form id="table-form" data-id="${esc(x.id || "")}"><div class="form-grid">${field("name", "text", x.name, 'required maxlength="40"')}${field("min", "number", x.minCapacity, 'required min="1" max="100"')}${field("max", "number", x.maxCapacity, 'required min="1" max="100"')}<label>${tr("area")}<select name="area">${options(
      ["indoor", "terrace"].map((a) => [a, t(a)]),
      x.area,
    )}</select></label><label>${tr("enabled")}<input type="checkbox" name="enabled" ${x.enabled ? "checked" : ""}></label></div><p class="error" role="alert"></p><div class="actions">${x.id ? button("remove", `delete:${x.id}`, "danger") : ""}<button class="primary">${tr("save")}</button></div></form>`,
  );
}
async function detail(id) {
  try {
    const data = await api.admin("reservations/" + encodeURIComponent(id));
    reservationForm(data.reservation);
  } catch (e) {
    toast(e.code || "server");
    if (e.status === 401) {
      loginError = t("unauthorized");
      login();
    }
  }
}
function confirmation(kind, id) {
  openDialog(
    `${header(t(kind === "cancel" ? "confirmCancel" : "confirmDelete"))}<p>${tr(kind === "cancel" ? "cancel" : "remove")}</p><p class="error" role="alert"></p><div class="actions">${button("close", "close")}${button("yes", `execute-${kind}:${id}`, "primary")}</div>`,
  );
}
async function mutation(form, work) {
  const b = form.querySelector("button.primary");
  if (b) b.disabled = true;
  const err = form.querySelector(".error");
  if (err) err.textContent = "";
  try {
    await work();
    await sync();
    if (authenticated) content();
    if (modal.open) modal.close();
    toast("saved");
  } catch (e) {
    if (e.status === 401) {
      modal.close();
      loginError = t("unauthorized");
      login();
    } else if (err) err.textContent = errorText(e);
    else toast(e.code || "server");
  } finally {
    if (b) b.disabled = false;
  }
}
document.addEventListener("click", async (ev) => {
  const n = ev.target.closest("button");
  if (!n || n.disabled) return;
  if (n.dataset.nav) {
    section = n.dataset.nav;
    shell();
    return;
  }
  if (n.dataset.res) {
    await detail(n.dataset.res);
    return;
  }
  if (n.dataset.table) {
    tableForm(tables.find((x) => x.id === n.dataset.table));
    return;
  }
  if (n.dataset.view) {
    view = n.dataset.view;
    content();
    return;
  }
  if (n.dataset.date) {
    date = n.dataset.date;
    view = "day";
    content();
    await sync();
    return;
  }
  const a = n.dataset.action;
  if (!a) return;
  if (a === "health") {
    n.disabled = true;
    try {
      const result = await api.health();
      toast(result.publicBookingEnabled ? "online" : "bookingDisabled");
    } catch (e) {
      toast(e.code || "server");
    } finally {
      n.disabled = false;
    }
    return;
  }
  if (a === "theme") {
    document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem(
        "lbn-admin-theme",
        document.documentElement.classList.contains("dark") ? "dark" : "light",
      );
    } catch {}
    return;
  }
  if (a === "show") {
    const input = $("[name=code]");
    input.type = input.type === "password" ? "text" : "password";
    return;
  }
  if (a === "close") {
    modal.close();
    return;
  }
  if (a === "new") {
    reservationForm();
    return;
  }
  if (a === "newTable") {
    tableForm();
    return;
  }
  if (a === "logout") {
    n.disabled = true;
    try {
      await api.logout();
      reservations = [];
      tables = [];
      loaded = false;
      loginError = "";
      login();
    } catch (e) {
      toast(e.code || "server");
      n.disabled = false;
    }
    return;
  }
  if (a === "refresh") {
    await sync();
    return;
  }
  if (["prev", "next", "today"].includes(a)) {
    if (a === "today") date = today();
    else if (section === "calendar" && view === "month") {
      const d = new Date(date + "T12:00:00Z");
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() + (a === "prev" ? -1 : 1));
      date = d.toISOString().slice(0, 10);
    } else
      date = addDays(
        date,
        (a === "prev" ? -1 : 1) *
          (section === "calendar" && view === "week" ? 7 : 1),
      );
    content();
    await sync();
    return;
  }
  if (a.startsWith("cancel:") || a.startsWith("delete:")) {
    const [kind, id] = a.split(":");
    confirmation(kind, id);
    return;
  }
  if (a.startsWith("execute-")) {
    const [kind, id] = a.slice(8).split(":");
    await mutation(modal, () =>
      kind === "cancel"
        ? api.admin(`reservations/${encodeURIComponent(id)}`, "PATCH", {
            status: "cancelled",
            version: reservations.find((r) => r.id === id)?.version,
          })
        : api.admin(`tables/${encodeURIComponent(id)}`, "DELETE"),
    );
  }
});
document.addEventListener("change", (ev) => {
  const n = ev.target;
  if (n.id === "language") {
    lang = n.value;
    t = translator(lang);
    try {
      localStorage.setItem("lbn-admin-language", lang);
    } catch {}
    authenticated ? shell() : login();
    return;
  }
  if (n.id === "date") {
    if (!n.value) return;
    date = n.value;
    content();
    sync();
  }
  if (n.id === "status-filter") filter.status = n.value;
  if (n.id === "table-filter") filter.table = n.value;
  if (n.id === "time-filter") filter.time = n.value;
  if (["status-filter", "table-filter", "time-filter"].includes(n.id))
    $("#results").innerHTML = list(filtered());
  if (n.id === "table-time") {
    slot = n.value || "19:00";
    content();
  }
  if (n.dataset.order !== undefined) orders[+n.dataset.order].status = n.value;
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "search") {
    filter.q = ev.target.value;
    $("#results").innerHTML = list(filtered());
  }
});
document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  if (!f.reportValidity()) return;
  if (f.id === "login") {
    const b = f.querySelector("button.primary");
    b.disabled = true;
    let code = f.elements.code?.value;
    try {
      await api.login(code);
      code = "";
      f.reset();
      authenticated = true;
      loginError = "";
      shell();
      await sync();
    } catch (e) {
      loginError = t(
        e.code === "cookies"
          ? "cookies"
          : e.status === 401
            ? "wrongCode"
            : e.code || "server",
      );
      const input = f.elements.code;
      if (input) input.value = "";
      f.querySelector(".error").textContent = loginError;
    } finally {
      code = "";
      b.disabled = false;
    }
    return;
  }
  if (f.id === "reservation-form") {
    const data = new FormData(f),
      old = reservations.find((r) => r.id === f.dataset.id),
      payload = {
        customer: {
          name: data.get("name").trim(),
          phone: data.get("phone").trim(),
          email: data.get("email").trim() || null,
        },
        date: data.get("date"),
        time: data.get("time"),
        partySize: Number(data.get("partySize")),
        durationMinutes: Number(data.get("duration")),
        seatingPreference: data.get("seatingPreference"),
        tableId: data.get("tableId") || null,
        notes: data.get("notes"),
        status: data.get("status"),
        source: old?.source || data.get("source"),
        locale: lang,
      };
    if (!validateReservation(payload)) {
      f.querySelector(".error").textContent = t("validation");
      return;
    }
    if (f.dataset.id) payload.version = Number(f.dataset.version);
    const fingerprint = JSON.stringify(payload);
    if (f.dataset.fingerprint && f.dataset.fingerprint !== fingerprint)
      f.dataset.key = crypto.randomUUID();
    f.dataset.fingerprint = fingerprint;
    await mutation(f, () =>
      api.admin(
        "reservations" +
          (f.dataset.id ? "/" + encodeURIComponent(f.dataset.id) : ""),
        f.dataset.id ? "PATCH" : "POST",
        payload,
        f.dataset.key,
      ),
    );
  }
  if (f.id === "table-form") {
    const d = new FormData(f),
      body = {
        name: d.get("name").trim(),
        minCapacity: Number(d.get("min")),
        maxCapacity: Number(d.get("max")),
        area: d.get("area"),
        enabled: d.has("enabled"),
      };
    if (body.maxCapacity < body.minCapacity) {
      f.querySelector(".error").textContent = t("validation");
      return;
    }
    await mutation(f, () =>
      api.admin(
        "tables" + (f.dataset.id ? "/" + encodeURIComponent(f.dataset.id) : ""),
        f.dataset.id ? "PATCH" : "POST",
        body,
        crypto.randomUUID(),
      ),
    );
  }
  if (f.id === "settings-form")
    await mutation(f, () =>
      api.admin("settings", "PATCH", {
        durationMinutes: Number(new FormData(f).get("durationMinutes")),
      }),
    );
});
addEventListener("online", () => sync());
addEventListener("offline", () => {
  connection = "offline";
  connectionView();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) sync();
});
setInterval(() => sync(), Math.max(5000, CONFIG.REFRESH_INTERVAL_MS || 15000));
login();
if (!demo) {
  try {
    await api.session();
    authenticated = true;
    shell();
    await sync();
  } catch (e) {
    if (e.status !== 401) {
      loginError = errorText(e);
      login();
    }
  }
}
