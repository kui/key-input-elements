import { KeyInputMatcher } from "../../ts/event-matchers/key-input.ts";

function parse(pattern: string): KeyInputMatcher {
  const parsed = KeyInputMatcher.parse(pattern);
  if (!parsed) throw new Error(`Unexpected null for the pattern: ${pattern}`);
  return parsed;
}

describe("EventMatcher", () => {
  describe("keydown", () => {
    it("should return a matcher", () => {
      const m = parse("KeyA");

      const matcher1 = m.keydown({ code: "KeyA", type: "keydown" });
      expect(matcher1.match()).toBe(true);
      expect(matcher1.match({ rawMod: true })).toBe(true);
      expect(matcher1.match({ historySensitive: "orderSensitive" })).toBe(true);
      expect(matcher1.match({ historySensitive: "ignore" })).toBe(true);
      m.reset();

      const matcher2 = m.keydown({ code: "KeyB", type: "keydown" });
      expect(matcher2.match()).toBe(false);
      expect(matcher2.match({ rawMod: true })).toBe(false);
      expect(matcher2.match({ historySensitive: "orderSensitive" })).toBe(
        false,
      );
      expect(matcher2.match({ historySensitive: "ignore" })).toBe(false);
    });
    it("should return a matcher with modifier keys", () => {
      const m = parse("Ctrl + KeyA");

      m.keydown({ type: "keydown", ctrlKey: true, code: "ControlLeft" });
      const matcher1 = m.keydown({
        type: "keydown",
        ctrlKey: true,
        code: "KeyA",
      });
      expect(matcher1.match()).toBe(true);
      expect(matcher1.match({ rawMod: true })).toBe(false);
      expect(matcher1.match({ historySensitive: "orderSensitive" })).toBe(true);
      expect(matcher1.match({ historySensitive: "ignore" })).toBe(true);
      m.reset();
    });
    it("should return a matcher with multi keys", () => {
      const m = parse("Ctrl + Alt + KeyA + KeyB + KeyC");
      m.keydown({ type: "keydown", ctrlKey: true, code: "ControlLeft" });
      m.keydown({
        type: "keydown",
        ctrlKey: true,
        altKey: true,
        code: "AltLeft",
      });
      const matcher1 = m.keydown({
        type: "keydown",
        ctrlKey: true,
        altKey: true,
        code: "KeyC",
      });
      expect(matcher1.match()).toBe(false);
      expect(matcher1.match({ rawMod: true })).toBe(false);
      expect(matcher1.match({ historySensitive: "orderSensitive" })).toBe(
        false,
      );
      expect(matcher1.match({ historySensitive: "ignore" })).toBe(true);
      m.reset();

      m.keydown({ type: "keydown", code: "KeyA" });
      m.keydown({ type: "keydown", code: "KeyB" });
      m.keydown({ type: "keydown", ctrlKey: true, code: "ControlLeft" });
      m.keydown({
        type: "keydown",
        ctrlKey: true,
        altKey: true,
        code: "AltLeft",
      });
      const matcher2 = m.keydown({
        type: "keydown",
        ctrlKey: true,
        altKey: true,
        code: "KeyC",
      });
      expect(matcher2.match()).toBe(true);
      expect(matcher2.match({ rawMod: true })).toBe(false);
      expect(matcher2.match({ historySensitive: "orderSensitive" })).toBe(true);
      expect(matcher2.match({ historySensitive: "ignore" })).toBe(true);
      expect(matcher2.match({ historySensitive: "ignore", rawMod: true })).toBe(
        true,
      );
      m.reset();

      m.keydown({ type: "keydown", code: "KeyB" });
      m.keydown({ type: "keydown", code: "KeyA" });
      m.keydown({ type: "keydown", ctrlKey: true, code: "ControlLeft" });
      m.keydown({
        type: "keydown",
        ctrlKey: true,
        altKey: true,
        code: "AltLeft",
      });
      const matcher3 = m.keydown({
        type: "keydown",
        ctrlKey: true,
        altKey: true,
        code: "KeyC",
      });
      expect(matcher3.match()).toBe(true);
      expect(matcher3.match({ rawMod: true })).toBe(false);
      expect(matcher3.match({ historySensitive: "orderSensitive" })).toBe(
        false,
      );
      expect(matcher3.match({ historySensitive: "ignore" })).toBe(true);
      expect(matcher3.match({ historySensitive: "ignore", rawMod: true })).toBe(
        true,
      );

      m.keydown({ type: "keydown", code: "KeyB" });
      m.keydown({ type: "keydown", code: "KeyC" });
      m.keydown({ type: "keydown", code: "KeyD" });
      m.keydown({ type: "keydown", ctrlKey: true, code: "ControlLeft" });
      m.keydown({
        type: "keydown",
        ctrlKey: true,
        altKey: true,
        code: "AltLeft",
      });
      const matcher4 = m.keydown({
        type: "keydown",
        ctrlKey: true,
        altKey: true,
        code: "KeyA",
      });
      expect(matcher4.match()).toBe(false);
      expect(matcher4.match({ rawMod: true })).toBe(false);
      expect(matcher4.match({ historySensitive: "orderSensitive" })).toBe(
        false,
      );
      expect(matcher4.match({ historySensitive: "ignore" })).toBe(false);
    });
  });

  describe("keyup", () => {
    it("should return a matcher", () => {
      const m = parse("KeyA");
      m.keydown({ type: "keydown", code: "KeyA" });
      const matcher = m.keyup({ type: "keyup", code: "KeyA" });
      expect(matcher.match()).toBe(true);
    });
  });

  describe("parse", () => {
    it.each(["", " ", "Ctrl +", "KeyA + + KeyB"])(
      "returns null for the empty or invalid pattern %j",
      (pattern) => {
        const warn = jest
          .spyOn(console, "warn")
          .mockImplementation(() => undefined);
        expect(KeyInputMatcher.parse(pattern)).toBeNull();
        warn.mockRestore();
      },
    );

    it("returns a matcher for a valid pattern", () => {
      expect(KeyInputMatcher.parse(" Ctrl + KeyA ")).toBeInstanceOf(
        KeyInputMatcher,
      );
    });
  });
});
