import { readFileSync } from "node:fs";
import { KeyInput } from "../ts/key-input.ts";

interface PackageJson {
  exports: Record<string, { types: string; default: string }>;
}

describe("key-input-elements/key-input", () => {
  it("is listed in the package exports", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as PackageJson;
    expect(pkg.exports["./key-input"]).toEqual({
      types: "./types/key-input.d.ts",
      default: "./js/key-input.js",
    });
  });

  it("merges the left and right modifier keys in toString()", () => {
    expect(KeyInput.parse("ShiftLeft + KeyA").toString()).toBe("Shift + KeyA");
  });

  it("compares patterns with the matchers' rules", () => {
    const ab = KeyInput.parse("KeyA + KeyB");
    const ba = KeyInput.parse("KeyB + KeyA");
    expect(ab.equals(ba)).toBe(true);
    expect(ab.toString()).not.toBe(ba.toString());
    expect(
      KeyInput.parse("ShiftLeft + KeyA").equals(KeyInput.parse("Shift + KeyA")),
    ).toBe(true);
    expect(
      KeyInput.parse("Space").isSubsetOf(KeyInput.parse("Space + KeyF")),
    ).toBe(true);
  });
});
