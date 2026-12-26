import { test } from "node:test";
import assert from "node:assert/strict";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import fs from "node:fs/promises";
const origin = "https://labella-napoli.eu";
const config = {
  modules: true,
  scriptPath: "cloudflare/worker.js",
  compatibilityDate: "2026-01-01",
  d1Databases: { DB: "test-db" },
  bindings: {
    ADMIN_ACCESS_CODE: "fictional-local-only-test-code",
    ALLOWED_ORIGINS: origin,
    PUBLIC_BOOKING_ENABLED: "false",
  },
};
const migration = await fs.readFile(
  "cloudflare/migrations/0001_booking.sql",
  "utf8",
);
// D1 exec accepts one complete statement per line. Keep trigger blocks intact.
function statements(sql) {
  const result = [];
  let current = "",
    trigger = false;
  for (const line of sql.split("\n")) {
    if (line.trim().startsWith("--")) continue;
    current += line + "\n";
    if (/^CREATE TRIGGER/i.test(current.trim())) trigger = true;
    if (
      (trigger && /^END;/.test(line.trim())) ||
      (!trigger && line.trim().endsWith(";"))
    ) {
      result.push(current);
      current = "";
      trigger = false;
    }
  }
  return result;
}
async function setup(bindings = {}) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      ...config,
      bindings: { ...config.bindings, ...bindings },
    }),
  );
  const db = await mf.getD1Database("DB");
  for (const sql of statements(migration)) await db.prepare(sql).run();
  return { mf, db };
}
async function request(
  mf,
  path,
  { method = "GET", data, cookie, csrf, key, source = origin } = {},
) {
  const headers = { Origin: source };
  if (data !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;
  if (csrf) headers["X-CSRF-Token"] = csrf;
  if (key) headers["Idempotency-Key"] = key;
  const response = await mf.dispatchFetch(
    "https://api.labella-napoli.eu" + path,
    {
      method,
      headers,
      body: data === undefined ? undefined : JSON.stringify(data),
    },
  );
  return {
    response,
    data: response.status === 204 ? null : await response.json(),
  };
}
async function login(mf) {
  const r = await request(mf, "/v1/auth/login", {
    method: "POST",
    data: { code: config.bindings.ADMIN_ACCESS_CODE },
  });
  assert.equal(r.response.status, 200);
  assert.ok(r.data.csrfToken);
  const setCookie = r.response.headers.get("Set-Cookie");
  for (const x of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/"])
    assert.ok(setCookie.includes(x));
  return { cookie: setCookie.split(";")[0], csrf: r.data.csrfToken };
}
const booking = {
  customer: { name: "Fictional Test", phone: "+49 000 000000", email: null },
  date: "2027-01-15",
  time: "19:00",
  partySize: 2,
  seatingPreference: "indoor",
  notes: "",
  locale: "de",
  source: "telephone",
  status: "confirmed",
  durationMinutes: 90,
};
test("Worker D1: auth, CORS, CSRF, full CRUD, conflicts, versions, export/erasure, logout", async () => {
  const { mf, db } = await setup();
  try {
    assert.equal(
      (await request(mf, "/v1/health")).data.publicBookingEnabled,
      false,
    );
    assert.equal((await request(mf, "/v1/admin/tables")).response.status, 401);
    assert.equal(
      (
        await request(mf, "/v1/auth/login", {
          method: "POST",
          data: { code: "wrong" },
        })
      ).response.status,
      401,
    );
    assert.equal(
      (await request(mf, "/v1/health", { source: "https://evil.example" }))
        .response.status,
      403,
    );
    assert.equal(
      (await request(mf, "/v1/admin/tables", { method: "OPTIONS" })).response
        .status,
      204,
    );
    const auth = await login(mf);
    assert.equal(
      (await request(mf, "/v1/auth/session", auth)).response.status,
      200,
    );
    assert.equal(
      (
        await request(mf, "/v1/admin/tables", {
          ...auth,
          csrf: "",
          method: "POST",
          data: {},
        })
      ).response.status,
      403,
    );
    let result = await request(mf, "/v1/admin/tables", {
      ...auth,
      method: "POST",
      data: {
        name: "Fictional T1",
        minCapacity: 1,
        maxCapacity: 4,
        area: "indoor",
        enabled: true,
      },
    });
    assert.equal(result.response.status, 200);
    const tableId = result.data.table.id;
    const input = { ...booking, tableId };
    result = await request(mf, "/v1/admin/reservations", {
      ...auth,
      method: "POST",
      data: input,
      key: "fictional-key-0001",
    });
    assert.equal(result.response.status, 200);
    const first = result.data.reservation;
    assert.ok(first.id);
    assert.equal(first.version, 1);
    const repeat = await request(mf, "/v1/admin/reservations", {
      ...auth,
      method: "POST",
      data: input,
      key: "fictional-key-0001",
    });
    assert.equal(repeat.data.reservation.id, first.id);
    assert.equal(
      (
        await request(mf, "/v1/admin/reservations", {
          ...auth,
          method: "POST",
          data: { ...input, notes: "changed" },
          key: "fictional-key-0001",
        })
      ).response.status,
      409,
    );
    assert.equal(
      (
        await request(mf, "/v1/admin/reservations", {
          ...auth,
          method: "POST",
          data: input,
          key: "fictional-key-0002",
        })
      ).response.status,
      409,
    );
    assert.equal(
      (
        await request(mf, `/v1/admin/tables/${tableId}`, {
          ...auth,
          method: "DELETE",
        })
      ).response.status,
      409,
    );
    assert.equal(
      (
        await request(mf, `/v1/admin/tables/${tableId}`, {
          ...auth,
          method: "PATCH",
          data: { maxCapacity: 1 },
        })
      ).response.status,
      409,
    );
    const patch = await request(mf, `/v1/admin/reservations/${first.id}`, {
      ...auth,
      method: "PATCH",
      data: { status: "seated", version: 1 },
    });
    assert.equal(patch.data.reservation.version, 2);
    assert.equal(
      (
        await request(mf, `/v1/admin/reservations/${first.id}`, {
          ...auth,
          method: "PATCH",
          data: { status: "cancelled", version: 1 },
        })
      ).response.status,
      409,
    );
    result = await request(mf, `/v1/admin/reservations/${first.id}`, {
      ...auth,
      method: "PATCH",
      data: { status: "completed", version: 2 },
    });
    assert.equal(result.data.reservation.history.length, 3);
    result = await request(
      mf,
      "/v1/admin/export?from=2027-01-01&to=2027-01-31",
      auth,
    );
    assert.equal(result.data.reservations.length, 1);
    assert.equal(
      (
        await request(mf, `/v1/admin/reservations/${first.id}`, {
          ...auth,
          method: "DELETE",
          data: { version: 3, confirmReference: "wrong" },
        })
      ).response.status,
      409,
    );
    assert.equal(
      (
        await request(mf, `/v1/admin/reservations/${first.id}`, {
          ...auth,
          method: "DELETE",
          data: { version: 3, confirmReference: first.reference },
        })
      ).response.status,
      200,
    );
    assert.equal(
      (await db.prepare("SELECT count(*) n FROM lbn_idempotency").first()).n,
      0,
    );
    assert.equal(
      (
        await request(mf, `/v1/admin/tables/${tableId}`, {
          ...auth,
          method: "DELETE",
        })
      ).response.status,
      200,
    );
    result = await request(mf, "/v1/admin/settings", {
      ...auth,
      method: "PATCH",
      data: { durationMinutes: 120 },
    });
    assert.equal(result.data.settings.durationMinutes, 120);
    assert.equal(
      (await request(mf, "/v1/auth/logout", { ...auth, method: "POST" }))
        .response.status,
      200,
    );
    assert.equal(
      (await request(mf, "/v1/auth/session", auth)).response.status,
      401,
    );
    assert.equal(
      (
        await request(mf, "/v1/reservations", {
          method: "POST",
          data: booking,
          key: "fictional-key-0003",
        })
      ).response.status,
      503,
    );
  } finally {
    await mf.dispose();
  }
});
test("Worker D1: public validation, availability, pending receipt, duplicate prevention and concurrent assignment", async () => {
  const { mf, db } = await setup({ PUBLIC_BOOKING_ENABLED: "true" });
  try {
    const auth = await login(mf);
    const t = await request(mf, "/v1/admin/tables", {
      ...auth,
      method: "POST",
      data: {
        name: "Fictional T1",
        minCapacity: 1,
        maxCapacity: 4,
        area: "indoor",
        enabled: true,
      },
    });
    assert.ok(t.data.table.id);
    let availability = await request(
      mf,
      "/v1/availability?date=2027-01-15&partySize=2",
    );
    assert.equal(
      availability.data.slots.find((s) => s.time === "19:00").available,
      true,
    );
    const data = { ...booking, status: "confirmed", source: "website" };
    const [a, b] = await Promise.all(
      ["fictional-public-01", "fictional-public-02"].map((key) =>
        request(mf, "/v1/reservations", { method: "POST", data, key }),
      ),
    );
    assert.deepEqual([a.response.status, b.response.status].sort(), [200, 409]);
    const success = a.response.status === 200 ? a : b;
    assert.equal(success.data.reservation.status, "pending");
    const key =
      a.response.status === 200 ? "fictional-public-01" : "fictional-public-02";
    const retry = await request(mf, "/v1/reservations", {
      method: "POST",
      data,
      key,
    });
    assert.equal(retry.data.reservation.id, success.data.reservation.id);
    availability = await request(
      mf,
      "/v1/availability?date=2027-01-15&partySize=2",
    );
    assert.equal(
      availability.data.slots.find((s) => s.time === "19:00").available,
      false,
    );
    assert.equal(
      (
        await request(mf, "/v1/reservations", {
          method: "POST",
          data: { ...data, date: "2027-02-31" },
          key: "fictional-public-03",
        })
      ).response.status,
      400,
    );
    assert.equal(
      (await db.prepare("SELECT count(*) n FROM lbn_reservations").first()).n,
      1,
    );
  } finally {
    await mf.dispose();
  }
});
test("Worker rate limit and expired sessions", async () => {
  const { mf, db } = await setup();
  try {
    for (let i = 0; i < 8; i++)
      assert.equal(
        (
          await request(mf, "/v1/auth/login", {
            method: "POST",
            data: { code: "wrong" },
          })
        ).response.status,
        401,
      );
    const limited = await request(mf, "/v1/auth/login", {
      method: "POST",
      data: { code: "wrong" },
    });
    assert.equal(limited.response.status, 429);
    assert.ok(Number(limited.response.headers.get("Retry-After")) > 0);
    await db.prepare("DELETE FROM lbn_rate").run();
    const auth = await login(mf);
    await db.prepare("UPDATE lbn_sessions SET expires=0").run();
    assert.equal(
      (await request(mf, "/v1/auth/session", auth)).response.status,
      401,
    );
  } finally {
    await mf.dispose();
  }
});
