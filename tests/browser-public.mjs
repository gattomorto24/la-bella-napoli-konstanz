import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const p = await b.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const keys = [];
let calls = 0;
await p.route("**/configuration/site.config.js", async (route) => {
  const r = await route.fetch();
  let s = await r.text();
  s = s
    .replace('MODE: "demo"', 'MODE: "production"')
    .replace(/API_BASE_URL: "[^"]*"/, 'API_BASE_URL: "http://127.0.0.1:3000"')
    .replace("PUBLIC_BOOKING_ENABLED: false", "PUBLIC_BOOKING_ENABLED: true")
    .replace("demo: true", "demo: false");
  await route.fulfill({ response: r, body: s });
});
// CSP is generated from config at build time; this fixture adjusts only the test response.
await p.route("http://127.0.0.1:3000/", async (route) => {
  const r = await route.fetch();
  await route.fulfill({
    response: r,
    body: (await r.text()).replace(/connect-src [^;]+/, "connect-src 'self'"),
  });
});
await p.route("**/v1/availability?*", (route) =>
  route.fulfill({
    json: {
      success: true,
      slots: [
        { time: "19:00", available: true },
        { time: "19:15", available: false },
      ],
    },
  }),
);
await p.route("**/v1/reservations", async (route) => {
  keys.push(route.request().headers()["idempotency-key"]);
  assert.equal(route.request().postDataJSON().seatingPreference, "any");
  calls++;
  if (calls === 1)
    await route.fulfill({ status: 503, json: { success: false } });
  else
    await route.fulfill({
      json: {
        success: true,
        reservation: { id: "test-id", reference: "BN-TEST", status: "pending" },
      },
    });
});
await p.goto("http://127.0.0.1:3000/");
await p.waitForFunction(() => window.LBN?.lang);
await p.evaluate(() => window.LBN.setLang("it", true));
await p
  .locator("#cal button[data-d]:not([aria-disabled=true])")
  .first()
  .click();
await p.locator("#r-time:not(:disabled)").waitFor();
await p.locator("#r-time").selectOption("19:00");
await p.locator("#r-name").fill("Demo Test");
await p.locator("#r-tel").fill("+49 000 000000");
await p.locator("#res-form button[type=submit]").click();
await p.locator("[data-r=send]").click();
await p.locator("[data-api-error]").waitFor();
assert.equal(await p.locator("[data-r=new]").count(), 0);
await p.locator("[data-r=send]").click();
await p.locator("[data-r=new]").waitFor();
assert.match(await p.locator("#res-sum").innerText(), /in attesa di conferma/);
assert.equal(keys[0], keys[1]);
assert.ok(keys[0]);
assert.deepEqual(errors, []);
console.log(
  "PASS public live fixture: availability, 503 error, retry idempotency, positive pending receipt",
);
await b.close();
