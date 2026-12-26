import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
fs.mkdirSync("test-results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route("**/configuration/site.config.js", async (route) => {
  const r = await route.fetch();
  await route.fulfill({
    response: r,
    body: (await r.text()).replace(/MODE: "production"/, 'MODE: "demo"'),
  });
});
// The public /gestione/ only redirects to the Worker; the dashboard page itself is a fixture.
const dashboard = fs.readFileSync("tests/fixtures/gestione.html", "utf8");
const serveDashboard = (route) =>
  route.fulfill({ contentType: "text/html", body: dashboard });
await page.route("**/gestione/", serveDashboard);
await page.goto("http://127.0.0.1:3000/gestione/");
await page.getByRole("button", { name: "Demo öffnen" }).click();
await page.waitForFunction(() =>
  document.querySelector("#connection")?.textContent.includes("Verbunden"),
);
await page.selectOption("#language", "it");
await page.screenshot({
  path: "test-results/dashboard-desktop.png",
  fullPage: true,
});
await page.locator("[data-action=new]").click();
await page.locator("[name=name]").fill("Demo Test <img onerror=alert(1)>");
await page.locator("[name=phone]").fill("+49 000 000000");
await page.locator("#reservation-form button.primary").click();
await page.waitForFunction(() => !document.querySelector("dialog").open);
await page.locator("[data-nav=reservations]").click();
await page.locator("#search").fill("Demo Test");
await page.getByRole("button", { name: /Demo Test/ }).click();
await page.locator("[name=partySize]").fill("3");
await page.selectOption("[name=status]", "pending");
await page.locator("#reservation-form button.primary").click();
await page.waitForFunction(() => !document.querySelector("dialog").open);
await page.locator("#results .booking").click();
await page.selectOption("[name=status]", "confirmed");
await page.locator("#reservation-form button.primary").click();
await page.waitForFunction(() => !document.querySelector("dialog").open);
await page.locator("#results .booking").click();
await page.locator('[data-action^="cancel:"]').click();
await page.locator('[data-action^="execute-cancel:"]').click();
await page.waitForFunction(() => !document.querySelector("dialog").open);
await page.waitForFunction(() =>
  document.querySelector("#results")?.textContent.includes("Cancellata"),
);
await page.locator("#search").fill("nobody");
assert.match(await page.locator("#results").innerText(), /Nessun dato/);
await page.locator("#search").fill("");
await page.locator("[data-nav=tables]").click();
await page.locator("[data-action=newTable]").click();
await page.locator("[name=name]").fill("Demo T99");
await page.locator("#table-form button.primary").click();
await page.waitForFunction(() => !document.querySelector("dialog").open);
await page.getByRole("button", { name: /Demo T99/ }).waitFor();
await page.getByRole("button", { name: /Demo T99/ }).click();
await page.locator("[name=max]").fill("8");
await page.locator("#table-form button.primary").click();
await page.waitForFunction(() => !document.querySelector("dialog").open);
await page.getByRole("button", { name: /Demo T99/ }).click();
await page.locator('[data-action^="delete:"]').click();
await page.locator('[data-action^="execute-delete:"]').click();
await page.waitForFunction(() => !document.querySelector("dialog").open);
await page.waitForFunction(
  () => !document.querySelector("#content")?.textContent.includes("Demo T99"),
);

