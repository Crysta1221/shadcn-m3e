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
      body: `<!doctype html><link rel="stylesheet" href="/assets/${css}"><div id="root"></div><div id="host" style="position:relative;transform:translateZ(0);width:360px;height:520px"></div>`,
    })
  })
  await page.goto("http://localhost/")
  await page.addScriptTag({ type: "module", content: script })
  await page.waitForFunction(() => typeof window.render === "function")
  const render = (name, value = "") =>
    page.evaluate(([n, v]) => window.render(n, v), [name, value])
  return { page, render }
}

async function smallViewport(t) {
  const result = await fixture(t)
  await result.page.setViewportSize({ width: 360, height: 480 })
  await result.page.emulateMedia({ reducedMotion: "reduce" })
  return result
}

async function scrollToEnd(surface) {
  await surface.waitFor()
  const scrolled = await surface.evaluate(async (el) => {
    await document.fonts.ready
    await Promise.allSettled(el.getAnimations().map((a) => a.finished))
    const rect = el.getBoundingClientRect()
    if (
      rect.top < 0 ||
      rect.bottom > innerHeight ||
      getComputedStyle(el).overflowY !== "auto"
    )
      return false
    el.scrollTop = el.scrollHeight
    return el.scrollTop > 0
  })
  assert.ok(scrolled, `${surface} should fit the viewport and scroll`)
}

// Check before click() can scroll a clipped action into view for us.
async function reachable(action) {
  assert.ok(
    await action.evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect()
      return el.contains(
        document.elementFromPoint(x + width / 2, y + height / 2)
      )
    }),
    String(action)
  )
}

async function opensAtTop(popup) {
  await popup.and(popup.page().locator(":focus")).waitFor()
  assert.equal(await popup.evaluate((el) => el.scrollTop), 0)
  await reachable(popup.getByText("Review", { exact: true }))
}

void test("centered dialogs scroll long descriptions and leave embedded bodies in charge of dividers", async (t) => {
  const { page, render } = await smallViewport(t)
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px"
  })
  await render("longDialog")
  const dialog = page.getByRole("dialog")
  await opensAtTop(dialog)
  await scrollToEnd(dialog)
  const done = page.getByText("Done")
  await reachable(done)
  await done.click()
  await dialog.waitFor({ state: "detached" })

  await page.evaluate(() => {
    document.documentElement.style.fontSize = ""
  })
  await render("longDialog", "form")
  await page.locator("input:focus").waitFor()
  await page.keyboard.press("Escape")
  await dialog.waitFor({ state: "detached" })
  await render("longAlert")
  const alert = page.getByRole("alertdialog")
  await opensAtTop(alert)
  await scrollToEnd(alert)
  await reachable(page.getByText("Confirm"))
  await reachable(page.getByText("Cancel"))
  await page.getByText("Confirm").click()
  await page.getByText("Cancel").click()
  await alert.waitFor({ state: "detached" })

  await page.locator("#host").evaluate((el) => {
    el.style.height = "360px"
  })
  await render("embeddedDialog")
  const body = page.locator('[data-slot="dialog-body"]')
  await page.locator("[data-more-below]").waitFor()
  await scrollToEnd(body)
  await page.locator("[data-more-above]:not([data-more-below])").waitFor()
  assert.equal(await dialog.evaluate((el) => el.offsetHeight), 360 - 48)
  await reachable(done)
})

void test("six-week and range pickers pin actions and focus an available year", async (t) => {
  const { page, render } = await smallViewport(t)
  const ok = page.getByText("OK", { exact: true })
  const cancel = page.getByText("Cancel")
  await render("modalDate")
  await reachable(ok)
  await reachable(cancel)
  const month = page.getByRole("button", { name: /August 2026/ })
  await scrollToEnd(page.locator('[data-slot="date-picker-content"]'))
  await reachable(page.getByRole("button", { name: /August 31/ }))
  await reachable(ok)
  await month.click()
  const year = page
    .locator('[role="option"][tabindex="0"]:focus')
    .filter({ hasText: "2030" })
  await year.waitFor()
  for (const [width, height, font] of [
    [360, 480, 32],
    [640, 280, 16],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size + "px"
    }, font)
    await year.scrollIntoViewIfNeeded()
    await reachable(year)
    for (const slot of ["date-picker-content", "scroll-area-viewport"]) {
      assert.ok(
        await page
          .locator(`[data-slot="${slot}"]`)
          .evaluate((el) => el.clientHeight > 0)
      )
    }
  }
  await cancel.click()
  await page.getByRole("dialog").waitFor({ state: "detached" })

  await page.setViewportSize({ width: 360, height: 480 })
  await render("modalDate", "range")
  await reachable(ok)
  await page.getByLabel("Switch to text input").click()
  await page.getByRole("textbox").last().focus()
  await reachable(cancel)
  await reachable(ok)
  await ok.click()
  await page.getByRole("dialog").waitFor({ state: "detached" })
})

void test("each sheet edge scrolls long content to its footer", async (t) => {
  const { page, render } = await smallViewport(t)
  for (const side of ["right", "top", "left", "bottom"]) {
    await render("longSheet", side)
    const popup = page.locator(
      `[data-slot="sheet-content"][data-side="${side}"]`
    )
    await opensAtTop(popup)
    await scrollToEnd(popup)
    const done = page.getByText("Done")
    await reachable(done)
    await done.click()
    await popup.waitFor({ state: "detached" })
  }
})

void test("drawer content scrolls to its footer and swipes down from the top edge", async (t) => {
  const { page, render } = await smallViewport(t)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true })
  await render("longDrawer")
  const content = page.locator('[data-slot="drawer-content"]')
  await scrollToEnd(content)
  await reachable(page.getByText("Save"))
  await page.getByText("Save").click()
  await content.evaluate((el) => el.scrollTo(0, 0))
  async function swipe(start, distance) {
    for (let i = 0; i <= 12; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: i ? "touchMove" : "touchStart",
        touchPoints: [{ x: 180, y: start + (i * distance) / 12 }],
      })
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    })
  }
  await swipe(160, 300)
  await content.waitFor({ state: "detached" })
  await render("longDrawer", "snap")
  const handle = page.locator('[data-slot="drawer-swipe-handle"]')
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-slot="drawer-swipe-handle"]')
        ?.getBoundingClientRect().top ===
      innerHeight / 2
  )
  const { y, height } = await handle.boundingBox()
  await swipe(y + height / 2, -180)
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-slot="drawer-popup"]')
        .getBoundingClientRect().bottom <= innerHeight
  )
  await scrollToEnd(content)
  await reachable(page.getByText("Save"))
  await page.getByText("Save").click()
})

void test("anchored cards in a modal and six FAB actions stay reachable in short viewports", async (t) => {
  const { page, render } = await smallViewport(t)
  await render("anchored")
  await page.getByText("Show").click()
  const popover = page.locator('[data-slot="popover-content"]')
  await scrollToEnd(popover)
  await page.keyboard.press("Escape")
  await popover.waitFor({ state: "detached" })
  await page.getByText("Preview").hover()
  await scrollToEnd(page.locator('[data-slot="hover-card-content"]'))

  for (const dir of ["ltr", "rtl"]) {
    await page.setViewportSize({ width: 640, height: 320 })
    await render("shortFab", dir)
    const trigger = page.locator(
      `[dir="${dir}"] [data-slot="fab-menu-trigger"]`
    )
    await trigger.click()
    const menu = page.getByRole("menu")
    const focused = page.locator('[role="menuitem"]:focus')
    await focused.filter({ hasText: "Create item 1" }).waitFor()
    assert.equal(await menu.evaluate((el) => el.scrollTop), 0)
    const { x, y, width, height } = await menu.boundingBox()
    assert.ok(x >= 0 && x + width <= 640 && y >= 0 && height >= 112)
    await reachable(trigger)
    await page.keyboard.press("End")
    const last = focused.filter({ hasText: "Create item 6" })
    await reachable(last)
    await page.setViewportSize({ width: 640, height: 240 })
    await page.waitForFunction(
      (old) => document.querySelector('[role="menu"]').clientHeight < old,
      height
    )
    await reachable(last)
    await page.keyboard.press("Home")
    await reachable(focused.filter({ hasText: "Create item 1" }))
    await page.keyboard.press("Escape")
    await menu.waitFor({ state: "hidden" })
    assert.ok(await trigger.evaluate((el) => el.matches(":focus")))
  }
})

function runBun(code) {
  return execFileSync("bun", ["-e", code], {
    cwd: "packages/m3e",
    encoding: "utf8",
  }).trim()
}

void test("dynamic on-container roles follow MCU and preserve the baseline", () => {
  runBun(`
    import assert from "node:assert/strict"
    import { MaterialDynamicColors, hexFromArgb } from "@material/material-color-utilities"
    import { generateScheme, createDynamicScheme } from "./src/lib/color"
    import { BASELINE } from "./src/lib/baseline"
    const source = { primary: "#474747" }
    assert.deepEqual(generateScheme({source, variant: "baseline"}), BASELINE.light)
    const roles = new MaterialDynamicColors()
    for (const variant of ["fidelity", "content", "monochrome", "tonalSpot"]) {
      const out = generateScheme({source, variant})
      const scheme = createDynamicScheme({source, variant})
      for (const key of ["Primary", "Secondary", "Tertiary", "Error"]) {
        const name = key.toLowerCase() + "-container"
        const expected = roles["on" + key + "Container"]().getArgb(scheme)
        assert.equal(out["on-" + name], hexFromArgb(expected), variant + " " + name)
        assert.notEqual(out["on-" + name], out[name])
      }
    }
  `)
})

void test("Undo owns its upper right edge and the sidebar rail cannot submit a form", async (t) => {
  const { page, render } = await fixture(t)
  await render("actions")
  await page.getByText("Show").click()
  const undo = page.getByRole("button", { name: "Undo" })
  await undo.waitFor()
  const { width } = await undo.boundingBox()
  await undo.click({ position: { x: width - 10, y: 8 } })
  await page.locator('[data-slot="sidebar-rail"]').click()
  assert.equal(await page.locator("output").textContent(), "1/0")
})

void test("calendar moves DOM focus and combobox inputs inherit disabled state", async (t) => {
  const { page, render } = await fixture(t)
  await render("inputs")
  await page.locator("button[data-day]").filter({ hasText: /^14$/ }).focus()
  await page.keyboard.press("ArrowRight")
  await page.waitForFunction(() => document.activeElement.textContent === "15")
  await page.keyboard.press("Enter")
  assert.equal(await page.locator("output").textContent(), "15")
  for (const name of ["Root", "Field", "Input"]) {
    const input = page.getByRole("combobox", { name })
    assert.equal(await input.evaluate((el) => el.disabled), true)
    await input.focus()
    await page.keyboard.type("abc")
    assert.equal(await input.inputValue(), "")
  }
})

