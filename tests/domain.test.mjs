import { test } from "node:test";
import assert from "node:assert/strict";
import {
  today,
  addDays,
  overlap,
  tableState,
  validateReservation,
} from "../gestione/assets/js/domain.js";
test("Berlin dates across DST and calendar boundaries", () => {
  assert.match(today(), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(addDays("2027-03-27", 1), "2027-03-28");
  assert.equal(addDays("2027-10-31", 1), "2027-11-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});
test("table overlap respects duration, day, status and exact boundaries", () => {
  const r = {
    date: "2027-01-15",
    time: "19:00",
    durationMinutes: 90,
    tableId: "1",
    status: "confirmed",
  };
  assert.equal(overlap(r, { ...r, time: "20:30" }), false);
  assert.equal(overlap(r, { ...r, time: "20:00" }), true);
  assert.equal(
    tableState({ id: "1", enabled: true }, r.date, "19:30", [r]).state,
    "reserved",
  );
  assert.equal(
    tableState({ id: "1", enabled: true }, r.date, "19:30", [
      { ...r, status: "cancelled" },
    ]).state,
    "available",
  );
  assert.equal(
    tableState({ id: "1", enabled: false }, r.date, "19:30", []).state,
    "unavailable",
  );
});
test("mock enforces conflict, session, version and idempotency", async () => {
  global.window = {
    LBN_CONFIG: { hours: { week: {}, exceptions: [] } },
    LBN_API: {
      ApiError: class extends Error {
        constructor(code, status) {
          super(code);
          this.code = code;
          this.status = status;
        }
      },
    },
  };
  const { MockApi } = await import("../gestione/services/mock-api.js");
  const api = new MockApi();
  await assert.rejects(api.admin("tables"), { status: 401 });
  await api.login();
  const p = {
    customer: { name: "Demo test", phone: "+49 000 000000", email: null },
    date: "2027-01-15",
    time: "19:00",
    partySize: 2,
    seatingPreference: "indoor",
    status: "confirmed",
    tableId: "demo-table-1",
  };
  assert.equal(validateReservation(p), true);
  const a = await api.admin("reservations", "POST", p, "key1");
  const b = await api.admin("reservations", "POST", p, "key1");
  assert.equal(a.reservation.id, b.reservation.id);
  await assert.rejects(api.admin("reservations", "POST", p, "key2"), {
    status: 409,
  });
  await assert.rejects(api.admin("tables/demo-table-1", "DELETE"), {
    status: 409,
  });
  await assert.rejects(
    api.admin("reservations/" + a.reservation.id, "PATCH", {
      version: 0,
      status: "seated",
    }),
    { status: 409 },
  );
});
