// Run against the local app with BEDROCK_REGION='' so these fictional checks use the fallback.
import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium, type Page } from "playwright-core";
import en from "../lib/i18n/en.json" with { type: "json" };

const url = new URL(process.env.APP_URL ?? "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
const s = en.home.saved;
const first = "A fictional village in Peru will plant fruit trees for families.";
const second = "A fictional group in Fiji will build rainwater tanks for schools.";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function check(page: Page, text: string, expected = s.success) {
  await page.locator("#idea").fill(text);
  await button(page, en.home.check).click();
  await page.getByText(expected).waitFor();
}

async function history(page: Page) {
  await button(page, s.title).click();
  return page.getByRole("dialog");
}

test("simultaneous first checks, reload, browser isolation and deletion across tabs", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({ baseURL: url.origin });
  const a = await context.newPage();
  const b = await context.newPage();
  const visitor = await browser.newPage({ baseURL: url.origin });
  await Promise.all([a, b, visitor].map((page) => page.goto("/")));
  await Promise.all([check(a, first), check(b, second)]);
  const cookie = (await context.cookies()).find((c) => c.name === "__Host-ideas");
  assert.ok(cookie?.httpOnly && cookie.secure && cookie.sameSite === "Lax");
  assert.ok(cookie.expires > Date.now() / 1000);
  assert.ok(await a.evaluate(() => !document.cookie.includes("__Host-ideas") && !localStorage.getItem("ideas")));
  await (await history(visitor)).getByText(s.empty).waitFor();

  // Simulate an older browser returning with only its original localStorage key.
  await context.clearCookies();
  await a.evaluate((value) => localStorage.setItem("ideas", value), cookie.value);
  await a.reload();
  const list = await history(a);
  await button(a, first).waitFor();
  await button(a, second).waitFor();
  assert.ok(await a.evaluate(() => !localStorage.getItem("ideas")));
  await button(a, first).click();
  await a.getByText(/You checked this idea on/).waitFor();
  await button(a, en.home.result.edit).click();
  assert.equal(await a.inputValue("#idea"), first);

  a.on("dialog", (dialog) => dialog.accept());
  await history(a);
  await list.getByRole("listitem").filter({ hasText: first }).getByRole("button", { name: /^Remove/ }).click();
  await button(a, first).waitFor({ state: "hidden" });
  assert.equal(await a.inputValue("#idea"), "");
  assert.ok(await b.getByText(s.success).isVisible());
  await a.keyboard.press("Escape");
  await a.goBack();
  await a.locator("#idea").waitFor();
  assert.equal(new URL(a.url()).hash, "");

  await a.locator("#idea").fill("Unrelated draft");
  await history(a);
  await button(a, s.removeAll).click();
  await list.getByText(s.empty).waitFor();
  assert.equal(await a.inputValue("#idea"), "Unrelated draft");
  await b.locator("#idea").waitFor();
  assert.equal(await b.inputValue("#idea"), "");
  await b.reload();
  await (await history(b)).getByText(s.empty).waitFor();
});

test("a cancelled check never appears, even when the server has finished", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL: url.origin });
  await page.goto("/");
  const release = Promise.withResolvers<void>();
  const ready = Promise.withResolvers<void>();
  await page.route("**/*", async (route) => {
    if (!route.request().postData()?.includes(first)) return route.continue();
    const response = await route.fetch();
    ready.resolve();
    await release.promise;
    await route.fulfill({ response });
  });
  await page.fill("#idea", first);
  await button(page, en.home.check).click();
  await ready.promise;
  await button(page, en.home.progress.cancel).click();
  release.resolve();
  await (await history(page)).getByText(s.empty).waitFor();
  assert.equal(await page.inputValue("#idea"), first);
});

test("blocked cookies preserve the legacy key and show unsaved results", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL: url.origin });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("ideas", crypto.randomUUID()));
  await page.route("**/*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const response = await route.fetch();
    const headers = response.headers();
    delete headers["set-cookie"];
    // route.fetch also updates the context's cookie jar directly.
    await page.context().clearCookies();
    await route.fulfill({ response, headers });
  });
  await check(page, first, s.unsaved);
  assert.ok(await page.evaluate(() => !!localStorage.getItem("ideas")));
  assert.ok(await button(page, en.home.result.edit).isVisible());
});

test("results appear while saving and stay usable if the save request fails", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL: url.origin });
  await page.goto("/");
  let checking = false;
  const release = Promise.withResolvers<void>();
  await page.route("**/*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    if (checking) {
      checking = false;
      await release.promise;
      return route.abort();
    }
    checking = !!route.request().postData()?.includes(first);
    await route.continue();
  });
  await check(page, first, s.saving);
  assert.ok(await button(page, en.home.result.edit).isVisible());
  release.resolve();
  await page.getByText(s.unsaved).waitFor();
  await button(page, en.home.result.edit).click();
  assert.equal(await page.inputValue("#idea"), first);
  await (await history(page)).getByText(s.empty).waitFor();
});