void test("snackbar exit and replacement isolate actions, holds and queued IDs", async (t) => {
  const { page, render } = await fixture(t)
  await render("snackbar")
  await page.evaluate(() => {
    window.calls = 0
    window.snackbar("First", {
      action: { label: "Act", onClick: () => window.calls++ },
    })
  })
  const action = page.getByRole("button", { name: "Act" })
  await action.focus()
  await page.keyboard.press("Enter")
  await page
    .locator('[data-slot="snackbar"][inert]')
    .waitFor({ state: "attached" })
  await page.keyboard.press("Enter")
  assert.equal(await page.evaluate(() => window.calls), 1)
  await page.evaluate(() => {
    window.dismissals = 0
    window.snackbar("Second", {
      id: "x",
      action: {
        label: "Replace",
        onClick: () =>
          window.snackbar("Updated", {
            id: "x",
            onDismiss: () => window.dismissals++,
            action: {
              label: "Hold",
              onClick: (e) => {
                e.preventDefault()
                window.calls++
              },
            },
          }),
      },
    })
  })
  await page.getByRole("button", { name: "Replace" }).press("Enter")
  const hold = page.getByRole("button", { name: "Hold" })
  await hold.focus()
  await page.keyboard.press("Enter")
  assert.deepEqual(
    await page.evaluate(() => [window.calls, window.dismissals]),
    [2, 0]
  )
  assert.equal(
    await hold.evaluate(
      (el) => document.activeElement === el && !el.closest("[inert]")
    ),
    true
  )
  await page.evaluate(() => {
    window.snackbar("Timed", { id: "x", duration: 60 })
    window.snackbar("Third", { id: "y", duration: Infinity })
  })
  await page.getByText("Third").waitFor()
  await page.evaluate(() => {
    const toast = window.snackbar
    toast.dismiss("y")
    toast("Replacement", { id: "y", duration: Infinity })
    toast.dismiss("y")
    toast("Next", { id: "next", duration: Infinity })
  })
  await page.getByText("Next").waitFor()
  await page.evaluate(() => {
    const toast = window.snackbar
    toast.dismiss("next")
    toast("Queued", {
      onDismiss: () => toast("Last", { id: "next", duration: Infinity }),
    })
    toast.dismiss()
  })
  await page.getByText("Last").waitFor()
})

void test("invalid time drafts survive blur until corrected in 12h and 24h input", async (t) => {
  const { page, render } = await fixture(t)
  await render("time")
  const hour = page.getByLabel("Hour", { exact: true })
  const minute = page.getByLabel("Minute", { exact: true })
  const ok = page.getByRole("button", { name: "OK" })
  for (const [input, text] of [
    [hour, "00"],
    [minute, ""],
  ]) {
    await input.fill(text)
    await input.blur()
    assert.equal(await input.inputValue(), text)
    assert.equal(await input.getAttribute("aria-invalid"), "true")
    assert.equal(await page.getByRole("alert").isVisible(), true)
    assert.equal(await ok.isDisabled(), true)
  }
  await page.getByText("Set evening").click()
  assert.equal(await hour.inputValue(), "09")
  assert.equal(await hour.getAttribute("aria-invalid"), "false")
  assert.equal(await minute.inputValue(), "")
  await page.getByRole("radio", { name: "AM" }).click()
  await hour.fill("08")
  assert.equal(await ok.isDisabled(), true)
  await minute.fill("07")
  await page.getByRole("radio", { name: "PM" }).click()
  await ok.click()
  assert.equal(await page.locator("output").textContent(), "20/7")
  await render("time", "24")
  await page.getByRole("radiogroup").waitFor({ state: "detached" })
  await hour.fill("00")
  await ok.click()
  assert.equal(await page.locator("output").textContent(), "0/30")
})

void test("consumer refs preserve carousel sizing, dividers, menu focus and search Escape", async (t) => {
  const { page, render } = await fixture(t)
  await render("refs", "A")
  await page.waitForFunction(
    () =>
      document.querySelector('[data-slot="carousel-item"]')?.parentElement
        .offsetWidth > 0
  )
  await page.locator("[data-more-below]").waitFor()
  await page
    .locator("[data-more-below]")
    .evaluate((el) => (el.scrollTop = el.scrollHeight))
  await page.locator("[data-more-above]").waitFor()
  const trigger = page.locator('[data-slot="fab-menu-trigger"]')
  const oldTrigger = await trigger.elementHandle()
  await render("refs", "B")
  await oldTrigger.waitForElementState("hidden")
  assert.equal(await oldTrigger.getAttribute("data-attached"), null)
  assert.equal(await trigger.getAttribute("data-attached"), "")
  await trigger.click()
  await page.locator('[role="menuitem"]:focus').waitFor()
  await page.keyboard.press("Escape")
  assert.equal(
    await trigger.evaluate((el) => document.activeElement === el),
    true
  )
  const input = page.getByRole("combobox")
  await input.focus()
  await page.getByRole("listbox").waitFor()
  await page.keyboard.press("Escape")
  await page.getByRole("listbox").waitFor({ state: "detached" })
  assert.equal(await page.locator("[data-attached]").count(), 5)
})

void test("default mode providers hydrate server snapshots before applying browser preferences", async (t) => {
  const markup = JSON.parse(
    runBun(`
    import { createElement as h } from "react"
    import { renderToString } from "react-dom/server"
    import { ColorModeProvider, useColorMode } from "./src/components/color-mode-provider"
    import { M3eProvider } from "./src/components/m3e-provider"
    import { useM3Theme } from "./src/components/m3-theme-provider"
    function Mode() {
      const {mode, resolvedMode} = useColorMode()
      return h("output", null, mode + "/" + resolvedMode)
    }
    function Seed() {
      return h("output", null, useM3Theme().theme.source.primary)
    }
    console.log(JSON.stringify([
      renderToString(h(ColorModeProvider, null, h(Mode))),
      renderToString(h(M3eProvider, null, h(Mode), h(Seed))),
    ]))
  `)
  )
  for (const [i, html] of markup.entries()) {
    assert.equal(
      html,
      "<output>system/light</output>" + (i ? "<output>#6750A4</output>" : "")
    )
    const { page } = await fixture(t)
    const errors = []
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text())
    })
    page.on("pageerror", (e) => errors.push(e.message))
    await page.emulateMedia({ colorScheme: i ? "light" : "dark" })
    await page.evaluate(
      ([text, combined]) => {
        if (combined) {
          localStorage.setItem("color-mode", "dark")
          localStorage.setItem(
            "m3-theme",
            JSON.stringify({
              source: { primary: "#123456" },
              variant: "tonalSpot",
            })
          )
        }
        document.documentElement.classList.add("dark")
        window.hydrate(text, combined)
      },
      [html, i === 1]
    )
    await page.waitForFunction(
      (value) =>
        document.querySelector("html.dark:not(.light) output")?.textContent ===
        value,
      i ? "dark/dark" : "system/dark"
    )
    if (i) {
      await page.waitForFunction(() => window.firstSeed !== undefined)
      assert.equal(await page.evaluate(() => window.firstSeed), "#123456")
    }
    assert.deepEqual(errors, [])
  }
  const { page, render } = await fixture(t)
  await page.emulateMedia({ colorScheme: "light" })
  await page.evaluate(() => localStorage.setItem("color-mode", "dark"))
  await render("earlyToggle")
  await page.waitForFunction(
    () =>
      document.querySelector("html.light output")?.textContent === "light/light"
  )
  assert.equal(
    await page.evaluate(() => localStorage.getItem("color-mode")),
    "light"
  )
})

void test("stored swatches are sanitized and mode follows account switches and cross-tab clear", async (t) => {
  const { page, render } = await fixture(t)
  await page.evaluate(() => {
    localStorage.A = "light"
    localStorage.B = "dark"
    const saved = {
      variant: "image",
      contrast: "toString",
      source: {
        primary: "#aa2200",
        secondary: 42,
        tertiary: "bad",
        neutral: {},
        extra: "ignore",
      },
    }
    localStorage["theme-A"] = JSON.stringify(saved)
    localStorage["theme-B"] = JSON.stringify({
      ...saved,
      source: { ...saved.source, secondary: "#12abCD" },
    })
  })
  const expectMode = (mode) =>
    page.waitForFunction(
      (m) =>
        document.documentElement.classList.contains(m) &&
        document.querySelector("output")?.textContent === m + "/" + m,
      mode
    )
  const theme = async () =>
    JSON.parse(await page.locator("output").last().textContent())
  await render("preferences", "A")
  await expectMode("light")
  assert.deepEqual(await theme(), [{ primary: "#aa2200" }, "standard"])
  await render("preferences", "B")
  await expectMode("dark")
  assert.deepEqual(await theme(), [
    { primary: "#aa2200", secondary: "#12abCD" },
    "standard",
  ])
  const checkStale = async () => {
    for (const name of ["Old mode", "Old toggle"]) {
      await page.getByRole("button", { name }).click()
      assert.equal(
        await page.locator("output").first().textContent(),
        "dark/dark"
      )
    }
  }
  await checkStale()
  assert.deepEqual(
    await page.evaluate(() => [localStorage.A, localStorage.B]),
    ["light", "dark"]
  )
  await page.evaluate(() => {
    localStorage.clear()
    window.dispatchEvent(
      new StorageEvent("storage", { key: null, storageArea: localStorage })
    )
  })
  await expectMode("light")
  assert.equal(await page.evaluate(() => localStorage.getItem("B")), null)
  await page.evaluate(() => {
    Storage.prototype.getItem = Storage.prototype.setItem = () => {
      throw new DOMException("Storage blocked", "SecurityError")
    }
  })
  await render("preferences", "blocked")
  await expectMode("dark")
  await checkStale()
})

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

void test("reset removes the saved theme even when the provider exits in the same click", async (t) => {
  const { page, render } = await fixture(t)
  await page.evaluate(() => {
    localStorage.A = JSON.stringify({ source: { primary: "#aa2200" } })
  })
  for (const mode of ["memory", "persistent", "layout"]) {
    await render("resetOnExit", mode)
    const reset = page.getByText(
      mode === "layout" ? "Edit then reset" : "Reset and switch"
    )
    await reset.click()
    await reset.waitFor({ state: "detached" })
    assert.equal(
      await page.evaluate(() => localStorage.A != null),
      mode === "memory"
    )
  }
})

for (const action of ["Save", "Reset"]) {
  void test(`${action} and switch in one click persists only the outgoing theme`, async (t) => {
    const { page, render } = await fixture(t)
    await page.evaluate(() => {
      localStorage.A = JSON.stringify({ source: { primary: "#aa2200" } })
      localStorage.B = JSON.stringify({ source: { primary: "#003388" } })
    })
    await render("accounts")
    await page.getByText(`${action} and switch`).click()
    await page.waitForFunction(
      () => document.querySelector("output").textContent === "#003388"
    )
    const seeds = () =>
      page.evaluate(() =>
        ["A", "B"].map(
          (key) => JSON.parse(localStorage.getItem(key))?.source.primary ?? null
        )
      )
    const expected = [action === "Save" ? "#112233" : null, "#003388"]
    assert.deepEqual(await seeds(), expected)
    await page.getByText("Old reset").click()
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done))
        )
    )
    assert.deepEqual(await seeds(), expected)
  })
}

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

