import { test } from "node:test";
import assert from "node:assert/strict";
import "../services/api.js";
const { Api, ApiError } = globalThis.LBN_API;
test("transport errors, credentials, CSRF, timeout, malformed responses, no demo fallback", async () => {
  const original = globalThis.fetch;
  try {
    const api = new Api({
      MODE: "production",
      API_BASE_URL: "https://example.test",
      TIMEOUT_MS: 10,
    });
    for (const [status, code] of [
      [400, "validation"],
      [401, "unauthorized"],
      [403, "forbidden"],
      [404, "missing"],
      [409, "conflict"],
      [429, "rate"],
      [500, "server"],
    ]) {
      globalThis.fetch = async () =>
        new Response(JSON.stringify({ success: false }), { status });
      await assert.rejects(api.admin("reservations"), { code, status });
    }
    globalThis.fetch = async (url, o) => {
      assert.equal(o.credentials, "include");
      assert.equal(o.headers["X-CSRF-Token"], "test-csrf");
      return new Response('{"success":true}');
    };
    api.csrf = "test-csrf";
    await api.admin("settings", "PATCH", {});
    globalThis.fetch = async (url, o) => {
      assert.equal(o.credentials, "omit");
      assert.equal(o.headers["Idempotency-Key"], "test-key");
      return new Response('{"success":true}');
    };
    await api.createReservation({}, "test-key");
    api.csrf = "";
    await assert.rejects(api.admin("settings", "PATCH", {}), {
      code: "forbidden",
    });
    globalThis.fetch = async () => new Response("invalid");
    await assert.rejects(api.admin("tables"), { code: "response" });
    globalThis.fetch = async () => {
      throw new TypeError("network");
    };
    await assert.rejects(api.admin("tables"), { code: "network" });
    globalThis.fetch = (_, o) =>
      new Promise((resolve, reject) =>
        o.signal.addEventListener("abort", () =>
          reject(new DOMException("abort", "AbortError")),
        ),
      );
    await assert.rejects(api.admin("tables"), { code: "timeout" });
    await assert.rejects(new Api({ MODE: "demo" }).admin("tables"), {
      code: "configuration",
    });
  } finally {
    globalThis.fetch = original;
  }
});
