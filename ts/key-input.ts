import type { ModName } from "./key-codes.js";
import { CodeHistory } from "./code-history.js";
import { modKeyCodes, modKeyCodeList, isModName } from "./key-codes.js";
import { isModKeyCode } from "./key-codes.js";

type ModFlagName<M extends ModName = ModName> = `${M}Key`;
export interface KeyInputLike extends Partial<Record<ModFlagName, boolean>> {
  code: string;
}

const capitalizedModKeys = Object.fromEntries(
  modKeyCodeList.map(([mod]) => [
    mod,
    (mod.charAt(0).toUpperCase() + mod.slice(1)) as Capitalize<typeof mod>,
  ]),
) as Record<ModName, Capitalize<ModName>>;
const capitalizedModKeyList = Object.entries(capitalizedModKeys) as [
  ModName,
  Capitalize<ModName>,
][];

export interface KeyInputEqualsOptions {
  /**
   * Treat modifier keys as normal keys. Modifiers such as `Ctrl` and
   * `Shift` are ignored to match as normal keys because they can't be
   * convert into normal keys.
   *
   * @default false
   */
  rawMod?: boolean;

  /**
   * How to compare history.
   *
   * @default "orderInsensitive"
   */
  historySensitive?: "orderInsensitive" | "orderSensitive" | "ignore";
}

export interface KeyInputToStringOptions {
  /**
   * Treat modifier keys as normal keys.
   *
   * @default false
   */
  rawMod?: boolean;
  stripHistory?: boolean;
}

export class KeyInput implements KeyInputLike {
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly code: string;

  constructor(
    k: KeyInputLike,
    readonly history: CodeHistory,
  ) {
    this.shiftKey = k.shiftKey ?? false;
    this.altKey = k.altKey ?? false;
    this.ctrlKey = k.ctrlKey ?? false;
    this.metaKey = k.metaKey ?? false;
    this.code = k.code;
  }

  /**
   * Parse a key string.
   *
   * The string is the following format:
   *
   * ```
   * [<mod-key> + ... +][<holding-key> + ... +]<new-key>
   * ```
   *
   * `<mod-key>` is one of `Ctrl`, `Alt`, `Shift`, `Meta`.
   *
   * `<holding-key>` and `<newer-key>` are key codes.
   *
   * The order of `<holding-key>` and `<new-key>` is older to newer.
   *
   * Example1: Represent to hold any `Shift` key, then press `A` key.
   *
   * ```
   * Shift + KeyA
   * ```
   *
   * Example2: Represent to hold `A` then `S`, then press `D` key.
   *
   * ```
   * KeyA + KeyS + KeyD
   * ```
   *
   * @returns `null` if the pattern is empty or contains only whitespace,
   * which means no key is assigned. Also `null` if any key in the pattern is
   * empty, such as `Ctrl +` or `KeyA + + KeyB`, or if a modifier name comes
   * after the leading modifier keys, such as `Ctrl` or `KeyA + Shift`,
   * because such a pattern never matches. To match a modifier key itself,
   * use its key code such as `ShiftLeft`.
   */
  static parse(pattern: string): KeyInput | null {
    const trimmed = pattern.trim();
    if (trimmed === "") return null;
    const splitted = trimmed.split(/ *\+ */);
    if (splitted.includes("")) {
      console.warn("Invalid key pattern: %s", pattern);
      return null;
    }
    const key: KeyInputLike = { code: "" };
    const history = new CodeHistory();

    // Parse modifier keys. The last one is never a modifier key.
    let modCount = 0;
    for (const s of splitted.slice(0, -1)) {
      const m = s.toLowerCase();
      if (!isModName(m)) break;
      key[`${m}Key`] = true;
      modCount++;
    }

    // A modifier name is valid only before the other keys, because no key
    // code is named like a modifier. A pattern that keeps one as a key,
    // such as `Ctrl` or `KeyA + Shift`, would never match.
    for (const s of splitted.slice(modCount)) {
      if (isModName(s.toLowerCase())) {
        console.warn("Invalid key pattern: %s", pattern);
        return null;
      }
    }

    // Parse holding keys
    for (const c of splitted.slice(modCount)) {
      history.put(c);
      const modFlag = codeToModFlag(c);
      if (modFlag) key[modFlag] = true;
    }

    // Parse new key
    key.code = history.last() ?? "";
    return new KeyInput(key, history);
  }

  equals(
    other: KeyInput,
    {
      rawMod = false,
      historySensitive = "orderInsensitive",
    }: KeyInputEqualsOptions = {},
  ): boolean {
    // match modifier
    if (!rawMod) {
      for (const [mod] of modKeyCodeList)
        if (this[`${mod}Key`] !== other[`${mod}Key`]) return false;
    }

    // match history or only match the newest key
    if (historySensitive === "ignore") {
      if (this.code !== other.code) return false;
    } else {
      const orderSensitive = historySensitive === "orderSensitive";
      const matchHistory = this.history.equals(other.history, {
        orderSensitive,
        ignoreMod: !rawMod,
      });
      if (!matchHistory) return false;
    }

    return true;
  }

  /**
   *
   * @param other
   * @param rawMod Treat modifier keys as normal keys. If `true`, modifier key
   * flags are ignored then only history is compared. The history matching
   * contains raw-modifier-keys such as `ControlLeft` and `ShiftRight`.
   * If `false`, modifier key flags are compared and the raw modifier keys in
   * the history are ignored.
   * @returns `true` if `other` have a superset mods and history of this input,
   * otherwise `false`. The order are ignored. In other words, they are
   * compared as sets.
   */
  isSubsetOf(other: KeyInput, rawMod = false): boolean {
    if (!rawMod) {
      for (const [mod] of modKeyCodeList)
        if (this[`${mod}Key`] && !other[`${mod}Key`]) return false;
    }
    return this.history.isSubsetOf(other.history, { ignoreMod: !rawMod });
  }

  /**
   * @param options The options for the returned string.
   */
  toString({
    rawMod = false,
    stripHistory = false,
  }: KeyInputToStringOptions = {}) {
    const modKeys = rawMod
      ? []
      : capitalizedModKeyList
          .filter(([m]) => this[`${m}Key`] && !modKeyCodes[m].has(this.code))
          .map(([, m]) => m);
    let historyCodes = stripHistory
      ? []
      : this.history.codes("olderToNewer").filter((c) => c !== this.code);
    if (!rawMod) {
      historyCodes = historyCodes.filter((c) => !isModKeyCode(c));
    }
    const codes = [...modKeys, ...historyCodes, this.code];
    return codes.join(" + ");
  }
}

function codeToModFlag(code: string): ModFlagName | null {
  for (const [mod, codes] of modKeyCodeList) {
    if (codes.has(code)) return `${mod}Key`;
  }
  return null;
}
