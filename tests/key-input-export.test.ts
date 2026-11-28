import { readFileSync } from "node:fs";
import { KeyInput } from "../ts/key-input.ts";

function parse(pattern: string): KeyInput {
  const parsed = KeyInput.parse(pattern);
  if (!parsed) throw new Error(`Unexpected null for the pattern: ${pattern}`);
  return parsed;
}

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
    expect(parse("ShiftLeft + KeyA").toString()).toBe("Shift + KeyA");
  });

  it("compares patterns with the matchers' rules", () => {
    const ab = parse("KeyA + KeyB");
    const ba = parse("KeyB + KeyA");
    expect(ab.equals(ba)).toBe(true);
    expect(ab.toString()).not.toBe(ba.toString());
    expect(parse("ShiftLeft + KeyA").equals(parse("Shift + KeyA"))).toBe(true);
    expect(parse("Space").isSubsetOf(parse("Space + KeyF"))).toBe(true);
  });
});