for (const mode of ["controlled", "uncontrolled"]) {
  void test(`reselecting the same day clears an invalid ${mode} date draft`, async (t) => {
    const { page, render } = await smallViewport(t)
    await render("dateDraft", mode)
    const input = page.getByRole("textbox")
    const choose = page.getByRole("button", { name: "Choose date" })
    const popup = page.locator('[data-slot="popover-content"]')
    assert.equal(await input.inputValue(), "05/14/2026")
    await input.fill("05/15/2026")
    await page.getByText("Date unavailable.").waitFor()
    assert.equal(await page.title(), "")
    await choose.click()
    await popup.locator("button[data-selected-single=true]").click()
    await popup.waitFor({ state: "detached" })
    assert.equal(await input.inputValue(), "05/14/2026")
    assert.equal(await input.getAttribute("aria-invalid"), null)
    assert.equal(await input.getAttribute("aria-describedby"), null)
    assert.equal(await page.title(), "14")

    // A controlled host may decline a new date by keeping its value.
    await input.fill("05/")
    await choose.click()
    await popup.getByRole("button", { name: /May 16/ }).click()
    await popup.waitFor({ state: "detached" })
    assert.equal(await page.title(), "1416")
    assert.equal(
      await input.inputValue(),
      mode === "controlled" ? "05/14/2026" : "05/16/2026"
    )
  })
}

void test("toolbar skips aria-hidden controls and groups without leaving stale tab stops", async (t) => {
  const { page, render } = await fixture(t)
  await render("toolbarVisibility")
  const toolbar = page.getByRole("toolbar")
  const buttons = toolbar.getByRole("button", { includeHidden: true })
  const indices = () =>
    buttons.evaluateAll((items) => items.map((item) => item.tabIndex))
  await toolbar.waitFor()
  assert.deepEqual(await indices(), [0, -1, -1])
  await buttons.first().evaluate((el) => el.setAttribute("aria-hidden", "true"))
  assert.deepEqual(await indices(), [-1, 0, -1])
  await page.getByRole("button", { name: "Before" }).press("Tab")
  assert.equal(await page.locator(":focus").textContent(), "B")
  await page.keyboard.press("Tab")
  assert.equal(await page.locator(":focus").textContent(), "After")
  await toolbar.locator(":scope > span").evaluate((el) => {
    el.setAttribute("aria-hidden", "true")
    el.firstElementChild.removeAttribute("aria-hidden")
  })
  await buttons.nth(1).press("ArrowLeft")
  assert.equal(await page.locator(":focus").textContent(), "C")
  await page.keyboard.press("Enter")
  assert.equal(await page.title(), "C")
  await toolbar
    .locator(":scope > span")
    .evaluate((el) => el.removeAttribute("aria-hidden"))
  await page.keyboard.press("ArrowRight")
  assert.deepEqual(await indices(), [0, -1, -1])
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

void test("toolbar arrow keys respect the first legend of a disabled fieldset", async (t) => {
  const { page, render } = await fixture(t)
  await render("fieldset")
  const other = page.getByRole("button", { name: "Other" })
  await other.focus()
  await page.keyboard.press("ArrowLeft")
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    "Enable"
  )
  await page.keyboard.press("ArrowRight")
  assert.equal(
    await other.evaluate((el) => el === document.activeElement),
    true
  )
})

void test("short radio labels do not give clicks to their neighbour", async (t) => {
  const { page, render } = await fixture(t)
  await render("radio")
  const radios = page.getByRole("radio")
  for (const index of [1, 0]) {
    const point = await page
      .locator("label")
      .nth(index)
      .evaluate((label) => {
        const range = document.createRange()
        range.selectNodeContents(label.lastChild)
        const r = range.getBoundingClientRect()
        return [r.x + r.width / 2, r.y + r.height / 2]
      })
    await page.mouse.click(...point)
    assert.equal(await radios.nth(index).getAttribute("aria-checked"), "true")
  }
})

void test("long labels fit a narrow tab list and the inset stays clickable", async (t) => {
  const { page, render } = await fixture(t)
  await render("tabs")
  const list = page.getByRole("tablist")
  await list.waitFor()
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await list.evaluate((el) => el.scrollWidth), 320)
  const tab = page.getByRole("tab", { name: "Account settings" })
  const box = await tab.boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y - 2)
  assert.equal(await tab.getAttribute("aria-selected"), "true")
})

for (const kind of ["sheet", "drawer"]) {
  void test(`${kind} follows the host when only the embedded area changes width`, async (t) => {
    const { page, render } = await fixture(t)
    await render("panel", kind)
    const panel = page.locator(
      kind === "sheet"
        ? '[data-slot="sheet-content"]'
        : '[data-slot="drawer-popup"]'
    )
    await panel.waitFor()
    for (const [width, expected, display] of [
      [360, 360, "block"],
      [700, 588, "block"],
      [700, 588, "flex"],
      [700, 588, "grid"],
      [900, 640, "flex"],
    ]) {
      await page.locator("#host").evaluate(
        (el, style) => {
          Object.assign(el.style, style)
        },
        { width: width + "px", display }
      )
      assert.deepEqual(
        await panel.evaluate((el) => [el.offsetWidth, el.offsetLeft]),
        [expected, (width - expected) / 2]
      )
    }
  })
}

// Resolve roles through Chrome so comparisons use the same color serialization.
async function roleColors(page, ...roles) {
  return page.evaluate((names) => {
    const probe = document.body.appendChild(document.createElement("span"))
    probe.style.transitionProperty = "none"
    const colors = names.map((name) => {
      const [role, opacity] = name.split("/")
      const color = "var(--md-sys-color-" + role + ")"
      probe.style.color = opacity
        ? "color-mix(in oklab, " + color + " " + opacity + "%, transparent)"
        : color
      return getComputedStyle(probe).color
    })
    probe.remove()
    return colors
  }, roles)
}

function controlPaint(el) {
  const s = getComputedStyle(el)
  const thumb = el.querySelector("[data-slot=switch-thumb]")
  return [
    s.backgroundColor,
    s.borderColor,
    s.color,
    thumb && getComputedStyle(thumb).backgroundColor,
    getComputedStyle(thumb ?? el, "::before").opacity,
  ]
}

const circularPress = (el) => [
  el.hasAttribute("data-press"),
  getComputedStyle(el, "::before").opacity,
]

void test("invalid checkboxes and radios keep their error border during interaction", async (t) => {
  const { page, render } = await fixture(t)
  await render("invalid")
  await page.addStyleTag({ content: "* { transition: none !important }" })
  const [error] = await roleColors(page, "error")
  for (const role of ["checkbox", "radio"]) {
    const checked = page.getByRole(role, { checked: true })
    const control = page.getByRole(role, { checked: false })
    assert.equal((await checked.evaluate(controlPaint))[1], error)
    await control.hover()
    assert.equal((await control.evaluate(controlPaint))[1], error)
    await page.mouse.move(0, 0)
    await page.keyboard.press("Tab")
    await control.focus()
    assert.ok(await control.evaluate((el) => el.matches(":focus-visible")))
    assert.equal((await control.evaluate(controlPaint))[1], error)
    await control.blur()
    await control.dispatchEvent("pointerdown", {
      isPrimary: true,
      pointerId: 1,
      button: 0,
    })
    assert.equal(await control.getAttribute("data-press"), "")
    assert.equal((await control.evaluate(controlPaint))[1], error)
    await control.dispatchEvent("pointercancel", { pointerId: 1 })
  }
})

void test("disabled controls retain their roles and circular presses release on blur", async (t) => {
  const { page, render } = await fixture(t)
  await render("controls")
  await page.addStyleTag({
    content: "*, *::before { transition: none !important }",
  })
  const [fill, ink, surface, error, onError] = await roleColors(
    page,
    "on-surface/10",
    "on-surface/38",
    "surface",
    "error",
    "on-error"
  )
  const buttons = page.locator("button[aria-disabled=true]")
  await buttons.first().waitFor()
  assert.equal(await buttons.count(), 2)
  // Real hit testing skips these controls. Force hover to exercise the cascade too.
  const cdp = await page.context().newCDPSession(page)
  await cdp.send("DOM.enable")
  await cdp.send("CSS.enable")
  const { root } = await cdp.send("DOM.getDocument")
  const { nodeId } = await cdp.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: "button[data-variant=elevated][aria-disabled=true]",
  })
  await cdp.send("CSS.forcePseudoState", {
    nodeId,
    forcedPseudoClasses: ["hover"],
  })
  assert.ok(await buttons.first().evaluate((el) => el.matches(":hover")))
  for (const button of await buttons.all()) {
    await button.hover({ force: true })
    const state = await button.evaluate((el) => {
      const s = getComputedStyle(el)
      const { x, y, width, height } = el.getBoundingClientRect()
      return [
        s.backgroundColor,
        s.color,
        s.cursor,
        s.pointerEvents,
        /[1-9]\d*px/.test(s.boxShadow),
        getComputedStyle(el, "::before").opacity,
        el.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
      ]
    })
    assert.deepEqual(state, [fill, ink, "default", "none", false, "0", false])
  }
  await cdp.detach()
  const fab = page.getByRole("button", { name: "Edit" })
  assert.deepEqual(
    await fab.evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect()
      const hit = (dx, dy) => document.elementFromPoint(x + dx, y + dy) === el
      return [width, height, hit(-4, 20), hit(43, 20), hit(20, -4), hit(20, 43)]
    }),
    [40, 40, true, true, true, true]
  )
  const disabled = page.locator(
    "#root [aria-disabled=true]:is([role=checkbox],[role=radio],[role=switch])"
  )
  assert.equal(await disabled.count(), 5)
  for (const control of await disabled.all()) {
    const before = await control.evaluate(controlPaint)
    await control.hover()
    assert.deepEqual(await control.evaluate(controlPaint), before)
    assert.equal(before.at(-1), "0")
  }
  const mixed = page.locator("[data-slot=checkbox][data-indeterminate]")
  assert.deepEqual((await mixed.first().evaluate(controlPaint)).slice(0, 3), [
    ink,
    "rgba(0, 0, 0, 0)",
    surface,
  ])
  assert.deepEqual((await mixed.last().evaluate(controlPaint)).slice(0, 3), [
    error,
    error,
    onError,
  ])
  for (const control of [
    page.getByRole("checkbox").last(),
    page.getByRole("radio").last(),
  ]) {
    assert.equal(await control.getAttribute("data-disabled"), "false")
    await control.hover()
    await page.mouse.down()
    await page.mouse.move(0, 0)
    assert.deepEqual(await control.evaluate(circularPress), [true, "0.1"])
    await control.blur()
    assert.deepEqual(await control.evaluate(circularPress), [false, "0"])
    await page.mouse.up()
  }
})

