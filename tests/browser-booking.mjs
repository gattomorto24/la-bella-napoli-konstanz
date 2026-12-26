/* Public form -> actual local Worker -> D1. Uses the shipped site config and CSP. No remote service or real data. */
import { chromium } from "playwright";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const origin = "https://labella-napoli.eu",
  api = "https://bella-napoli-api.stranoanto79.workers.dev",
  sql = await fs.readFile("cloudflare/migrations/0001_booking.sql", "utf8");
async function backend(enabled) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      scriptPath: "cloudflare/worker.js",
      compatibilityDate: "2026-01-01",
      d1Databases: { DB: "booking-" + enabled },
      bindings: {
        ADMIN_ACCESS_CODE: "fictional-local-only-test-code",
        ALLOWED_ORIGINS: origin,
        PUBLIC_BOOKING_ENABLED: enabled,
      },
    }),
  );
  const db = await mf.getD1Database("DB");
  let statement = "",
    trigger = false;
  for (const line of sql.split("\n")) {
    if (line.trim().startsWith("--")) continue;
    statement += line + "\n";
    if (/^CREATE TRIGGER/i.test(statement.trim())) trigger = true;
    if (
      (trigger && /^END;/.test(line.trim())) ||
      (!trigger && line.trim().endsWith(";"))
    ) {
      await db.prepare(statement).run();
      statement = "";
      trigger = false;
    }
  }
  return { mf, db };
}
const [on, disabled] = await Promise.all([backend("true"), backend("false")]);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const errors = [];
async function open(mf) {
  const page = await (await browser.newContext()).newPage();
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/Content Security Policy/.test(m.text())) errors.push(m.text());
  });
  await page.route(api + "/**", async (route) => {
    const r = route.request(),
      response = await mf.dispatchFetch(r.url(), {
        method: r.method(),
        headers: { ...r.headers(), origin },
        body: r.postDataBuffer() || undefined,
      });
    await route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: Buffer.from(await response.arrayBuffer()),
    });
  });
  await page.route(origin + "/**", async (route) => {
    const rel =
      decodeURIComponent(new URL(route.request().url()).pathname).slice(1) ||
      "index.html";
    if (rel.includes("..")) return route.abort();
    const type = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".svg": "image/svg+xml",
    }[path.extname(rel)];
    try {
      await route.fulfill({
        contentType: type || "application/octet-stream",
        body: await fs.readFile(path.join(process.cwd(), rel)),
      });
    } catch {
      await route.fulfill({ status: 404, body: "" });
    }
  });
  await page.goto(origin + "/");
  await page.waitForFunction(() => window.LBN?.lang);
  await page.evaluate(() => window.LBN.setLang("it", true));
  return page;
}
// Second open day: every slot is in the future whatever the time of the run.
const pickDay = (page) =>
  page
    .locator("#cal button[data-d]:not([aria-disabled=true])")
    .nth(1)
    .click();
try {
  const closed = await open(disabled.mf);
  assert.equal(await closed.locator(".demo").count(), 0);
  await pickDay(closed);
  await closed.getByText("non sono al momento attive").waitFor();
  assert.equal(await closed.locator("#r-time").isDisabled(), true);

  const page = await open(on.mf);
  await pickDay(page);
  await page.getByText("Orario non disponibile").waitFor(); // no tables yet
  await on.db
    .prepare("INSERT INTO lbn_tables VALUES('t1','Fictional',1,4,'indoor',1)")
    .run();
  await pickDay(page);
  await page.locator("#r-time:not(:disabled)").waitFor();
  await page.locator("#r-time").selectOption("19:00");
  await page.locator("#r-name").fill("Fictional Guest");
  await page.locator("#r-tel").fill("+49 000 000000");
  await page.locator("#res-form button[type=submit]").click();
  await page.locator("[data-r=send]").waitFor();

  // The database refuses the write: no receipt.
  await on.db
    .prepare(
      "CREATE TRIGGER test_fail BEFORE INSERT ON lbn_reservations BEGIN SELECT RAISE(ABORT,'test'); END",
    )
    .run();
  await page.locator("[data-r=send]").click();
  await page.locator("[data-api-error]").waitFor();
  assert.equal(await page.locator("#res-sum .final").count(), 0);
  await on.db.prepare("DROP TRIGGER test_fail").run();

  // Saved: pending receipt carrying the stored reference.
  await page.locator("[data-r=send]").click();
  await page.locator("[data-r=new]").waitFor();
  const saved = (await on.db.prepare("SELECT * FROM lbn_reservations").all())
    .results;
  assert.equal(saved.length, 1);
  assert.equal(saved[0].status, "pending");
  assert.equal(saved[0].name, "Fictional Guest");
  const receipt = await page.locator("#res-sum .final").innerText();
  assert.match(receipt, /in attesa di conferma/);
  assert.ok(receipt.includes(saved[0].reference));

  // The booked slot is no longer offered.
  await page.locator("[data-r=new]").click();
  await pickDay(page);
  await page.locator("#r-time:not(:disabled)").waitFor();
  assert.equal(await page.locator('#r-time option[value="19:00"]').count(), 0);
  assert.equal(await page.locator('#r-time option[value="20:30"]').count(), 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS public form -> local Worker/D1: disabled notice, no tables, failed write without receipt, stored pending booking, slot taken",
  );
} finally {
  await browser.close();
  await Promise.all([on.mf.dispose(), disabled.mf.dispose()]);
}
