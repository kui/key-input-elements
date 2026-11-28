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

  it("normalizes patterns with toString()", () => {
    expect(KeyInput.parse("ShiftLeft + KeyA").toString()).toBe("Shift + KeyA");
  });

  it("compares patterns with the matchers' rules", () => {
    const a = KeyInput.parse("ShiftLeft + KeyA");
    const b = KeyInput.parse("Shift + KeyA");
    expect(a.equals(b)).toBe(true);
    expect(
      KeyInput.parse("Space").isSubsetOf(KeyInput.parse("Space + KeyF")),
    ).toBe(true);
  });
});