void test("menu families layer highlights over selection and share density and corner motion", async (t) => {
  const { page, render } = await fixture(t)
  const [container, ink, secondary, error] = await roleColors(
    page,
    "tertiary-container",
    "on-tertiary-container",
    "secondary",
    "error"
  )
  for (const name of ["dropdown", "context", "menubar", "select", "combo"]) {
    await render(name)
    if (name === "context")
      await page
        .locator("[data-slot=context-menu-trigger]")
        .click({ button: "right" })
    if (name === "combo") {
      await page.locator("input[role=combobox]").press("ArrowDown")
      const active = page.locator("[role=option][data-highlighted]")
      assert.equal(
        await active.evaluate((el) => getComputedStyle(el).outlineOffset),
        "-3px"
      )
    }
    const item = page
      .locator("[role=menuitemcheckbox], [role=option]")
      .filter({ hasText: "Grid" })
    await item.hover()
    const state = await item.evaluate((el) => {
      const s = getComputedStyle(el)
      const height = el.offsetHeight
      for (const animation of el.getAnimations({ subtree: true }))
        animation.finish()
      const fast = document.createElement("span").style
      fast.transitionTimingFunction = s.getPropertyValue(
        "--md-sys-motion-spring-fast-spatial"
      )
      el.parentElement.style.setProperty("--m3-menu-item-height", "44px")
      const overlay = getComputedStyle(el, "::before")
      return {
        active: el.matches(":focus, [data-highlighted]"),
        overlay: [overlay.backgroundColor, overlay.opacity],
        colors: [s.backgroundColor, s.color],
        heights: [height, el.offsetHeight],
        property: s.transitionProperty.split(",")[0],
        duration: s.transitionDuration.split(",")[0],
        fastSpatial: s.transitionTimingFunction.startsWith(
          fast.transitionTimingFunction
        ),
      }
    })
    assert.deepEqual(
      state,
      {
        active: true,
        overlay: [ink, "0.1"],
        colors: [container, ink],
        heights: [48, 44],
        property: "border-radius",
        duration: "0.35s",
        fastSpatial: true,
      },
      name
    )
    if (name === "combo") {
      const input = page.getByRole("combobox")
      const list = page.getByRole("option", { name: "List" })
      await list.hover()
      assert.equal(
        await list.evaluate((el) => getComputedStyle(el).outlineStyle),
        "none"
      )
      await page.keyboard.press("ArrowDown")
      assert.equal(
        await input.getAttribute("aria-activedescendant"),
        await item.getAttribute("id")
      )
      assert.ok(await input.evaluate((el) => el === document.activeElement))
    } else {
      await page.keyboard.press("Home")
    }
    assert.deepEqual(
      await item.evaluate((el) => {
        for (const animation of el.getAnimations()) animation.finish()
        const s = getComputedStyle(el)
        return [s.outlineStyle, s.outlineWidth, s.outlineOffset, s.outlineColor]
      }),
      ["solid", "3px", "-3px", secondary],
      name
    )
    if (name === "select") {
      const insets = await page.getByRole("listbox").evaluate((list) => {
        const bounds = list.getBoundingClientRect()
        const [first, grouped] = Array.from(
          list.querySelectorAll("[role=option]"),
          (el) => el.getBoundingClientRect()
        )
        return [
          first.left - bounds.left,
          bounds.right - first.right,
          first.top - bounds.top,
          grouped.left - bounds.left,
          bounds.right - grouped.right,
          bounds.bottom - grouped.bottom,
        ]
      })
      assert.deepEqual(insets, [4, 4, 4, 4, 4, 4])
    }
    if (name === "dropdown") {
      const destructive = page.getByText("Delete")
      await destructive.hover()
      assert.deepEqual(
        await destructive.evaluate((el) => {
          for (const animation of el.getAnimations({ subtree: true }))
            animation.finish()
          const overlay = getComputedStyle(el, "::before")
          return [overlay.backgroundColor, overlay.opacity]
        }),
        [error, "0.1"]
      )
    }
    if (name !== "select" && name !== "combo") {
      assert.equal(
        await page
          .getByText("More")
          .evaluate((el) => getComputedStyle(el).opacity),
        "0.38",
        name
      )
    }
  }
})

void test("menu density can change independently of general target size", async (t) => {
  const { page, render } = await fixture(t)
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--m3-target-size", "60px")
  )
  await render("menu")
  const item = page.getByRole("menuitem")
  assert.equal(await item.evaluate((el) => el.offsetHeight), 48)
  await page
    .getByRole("menu")
    .evaluate((el) => el.style.setProperty("--m3-menu-item-height", "44px"))
  assert.equal(await item.evaluate((el) => el.offsetHeight), 44)
})

void test("a group releases its flex basis without restoring stale React styles", async (t) => {
  const { page, render } = await fixture(t)
  await render("standard", "100")
  const play = page.getByRole("button", { name: "Play" })
  await play.hover()
  await page.mouse.down()
  await page.waitForFunction(() => {
    const button = document.querySelector("button")
    return (
      button.offsetWidth === 115 &&
      !button.getAnimations().some((a) => a.transitionProperty === "flex-basis")
    )
  })
  await render("standard", "160")
  await page.waitForFunction(
    () => document.querySelector("button").style.width === "160px"
  )
  // Check the return path as well as the final inline styles. A stale
  // basis shrinks towards 100px and jumps to 160px on the last frame.
  await play.evaluate((button) => {
    window.returnWidths = []
    const sample = () => {
      window.returnWidths.push(button.offsetWidth)
      if (button.closest("[data-expanding]")) requestAnimationFrame(sample)
    }
    sample()
  })
  await page.mouse.up()
  await page.waitForFunction(
    () =>
      !document.querySelector("[data-expanding]") &&
      window.returnWidths.at(-1) === 160
  )
  const widths = await page.evaluate(() => window.returnWidths)
  assert.ok(Math.min(...widths) >= 115, widths.join(", "))
  assert.ok(
    widths.some((width) => width > 115 && width < 160),
    widths.join(", ")
  )
  assert.deepEqual(
    await play.evaluate((el) => [
      el.style.width,
      el.style.flexShrink,
      el.style.getPropertyValue("--m3-group-basis"),
    ]),
    ["160px", "1", ""]
  )
  await page.emulateMedia({ reducedMotion: "reduce" })
  await play.hover()
  await page.mouse.down()
  assert.equal(await play.evaluate((el) => el.offsetWidth), 160)
  await page.mouse.up()
})

void test("square groups keep square ends and 2px seams in both orientations", async (t) => {
  const { page, render } = await fixture(t)
  await page.emulateMedia({ reducedMotion: "reduce" })
  for (const direction of ["horizontal", "vertical"]) {
    await render("connected", direction)
    await page.waitForFunction(
      (dir) =>
        document.querySelectorAll('[data-orientation="' + dir + '"]').length >=
        2,
      direction
    )
    const groups = page.locator(
      '[data-slot="button-group"],[data-slot="toggle-group"]'
    )
    assert.deepEqual(
      await groups.evaluateAll(
        (items, dir) =>
          items.map((group) => {
            const [first, last] = group.querySelectorAll("button")
            const a = first.getBoundingClientRect(),
              b = last.getBoundingClientRect()
            return [
              getComputedStyle(first).borderTopLeftRadius,
              getComputedStyle(last).borderBottomRightRadius,
              dir === "vertical" ? b.top - a.bottom : b.left - a.right,
            ]
          }),
        direction
      ),
      [
        ["8px", "8px", 2],
        ["8px", "8px", 2],
      ]
    )
  }
})

void test("Activity restores an idle image picker after preview release or interrupted extraction", async (t) => {
  const { page, render } = await fixture(t)
  const output = page.locator("output")
  const state = async () => JSON.parse(await output.textContent())
  const restore = async () => {
    await render("imagePicker", "hidden")
    await output.waitFor({ state: "hidden" })
    await render("imagePicker", "visible")
    await output.waitFor()
    assert.deepEqual(await state(), {
      loading: false,
      preview: null,
      error: null,
    })
  }
  await render("imagePicker")
  await output.waitFor()
  const applyBlob = async () => {
    const accepted = await page.evaluate(async () => {
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")
      ctx.fillStyle = "teal"
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      return Boolean(
        await window.applyImage(
          await new Promise((accept) => canvas.toBlob(accept))
        )
      )
    })
    assert.ok(accepted)
    await page.waitForFunction(() =>
      JSON.parse(
        document.querySelector("output").textContent
      ).preview?.startsWith("blob:")
    )
    return (await state()).preview
  }
  const preview = await applyBlob()
  assert.ok(
    await page.evaluate(async (url) => {
      const result = await window.applyImage(url)
      return result && (await fetch(url)).ok
    }, preview)
  )
  await restore()
  assert.equal(
    await page.evaluate(
      async (url) =>
        fetch(url).then(
          () => true,
          () => false
        ),
      preview
    ),
    false
  )

  // Hold the image response until the same hook instance is visible again.
  const response = Promise.withResolvers()
  await page.route("**/slow.svg", async (route) => {
    await response.promise
    await route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="purple"/></svg>',
    })
  })
  const request = page.waitForRequest("**/slow.svg")
  await page.evaluate(() => {
    window.extraction = window.applyImage("/slow.svg")
  })
  await request
  await page.waitForFunction(
    () => JSON.parse(document.querySelector("output").textContent).loading
  )
  await restore()
  response.resolve()
  assert.equal(await page.evaluate(() => window.extraction), null)
  assert.deepEqual(await state(), {
    loading: false,
    preview: null,
    error: null,
  })
  assert.notEqual(await applyBlob(), preview)
})

void test("layout theme edits survive StrictMode replay and stale account callbacks", async (t) => {
  const { page, render } = await fixture(t)
  await page.evaluate(() => {
    localStorage.A = localStorage.B = JSON.stringify({
      source: { primary: "#abcdef" },
    })
  })
  for (const [key, seed] of [
    ["A", "#112233"],
    ["B", "#334455"],
  ]) {
    await render("layoutTheme", key)
    await page.waitForFunction(
      ([k, s]) =>
        document.querySelector("output")?.textContent === s &&
        JSON.parse(localStorage.getItem(k))?.source.primary === s,
      [key, seed]
    )
  }
  assert.deepEqual(
    await page.evaluate(() => [
      JSON.parse(localStorage.A).source.primary,
      JSON.parse(localStorage.B).shapeScale,
      window.signal.aborted,
      window.stale.aborted,
    ]),
    ["#112233", 1, false, true]
  )

  await render("layoutTheme", "hidden")
  await page.locator("output").waitFor({ state: "hidden" })
  // A retained picker must reject the image before allocating a preview URL.
  const result = await page.evaluate(async () => {
    const create = URL.createObjectURL.bind(URL)
    let created = 0
    URL.createObjectURL = (blob) => {
      created++
      return create(blob)
    }
    const image = document.createElement("canvas")
    image.getContext("2d").fillRect(0, 0, 100, 100)
    return [await window.applyImage(image), created]
  })
  await render("standard", "100")
  await page.locator("output").waitFor({ state: "detached" })
  assert.deepEqual(result, [null, 0])
})

