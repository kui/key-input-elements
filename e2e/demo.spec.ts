import { expect, test, type Page } from "@playwright/test";

const keyinput1 = (page: Page) => page.locator("#keyinput1");
const keyinput2 = (page: Page) => page.locator("#keyinput2");

test("should run the KeyInputMatcher demo without errors", async ({ page }) => {
  const errors: unknown[] = [];
  page.on("pageerror", (error) => errors.push(error));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      !message.location().url.endsWith("/favicon.ico")
    )
      errors.push(message.text());
  });

  await page.goto("/");
  await keyinput1(page).focus();
  await page.keyboard.down("Shift");
  await page.keyboard.down("KeyA");
  await page.keyboard.down("KeyS");
  await page.keyboard.down("KeyD");
  await expect(keyinput1(page)).toHaveValue("Shift + KeyA + KeyS + KeyD");
  await expect(page.locator("#display1")).toHaveText("true");
  await expect(page.locator("#display2")).toHaveText("true");
  await expect(page.locator("#display3")).toHaveText("true");

  await page.keyboard.up("KeyD");
  await page.keyboard.up("KeyS");
  await page.keyboard.up("KeyA");
  await page.keyboard.up("Shift");
  await page.keyboard.press("KeyD");
  await expect(page.locator("#display1")).toHaveText("false");
  await expect(page.locator("#display2")).toHaveText("false");
  await expect(page.locator("#display3")).toHaveText("false");

  expect(errors).toEqual([]);
});

test("should run the KeyHoldMatcher demo without errors", async ({ page }) => {
  const errors: unknown[] = [];
  page.on("pageerror", (error) => errors.push(error));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      !message.location().url.endsWith("/favicon.ico")
    )
      errors.push(message.text());
  });

  await page.goto("/");
  await keyinput2(page).focus();
  await page.keyboard.down("Shift");
  await page.keyboard.down("KeyA");
  await page.keyboard.down("KeyS");
  await expect(page.locator("#display4")).toHaveText("true");
  await expect(page.locator("#display5")).toHaveText("true");

  await page.keyboard.up("KeyS");
  await expect(page.locator("#display4")).toHaveText("false");
  await expect(page.locator("#display5")).toHaveText("false");

  await page.keyboard.up("KeyA");
  await page.keyboard.up("Shift");

  expect(errors).toEqual([]);
});
