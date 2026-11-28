import type { KeyboardEventLike, KeyStroke } from "../key-hold-tracker.js";
import type { KeyInputEqualsOptions } from "../key-input.js";
import { KeyHoldTracker } from "../key-hold-tracker.js";
import { KeyInput } from "../key-input.js";

interface Matcher {
  /**
   * Match the latest key code with the matcher target key code.
   *
   * e.g. `Ctrl+Shift+KeyA` as a target input matches `Ctrl+Shift+KeyA`.
   * If `options.historySensitive` is `"ignore"`,
   * it also matches `Ctrl+Shift+KeyB+KeyA` but not `Ctrl+Shift+KeyA+KeyB`.
   *
   * This method treats inputs as 3 parts:
   *
   * ```
   * Ctrl + Shift + KeyA + KeyB + KeyC +  KeyD
   * |- Modifier -|----- History ------|- Input -|
   * ```
   *
   * "Input" is the last input code which should be matched in this method.
   *
   * "History" is the history of input codes which should be matched depending
   * on `options.historySensitive`.
   *
   * "Modifier" is the modifier keys which is ignored if `options.rawMod`
   * is `true`.
   *
   * @param options How to compare
   * @see {@link KeyInputEqualsOptions}
   */
  match(options?: KeyInputEqualsOptions): boolean;
}

export class KeyInputMatcher {
  readonly #tracker = new KeyHoldTracker();

  constructor(private readonly targetInput: KeyInput) {}

  /**
   * @returns `null` for the patterns that {@link KeyInput.parse} returns
   * `null` for.
   */
  static parse(pattern: string): KeyInputMatcher | null {
    const targetInput = KeyInput.parse(pattern);
    return targetInput && new KeyInputMatcher(targetInput);
  }

  keydown(event: KeyboardEventLike): Matcher {
    return this.#matcher(this.#tracker.keydown(event));
  }

  keyup(event: KeyboardEventLike): Matcher {
    return this.#matcher(this.#tracker.keyup(event));
  }

  reset() {
    this.#tracker.reset();
  }

  #matcher(stroke: KeyStroke): Matcher {
    return {
      match: (o?: KeyInputEqualsOptions) => stroke.is(this.targetInput, o),
    };
  }
}