void test("bottom sheets preserve popup stacking, backdrop clicks and viewport anchoring", async (t) => {
  const { page, render } = await fixture(t)
  // The docs build does not scan the fixture's consumer utilities.
  await page.addStyleTag({ content: ".z-\\[100\\]{z-index:100}" })
  await render("stacked", "z-[100]")
  const popup = page.locator('[data-slot="sheet-content"]')
  await popup.waitFor()
  await page.locator("#host").evaluate((host) => {
    const sibling = host.appendChild(document.createElement("div"))
    sibling.style.cssText =
      "position:fixed;inset:auto 0 0;height:48px;z-index:60"
  })
  await page.getByRole("checkbox").check()
  await page.mouse.click(100, 100)
  await popup.waitFor({ state: "detached" })

  await page.setViewportSize({ width: 700, height: 720 })
  await page.evaluate(() => {
    document.body.style.cssText =
      "position:relative;width:600px;margin:auto;height:2000px"
    scrollTo(0, 450)
  })
  await render("rootSheet")
  await popup.waitFor()
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-slot="sheet-content"]')
        .getBoundingClientRect().bottom === innerHeight
  )
  assert.equal(await page.evaluate(() => scrollY), 450)
  assert.equal(await popup.evaluate((el) => el.offsetWidth), 588)
})

void test("generated press times are the first whole millisecond at 75% on each Web curve", async (t) => {
  const { page, render } = await fixture(t)
  for (const scheme of ["expressive", "standard"]) {
    await render("pressShapes", scheme)
    const crossings = await page
      .locator(`#root > [data-motion=${scheme}]`)
      .evaluate((el) => {
        const style = getComputedStyle(el)
        const ms = (property) => {
          const value = style.getPropertyValue(property).trim()
          return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000)
        }
        const crossing = (name, role) => {
          const token = "--md-sys-motion-spring-" + role
          const duration = ms(token + "-duration")
          const easing = style.getPropertyValue(token).trim()
          const minimum = ms(`--m3-press-${name}-min`)
          const effect = new KeyframeEffect(null, [], { duration, easing })
          const animation = new Animation(effect)
          return [minimum - 1, minimum].map((time) => {
            animation.currentTime = time
            return effect.getComputedTiming().progress
          })
        }
        return [
          crossing("shape", "default-effects"),
          crossing("width", "fast-spatial"),
        ]
      })
    for (const [before, at] of crossings)
      assert.ok(before < 0.75 && at >= 0.75, `${scheme}: ${before} → ${at}`)
  }
})

async function rippleTiming(t, reducedMotion) {
  const { page, render } = await fixture(t)
  await page.emulateMedia({ reducedMotion })
  await render("pressShapes", "expressive")
  const button = page.getByRole("button", { name: "Send" })
  const ripple = button.locator(".m3-ripple")
  await ripple.waitFor({ state: "attached" })
  // Advance elapsed time and timers independently of the browser's animation timeline.
  await page.clock.install({ time: 0 })
  await page.clock.pauseAt(60000)
  return {
    pointer: (type, pointerType = "mouse") =>
      button.dispatchEvent(type, {
        pointerType,
        pointerId: 1,
        isPrimary: true,
        button: 0,
      }),
    advance: (ms) => page.clock.runFor(ms),
    pressed: () => button.getAttribute("data-press"),
    visible: () => ripple.evaluate((el) => el.hasAttribute("data-pressed")),
  }
}

for (const motion of ["no-preference", "reduce"]) {
  void test(`ripple fades after 225ms or on a later release (${motion})`, async (t) => {
    const { pointer, advance, pressed, visible } = await rippleTiming(t, motion)
    await pointer("pointerdown")
    await advance(30)
    await pointer("pointerup")
    assert.equal(await pressed(), null)
    await advance(194)
    assert.equal(await visible(), true)
    await advance(1)
    assert.equal(await visible(), false)

    await pointer("pointerdown")
    await advance(350)
    assert.equal(await visible(), true)
    await pointer("pointerup")
    assert.equal(await visible(), false)
  })
}

void test("the touch delay is outside the ripple minimum and cancellation skips the ripple", async (t) => {
  const { pointer, advance, visible } = await rippleTiming(t, "reduce")
  await pointer("pointerdown", "touch")
  await advance(30)
  await pointer("pointercancel", "touch")
  await advance(150)
  assert.equal(await visible(), false)

  await pointer("pointerdown", "touch")
  await advance(149)
  assert.equal(await visible(), false)
  await advance(1)
  assert.equal(await visible(), true)
  await advance(100)
  await pointer("pointerup", "touch")
  await advance(124)
  assert.equal(await visible(), true)
  await advance(1)
  assert.equal(await visible(), false)
})

void test("a quick tap starts its ripple on release and cannot end the next ripple", async (t) => {
  const { pointer, advance, visible } = await rippleTiming(t, "reduce")
  await pointer("pointerdown", "touch")
  await advance(30)
  await pointer("pointerup", "touch")
  assert.equal(await visible(), true)
  await advance(224)
  assert.equal(await visible(), true)
  await pointer("pointerdown")
  await advance(1)
  assert.equal(await visible(), true)
  await pointer("pointerup")
  await advance(224)
  assert.equal(await visible(), false)
})

void test("nested presses and click ripples stay on the innermost tracked control", async (t) => {
  const { page, render } = await fixture(t)
  await render("nestedPress")
  const card = page.locator("[data-slot=card]")
  const outer = card.locator(
    ":scope > [data-slot=ripple] .m3-ripple[data-pressed]"
  )
  for (const name of ["Save", "Quiet"]) {
    const child = page.getByRole("button", { name })
    await child.hover()
    await page.mouse.down()
    assert.equal(await child.getAttribute("data-press"), "")
    assert.equal(await card.getAttribute("data-press"), null)
    assert.equal(
      await child.locator(".m3-ripple[data-pressed]").count(),
      name === "Save" ? 1 : 0
    )
    assert.equal(await outer.count(), 0)
    await page.mouse.up()
    await child.press("Space")
    await child.evaluate((el) => el.click())
    assert.equal(await outer.count(), 0)
  }
  assert.equal(await page.title(), "cccccc")
  await page.getByText("Surface").hover()
  await page.mouse.down()
  assert.equal(await card.getAttribute("data-press"), "")
  assert.equal(await outer.count(), 1)
  await page.mouse.up()
})

void test("quick releases keep 75% of corner and standard group travel without holding the press", async (t) => {
  const { page, render } = await fixture(t)
  for (const scheme of ["expressive", "standard"]) {
    await render("pressShapes", scheme)
    const root = page.locator(`#root > [data-motion=${scheme}]`)
    await root.waitFor()
    await page.evaluate(() => document.fonts.ready)
    for (const name of ["Send", "Star", "Play", "Left", "Page"]) {
      const button = root.getByRole(name === "Page" ? "link" : "button", {
        name,
        exact: true,
      })
      const sample = await button.evaluate(async (el) => {
        const pointer = (type) =>
          el.dispatchEvent(
            new PointerEvent(type, {
              pointerId: 1,
              pointerType: "mouse",
              isPrimary: true,
              bubbles: true,
            })
          )
        const geometry = () => [
          parseFloat(getComputedStyle(el).borderTopLeftRadius),
          el.getBoundingClientRect().width,
        ]
        geometry()
        pointer("pointerdown")
        // Let the group's MutationObserver establish the numeric flex bases.
        await Promise.resolve()
        const transitions = el
          .getAnimations()
          .filter((a) => a instanceof CSSTransition)
        // Exercise release both before the first frame and during playback.
        if (el.closest('[data-motion="standard"]'))
          await Promise.all(transitions.map((a) => a.ready))
        for (const animation of transitions) animation.currentTime = 30
        const start = geometry()
        pointer("pointerup")
        el.click()
        const pressed = el.hasAttribute("data-press")
        const held = el.hasAttribute("data-press-shape")
        const ripple = !!el.querySelector(".m3-ripple[data-pressed]")
        if (held)
          await new Promise((done, reject) => {
            const timeout = setTimeout(
              () => reject(new Error("Shape did not release")),
              2000
            )
            const observer = new MutationObserver(() => {
              observer.disconnect()
              clearTimeout(timeout)
              done()
            })
            observer.observe(el, { attributeFilter: ["data-press-shape"] })
          })
        return { start, pressed, held, ripple, end: geometry() }
      })
      const message = `${scheme} ${name} ${JSON.stringify(sample)}`
      assert.ok(!sample.pressed && sample.held && sample.ripple, message)
      // 20px → 8px corners, 100px → 115px width.
      assert.ok(sample.start[0] > 11 && sample.end[0] <= 11, message)
      if (name === "Play" || name === "Left")
        assert.ok(sample.start[1] < 111.25 && sample.end[1] >= 111.25, message)
      if (name === "Star" || name === "Left")
        assert.equal(await button.getAttribute("aria-pressed"), "true")
    }
    await root
      .locator("[data-expanding]")
      .first()
      .waitFor({ state: "detached" })
    for (const name of ["Send", "Star", "Play", "Left"]) {
      const button = root.getByRole("button", { name, exact: true })
      const radius = await button.evaluate(async (el) => {
        await Promise.allSettled(el.getAnimations().map((a) => a.finished))
        return getComputedStyle(el).borderTopLeftRadius
      })
      assert.equal(radius, name === "Star" || name === "Left" ? "12px" : "20px")
    }
  }
})

void test("a shape hold is independent of ripple and ends on interruption", async (t) => {
  const { page, render } = await fixture(t)
  await render("pressShapes", "expressive")
  const quiet = page.getByRole("button", { name: "Quiet" })
  await quiet.focus()
  const result = await quiet.evaluate(async (button) => {
    const key = (type, target = button) =>
      target.dispatchEvent(new KeyboardEvent(type, { key: " ", bubbles: true }))
    const held = () => button.hasAttribute("data-press-shape")
    const tap = () => {
      // Start each tap from rest so a prior reversal cannot shorten the next.
      for (const a of button.getAnimations()) a.finish()
      key("keydown")
      key("keyup")
      return (
        held() &&
        !button.hasAttribute("data-press") &&
        !button.querySelector(".m3-ripple[data-pressed]")
      )
    }
    const beforeBlur = tap()
    button.blur()
    const afterBlur = held()
    const beforeDisable = tap()
    button.disabled = true
    await Promise.resolve()
    const afterDisable = held()
    button.disabled = false
    const beforeNext = tap()
    const next = button.previousElementSibling
    key("keydown", next)
    const replaced = !held() && next.hasAttribute("data-press")
    for (const a of next.getAnimations()) a.finish()
    key("keyup", next)
    const longReleased = !next.matches("[data-press],[data-press-shape]")
    return {
      beforeBlur,
      afterBlur,
      beforeDisable,
      afterDisable,
      beforeNext,
      replaced,
      longReleased,
    }
  })
  assert.deepEqual(result, {
    beforeBlur: true,
    afterBlur: false,
    beforeDisable: true,
    afterDisable: false,
    beforeNext: true,
    replaced: true,
    longReleased: true,
  })
})

