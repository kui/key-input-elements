import { readFileSync } from "node:fs";
import { KeyHoldTracker } from "../ts/key-hold-tracker.ts";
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
