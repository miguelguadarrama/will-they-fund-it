// Opt in against a running local app. The checker uses its offline fallback.
import assert from "node:assert/strict";
import { test } from "node:test";
import { languages, pathFor, isLocale, type Messages } from "../lib/i18n/index.ts";
import axe from "axe-core";
import { chromium } from "playwright-core";

test("keyboard navigation, accessibility and text resizing", async (t) => {
  const url = new URL(process.env.APP_URL ?? "http://localhost:3000");
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL: url.origin, reducedMotion: "reduce" });
  await page.addInitScript({ content: axe.source });

  const button = (name: string | RegExp) => page.getByRole("button", { name });
  const focused = (selector: string) => page.locator(selector + ":focus").waitFor({ timeout: 5000 });

  async function audit(state: string) {
    const failures = await page.evaluate(async () => {
      await document.fonts.ready;
      const { violations } = await axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
        rules: { "label-content-name-mismatch": { enabled: true } },
      });
      return violations.flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) =>
        `${id} on ${target}: ${failureSummary}`));
    });
    assert.deepEqual(failures, [], state);

    // Test a narrow viewport and larger type with custom text spacing.
    for (const width of [320, 375, 390, 640]) {
      await page.setViewportSize({ width, height: 800 });
      if (state === "home") {
        for (const name of ["Language", "How it works", "Your ideas", "Appearance"]) {
          assert.ok(await button(name).isVisible(), name + " hidden at " + width);
        }
        const wrapped = await page.locator(".site-header").evaluate((el) =>
          el.querySelector("nav")!.getBoundingClientRect().top >= el.querySelector(".brand")!.getBoundingClientRect().bottom);
        assert.ok(!wrapped, "The menu wraps below the name at " + width);
      }
      const style = width === 320 ? null : await page.addStyleTag({ content: `
        html { font-size: 200% }
        * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }
        p { margin-bottom: 2em !important }
      ` });
      const overflow = await page.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll("dialog[open]")]
          .some((el) => el.scrollWidth > el.clientWidth + 1));
      assert.ok(!overflow, `${state} overflows at ${width}px`);
      await style?.evaluate((el) => el.parentNode?.removeChild(el));
    }
    await page.setViewportSize({ width: 1280, height: 800 });
  }

  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await audit("home");
  // Short phone screens should show the whole form, desktop screens the whole hero.
  for (const [width, height, selector] of [
    [320, 480, ".composer"], [475, 550, ".composer"],
    [1280, 720, ".hero"], [1440, 900, ".hero"], [1512, 860, ".hero"],
  ] as const) {
    await page.setViewportSize({ width, height });
    const extra = await page.locator(selector).evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight);
    assert.ok(extra <= 1, `${selector} runs ${extra}px past the first screen at ${width}x${height}`);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.keyboard.press("Tab");
  await focused(".skip-link");
  await page.keyboard.press("Enter");
  await focused("main");
  await page.keyboard.press("Tab");
  await focused("#idea");
  assert.ok(await page.getByRole("textbox", {
    description: /The problem.*The country.*Who benefits.*Who you are/,
  }).isVisible());
  const positions = () => page.locator("#idea, [form=idea-form], .samples, .privacy").evaluateAll(
    (elements) => elements.map((el) => el.getBoundingClientRect().top + window.scrollY),
  );
  for (const width of [320, 540, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.locator("#idea").fill(width === 320 ? "" : "a".repeat(19));
    const before = await positions();
    await button("Check my idea").press("Enter");
    await focused("#idea[aria-invalid=true]");
    assert.ok(await page.getByRole("alert").filter({ hasText: "Enter at least 20 characters" }).isVisible());
    assert.deepEqual(await positions(), before, `Validation moved the page at ${width}px`);
    await page.locator("#idea").press("b");
    await focused("#idea[aria-invalid=false]");
    assert.deepEqual(await positions(), before, `Clearing the error moved the page at ${width}px`);
  }
  const background = () => page.locator("body").evaluate(el => getComputedStyle(el).backgroundColor);
  const radio = (name: string) => page.getByRole("radio", { name, exact: true });
  const draft = await page.locator("#idea").inputValue();
  const light = await background();
  await page.emulateMedia({ colorScheme: "dark" });
  const dark = await background();
  assert.notEqual(dark, light);
  await button("Appearance").press("Enter");
  assert.ok(await radio("System").isChecked());
  await audit("dark appearance dialog");
  await radio("System").press("ArrowDown");
  assert.ok(await radio("Light").isChecked());
  assert.equal(await background(), light);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#idea").inputValue(), draft);

  await page.reload();
  assert.equal(await background(), light);
  await button("Appearance").press("Enter");
  assert.ok(await radio("Light").isChecked());
  await radio("Dark").check();
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  assert.equal(await background(), dark);
  await audit("dark home");
  await button("Appearance").press("Enter");
  assert.ok(await radio("Dark").isChecked());
  await radio("System").check();
  assert.equal(await background(), light);
  await page.keyboard.press("Escape");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  assert.equal(await background(), dark);

  await page.locator("#idea").fill("");
  await button("Check my idea").press("Enter");
  await audit("idea error");

  await button("How it works").press("Enter");
  await audit("instructions");
  await page.getByRole("dialog").getByRole("button", { name: "Privacy & terms" }).press("Enter");
  await audit("privacy");
  // The policy opens in a new tab, so the draft isn't lost.
  const policy = page.getByRole("link", { name: "Read the full privacy and terms (opens in a new tab)" });
  assert.equal(await policy.getAttribute("href"), "/privacy");
  assert.equal(await policy.getAttribute("target"), "_blank");
  await page.keyboard.press("Escape");
  await focused("dialog[open] .link");
  await page.keyboard.press("Escape");

  await button("Your ideas").press("Enter");
  await page.getByText("No saved ideas in this browser.").waitFor();
  await audit("no saved ideas");
  await page.keyboard.press("Escape");

  await page.route("**/*", (route) =>
    route.request().method() === "POST" && new URL(route.request().url()).pathname.split("/").pop() !== "add-fund"
      ? route.abort() : route.continue(),
  );
  await button("Upload").press("Enter");
  await audit("upload");
  assert.equal(await policy.getAttribute("href"), "/privacy");
  assert.equal(await policy.getAttribute("target"), "_blank");
  await page.locator("input[type=file]").setInputFiles({
    name: "short.txt", mimeType: "text/plain", buffer: Buffer.from("short"),
  });
  await page.getByRole("checkbox").check();
  await button("Check document").press("Enter");
  await focused("input[type=file][aria-invalid=true]");
  await audit("upload error");
  await page.keyboard.press("Escape");
  await focused(".upload");

  await page.emulateMedia({ forcedColors: "active" });
  await page.keyboard.press("Enter");
  await page.locator("input[type=file]").setInputFiles({
    name: "idea.txt", mimeType: "text/plain",
    buffer: Buffer.from("Our NGO in Kenya builds rainwater tanks for schools."),
  });
  await page.getByRole("checkbox").press("Space");
  assert.ok(await button("Check document").isEnabled());
  // Hold the request so the processing step can be checked even on a fast machine.
  const pending = Promise.withResolvers<void>();
  await page.route("**/*", async (route) => {
    if (route.request().method() === "POST") await pending.promise;
    await route.fallback();
  });
  await button("Check document").press("Enter");
  await focused("h1");
  await page.getByRole("status").filter({ hasText: "Reading your idea" }).waitFor({ state: "attached" });
  await audit("progress in forced colors");
  pending.resolve();
  await page.waitForURL(/#results$/);
  await focused("h1");
  await audit("document results in forced colors");
  assert.ok(await page.locator("h3 button[aria-expanded=false]").filter({ hasText: "Not clear yet" }).count());
  await button("Start again").press("Enter");
  await focused("h1");
  await page.emulateMedia({ forcedColors: "none" });

  await button("Hardier crops").press("Enter");
  await focused("#idea");
  await button("Check my idea").press("Enter");
  await page.waitForURL(/#results$/);
  await focused("h1");
  // Editing keeps the text, and Back returns to the same results.
  await button("Edit your idea").press("Enter");
  await focused("h1");
  assert.match(await page.locator("#idea").inputValue(), /Nepal/);
  await page.goBack();
  await focused("h1");
  assert.ok(await button("Edit your idea").isVisible());

  // A check can be cancelled, and its late answer is ignored.
  await button("Edit your idea").press("Enter");
  const held = Promise.withResolvers<void>();
  await page.route("**/*", async (route) => {
    if (route.request().method() === "POST") await held.promise;
    await route.fallback();
  });
  await button("Check my idea").press("Enter");
  await button("Cancel").press("Enter");
  await focused("h1");
  held.resolve();
  await page.waitForTimeout(300);
  assert.ok(await page.locator("#idea").isVisible());
  await button("Check my idea").press("Enter");
  await page.waitForURL(/#results$/);
  await focused("h1");
  const overview = page.getByRole("list", { name: "Funds by fit" }).getByRole("button");
  const toggles = page.locator("h3 button[aria-expanded]");
  const targets = (buttons: typeof toggles) =>
    buttons.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-controls")));
  assert.deepEqual(await targets(overview), await targets(toggles));
  const order = ["Could fit directly", "Could fit with a partner", "Not clear yet", "Call closed", "Doesn’t fit"];
  const outcomes = await toggles.locator(".outcome").allTextContents();
  assert.deepEqual(outcomes, outcomes.toSorted((a, b) => order.indexOf(a) - order.indexOf(b)));
  for (const [i, outcome] of outcomes.entries()) {
    assert.ok(order.includes(outcome));
    assert.equal(await toggles.nth(i).getAttribute("aria-expanded"), String(order.indexOf(outcome) < 2));
  }
  const lastId = await toggles.last().getAttribute("id");
  assert.equal(await toggles.last().getAttribute("aria-expanded"), "false");
  await overview.last().press("Enter");
  await focused(`#${lastId}[aria-expanded=true]`);
  assert.equal(new URL(page.url()).hash, "#results");
  await toggles.last().press("Space");
  await focused(`#${lastId}[aria-expanded=false]`);
  await page.locator("summary").first().press("Enter");
  await audit("results with extra criteria");

  for (const toggle of await toggles.all()) {
    if (await toggle.getAttribute("aria-expanded") === "true") await toggle.press("Enter");
  }
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const gap = await page.locator("footer").evaluate((footer) =>
      document.documentElement.scrollHeight - (footer.getBoundingClientRect().bottom + window.scrollY));
    assert.ok(Math.abs(gap) <= 1, `Collapsed results leave ${gap}px below the footer at ${width}px`);
  }
  await page.setViewportSize({ width: 1280, height: 800 });

  await page.goto("/add-fund");
  await audit("fund form");
  await page.locator("#theme-other").check();
  await page.locator("#call_status").selectOption("open");
  // Leave the required details blank so validation stops before any write.
  await button("Send for review").press("Enter");
  await focused("#name[aria-invalid=true]");
  await audit("fund form errors");

  await page.goto("/privacy");
  await audit("privacy page");
  assert.equal(await page.locator('main a[href^="mailto:"], footer a[href^="mailto:"]').count(), 2);

  await page.goto("/");
  await button("Language").press("Enter");
  await audit("language dialog");
  const menu = page.getByRole("dialog");
  assert.equal(await menu.getByRole("link").count(), 5);
  await menu.getByRole("link", { name: "العربية" }).press("Enter");
  await page.waitForURL("/ar");

  for (const lang of Object.keys(languages)) {
    if (!isLocale(lang) || lang === "en") continue;
    const t: Messages = (await import(`../lib/i18n/${lang}.json`, { with: { type: "json" } })).default;
    await page.goto(pathFor(lang));
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    assert.equal(await page.locator("html").getAttribute("dir"), lang === "ar" ? "rtl" : "ltr");
    assert.ok((await page.title()).includes(t.home.title));
    await audit(lang + " home");
    await button(t.home.samples[1].label).press("Enter");
    await button(t.home.check).press("Enter");
    await page.waitForURL(/#results$/);
    await focused("h1");
    assert.ok(await page.getByText(t.home.fallback).isVisible());
    assert.ok(await page.getByText(t.home.result.basicDisclaimer).isVisible());
    assert.equal(await page.getByText(t.home.result.label).count(), 0);
    await audit(lang + " results");
    assert.ok(await page.getByRole("list", { name: t.home.result.ranking }).isVisible());
    await button(t.home.result.restart).press("Enter");
    await page.getByRole("link", { name: t.common.add }).press("Enter");
    await page.waitForURL(pathFor(lang, "add-fund"));
    await button(t.form.submit).press("Enter");
    await focused("#name[aria-invalid=true]");
    assert.equal(await page.locator("#name-error").textContent(), t.form.error.name);
    await audit(lang + " fund form errors");
    await button(t.common.language).press("Enter");
    assert.equal(await menu.locator('[hreflang="en"]').getAttribute("href"), "/add-fund");
    await page.keyboard.press("Escape");
    await page.locator(".brand").press("Enter");
    await page.waitForURL(pathFor(lang));
    await page.goto(pathFor(lang, "privacy"));
    assert.equal(await page.locator("h1").textContent(), t.common.terms);
    await audit(lang + " privacy page");
    await button(t.common.language).press("Enter");
    assert.equal(await menu.locator('[hreflang="en"]').getAttribute("href"), "/privacy");
  }
  assert.equal((await page.goto("/unknown-language"))?.status(), 404);
});