function releasesImmediately(button, type) {
  return button.evaluate(async (el, event) => {
    const pointer = (name) =>
      el.dispatchEvent(
        new PointerEvent(name, {
          pointerId: 1,
          pointerType: "mouse",
          isPrimary: true,
          bubbles: true,
        })
      )
    pointer("pointerdown")
    await Promise.resolve()
    const before = el.hasAttribute("data-press")
    pointer(event)
    return before && !el.matches("[data-press],[data-press-shape]")
  }, type)
}

void test("cancellation, reduced motion and connected groups skip the press minimum", async (t) => {
  const { page, render } = await fixture(t)
  await render("pressShapes", "expressive")
  const play = page.getByRole("button", { name: "Play" })
  assert.ok(await releasesImmediately(play, "pointercancel"))
  await page.locator("[data-expanding]").waitFor({ state: "detached" })
  await render("connected")
  const buttons = page.getByRole("button", { name: "A", exact: true })
  assert.ok(await releasesImmediately(buttons.first(), "pointerup"))
  assert.ok(await releasesImmediately(buttons.last(), "pointerup"))
  await page.emulateMedia({ reducedMotion: "reduce" })
  await render("pressShapes", "standard")
  assert.ok(await releasesImmediately(play, "pointerup"))
  assert.equal(await page.locator("[data-expanding]").count(), 0)
})

async function pressGroup(page, name = "Play") {
  const target = page.getByRole("button", { name })
  // Waiting for a stable neighbour would miss the interruption.
  await target.hover({ force: true })
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.down()
  await page.waitForFunction(() => {
    const button = document.querySelector("[data-expanding] > [data-press]")
    return (
      button &&
      !button.getAnimations().some((a) => a.transitionProperty === "flex-basis")
    )
  })
  return target
}

void test("consumer styles preserve aspect and toggle orientation, and group springs respect width limits", async (t) => {
  const { page, render } = await fixture(t)
  await render("constrained")
  assert.deepEqual(
    await page
      .locator('[data-slot="aspect-ratio"]')
      .evaluate((el) => [el.offsetWidth, el.offsetHeight]),
    [200, 100]
  )
  assert.deepEqual(
    await page.locator('[data-slot="toggle-group"]').evaluateAll((groups) =>
      groups.map((el) => {
        const style = getComputedStyle(el)
        return [style.marginLeft, style.columnGap]
      })
    ),
    [
      ["13px", "8px"],
      ["17px", "12px"],
      ["19px", "8px"],
    ]
  )
  await page.getByRole("button", { name: "Top" }).focus()
  await page.keyboard.press("ArrowDown")
  assert.equal(await page.locator(":focus").textContent(), "Bottom")

  for (const name of ["Edge", "Middle", "Floor", "Medium", "Capped"]) {
    const group = page.getByRole("button", { name }).locator("..")
    const widths = () =>
      group.evaluate((el) =>
        Array.from(el.children, (item) => item.offsetWidth)
      )
    const rest = await widths()
    if (name === "Medium") {
      assert.equal(
        await group
          .locator("button")
          .last()
          .evaluate((el) => getComputedStyle(el).minWidth),
        "auto"
      )
    }
    await group.evaluate((el) => {
      const width = el.getBoundingClientRect().width
      window.drift = 0
      window.animated = []
      const sample = () => {
        const pressed = el.querySelector("[data-press]")
        if (
          pressed
            ?.getAnimations()
            .some(
              (a) =>
                a instanceof CSSTransition &&
                a.transitionProperty === "flex-basis"
            )
        ) {
          window.animated.push(pressed.getBoundingClientRect().width)
        }
        window.drift = Math.max(
          window.drift,
          Math.abs(el.getBoundingClientRect().width - width)
        )
        window.frame = requestAnimationFrame(sample)
      }
      sample()
    })
    await pressGroup(page, name)
    const pressed = await widths()
    if (name === "Edge") assert.deepEqual(pressed, [104, 56])
    if (name === "Middle") assert.deepEqual(pressed, [58, 115, 87])
    if (name === "Floor") assert.deepEqual(pressed, rest)
    if (name === "Medium") assert.deepEqual(pressed, [138, 102])
    if (name === "Capped") assert.deepEqual(pressed, [77, 106, 77])
    if (name === "Edge" || name === "Middle") {
      const end = name === "Edge" ? 104 : 115
      const frames = await page.evaluate(() => window.animated)
      assert.ok(
        frames.some((w) => w > 100 && w < end),
        `${name}: ${frames}`
      )
    }
    await page.mouse.up()
    await page.locator("[data-expanding]").waitFor({ state: "detached" })
    assert.deepEqual(await widths(), rest)
    const drift = await page.evaluate(() => {
      cancelAnimationFrame(window.frame)
      return window.drift
    })
    assert.ok(drift < 0.1, `${name} group drifted by ${drift}px`)
  }
})

void test("scaled groups expand in layout pixels", async (t) => {
  const { page, render } = await fixture(t)
  await page
    .locator("#root")
    .evaluate((el) => (el.style.transform = "scale(0.8)"))
  await render("standard", "100")
  const size = () =>
    page
      .locator("button")
      .first()
      .evaluate((el) => [
        el.offsetWidth,
        Math.round(el.getBoundingClientRect().width),
      ])
  assert.deepEqual(await size(), [100, 80])
  await pressGroup(page)
  assert.deepEqual(await size(), [115, 92])
  await page.mouse.up()
  await page.locator("[data-expanding]").waitFor({ state: "detached" })
  assert.deepEqual(await size(), [100, 80])

  const play = page.getByRole("button", { name: "Play" })
  const rest = await play.evaluate((el) => {
    el.style.boxSizing = "content-box"
    el.style.flexShrink = "1"
    return el.getBoundingClientRect().width
  })
  await pressGroup(page)
  const pressed = await play.evaluate((el) => el.getBoundingClientRect().width)
  assert.ok(Math.abs(pressed - rest * 1.15) < 0.1)
  await page.mouse.up()
  await page.locator("[data-expanding]").waitFor({ state: "detached" })
  assert.equal(
    await play.evaluate((el) => getComputedStyle(el).flexShrink),
    "1"
  )
})

