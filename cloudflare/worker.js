
// Same-origin staff dashboard. Read only the explicitly listed static assets from the pinned public repository revision.
const STAFF_ORIGIN = "https://bella-napoli-api.stranoanto79.workers.dev";
const STAFF_FILES = {"/gestione/":"text/html; charset=utf-8","/gestione/index.html":"text/html; charset=utf-8","/configuration/site.config.js":"text/javascript; charset=utf-8","/services/api.js":"text/javascript; charset=utf-8","/gestione/config/config.js":"text/javascript; charset=utf-8","/gestione/assets/js/app.js":"text/javascript; charset=utf-8","/gestione/assets/js/i18n.js":"text/javascript; charset=utf-8","/gestione/assets/js/domain.js":"text/javascript; charset=utf-8","/gestione/assets/css/app.css":"text/css; charset=utf-8","/assets/icons/favicon.svg":"image/svg+xml","/assets/logos/logo-principale-chiaro.svg":"image/svg+xml","/assets/fonts/hanken-grotesk.woff2":"font/woff2","/assets/fonts/bodoni-moda.woff2":"font/woff2"};
const STAFF_SOURCE = "https://raw.githubusercontent.com/gattomorto24/la-bella-napoli-konstanz/446b57d6a08a76f7ee13c0e42daf80860e01e521";
async function staffAsset(request) {
  const u = new URL(request.url);
  if (u.origin !== STAFF_ORIGIN || !["GET","HEAD"].includes(request.method)) return null;
  if (u.pathname === "/gestione") return Response.redirect(STAFF_ORIGIN + "/gestione/", 302);
  if (!Object.hasOwn(STAFF_FILES,u.pathname)) return null;
  const path = u.pathname === "/gestione/" ? "/gestione/index.html" : u.pathname;
  const upstream = await fetch(STAFF_SOURCE + path, { method: request.method, redirect: "error", headers: { "Accept": "*/*" } });
  if (!upstream.ok) return new Response("Asset unavailable", {status:502});
  const headers = {"Content-Type":STAFF_FILES[u.pathname],"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'","X-Frame-Options":"DENY"};
  if (path === "/gestione/assets/js/app.js" && request.method === "GET") {
    const source = (await upstream.text()).replace('new URL(CONFIG.API_BASE_URL || location.origin).hostname.endsWith(".workers.dev")','new URL(CONFIG.API_BASE_URL || location.origin).origin !== location.origin && new URL(CONFIG.API_BASE_URL || location.origin).hostname.endsWith(".workers.dev")');
    return new Response(source,{headers});
  }
  return new Response(upstream.body,{headers});
}
/* Cloudflare Workers + D1. No credentials, real bookings or table fixtures in source. */
const STATES = [
  "pending",
  "confirmed",
  "seated",
  "completed",
  "cancelled",
  "no_show",
];
const ACTIVE = new Set(["pending", "confirmed", "seated"]);
const COOKIE = "__Host-lbn_session";
const MAX_BODY = 16384;
class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}
const fail = (status, code) => {
  throw new HttpError(status, code);
};
const now = () => Math.floor(Date.now() / 1000);
const hash = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
const random = () => {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
};
async function equal(a, b) {
  const x = await hash(a),
    y = await hash(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
const stmt = (env, sql, ...args) => env.DB.prepare(sql).bind(...args);
async function rows(env, sql, ...args) {
  return (await stmt(env, sql, ...args).all()).results;
}
async function one(env, sql, ...args) {
  return stmt(env, sql, ...args).first();
}
async function settings(env) {
  const value = await one(env, "SELECT value FROM lbn_settings WHERE id=1");
  if (!value) fail(503, "configuration");
  return JSON.parse(value.value);
}
function berlin() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    minute: Number(p.hour) * 60 + Number(p.minute),
  };
}
const dateValid = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s + "T12:00:00Z")) &&
  new Date(s + "T12:00:00Z").toISOString().slice(0, 10) === s;