await page.locator("[data-action=new]").click();
await page.locator("[name=name]").fill("Demo Assign");
await page.locator("[name=phone]").fill("+49 000 000000");
await page.selectOption("[name=tableId]", "demo-table-8");
await page.selectOption("[name=status]", "seated");
await page.locator("#reservation-form button.primary").click();
await page.waitForFunction(() => !document.querySelector("dialog").open);
await page.locator("[data-nav=guests]").click();
await page.getByRole("button", { name: /Demo Assign/ }).click();
assert.equal(await page.locator("[name=tableId]").inputValue(), "demo-table-8");
await page.selectOption("[name=status]", "completed");
await page.locator("#reservation-form button.primary").click();
await page.waitForFunction(() => !document.querySelector("dialog").open);
await page.locator("[data-nav=settings]").click();
await page.locator("[name=durationMinutes]").fill("120");
await page.locator("#settings-form button.primary").click();
await page.waitForTimeout(500);
await page.locator("[data-action=new]").click();
assert.equal(await page.locator("[name=duration]").inputValue(), "120");
await page.locator("[data-action=close]").click();
for (const v of ["day", "week", "month"]) {
  await page.locator("[data-nav=calendar]").click();
  await page.locator(`[data-view=${v}]`).click();
  assert.ok(await page.locator("#content").innerText());
}
for (const lang of ["en", "de", "it"]) {
  await page.selectOption("#language", lang);
  for (const n of [
    "overview",
    "reservations",
    "calendar",
    "tables",
    "guests",
    "takeaway",
    "stats",
    "settings",
  ]) {
    await page.locator(`[data-nav=${n}]`).click();
    assert.ok(await page.locator("#content h1").innerText());
  }
}
for (const [width, height] of [
  [1440, 1000],
  [834, 1112],
  [390, 844],
]) {
  await page.setViewportSize({ width, height });
  await page.locator("[data-nav=overview]").click();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    `overflow ${width}`,
  );
  await page.screenshot({
    path: `test-results/dashboard-${width}.png`,
    fullPage: true,
  });
  await page.locator("[data-action=theme]").click();
  await page.waitForTimeout(200);
  await page.screenshot({
    path: `test-results/dark-${width}.png`,
    fullPage: true,
  });
  await page.locator("[data-action=theme]").click();
}
await page.locator("[data-action=logout]").click();
await page.getByRole("button", { name: "Apri la demo" }).waitFor();

const production = await browser.newContext();
const live = await production.newPage();
let importedDemo = false;
live.on("request", (r) => {
  if (r.url().includes("mock-api")) importedDemo = true;
});
await live.route("**/configuration/site.config.js", async (route) => {
  const response = await route.fetch();
  let text = await response.text();
  text = text
    .replace('MODE: "demo"', 'MODE: "production"')
    .replace(
      /API_BASE_URL: "[^"]*"/,
      'API_BASE_URL: "https://api.example.test"',
    )
    .replace("PUBLIC_BOOKING_ENABLED: false", "PUBLIC_BOOKING_ENABLED: true")
    .replace("demo: true", "demo: false");
  await route.fulfill({ response, body: text });
});
await live.route("https://api.example.test/**", (route) =>
  route.fulfill({
    status: 401,
    contentType: "application/json",
    body: JSON.stringify({ success: false, error: { code: "unauthorized" } }),
  }),
);
await live.route("**/gestione/", serveDashboard);
await live.goto("http://127.0.0.1:3000/gestione/");
await live.locator("[name=code]").fill("fictional-test-input");
await live.locator("#login button.primary").click();
await live.waitForFunction(() =>
  document
    .querySelector(".error")
    ?.textContent.includes("Ungültiger Zugangscode"),
);
assert.equal(importedDemo, false);
assert.equal(await live.locator("#content").count(), 0);
await live.unroute("https://api.example.test/**");
await live.route("https://api.example.test/**", (route) =>
  route.fulfill({
    status: 429,
    contentType: "application/json",
    headers: { "Retry-After": "60" },
    body: JSON.stringify({ success: false }),
  }),
);
await live.locator("[name=code]").fill("fictional-test-input");
await live.locator("#login button.primary").click();
await live.waitForFunction(() =>
  document.querySelector(".error")?.textContent.includes("Zu viele"),
);
assert.equal(await live.locator("[name=code]").inputValue(), "");
await production.close();
await page.goto("http://127.0.0.1:3000/");
await page.waitForFunction(() => !!window.LBN);
assert.equal(await page.locator("#res-form").count(), 1);
await page.evaluate(() => window.LBN.setLang("it", true));
await page
  .locator("#cal button[data-d]:not([aria-disabled=true])")
  .first()
  .click();
// Without a live backend the form never simulates a booking.
assert.match(await page.locator("#time-h").innerText(), /non sono al momento attive/);
assert.equal(await page.locator("#r-time").isDisabled(), true);
await page.locator("#r-name").fill("Demo Public");
await page.locator("#r-tel").fill("+49 000 000000");
await page.locator("#res-form button[type=submit]").click();
assert.equal(await page.locator("#res-sum").isHidden(), true);
await page.screenshot({ path: "test-results/public.png" });
assert.deepEqual(errors, []);
console.log(
  "PASS: demo login/logout, create/edit/confirm/cancel, XSS text, filtering, empty state, table CRUD, calendars, 3 languages / 8 sections, responsive/light/dark, public load; zero page errors",
);
await browser.close();
