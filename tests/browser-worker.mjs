/* Browser -> actual local workerd -> D1. No remote service or real data. */
import { chromium } from "playwright";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const origin = "https://labella-napoli.eu",
  api = "https://api.labella-napoli.eu",
  code = "fictional-local-only-test-code";
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: "cloudflare/worker.js",
    compatibilityDate: "2026-01-01",
    d1Databases: { DB: "browser-test" },
    bindings: {
      ADMIN_ACCESS_CODE: code,
      ALLOWED_ORIGINS: origin,
      PUBLIC_BOOKING_ENABLED: "false",
    },
  }),
);
const db = await mf.getD1Database("DB");
let statement = "",
  trigger = false;
for (const line of (
  await fs.readFile("cloudflare/migrations/0001_booking.sql", "utf8")
).split("\n")) {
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
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(api + "/**", async (route) => {
    const r = route.request(),
      response = await mf.dispatchFetch(r.url(), {
        method: r.method(),
        headers: r.headers(),
        body: r.postDataBuffer() || undefined,
      });
    await route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: Buffer.from(await response.arrayBuffer()),
    });
  });
  await page.route(origin + "/**", async (route) => {
    const url = new URL(route.request().url()),
      rel =
        decodeURIComponent(url.pathname).replace(/^\//, "") +
        (url.pathname.endsWith("/") ? "index.html" : "");
    if (rel.includes("..")) return route.abort();
    try {
      // The public /gestione/ only redirects to the Worker; the dashboard page itself is a fixture.
      let content = await fs.readFile(
        path.join(
          process.cwd(),
          rel === "gestione/index.html" ? "tests/fixtures/gestione.html" : rel,
        ),
      );
      if (rel === "configuration/site.config.js")
        content = Buffer.from(
          content
            .toString()
            .replace(/API_BASE_URL: "[^"]*"/, `API_BASE_URL: "${api}"`),
        );
      const ext = path.extname(rel),
        type =
          {
            ".html": "text/html",
            ".js": "text/javascript",
            ".css": "text/css",
            ".svg": "image/svg+xml",
            ".woff2": "font/woff2",
          }[ext] || "application/octet-stream";
      await route.fulfill({ status: 200, contentType: type, body: content });
    } catch {
      await route.fulfill({ status: 404, body: "" });
    }
  });
  await page.goto(origin + "/gestione/");
  await page.locator("[name=code]").fill(code);
  await page.locator("#login button.primary").click();
  await page.waitForFunction(() =>
    document.querySelector("#connection")?.textContent.includes("Verbunden"),
  );
  assert.equal(await page.locator("[data-action=new]").count(), 1);
  await page.selectOption("#language", "it");
  await page.locator("[data-nav=tables]").click();
  await page.locator("[data-action=newTable]").click();
  await page.locator("[name=name]").fill("Fictional room table");
  await page.locator("#table-form button.primary").click();
  await page.waitForFunction(() => !document.querySelector("dialog").open);
  await page.locator("[data-action=new]").click();
  await page.locator("[name=name]").fill("Fictional browser guest");
  await page.locator("[name=phone]").fill("+49 000 000000");
  await page.locator("[name=date]").fill("2027-01-15");
  await page.locator("[name=time]").fill("19:00");
  await page.selectOption("[name=tableId]", {
    label: "Fictional room table · Sala interna · 4",
  });
  await page.locator("#reservation-form button.primary").click();
  await page.waitForFunction(() => !document.querySelector("dialog").open);
  await page.locator("#date").fill("2027-01-15");
  await page.locator("#date").dispatchEvent("change");
  await page.locator("[data-nav=reservations]").click();
  await page.getByRole("button", { name: /Fictional browser guest/ }).click();
  await page.selectOption("[name=status]", "seated");
  await page.locator("#reservation-form button.primary").click();
  await page.waitForFunction(() => !document.querySelector("dialog").open);
  await page.getByRole("button", { name: /Fictional browser guest/ }).click();
  await page.locator('[data-action^="cancel:"]').click();
  await page.locator('[data-action^="execute-cancel:"]').click();
  await page.waitForFunction(() => !document.querySelector("dialog").open);
  assert.match(await page.locator("#results").innerText(), /Cancellata/);
  await page.reload();
  await page.waitForFunction(() =>
    document.querySelector("#connection")?.textContent.includes("Connesso"),
  );
  assert.equal(await page.locator("#login").count(), 0);
  const cookies = await page.context().cookies(api);
  assert.ok(
    cookies.some(
      (c) =>
        c.name === "__Host-lbn_session" &&
        c.httpOnly &&
        c.secure &&
        c.sameSite === "Strict",
    ),
  );
  await page.locator("[data-action=logout]").click();
  await page.locator("#login").waitFor();
  assert.equal(
    (await db.prepare("SELECT count(*) n FROM lbn_sessions").first()).n,
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS browser -> local Worker/D1: secure cookie login, table creation, manual booking and assignment, seated/cancelled, session restore, logout.",
  );
} finally {
  await browser.close();
  await mf.dispose();
}
