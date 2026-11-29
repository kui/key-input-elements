import { readFileSync } from "node:fs";
import { KeyHoldTracker, resetOnBlur } from "../ts/key-hold-tracker.ts";
import { KeyHoldMatcher } from "../ts/event-matchers/key-hold.ts";
import { KeyInput } from "../ts/key-input.ts";

function parse(pattern: string): KeyInput {
  const parsed = KeyInput.parse(pattern);
  if (!parsed) throw new Error(`Unexpected null for the pattern: ${pattern}`);
  return parsed;
}

function keydowns(tracker: KeyHoldTracker, ...codes: string[]) {
  for (const code of codes) tracker.keydown({ type: "keydown", code });
}

describe("KeyHoldTracker", () => {
  it("matches several patterns with one stroke", () => {
    const tracker = new KeyHoldTracker();
    tracker.keydown({ type: "keydown", code: "ControlLeft", ctrlKey: true });
    const stroke = tracker.keydown({
      type: "keydown",
      code: "KeyA",
      ctrlKey: true,
    });

    expect(stroke.holds(parse("Ctrl + KeyA"))).toBe(true);
    expect(stroke.holds(parse("KeyA"))).toBe(true);
    expect(stroke.holds(parse("KeyB"))).toBe(false);
    expect(stroke.is(parse("Ctrl + KeyA"))).toBe(true);
    expect(stroke.is(parse("KeyA"))).toBe(false);
  });

  it("holds() sees the keys after a keyup, and is() sees them before", () => {
    const tracker = new KeyHoldTracker();
    keydowns(tracker, "KeyA", "KeyB");
    const stroke = tracker.keyup({ type: "keyup", code: "KeyB" });

    expect(stroke.holds(parse("KeyA"))).toBe(true);
    expect(stroke.holds(parse("KeyB"))).toBe(false);
    expect(stroke.is(parse("KeyA + KeyB"))).toBe(true);
    expect(stroke.is(parse("KeyA"))).toBe(false);
  });

  it("keeps a stroke unchanged by later events", () => {
    const tracker = new KeyHoldTracker();
    const first = tracker.keydown({ type: "keydown", code: "KeyA" });
    keydowns(tracker, "KeyB");
    tracker.keyup({ type: "keyup", code: "KeyA" });
    tracker.reset();

    expect(first.holds(parse("KeyA"))).toBe(true);
    expect(first.holds(parse("KeyB"))).toBe(false);
    expect(first.is(parse("KeyA"))).toBe(true);
  });

  it("shares the held keys between the patterns", () => {
    const tracker = new KeyHoldTracker();
    keydowns(tracker, "Space");
    const stroke = tracker.keydown({ type: "keydown", code: "KeyF" });

    // A pattern parsed after the keydowns still sees the held keys.
    expect(stroke.holds(parse("Space + KeyF"))).toBe(true);
    expect(stroke.holds(parse("Space"))).toBe(true);
  });

  it("never matches a null pattern", () => {
    const tracker = new KeyHoldTracker();
    const stroke = tracker.keydown({ type: "keydown", code: "KeyA" });

    expect(stroke.holds(null)).toBe(false);
    expect(stroke.holds(null, { rawMod: true })).toBe(false);
    expect(stroke.is(null)).toBe(false);
    expect(stroke.is(null, { historySensitive: "ignore" })).toBe(false);
  });

  it("forgets the held keys on reset()", () => {
    const tracker = new KeyHoldTracker();
    keydowns(tracker, "KeyA");
    tracker.reset();
    tracker.reset();
    const stroke = tracker.keydown({ type: "keydown", code: "KeyB" });

    expect(stroke.holds(parse("KeyA"))).toBe(false);
    expect(stroke.is(parse("KeyB"))).toBe(true);
  });

  it("warns about an unexpected event type and still tracks it", () => {
    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    try {
      const tracker = new KeyHoldTracker();
      const stroke = tracker.keydown({ type: "keyup", code: "KeyA" });
      tracker.keyup({ type: "keydown", code: "KeyB" });

      expect(warn).toHaveBeenCalledTimes(2);
      expect(warn).toHaveBeenCalledWith("Unexpected event type: %s", "keyup");
      expect(warn).toHaveBeenCalledWith("Unexpected event type: %s", "keydown");
      expect(stroke.holds(parse("KeyA"))).toBe(true);
    } finally {
      warn.mockRestore();
    }
  });

  it("does not warn for the expected event types", () => {
    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    try {
      const tracker = new KeyHoldTracker();
      tracker.keydown({ type: "keydown", code: "KeyA" });
      tracker.keyup({ type: "keyup", code: "KeyA" });

      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("is listed in the package exports", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
      exports: Record<string, unknown>;
    };
    expect(pkg.exports["./key-hold-tracker"]).toEqual({
      types: "./types/key-hold-tracker.d.ts",
      default: "./js/key-hold-tracker.js",
    });
  });
});

describe("KeyHoldTracker with a lost keyup", () => {
  it("forgets a modifier key whose flag is false on a later keydown", () => {
    const tracker = new KeyHoldTracker();
    tracker.keydown({ type: "keydown", code: "ControlLeft", ctrlKey: true });
    // Ctrl + Tab moves the focus to another tab, and the keyups are lost.
    tracker.keydown({ type: "keydown", code: "Tab", ctrlKey: true });
    const stroke = tracker.keydown({
      type: "keydown",
      code: "KeyF",
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      metaKey: false,
    });

    expect(stroke.holds(parse("ControlLeft"), { rawMod: true })).toBe(false);
    expect(stroke.holds(parse("Tab + KeyF"))).toBe(true);
    expect(stroke.is(parse("Tab + KeyF"))).toBe(true);
  });

  it("forgets both sides of a modifier key on a later keyup", () => {
    const tracker = new KeyHoldTracker();
    tracker.keydown({ type: "keydown", code: "ShiftLeft", shiftKey: true });
    tracker.keydown({ type: "keydown", code: "ShiftRight", shiftKey: true });
    tracker.keydown({ type: "keydown", code: "KeyA", shiftKey: true });
    const stroke = tracker.keyup({
      type: "keyup",
      code: "KeyA",
      shiftKey: false,
    });

    expect(stroke.is(parse("KeyA"))).toBe(true);
    expect(stroke.holds(parse("ShiftLeft"), { rawMod: true })).toBe(false);
    expect(stroke.holds(parse("ShiftRight"), { rawMod: true })).toBe(false);
  });

  it("keeps the released modifier key for is() of its keyup", () => {
    const tracker = new KeyHoldTracker();
    tracker.keydown({ type: "keydown", code: "AltLeft", altKey: true });
    tracker.keydown({ type: "keydown", code: "KeyX", altKey: true });
    const stroke = tracker.keyup({
      type: "keyup",
      code: "AltLeft",
      altKey: false,
    });

    expect(stroke.is(parse("AltLeft + KeyX"), { rawMod: true })).toBe(true);
    expect(stroke.holds(parse("KeyX"))).toBe(true);
    expect(stroke.holds(parse("AltLeft"), { rawMod: true })).toBe(false);
  });

  it("keeps a modifier key when the flag is missing", () => {
    const tracker = new KeyHoldTracker();
    tracker.keydown({ type: "keydown", code: "MetaLeft", metaKey: true });
    const stroke = tracker.keydown({ type: "keydown", code: "KeyK" });

    expect(stroke.holds(parse("MetaLeft + KeyK"), { rawMod: true })).toBe(true);
  });

  it("still holds a non-modifier key until reset()", () => {
    const tracker = new KeyHoldTracker();
    tracker.keydown({ type: "keydown", code: "Tab" });
    const stroke = tracker.keydown({
      type: "keydown",
      code: "KeyF",
      ctrlKey: false,
    });

    expect(stroke.holds(parse("Tab"))).toBe(true);
  });
});

describe("resetOnBlur", () => {
  it("resets the tracker on each blur of the target until removed", () => {
    const tracker = new KeyHoldTracker();
    const target = new EventTarget();
    const remove = resetOnBlur(tracker, target);

    keydowns(tracker, "Tab");
    target.dispatchEvent(new Event("blur"));
    expect(
      tracker.keydown({ type: "keydown", code: "KeyF" }).holds(parse("Tab")),
    ).toBe(false);

    keydowns(tracker, "Tab");
    target.dispatchEvent(new Event("blur"));
    expect(
      tracker.keydown({ type: "keydown", code: "KeyF" }).holds(parse("Tab")),
    ).toBe(false);

    remove();
    keydowns(tracker, "Tab");
    target.dispatchEvent(new Event("blur"));
    expect(
      tracker.keydown({ type: "keydown", code: "KeyF" }).holds(parse("Tab")),
    ).toBe(true);
  });

  it("resets a matcher too", () => {
    const matcher = new KeyHoldMatcher(parse("Tab"));
    const target = new EventTarget();
    resetOnBlur(matcher, target);

    matcher.keydown({ type: "keydown", code: "Tab" });
    target.dispatchEvent(new Event("blur"));
    expect(matcher.keydown({ type: "keydown", code: "KeyF" }).match()).toBe(
      false,
    );
  });
});
