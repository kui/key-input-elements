import { KeyInput } from "../ts/key-input.ts";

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
});
