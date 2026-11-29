import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, attributes = "") {
  await page.route("**/key-input.html", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html>
        <script type="module">
          import { register } from "./js/key-input-registerer.js";
          register();
        </script>
        <input is="key-input" id="target" ${attributes}>
        <input id="other">`,
    }),
  );
  await page.goto("/key-input.html");
}

const target = (page: Page) => page.locator("#target");
const other = (page: Page) => page.locator("#other");

test("should input a single key and a modified key", async ({ page }) => {
  await open(page);
  await target(page).focus();
  await page.keyboard.press("KeyD");
  await expect(target(page)).toHaveValue("KeyD");
  await page.keyboard.down("Shift");
  await page.keyboard.press("KeyD");
  await expect(target(page)).toHaveValue("Shift + KeyD");
  await page.keyboard.up("Shift");
});

test("should input multiple keys in order", async ({ page }) => {
  await open(page, "multiple");
  await target(page).focus();
  await page.keyboard.down("KeyA");
  await page.keyboard.down("KeyB");
  await expect(target(page)).toHaveValue("KeyA + KeyB");
  await page.keyboard.up("KeyA");
  await page.keyboard.down("KeyC");
  await expect(target(page)).toHaveValue("KeyB + KeyC");
  await page.keyboard.up("KeyB");
  await page.keyboard.up("KeyC");
});

test("should include modifier keys with multiple keys", async ({ page }) => {
  await open(page, "multiple");
  await target(page).focus();
  await page.keyboard.down("Shift");
  await page.keyboard.down("KeyA");
  await page.keyboard.down("KeyS");
  await expect(target(page)).toHaveValue("Shift + KeyA + KeyS");
  await page.keyboard.up("KeyS");
  await page.keyboard.up("KeyA");
  await page.keyboard.up("Shift");
});

test("should treat modifier keys as normal keys with raw-mod", async ({
  page,
}) => {
  await open(page, "multiple raw-mod");
  await target(page).focus();
  await page.keyboard.down("Shift");
  await expect(target(page)).toHaveValue("ShiftLeft");
  await page.keyboard.down("KeyA");
  await expect(target(page)).toHaveValue("ShiftLeft + KeyA");
  await page.keyboard.up("KeyA");
  await page.keyboard.up("Shift");
});

test("should not display a modifier key alone without raw-mod", async ({
  page,
}) => {
  await open(page, "multiple");
  await target(page).focus();
  await page.keyboard.down("Shift");
  await expect(target(page)).toHaveValue("");
  await page.keyboard.down("KeyA");
  await expect(target(page)).toHaveValue("Shift + KeyA");
  await page.keyboard.up("KeyA");
  await page.keyboard.up("Shift");
});

test("should ignore keys matching the ignore pattern", async ({ page }) => {
  await open(page, 'ignore="( |^)(Tab|KeyA)$"');
  await target(page).focus();

  const changesHandle = await page.evaluateHandle(() => {
    const events: { value: string; bubbles: boolean }[] = [];
    document.addEventListener("change", (event) => {
      const changed = event.target;
      if (changed instanceof HTMLInputElement && changed.id === "target") {
        events.push({ value: changed.value, bubbles: event.bubbles });
      }
    });
    return events;
  });

  await page.keyboard.press("KeyA");
  await expect(target(page)).toHaveValue("");

  await page.keyboard.press("KeyD");
  await expect(target(page)).toHaveValue("KeyD");

  const changes = await changesHandle.evaluate((events) => events);
  expect(changes).toEqual([{ value: "KeyD", bubbles: true }]);
});

test("should clear held keys on blur (#44)", async ({ page }) => {
  await open(page, "multiple");
  await target(page).focus();
  await page.keyboard.down("KeyA");
  await expect(target(page)).toHaveValue("KeyA");
  await other(page).focus();
  await target(page).focus();
  await page.keyboard.down("KeyB");
  await expect(target(page)).toHaveValue("KeyB");
  await page.keyboard.up("KeyB");
});