void test("group release follows click edits without restarting on color changes", async (t) => {
  const { page, render } = await fixture(t)
  for (const mode of ["width", "label"]) {
    await render("resizing", mode)
    const play = await pressGroup(page)
    await play.evaluate((button) => {
      window.samples = [button.offsetWidth]
      window.spring = []
      for (const type of [
        "transitionrun",
        "transitioncancel",
        "transitionend",
      ]) {
        button.addEventListener(type, (event) => {
          if (event.propertyName !== "flex-basis") return
          window.spring.push(type)
          if (type === "transitionrun")
            button.style.color = "var(--md-sys-color-error)"
        })
      }
      const sample = () => {
        window.samples.push(button.offsetWidth)
        if (button.closest("[data-expanding]")) requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    })
    await page.mouse.up()
    await page.waitForFunction(
      () =>
        !document.querySelector("[data-expanding]") &&
        window.spring.includes("transitionend") &&
        window.samples.at(-1) === document.querySelector("button").offsetWidth
    )
    const [widths, spring] = await page.evaluate(() => [
      window.samples,
      window.spring,
    ])
    const end = widths.at(-1)
    assert.deepEqual(spring, ["transitionrun", "transitionend"])
    if (mode === "width") assert.equal(end, 160)
    assert.ok(Math.min(...widths) >= widths[0], widths.join(", "))
    assert.ok(
      widths.some((w) => w > widths[0] && w < end),
      widths.join(", ")
    )
    assert.ok(Math.abs(widths.at(-2) - end) <= 1, widths.join(", "))
  }
})

void test("a neighbour interrupts numeric release and reduced motion clears it", async (t) => {
  const { page, render } = await fixture(t)
  await page
    .locator("#root")
    .evaluate((el) => (el.style.interpolateSize = "allow-keywords"))
  await render("resizing", "width")
  await pressGroup(page)
  const buttons = page.locator("button")
  const interruptRelease = async (start) => {
    // Seek from transitionrun so a slow test runner can't miss the spring.
    await buttons.first().evaluate((button) => {
      button.addEventListener("transitionrun", function hold(event) {
        if (event.propertyName !== "flex-basis") return
        button.removeEventListener("transitionrun", hold)
        const basis = button
          .getAnimations()
          .find((a) => a.transitionProperty === "flex-basis")
        basis.pause()
        basis.currentTime = basis.effect.getComputedTiming().duration * 0.15
      })
    })
    await page.mouse.up()
    await page.waitForFunction((from) => {
      const first = document.querySelector("button")
      return (
        first.offsetWidth > from &&
        first.offsetWidth < 160 &&
        first
          .getAnimations()
          .some(
            (a) =>
              a.transitionProperty === "flex-basis" && a.playState === "paused"
          )
      )
    }, start)
  }
  await interruptRelease(115)
  await pressGroup(page, "Neighbour")
  assert.deepEqual(
    await buttons.evaluateAll((items) => items.map((el) => el.offsetWidth)),
    [142, 138]
  )
  await interruptRelease(142)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.locator("[data-expanding]").waitFor({ state: "detached" })
  assert.deepEqual(
    await buttons.evaluateAll((items) =>
      items.map((el) => [
        el.offsetWidth,
        el.style.getPropertyValue("--m3-group-basis"),
      ])
    ),
    [
      [160, ""],
      [120, ""],
    ]
  )
})

function luminance(color) {
  const [r, g, b] = color
    .match(/\d+/g)
    .map(Number)
    .map((n) => n / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

void test("vertical tabs, navigation focus and toolbar keyboard and color roles", async (t) => {
  const { page, render } = await fixture(t)
  await render("navigation")
  assert.equal(
    await page.getByRole("tablist").getAttribute("aria-orientation"),
    "vertical"
  )
  await page.getByRole("tab", { name: "First" }).press("ArrowDown")
  await page.locator("[role=tab]:focus").filter({ hasText: "Next" }).waitFor()
  assert.equal(
    await page
      .getByRole("tab", { name: "Locked" })
      .evaluate((el) => getComputedStyle(el).opacity),
    "0.38"
  )
  await page.getByRole("button", { name: "Home" }).focus()
  const outline = await page
    .locator("[data-slot=nav-item] [data-slot=ripple]")
    .evaluate((el) => {
      const pill = el.parentElement
      return [
        pill.getBoundingClientRect().width,
        getComputedStyle(pill).outlineWidth,
      ]
    })
  assert.deepEqual(outline, [56, "3px"])
  const docked = page.locator("[data-slot=docked-toolbar]")
  await docked.getByText("Start").focus()
  for (const role of ["checkbox", "button"]) {
    await page.keyboard.press("ArrowRight")
    const stop = docked.locator('[tabindex="0"]')
    await stop.and(page.locator(":focus")).and(page.getByRole(role)).waitFor()
    assert.equal(await stop.count(), 1)
  }
  assert.equal(await page.locator("button:focus").innerText(), "Save")
  await page.getByRole("radio", { name: "A" }).press("ArrowRight")
  await page
    .getByRole("radio", { name: "B" })
    .and(page.locator(":focus"))
    .waitFor()
  const buttons = page.locator("[role=toolbar] [data-variant=filled]")
  assert.equal(await buttons.count(), 3)
  for (const button of await buttons.all()) {
    const [bg, , fg] = await button.evaluate(controlPaint)
    assert.match(bg, /^rgb\(/)
    const [low, high] = [luminance(bg), luminance(fg)].toSorted((a, b) => a - b)
    const ratio = (high + 0.05) / (low + 0.05)
    assert.ok(ratio > 4.5, String(ratio))
  }
})

void test("sidebar concealment, responsive overrides and search re-entry", async (t) => {
  const { page, render } = await smallViewport(t)
  await render("sidebar")
  const panel = page.locator("#panel")
  await panel.getByRole("button", { name: "Inbox" }).waitFor()
  await panel.locator("[data-sidebar=trigger]").press("Enter")
  await panel.locator("[data-slot=sidebar-inner][inert]").waitFor()
  await page.locator("#available:focus").waitFor()
  const rail = panel.locator("[data-sidebar=rail]")
  assert.ok(await rail.evaluate((el) => !el.closest("[inert]")))
  await rail.click({ position: { x: 13, y: 40 } })
  await panel.getByRole("button", { name: "Inbox" }).waitFor()
  await render("sidebar", "icon")
  await page
    .locator("[data-collapsible=icon]")
    .getByRole("button", { name: "Inbox" })
    .waitFor()
  await render("sidebar", "mobile")
  await page.locator("#available").click()
  await page
    .locator("#panel.example[data-mobile][aria-label=Destinations]")
    .waitFor()
  await render("search")
  const input = page.getByRole("combobox")
  const active = () => input.getAttribute("aria-activedescendant")
  await input.click()
  await input.press("Escape")
  await page.getByRole("listbox").waitFor({ state: "detached" })
  await input.click()
  await page.getByRole("listbox").waitFor()
  await input.press("Escape")
  await input.press("a")
  await page.getByRole("listbox").waitFor()
  await input.press("Escape")
  await input.press("ArrowDown")
  assert.equal(await active(), "first")
  await render("search", "filtered")
  await page.locator("input:not([aria-activedescendant])").waitFor()
  await input.press("ArrowDown")
  assert.equal(await active(), "next")
  await page.getByText("Outside").click()
  await input.click()
  assert.equal(await active(), null)
  await input.press("ArrowDown")
  await render("search", "full")
  await page.locator('[data-variant="fullscreen"] #next').waitFor()
  assert.equal(await active(), "next")
  await render("search", "full-hidden")
  await input.and(page.locator(":not([aria-activedescendant])")).waitFor()
  await input.press("ArrowDown")
  assert.equal(await active(), null)
})

void test("select render callbacks can name the trigger or use the visible fallback", async (t) => {
  const { page, render } = await fixture(t)
  await render("selectNames")
  for (const name of ["Callback", "Fallback", "External"]) {
    await page.getByRole("combobox", { name, exact: true }).waitFor()
  }
  const trigger = page.getByRole("combobox", { name: "Callback" })
  assert.ok(await trigger.getAttribute("aria-describedby"))
})

void test("empty items accept HTML and keep numeric children", async (t) => {
  const { page, render } = await fixture(t)
  await render("emptyItems")
  await page.locator("strong").waitFor()
  assert.deepEqual(await page.locator("[data-slot=item]").allTextContents(), [
    "Saved",
    "0",
  ])
})

void test("chip padding, action corners and removal hit areas mirror in RTL", async (t) => {
  const { page, render } = await fixture(t)
  for (const dir of ["ltr", "rtl"]) {
    await render("chipDirection", dir)
    const root = page.locator(`#root > [dir=${dir}]`)
    await root.waitFor()
    const layout = await root.evaluate((el) => {
      // Switching direction transitions the physical padding on action chips.
      for (const animation of el.getAnimations({ subtree: true }))
        animation.finish()
      const styles = Array.from(el.querySelectorAll("button"), (b) =>
        getComputedStyle(b)
      )
      const remove = el.querySelectorAll("[data-slot=chip-trailing]")[1]
      const box = remove.getBoundingClientRect()
      const x = box.left + box.width / 2
      const y = box.top + box.height / 2
      const hit = (offset) =>
        remove.contains(document.elementFromPoint(x + offset, y))
      return {
        padding: styles
          .slice(0, 3)
          .map((s) => [s.paddingInlineStart, s.paddingInlineEnd]),
        corners: styles
          .slice(2, 4)
          .map((s) => [s.borderStartStartRadius, s.borderStartEndRadius]),
        hits: [hit(-24), hit(24)],
      }
    })
    assert.deepEqual(layout.padding, [
      ["8px", "16px"],
      ["12px", "20px"],
      ["8px", "4px"],
    ])
    assert.deepEqual(layout.corners, [
      ["12px", "0px"],
      ["0px", "12px"],
    ])
    assert.deepEqual(layout.hits, dir === "ltr" ? [true, false] : [false, true])
  }
})

void test("select and tooltip descriptions, independent chip actions and toggle names", async (t) => {
  const { page, render } = await fixture(t)
  await render("labels")
  await page
    .getByRole("combobox", {
      name: "Fruit",
      description: "Pick one",
      exact: true,
    })
    .waitFor()
  await page
    .getByRole("combobox", {
      name: "Custom",
      description: "Extra Details Pick two",
      exact: true,
    })
    .waitFor()
  const info = page.getByRole("button", { name: "Info" })
  const more = page.getByRole("button", { name: "More" })
  await info.hover()
  const popup = page.getByRole("tooltip").and(page.locator("[data-attached]"))
  const id = await popup.getAttribute("id")
  assert.ok(id)
  assert.equal(await info.getAttribute("aria-describedby"), "extra hint " + id)
  assert.equal(await more.getAttribute("aria-describedby"), null)
  await render("labels", "renamed")
  await info
    .and(page.locator('[aria-describedby="extra hint renamed"]'))
    .waitFor()
  await render("labels", "hidden")
  await info.and(page.locator('[aria-describedby="extra hint"]')).waitFor()
  await render("labels", "visible")
  await more.hover()
  await more.and(page.locator('[aria-describedby="visible"]')).waitFor()
  assert.equal(await info.getAttribute("aria-describedby"), "extra hint")
  const chip = page.locator("[data-slot=input-chip]")
  assert.ok((await chip.boundingBox()).width >= 88)
  await chip.getByRole("button", { name: "Remove" }).click()
  assert.equal(await page.title(), "remove")
  await chip.getByRole("button", { name: "A" }).click()
  assert.equal(await page.title(), "removeedit")
  await page.getByRole("button", { name: "Star" }).click()
  await page.getByRole("button", { name: "Star", pressed: true }).waitFor()
})

function rowShape(el) {
  const s = getComputedStyle(el)
  for (const a of el.getAnimations()) a.finish()
  return [s.borderTopLeftRadius, s.outlineOffset]
}

void test("segmented items distinguish focus, press, selection and disabled hover", async (t) => {
  const { page, render } = await fixture(t)
  await render("items")
  const [selected, leading] = await roleColors(
    page,
    "on-secondary-container",
    "on-surface-variant"
  )
  for (const label of ["Title", "Description"])
    assert.equal(
      await page.getByText(label).evaluate((el) => getComputedStyle(el).color),
      selected
    )
  assert.equal(
    await page.getByText("Icon").evaluate((el) => getComputedStyle(el).color),
    leading
  )
  const row = page.getByRole("button", { name: "Edit" })
  await row.locator(":scope > [data-slot=ripple]").waitFor()
  await page.keyboard.press("Tab")
  assert.deepEqual(await row.evaluate(rowShape), ["16px", "-3px"])
  await row.blur()
  await row.hover()
  assert.equal((await row.evaluate(rowShape))[0], "12px")
  await page.mouse.down()
  await page.locator("[data-slot=item][data-press]").waitFor()
  assert.equal((await row.evaluate(rowShape))[0], "16px")
  await page.mouse.up()
  const disabled = page.getByText("Disabled")
  await disabled.hover()
  assert.equal((await disabled.evaluate(rowShape))[0], "4px")
  assert.equal(
    await disabled.evaluate((el) => getComputedStyle(el).opacity),
    "0.38"
  )
  assert.equal((await disabled.evaluate(controlPaint)).at(-1), "0")
  await page
    .getByRole("button", { name: "Own" })
    .locator("[data-slot=ripple]")
    .waitFor()
  const draft = page.getByRole("textbox")
  await draft.fill("keep")
  await render("items", "interactive")
  await page
    .locator("[data-slot=item]:has(input) > [data-slot=ripple]")
    .waitFor()
  assert.equal(await draft.inputValue(), "keep")
})

async function focusOutline(el) {
  await Promise.all(el.getAnimations().map((animation) => animation.finished))
  const style = getComputedStyle(el)
  return [style.outlineStyle, style.outlineWidth, style.outlineOffset]
}

void test("pagination without href supports Tab, Enter and Space and skips disabled actions", async (t) => {
  const { page, render } = await fixture(t)
  await render("pageActions")
  await page.getByRole("button", { name: "Before" }).press("Tab")
  assert.equal(await page.locator(":focus").textContent(), "2")
  const action = page.getByRole("button", { name: "2" })
  assert.equal(await action.getAttribute("aria-current"), "page")
  await page.keyboard.press("Enter")
  assert.equal(await page.title(), "2")
  await page.keyboard.down("Space")
  assert.equal(await page.title(), "2")
  await page.keyboard.up("Space")
  assert.equal(await page.title(), "22")
  await page.keyboard.press("Tab")
  assert.equal(await page.locator(":focus").textContent(), "After")
  const disabled = page.getByRole("button", { name: "3", disabled: true })
  await disabled.evaluate((el) => el.click())
  await disabled.press("Enter")
  await disabled.press("Space")
  assert.equal(await page.title(), "22")
})

void test("popup links, pagination, calendar dropdowns and app bar titles remain accessible", async (t) => {
  const { page, render } = await smallViewport(t)
  await render("navigationFocus")
  const trigger = page.getByRole("button", { name: "Browse" })
  await trigger.waitFor()
  await page.keyboard.press("Tab")
  await page.keyboard.press("Enter")
  const current = page.getByRole("link", { name: "Current" })
  await current.waitFor()
  await page.keyboard.press("Tab")
  await current.and(page.locator(":focus-visible")).waitFor()
  assert.equal(await current.getAttribute("data-active"), "")
  assert.deepEqual(await current.evaluate(focusOutline), [
    "solid",
    "3px",
    "-3px",
  ])
  assert.deepEqual(
    await current.evaluate((el) => {
      const style = getComputedStyle(el)
      return [style.backgroundColor, style.color]
    }),
    await roleColors(page, "secondary-container", "on-secondary-container")
  )
  await page.keyboard.press("Escape")
  const next = page.getByRole("link", { name: "Next", exact: true })
  await next.locator("[data-slot=ripple]").waitFor()
  await trigger.and(page.locator(":focus")).waitFor()
  await page.keyboard.press("Tab")
  await next.and(page.locator(":focus")).waitFor()
  assert.equal(await next.getAttribute("data-variant"), "ghost")
  assert.equal(await next.getAttribute("data-size"), "icon")
  await page.keyboard.press("Space")
  assert.equal(new URL(page.url()).hash, "")
  await page.keyboard.down("Enter")
  assert.equal(await next.getAttribute("data-press"), "")
  await page.keyboard.up("Enter")
  await page.waitForURL("**/#next")
  await page.keyboard.press("Tab")
  const active = page.getByRole("link", { name: "1", exact: true })
  assert.deepEqual(
    await active.evaluate((el) => [
      el.dataset.variant,
      el.dataset.size,
      getComputedStyle(el).borderTopWidth,
    ]),
    ["outline", "xl", "3px"]
  )
  await page.keyboard.press("Tab")
  const blocked = page.getByRole("link", { name: "Blocked" })
  await blocked.and(page.locator(":focus")).waitFor()
  assert.equal(await blocked.getAttribute("href"), null)
  await page.keyboard.press("Enter")
  assert.equal(
    await blocked.evaluate((el) =>
      el.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true })
      )
    ),
    false
  )
  assert.equal(await blocked.getAttribute("data-clicked"), null)
  assert.equal(await page.evaluate(() => location.hash), "#next")

  // DayPicker can expose up to two month navigation buttons before the selects.
  for (let i = 0; i < 3 && !(await page.locator("select:focus").count()); i++)
    await page.keyboard.press("Tab")
  assert.deepEqual(
    await page
      .locator(".rdp-dropdown_root:has(:focus-visible)")
      .evaluate(focusOutline),
    ["solid", "3px", "2px"]
  )

  const small = page.locator("[data-slot=app-bar][data-size=small]")
  assert.ok(
    await small.evaluate((el) => {
      const bar = el.getBoundingClientRect()
      const title = el.querySelector("h1").getBoundingClientRect()
      const [start, end] = el.querySelectorAll("button")
      return (
        Math.abs(title.left + title.width / 2 - bar.left - bar.width / 2) < 1 &&
        start.getBoundingClientRect().right <= title.left &&
        end.getBoundingClientRect().left >= title.right
      )
    })
  )
  for (const scale of [100, 200]) {
    await page.evaluate(
      (size) => (document.documentElement.style.fontSize = size + "%"),
      scale
    )
    for (const size of ["medium", "large"]) {
      const title = page.locator(`[data-slot=app-bar][data-size=${size}] h1`)
      assert.ok(
        await title.evaluate((el) => {
          const rect = el.getBoundingClientRect()
          return (
            Math.abs(
              rect.height - 2 * parseFloat(getComputedStyle(el).lineHeight)
            ) < 1 &&
            rect.bottom <= el.closest("header").getBoundingClientRect().bottom
          )
        }),
        size + " at " + scale + "%"
      )
    }
  }
})

void test("carousels, message scrolling and charts respect direction, editing and reduced motion", async (t) => {
  const { page, render } = await fixture(t)
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await render("scrollControls")
  const track = page.getByRole("group", { name: "Carousel items" })
  const slides = track.locator("[data-slot=carousel-item]")
  await slides.first().and(page.locator('[data-size="large"]')).waitFor()
  // The large marker has a 1px tolerance and can precede the final snap.
  await track.evaluate((el) => {
    el.addEventListener("scrollend", () => (el.dataset.settled = ""), {
      once: true,
    })
  })
  await track.press("ArrowLeft")
  await track.and(page.locator("[data-settled]")).waitFor()
  assert.equal(await slides.nth(1).getAttribute("data-size"), "large")
  assert.ok(await track.evaluate((el) => el.scrollLeft < 0))
  const preview = await slides.nth(2).boundingBox()
  const selected = await slides.nth(1).boundingBox()
  assert.ok(preview.width >= 40 && preview.x < selected.x && preview.x >= 0)

  const draft = track.getByRole("textbox", { name: "Draft" })
  await draft.fill("in progress")
  const original = await slides.nth(1).elementHandle()
  const selectedOffset = await track.evaluate((el) => el.scrollLeft)
  for (const reducedMotion of ["reduce", "no-preference", "reduce"]) {
    await page.emulateMedia({ reducedMotion })
    await slides
      .last()
      .waitFor({ state: reducedMotion === "reduce" ? "visible" : "hidden" })
    assert.ok(
      await slides
        .nth(1)
        .evaluate(
          (el, previous) =>
            el === previous &&
            el.querySelector("input") === document.activeElement,
          original
        )
    )
    assert.equal(await draft.inputValue(), "in progress")
    assert.equal(await track.evaluate((el) => el.scrollLeft), selectedOffset)
  }
  const widths = () =>
    slides.evaluateAll((nodes) => nodes.map((el) => el.offsetWidth))
  const fixed = await widths()
  assert.ok(fixed.every((w) => w === fixed[0] && w > 0))
  const before = await track.evaluate((el) => el.scrollLeft)
  await track.press("ArrowLeft")
  assert.ok((await track.evaluate((el) => el.scrollLeft)) < before)
  assert.deepEqual(await widths(), fixed)

  const carousel = page.locator(
    "[data-slot=carousel]:has([data-slot=carousel-content])"
  )
  await carousel.locator("[data-slot=carousel-next]:enabled").waitFor()
  const input = carousel.locator("input")
  await input.focus()
  await input.evaluate((el) => el.setSelectionRange(0, 0))
  await input.press("ArrowRight")
  assert.equal(await input.evaluate((el) => el.selectionStart), 1)
  await page.keyboard.press("Tab")
  await page.keyboard.press("ArrowRight")
  await carousel
    .getByRole("tab", { name: "Second", selected: true })
    .and(page.locator(":focus"))
    .waitFor()
  assert.equal(
    await carousel
      .locator("[data-slot=carousel-content] > div")
      .evaluate((el) => new DOMMatrix(el.style.transform).m41),
    0
  )
  assert.ok(
    await carousel.evaluate((el) => {
      const first = el.querySelector("[data-slot=carousel-item]")
      const strip = first.parentElement
      el.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
      )
      return new DOMMatrix(strip.style.transform).m41 === -first.offsetWidth
    })
  )

  await page.waitForFunction(() => {
    const viewport = document.querySelector("[data-slot=carousel-content]")
    const second = viewport.querySelectorAll("[data-slot=carousel-item]")[1]
    return (
      second.getBoundingClientRect().right ===
      viewport.getBoundingClientRect().right
    )
  })
  const viewport = page.locator("[data-slot=message-scroller-viewport]")
  await viewport.evaluate((el) => {
    const scroll = el.scrollTo.bind(el)
    el.scrollTo = (options) => {
      el.dataset.behavior = options.behavior
      scroll(options)
    }
  })
  await page.locator("[data-slot=message-scroller-button]").click()
  assert.equal(await viewport.getAttribute("data-behavior"), "instant")
  assert.ok(await viewport.evaluate((el) => el.scrollTop > 0))
  await page.getByRole("button", { name: "Jump" }).click()
  assert.equal(await viewport.getAttribute("data-behavior"), "instant")
  assert.equal(await viewport.evaluate((el) => el.scrollTop), 0)

  const chart = page.locator("[data-slot=chart]")
  assert.equal(
    await chart.evaluate((el) =>
      getComputedStyle(el).getPropertyValue("--color-sales").trim()
    ),
    "currentColor"
  )
  assert.equal(
    await chart.locator("[data-slot=chart-tooltip-content]").textContent(),
    "[1,0,0][2,B,2]"
  )
  await page.keyboard.press("Tab")
  const surface = chart.locator(".recharts-surface")
  await surface.focus()
  assert.deepEqual(await surface.evaluate(focusOutline), [
    "solid",
    "3px",
    "-3px",
  ])
})

