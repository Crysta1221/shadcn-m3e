import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readdirSync } from "node:fs"
import { resolve } from "node:path"
import { after, test } from "node:test"
import { chromium } from "playwright-core"

// Use the consumer-facing components with the CSS emitted by the docs build.
const assets = resolve("apps/docs/dist/assets")
const css = readdirSync(assets).find((name) => /^index-.*\.css$/.test(name))
const script = execFileSync(
  "bun",
  [
    "build",
    "tests/composition.tsx",
    "--target=browser",
    "--tsconfig-override",
    "./tsconfig.json",
  ],
  {
    cwd: "packages/m3e",
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  }
)
const browser = await chromium.launch({ channel: "chrome" })
after(() => browser.close())

async function fixture(t) {
  const page = await browser.newPage()
  t.after(() => page.close())
  page.setDefaultTimeout(5000)
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.startsWith("/assets/"))
      return route.fulfill({ path: resolve(assets, path.split("/").at(-1)) })
    return route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><link rel="stylesheet" href="/assets/${css}"><div id="root"></div>`,
    })
  })
  await page.goto("http://localhost/")
  await page.addScriptTag({ type: "module", content: script })
  await page.waitForFunction(() => typeof window.render === "function")
  const render = (name, value = "") =>
    page.evaluate(([n, v]) => window.render(n, v), [name, value])
  return { page, render }
}

void test("changing storage keys loads the selected account without overwriting it", async (t) => {
  const { page, render } = await fixture(t)
  await page.evaluate(() => {
    localStorage.A = JSON.stringify({ source: { primary: "#aa2200" } })
    localStorage.B = JSON.stringify({ source: { primary: "#003388" } })
  })
  const expectSeed = (seed) =>
    page.waitForFunction(
      (s) => document.querySelector("output")?.textContent === s,
      seed
    )
  await render("theme", "A")
  await expectSeed("#aa2200")
  await render("theme", "B")
  await expectSeed("#003388")
  await render("theme", "empty")
  await page.waitForFunction(
    () => document.querySelector("output").textContent !== "#003388"
  )
  await render("theme", "B")
  await expectSeed("#003388")
  await page.getByText("Reset").click()
  await page.waitForFunction(() => !localStorage.B)
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.A).source.primary),
    "#aa2200"
  )
})

void test("enabling a disabled date input leaves its popup closed", async (t) => {
  const { page, render } = await fixture(t)
  await render("date")
  await page.getByRole("button", { name: "Choose date" }).click()
  const popup = page.locator('[data-slot="popover-content"]')
  await popup.waitFor()
  await render("date", "disabled")
  await popup.waitFor({ state: "detached" })
  await render("date")
  await page.waitForFunction(() => document.querySelector("input:enabled"))
  assert.equal(
    await page
      .getByRole("button", { name: "Choose date" })
      .getAttribute("aria-expanded"),
    "false"
  )
})

void test("a retained panel keeps one toolbar tab stop through visibility and disabled changes", async (t) => {
  const { page, render } = await fixture(t)
  await render("toolbar")
  await page.getByRole("tab", { name: "Next" }).click()
  const buttons = page.getByRole("toolbar").getByRole("button")
  await buttons.first().waitFor()
  const indices = () =>
    buttons.evaluateAll((items) => items.map((item) => item.tabIndex))
  assert.deepEqual(await indices(), [0, -1])
  await render("toolbar", "disabled")
  await page.waitForFunction(() =>
    document.querySelector('[role="toolbar"] button:disabled')
  )
  assert.deepEqual(await indices(), [-1, 0])
})
