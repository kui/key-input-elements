import { CodeHistory } from "../ts/code-history.ts";
import { KeyInput } from "../ts/key-input.ts";

function parse(pattern: string): KeyInput {
  const parsed = KeyInput.parse(pattern);
  if (!parsed) throw new Error(`Unexpected null for the pattern: ${pattern}`);
  return parsed;
}

describe("KeyInput.parse", () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    warn.mockRestore();
  });

  it.each(["", " ", "  \t "])(
    "returns null without a warning for the empty pattern %j",
    (pattern) => {
      expect(KeyInput.parse(pattern)).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    },
  );

  it.each([
    "+",
    "Ctrl +",
    "Ctrl + ",
    "KeyA +",
    "+ KeyA",
    "KeyA + + KeyB",
    "Ctrl",
    "Shift",
    "Ctrl + Shift",
    "KeyA + Shift",
    "KeyA + shift",
    "KeyA + Shift + KeyB",
  ])("returns null with a warning for the invalid pattern %j", (pattern) => {
    expect(KeyInput.parse(pattern)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith("Invalid key pattern: %s", pattern);
  });

  it("parses a modifier key code as a normal key", () => {
    const k = KeyInput.parse("ShiftLeft");
    expect(k?.code).toBe("ShiftLeft");
    expect(k?.shiftKey).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ["constructor", "constructor", ["constructor"]],
    ["constructor + KeyA", "KeyA", ["constructor", "KeyA"]],
    ["toString", "toString", ["toString"]],
  ])(
    "parses %j as key codes, not as modifier names",
    (pattern, code, history) => {
      const k = KeyInput.parse(pattern);
      expect(k?.code).toBe(code);
      expect(k?.history.codes("olderToNewer")).toEqual(history);
      expect(warn).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["KeyA", "KeyA", ["KeyA"], false],
    [" KeyA ", "KeyA", ["KeyA"], false],
    ["Ctrl + KeyA", "KeyA", ["KeyA"], true],
    ["Ctrl  +  KeyA", "KeyA", ["KeyA"], true],
    [" Ctrl + KeyA + KeyB ", "KeyB", ["KeyA", "KeyB"], true],
  ])("parses the valid pattern %j", (pattern, code, history, ctrlKey) => {
    const k = KeyInput.parse(pattern);
    expect(k?.code).toBe(code);
    expect(k?.history.codes("olderToNewer")).toEqual(history);
    expect(k?.ctrlKey).toBe(ctrlKey);
    expect(warn).not.toHaveBeenCalled();
  });

  it("keeps the held keys in toString() by default", () => {
    expect(parse("Ctrl + KeyA + KeyB").toString()).toBe("Ctrl + KeyA + KeyB");
  });

  it("keeps raw modifier codes in the history with rawMod", () => {
    expect(parse("ShiftLeft + KeyA").toString({ rawMod: true })).toBe(
      "ShiftLeft + KeyA",
    );
  });

  it("keeps the older keys in order in toString()", () => {
    expect(parse("KeyA + KeyB + KeyC").toString()).toBe("KeyA + KeyB + KeyC");
  });

  it("compares modifier flags by default in isSubsetOf()", () => {
    expect(parse("Ctrl + KeyA").isSubsetOf(parse("KeyA"))).toBe(false);
    expect(parse("KeyA").isSubsetOf(parse("Ctrl + KeyA"))).toBe(true);
  });

  it("ignores the raw modifier codes in the history in isSubsetOf()", () => {
    const held = new KeyInput(
      { code: "KeyA" },
      CodeHistory.fromCodes(["ShiftLeft", "KeyA"], "olderToNewer"),
    );
    const plain = new KeyInput(
      { code: "KeyA" },
      CodeHistory.fromCodes(["KeyA"], "olderToNewer"),
    );

    expect(held.isSubsetOf(plain)).toBe(true);
    expect(held.isSubsetOf(plain, true)).toBe(false);
  });
});