const minute = (s) => {
  if (typeof s !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(s))
    fail(400, "validation");
  return Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
};
function opening(s, date) {
  const ex = s.hours.exceptions.find((x) => x.date === date);
  return ex
    ? ex.closed
      ? null
      : ex.open
    : s.hours.week[new Date(date + "T12:00:00Z").getUTCDay()];
}
function withinService(s, date, time, duration) {
  const h = opening(s, date);
  if (!h) return false;
  const start = minute(time);
  return start >= minute(h[0]) && start + duration <= minute(h[1]);
}
function text(v, max, required = false) {
  if (typeof v !== "string" || v.length > max || (required && !v.trim()))
    fail(400, "validation");
  return v.trim();
}
async function body(request) {
  if (
    !request.headers
      .get("Content-Type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    fail(400, "validation");
  const reader = request.body?.getReader();
  if (!reader) fail(400, "validation");
  let size = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BODY) {
      await reader.cancel();
      fail(413, "validation");
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(size);
  let pos = 0;
  for (const chunk of chunks) {
    buf.set(chunk, pos);
    pos += chunk.length;
  }
  let data;
  try {
    data = JSON.parse(new TextDecoder().decode(buf));
  } catch {
    fail(400, "validation");
  }
  if (!data || Array.isArray(data) || typeof data !== "object")
    fail(400, "validation");
  return data;
}
function reservation(row) {
  if (!row) return null;
  return {
    id: row.id,
    reference: row.reference,
    customer: { name: row.name, phone: row.phone, email: row.email },
    date: row.date,
    time: row.time,
    partySize: row.partySize,
    seatingPreference: row.seatingPreference,
    tableId: row.tableId,
    notes: row.notes,
    status: row.status,
    source: row.source,
    locale: row.locale,
    durationMinutes: row.durationMinutes,
    createdAt: row.createdAt,
    version: row.version,
    history: JSON.parse(row.history),
  };
}
function table(row) {
  return { ...row, enabled: !!row.enabled };
}
function validateReservation(input, s, { publicRequest = false } = {}) {
  const customer = input.customer;
  if (!customer || typeof customer !== "object") fail(400, "validation");
  const name = text(customer.name, 120, true),
    phone = text(customer.phone, 30, true),
    email =
      customer.email == null || customer.email === ""
        ? null
        : text(customer.email, 254);
  if (
    name.length < 2 ||
    !/^\+?[\d\s()/.-]{6,30}$/.test(phone) ||
    phone.replace(/\D/g, "").length < 6 ||
    (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  )
    fail(400, "validation");
  if (
    !dateValid(input.date) ||
    !Number.isInteger(input.partySize) ||
    input.partySize < 1 ||
    input.partySize > 20
  )
    fail(400, "validation");
  const startMinute = minute(input.time),
    durationMinutes = publicRequest
      ? s.durationMinutes
      : (input.durationMinutes ?? s.durationMinutes);
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 15 ||
    durationMinutes > 360 ||
    startMinute + durationMinutes > 1440
  )
    fail(400, "validation");
  const status = publicRequest ? "pending" : (input.status ?? "confirmed"),
    source = publicRequest ? "website" : (input.source ?? "manual");
  if (
    !STATES.includes(status) ||
    !["website", "telephone", "walk_in", "manual"].includes(source) ||
    !["de", "it", "en"].includes(input.locale ?? "de") ||
    !["any", "indoor", "terrace"].includes(input.seatingPreference)
  )
    fail(400, "validation");
  const local = berlin();
  if (
    ACTIVE.has(status) &&
    !withinService(s, input.date, input.time, durationMinutes)
  )
    fail(409, "conflict");
  if (
    publicRequest &&
    (input.date < local.date ||
      input.date >
        new Date(Date.parse(local.date + "T12:00:00Z") + 90 * 86400000)
          .toISOString()
          .slice(0, 10) ||
      (input.date === local.date && startMinute <= local.minute) ||
      startMinute % 15 !== 0)
  )
    fail(400, "validation");
  const tableId = input.tableId == null ? null : text(input.tableId, 80, true);
  return {
    customer: { name, phone, email },
    date: input.date,
    time: input.time,
    startMinute,
    partySize: input.partySize,
    seatingPreference: input.seatingPreference,
    tableId: publicRequest ? null : tableId,
    notes: text(input.notes ?? "", 1000),
    status,
    source,
    locale: input.locale ?? "de",
    durationMinutes,
  };
}
function validateSettings(input, current) {
  if (Object.keys(input).some((k) => k !== "durationMinutes"))
    fail(400, "validation");
  const n = input.durationMinutes;
  if (!Number.isInteger(n) || n < 15 || n > 360 || n % 15)
    fail(400, "validation");
  return { ...current, durationMinutes: n };
}
function validateTable(d) {
  const name = text(d.name, 40, true);
  if (
    !Number.isInteger(d.minCapacity) ||
    !Number.isInteger(d.maxCapacity) ||
    d.minCapacity < 1 ||
    d.maxCapacity < d.minCapacity ||
    d.maxCapacity > 100 ||
    !["indoor", "terrace"].includes(d.area) ||
    typeof d.enabled !== "boolean"
  )
    fail(400, "validation");
  return {
    name,
    min: d.minCapacity,
    max: d.maxCapacity,
    area: d.area,
    enabled: d.enabled ? 1 : 0,
  };
}
function origins(env) {
  return ((env.ALLOWED_ORIGINS || "https://labella-napoli.eu") + "," + STAFF_ORIGIN)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
function requireOrigin(request, env) {
  if (!origins(env).includes(request.headers.get("Origin")))
    fail(403, "forbidden");
}
async function rate(request, env, scope, limit, seconds) {
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const key = await hash(`${scope}|${ip}|${env.ADMIN_ACCESS_CODE}`),
    expires = now() + seconds;
  const row = await stmt(
    env,
    `INSERT INTO lbn_rate(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires<=? THEN 1 ELSE count+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING count,expires`,
    key,
    expires,
    now(),
    now(),
  ).first();
  if (row.count > limit)
    throw Object.assign(new HttpError(429, "rate"), {
      retryAfter: Math.max(1, row.expires - now()),
    });
}
async function session(request, env) {
  const value = request.headers
    .get("Cookie")
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(COOKIE + "="))
    ?.slice(COOKIE.length + 1);
  if (!value || !/^[a-f0-9]{64}$/.test(value)) fail(401, "unauthorized");
  const key = await hash(value),
    s = await one(
      env,
      "SELECT hash,csrf,expires FROM lbn_sessions WHERE hash=? AND expires>?",
      key,
      now(),
    );
  if (!s) fail(401, "unauthorized");
  return s;
}
async function csrf(request, env, s) {
  requireOrigin(request, env);
  if (!(await equal(request.headers.get("X-CSRF-Token") || "", s.csrf)))
    fail(403, "forbidden");
}
async function freeTables(
  env,
  date,
  time,
  duration,
  partySize,
  preference = "any",
) {
  const start = minute(time);
  return rows(
    env,
    `SELECT t.* FROM lbn_tables t WHERE t.enabled=1 AND ? BETWEEN t.minCapacity AND t.maxCapacity AND (?='any' OR t.area=?) AND NOT EXISTS(SELECT 1 FROM lbn_reservations r WHERE r.tableId=t.id AND r.date=? AND r.status IN ('pending','confirmed','seated') AND r.startMinute<? AND ?<r.startMinute+r.durationMinutes) ORDER BY t.maxCapacity,t.name`,
    partySize,
    preference,
    preference,
    date,
    start + duration,
    start,
  );
}
function idempotencyKey(request) {
  const key = request.headers.get("Idempotency-Key");
  if (!key || !/^[a-zA-Z0-9_-]{16,100}$/.test(key)) fail(400, "validation");
  return key;
}
async function replay(env, key, fingerprint) {
  const stored = await one(
    env,
    "SELECT fingerprint,response FROM lbn_idempotency WHERE key=? AND expires>?",
    key,
    now(),
  );
  if (!stored) return null;
  if (stored.fingerprint !== fingerprint) fail(409, "conflict");
  return JSON.parse(stored.response);
}
async function create(request, env, input, publicRequest) {
  const s = await settings(env),
    data = validateReservation(input, s, { publicRequest }),
    key = (publicRequest ? "public:" : "admin:") + idempotencyKey(request),
    fingerprint = await hash(JSON.stringify(data));
  let existing = await replay(env, key, fingerprint);
  if (existing) return existing;
  if (publicRequest) {
    const available = await freeTables(
      env,
      data.date,
      data.time,
      data.durationMinutes,
      data.partySize,
      data.seatingPreference,
    );
    if (!available.length) fail(409, "conflict");
    data.tableId = available[0].id;
  }
  const id = crypto.randomUUID(),
    createdAt = new Date().toISOString(),
    reference =
      "BN-" +
      crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase(),
    history = [{ at: createdAt, status: data.status }];
  const record = { ...data, id, reference, createdAt, version: 1, history },
    response = {
      success: true,
      reservation: publicRequest
        ? { id, reference, status: "pending" }
        : record,
    };
  delete record.startMinute;
  try {
    await env.DB.batch([
      stmt(
        env,
        `INSERT INTO lbn_reservations(id,reference,name,phone,email,date,time,startMinute,partySize,seatingPreference,tableId,notes,status,source,locale,durationMinutes,createdAt,version,history) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`,
        id,
        reference,
        data.customer.name,
        data.customer.phone,
        data.customer.email,
        data.date,
        data.time,
        data.startMinute,
        data.partySize,
        data.seatingPreference,
        data.tableId,
        data.notes,
        data.status,
        data.source,
        data.locale,
        data.durationMinutes,
        createdAt,
        JSON.stringify(history),
      ),
      stmt(
        env,
        "INSERT INTO lbn_idempotency(key,fingerprint,reservationId,expires,response) VALUES(?,?,?,?,?)",
        key,
        fingerprint,
        id,
        now() + 86400,
        JSON.stringify(response),
      ),
    ]);
  } catch (e) {
    existing = await replay(env, key, fingerprint);
    if (existing) return existing;
    throw e;
  }
  return response;
}
async function route(request, env) {
  const url = new URL(request.url),
    path = url.pathname,
    method = request.method;
  if (path === "/v1/health" && method === "GET") {
    const schema = await one(
      env,
      "SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('lbn_settings','lbn_sessions','lbn_rate','lbn_tables','lbn_reservations','lbn_idempotency')",
    );
    if (schema.n !== 6) fail(503, "configuration");
    return {
      success: true,
      service: "bella-napoli-api",
      schema: "lbn-v1",
      publicBookingEnabled: env.PUBLIC_BOOKING_ENABLED === "true",
    };
  }
  if (!env.ADMIN_ACCESS_CODE) fail(503, "configuration");
  if (path === "/v1/auth/login" && method === "POST") {
    requireOrigin(request, env);
    await rate(request, env, "login", 8, 900);
    const input = await body(request),
      code = text(input.code, 128, true);
    if (!(await equal(code, env.ADMIN_ACCESS_CODE))) fail(401, "unauthorized");
    const token = random(),
      csrfToken = random(),
      expires =
        now() +
        Math.max(1, Math.min(24, Number(env.SESSION_HOURS) || 8)) * 3600;
    const old = request.headers
      .get("Cookie")
      ?.split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(COOKIE + "="))
      ?.slice(COOKIE.length + 1);
    const statements = [
      stmt(
        env,
        "INSERT INTO lbn_sessions(hash,csrf,expires) VALUES(?,?,?)",
        await hash(token),
        csrfToken,
        expires,
      ),
    ];
    if (old)
      statements.push(
        stmt(env, "DELETE FROM lbn_sessions WHERE hash=?", await hash(old)),
      );
    await env.DB.batch(statements);
    return {
      data: { success: true, csrfToken },
      headers: {
        "Set-Cookie": `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${expires - now()}`,
      },
    };
  }
  if (path === "/v1/auth/session" && method === "GET") {
    const s = await session(request, env);
    return { success: true, csrfToken: s.csrf };
  }
  if (path === "/v1/auth/logout" && method === "POST") {
    const s = await session(request, env);
    await csrf(request, env, s);
    await stmt(env, "DELETE FROM lbn_sessions WHERE hash=?", s.hash).run();
    return {
      data: { success: true },
      headers: {
        "Set-Cookie": `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`,
      },
    };
  }
  if (path === "/v1/availability" && method === "GET") {
    await rate(request, env, "availability", 120, 60);
    const date = url.searchParams.get("date"),
      partySize = Number(url.searchParams.get("partySize"));
    if (
      !dateValid(date) ||
      !Number.isInteger(partySize) ||
      partySize < 1 ||
      partySize > 20
    )
      fail(400, "validation");
    if (env.PUBLIC_BOOKING_ENABLED !== "true")
      return { success: true, slots: [], publicBookingEnabled: false };
    const s = await settings(env),
      hours = opening(s, date),
      slots = [],
      local = berlin();
    // One bounded query per date, not a query per slot (D1 free tier).
    const allTables = await rows(
        env,
        "SELECT * FROM lbn_tables WHERE enabled=1 AND ? BETWEEN minCapacity AND maxCapacity",
        partySize,
      ),
      rs = await rows(
        env,
        "SELECT tableId,startMinute,durationMinutes FROM lbn_reservations WHERE date=? AND status IN ('pending','confirmed','seated')",
        date,
      );
    if (
      hours &&
      date >= local.date &&
      date <=
        new Date(Date.parse(local.date + "T12:00:00Z") + 90 * 86400000)
          .toISOString()
          .slice(0, 10)
    )
      for (
        let m = minute(hours[0]);
        m + s.durationMinutes <= minute(hours[1]);
        m += 15
      ) {
        if (date === local.date && m <= local.minute) continue;
        slots.push({
          time:
            String(Math.floor(m / 60)).padStart(2, "0") +
            ":" +
            String(m % 60).padStart(2, "0"),
          available: allTables.some(
            (t) =>
              !rs.some(
                (r) =>
                  r.tableId === t.id &&
                  r.startMinute < m + s.durationMinutes &&
                  m < r.startMinute + r.durationMinutes,
              ),
          ),
        });
      }
    return { success: true, slots, publicBookingEnabled: true };
  }
  if (path === "/v1/reservations" && method === "POST") {
    if (env.PUBLIC_BOOKING_ENABLED !== "true") fail(503, "booking_disabled");
    requireOrigin(request, env);
    await rate(request, env, "booking", 6, 3600);
    return create(request, env, await body(request), true);
  }
  if (!path.startsWith("/v1/admin/")) fail(404, "missing");
  const auth = await session(request, env);
  if (method !== "GET") await csrf(request, env, auth);
  await rate(request, env, "admin", 240, 60);
  if (path === "/v1/admin/settings") {
    const current = await settings(env);
    if (method === "GET") return { success: true, settings: current };
    if (method === "PATCH") {
      const next = validateSettings(await body(request), current);
      await stmt(
        env,
        "UPDATE lbn_settings SET value=? WHERE id=1",
        JSON.stringify(next),
      ).run();
      return { success: true, settings: next };
    }
    fail(405, "method");
  }
  if (path === "/v1/admin/dashboard" && method === "GET") {
    const date = url.searchParams.get("date") || berlin().date;
    if (!dateValid(date)) fail(400, "validation");
    const list = await rows(
      env,
      "SELECT status,partySize FROM lbn_reservations WHERE date=?",
      date,
    );
    return {
      success: true,
      dashboard: {
        date,
        reservations: list.length,
        covers: list
          .filter((r) => ACTIVE.has(r.status))
          .reduce((n, r) => n + r.partySize, 0),
        pending: list.filter((r) => r.status === "pending").length,
        confirmed: list.filter((r) => r.status === "confirmed").length,
        seated: list.filter((r) => r.status === "seated").length,
      },
    };
  }
  if (path === "/v1/admin/export" && method === "GET") {
    const from = url.searchParams.get("from"),
      to = url.searchParams.get("to");
    if (
      !dateValid(from) ||
      !dateValid(to) ||
      from > to ||
      (Date.parse(to) - Date.parse(from)) / 86400000 > 90
    )
      fail(400, "validation");
    const exported = await rows(
      env,
      "SELECT * FROM lbn_reservations WHERE date BETWEEN ? AND ? ORDER BY date,time LIMIT 10001",
      from,
      to,
    );
    if (exported.length > 10000) fail(413, "range_too_large");
    return { success: true, reservations: exported.map(reservation) };
  }
  const match = path.match(
    /^\/v1\/admin\/(reservations|tables)(?:\/([a-zA-Z0-9_-]{1,80}))?$/,
  );
  if (!match) fail(404, "missing");
  const [, resource, id] = match;
  if (resource === "tables") {
    if (method === "GET" && !id)
      return {
        success: true,
        tables: (await rows(env, "SELECT * FROM lbn_tables ORDER BY name")).map(
          table,
        ),
      };
    if (method === "POST" && !id) {
      const t = validateTable(await body(request)),
        id = crypto.randomUUID();
      await stmt(
        env,
        "INSERT INTO lbn_tables(id,name,minCapacity,maxCapacity,area,enabled) VALUES(?,?,?,?,?,?)",
        id,
        t.name,
        t.min,
        t.max,
        t.area,
        t.enabled,
      ).run();
      return {
        success: true,
        table: table(await one(env, "SELECT * FROM lbn_tables WHERE id=?", id)),
      };
    }
    if (id) {
      const old = await one(env, "SELECT * FROM lbn_tables WHERE id=?", id);
      if (!old) fail(404, "missing");
      if (method === "PATCH") {
        const t = validateTable({ ...table(old), ...(await body(request)) });
        await stmt(
          env,
          "UPDATE lbn_tables SET name=?,minCapacity=?,maxCapacity=?,area=?,enabled=? WHERE id=?",
          t.name,
          t.min,
          t.max,
          t.area,
          t.enabled,
          id,
        ).run();
        return {
          success: true,
          table: table(
            await one(env, "SELECT * FROM lbn_tables WHERE id=?", id),
          ),
        };
      }
      if (method === "DELETE") {
        await stmt(env, "DELETE FROM lbn_tables WHERE id=?", id).run();
        return { success: true };
      }
    }
    fail(405, "method");
  }
  if (method === "GET" && !id) {
    const from = url.searchParams.get("from") || berlin().date,
      to = url.searchParams.get("to") || from;
    if (
      !dateValid(from) ||
      !dateValid(to) ||
      from > to ||
      (Date.parse(to) - Date.parse(from)) / 86400000 > 90
    )
      fail(400, "validation");
    const result = await rows(
      env,
      "SELECT * FROM lbn_reservations WHERE date BETWEEN ? AND ? ORDER BY date,time LIMIT 10001",
      from,
      to,
    );
    if (result.length > 10000) fail(413, "range_too_large");
    return { success: true, reservations: result.map(reservation) };
  }
  if (method === "POST" && !id)
    return create(request, env, await body(request), false);
  if (!id) fail(405, "method");
  const old = await one(env, "SELECT * FROM lbn_reservations WHERE id=?", id);
  if (!old) fail(404, "missing");
  if (method === "GET") return { success: true, reservation: reservation(old) };
  if (method === "DELETE") {
    // Explicit erasure, distinct from cancellation; never erase an active booking.
    const data = await body(request);
    if (
      data.confirmReference !== old.reference ||
      data.version !== old.version ||
      ACTIVE.has(old.status)
    )
      fail(409, "conflict");
    const erased = await stmt(
      env,
      "DELETE FROM lbn_reservations WHERE id=? AND version=? AND status NOT IN ('pending','confirmed','seated') RETURNING id",
      id,
      data.version,
    ).first();
    if (!erased) fail(409, "conflict");
    return { success: true };
  }
  if (method === "PATCH") {
    const data = await body(request);
    if (!Number.isInteger(data.version) || data.version !== old.version)
      fail(409, "conflict");
    if (data.source !== undefined && data.source !== old.source)
      fail(400, "validation");
    const next = validateReservation(
      { ...reservation(old), ...data },
      await settings(env),
    );
    const transitions = {
      pending: ["pending", "confirmed", "cancelled", "no_show", "seated"],
      confirmed: ["confirmed", "seated", "cancelled", "no_show"],
      seated: ["seated", "completed", "cancelled"],
      completed: ["completed"],
      cancelled: ["cancelled"],
      no_show: ["no_show"],
    };
    if (!transitions[old.status].includes(next.status)) fail(409, "conflict");
    const history = [
      ...JSON.parse(old.history),
      { at: new Date().toISOString(), status: next.status },
    ];
    const result = await stmt(
      env,
      `UPDATE lbn_reservations SET name=?,phone=?,email=?,date=?,time=?,startMinute=?,partySize=?,seatingPreference=?,tableId=?,notes=?,status=?,durationMinutes=?,locale=?,history=?,version=version+1 WHERE id=? AND version=?`,
      next.customer.name,
      next.customer.phone,
      next.customer.email,
      next.date,
      next.time,
      next.startMinute,
      next.partySize,
      next.seatingPreference,
      next.tableId,
      next.notes,
      next.status,
      next.durationMinutes,
      next.locale,
      JSON.stringify(history),
      id,
      data.version,
    ).run();
    if (result.meta.changes !== 1) fail(409, "conflict");
    return {
      success: true,
      reservation: reservation(
        await one(env, "SELECT * FROM lbn_reservations WHERE id=?", id),
      ),
    };
  }
  fail(405, "method");
}
export default {
  async fetch(request, env) {
    const asset = await staffAsset(request).catch(() => new Response("Asset unavailable", {status:502}));
    if (asset) return asset;
    const origin = request.headers.get("Origin"),
      allowed = origins(env).includes(origin),
      headers = {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        Vary: "Origin",
        "Referrer-Policy": "no-referrer",
      };
    if (allowed)
      Object.assign(headers, {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
        "Access-Control-Allow-Headers":
          "Content-Type,X-CSRF-Token,Idempotency-Key",
        "Access-Control-Expose-Headers": "Retry-After",
        "Access-Control-Max-Age": "600",
      });
    try {
      if (origin && !allowed) fail(403, "forbidden");
      if (request.method === "OPTIONS") {
        if (!allowed) fail(403, "forbidden");
        return new Response(null, { status: 204, headers });
      }
      const result = await route(request, env);
      return Response.json(result.data || result, {
        headers: { ...headers, ...(result.headers || {}) },
      });
    } catch (e) {
      let status = e.status || 500,
        code = e.code || "server";
      if (!e.status) {
        const message = String(e.message);
        if (
          /table_conflict|UNIQUE constraint|FOREIGN KEY constraint/.test(
            message,
          )
        ) {
          status = 409;
          code = "conflict";
        }
      }
      if (e.retryAfter) headers["Retry-After"] = String(e.retryAfter);
      return Response.json(
        { success: false, error: { code } },
        { status, headers },
      );
    }
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      env.DB.batch([
        stmt(env, "DELETE FROM lbn_sessions WHERE expires<=?", now()),
        stmt(env, "DELETE FROM lbn_rate WHERE expires<=?", now()),
        stmt(env, "DELETE FROM lbn_idempotency WHERE expires<=?", now()),
      ]),
    );
  },
};