void test("auto icons, RTL split corners and ripple ownership survive interrupted presses", async (t) => {
  const { page, render } = await fixture(t)
  await render("rtlPress")
  await page.locator("#favorite > svg").first().waitFor()
  assert.equal(await page.locator("#favorite").count(), 1)
  assert.equal(await page.locator("#favorite > svg[data-attached]").count(), 1)
  assert.equal(
    await page
      .locator("#favorite > .m3-icon-outline")
      .getAttribute("data-attached"),
    ""
  )
  assert.deepEqual(
    await page
      .locator("[data-slot=split-button] button")
      .evaluateAll((buttons) =>
        buttons.map((el) => {
          const style = getComputedStyle(el)
          return [style.borderTopLeftRadius, style.borderTopRightRadius]
        })
      ),
    [
      ["4px", "20px"],
      ["20px", "4px"],
    ]
  )
  const save = page.getByRole("button", { name: "Save", exact: true })
  assert.ok(await releasesImmediately(save, "pointerup"))
  await save.dispatchEvent("keydown", { key: " " })
  assert.deepEqual(
    await save.evaluate((el) => {
      for (const animation of el.getAnimations()) animation.finish()
      const style = getComputedStyle(el)
      return [style.borderTopLeftRadius, style.borderTopRightRadius]
    }),
    ["12px", "20px"]
  )
  await save.dispatchEvent("keyup", { key: " " })
  const hold = page.getByRole("button", { name: "Hold" })
  await hold.dispatchEvent("pointerdown", {
    pointerId: 1,
    isPrimary: true,
    button: 0,
    pointerType: "mouse",
  })
  for (const type of ["pointerup", "pointercancel"])
    await hold.dispatchEvent(type, { pointerId: 2 })
  const ripple = hold.locator(".m3-ripple")
  // Wait past the minimum ripple lifetime so a foreign release cannot pass unnoticed.
  await ripple.evaluate((el) =>
    Promise.all(el.getAnimations().map((a) => a.finished))
  )
  assert.equal(await hold.getAttribute("data-press"), "")
  assert.equal(await ripple.getAttribute("data-pressed"), "")
  await hold.evaluate((el) => (el.disabled = true))
  await page
    .locator("[data-press], .m3-ripple[data-pressed]")
    .waitFor({ state: "detached" })
})
