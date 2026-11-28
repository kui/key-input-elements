import type { KeyInputEqualsOptions } from "../../ts/key-input.ts";
import { KeyHoldMatcher } from "../../ts/event-matchers/key-hold.ts";
import { KeyInputMatcher } from "../../ts/event-matchers/key-input.ts";

// Records what both matchers answer for every event of each sequence, so a
// change in their behavior shows up as a snapshot diff.

type Mod = "ctrl" | "shift" | "alt" | "meta";
type Step = `${"+" | "-"}${string}` | "reset";

const sequences: Record<string, Step[]> = {
  "single key": ["+KeyA", "-KeyA"],
  "two keys released in order": ["+KeyA", "+KeyB", "-KeyA", "-KeyB"],
  "two keys released in reverse": ["+KeyB", "+KeyA", "-KeyA", "-KeyB"],
  "key repeat": ["+KeyA", "+KeyB", "+KeyA", "+KeyA", "-KeyB"],
  "keyup of a key not held": ["-KeyA", "+KeyB", "-KeyC"],
  "ctrl then key": [
    "+ControlLeft:ctrl",
    "+KeyA:ctrl",
    "-KeyA:ctrl",
    "-ControlLeft",
  ],
  "shift released first": [
    "+ShiftLeft:shift",
    "+KeyA:shift",
    "-ShiftLeft",
    "-KeyA",
  ],
  "ctrl alt with held keys": [
    "+KeyA",
    "+KeyB",
    "+ControlLeft:ctrl",
    "+AltLeft:ctrl,alt",
    "+KeyC:ctrl,alt",
    "-KeyC:ctrl,alt",
  ],
  "reset while held": ["+KeyA", "+KeyB", "reset", "+KeyC", "-KeyA"],
};

const patterns = [
  "KeyA",
  "KeyB",
  "KeyA + KeyB",
  "KeyB + KeyA",
  "Ctrl + KeyA",
  "ShiftLeft + KeyA",
  "ControlLeft",
  "Ctrl + Alt + KeyA + KeyB + KeyC",
];

const holdOptions: { rawMod?: boolean }[] = [{}, { rawMod: true }];
const inputOptions: KeyInputEqualsOptions[] = [
  {},
  { rawMod: true },
  { historySensitive: "orderSensitive" },
  { historySensitive: "ignore" },
  { historySensitive: "ignore", rawMod: true },
];

function toEvent(step: Exclude<Step, "reset">) {
  const [code = "", mods = ""] = step.slice(1).split(":");
  const event: { type: string; code: string } & Partial<
    Record<`${Mod}Key`, boolean>
  > = { type: step.startsWith("+") ? "keydown" : "keyup", code };
  for (const m of mods.split(",").filter(Boolean))
    event[`${m as Mod}Key`] = true;
  return event;
}

function bits(results: boolean[]) {
  return results.map((b) => (b ? "1" : "0")).join("");
}

function parse<M>(parser: (p: string) => M | null, pattern: string): M {
  const parsed = parser(pattern);
  if (!parsed) throw new Error(`Unexpected null for the pattern: ${pattern}`);
  return parsed;
}

/**
 * For each event: the step, then the KeyHoldMatcher results for
 * `holdOptions` and the KeyInputMatcher results for `inputOptions`, as bits.
 * Every result is read after the whole sequence, so a returned matcher must
 * keep answering for the moment of its event.
 */
function record(steps: Step[], pattern: string): string[] {
  const hold = parse((p) => KeyHoldMatcher.parse(p), pattern);
  const input = parse((p) => KeyInputMatcher.parse(p), pattern);
  const returned = steps.map((step) => {
    if (step === "reset") {
      hold.reset();
      input.reset();
      return null;
    }
    const event = toEvent(step);
    return event.type === "keydown"
      ? { hold: hold.keydown(event), input: input.keydown(event) }
      : { hold: hold.keyup(event), input: input.keyup(event) };
  });
  return steps.map((step, i) => {
    const r = returned[i];
    if (!r) return step;
    const h = bits(holdOptions.map((o) => r.hold.match(o)));
    const n = bits(inputOptions.map((o) => r.input.match(o)));
    return `${step} hold=${h} input=${n}`;
  });
}

describe("KeyHoldMatcher and KeyInputMatcher results", () => {
  for (const [name, steps] of Object.entries(sequences)) {
    describe(name, () => {
      for (const pattern of patterns) {
        it(pattern, () => {
          expect(record(steps, pattern)).toMatchSnapshot();
        });
      }
    });
  }
});
