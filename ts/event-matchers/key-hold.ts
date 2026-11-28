import type {
  KeyboardEventLike,
  KeyHoldOptions,
  KeyStroke,
} from "../key-hold-tracker.js";
import { KeyHoldTracker } from "../key-hold-tracker.js";
import { KeyInput } from "../key-input.js";

interface Matcher {
  /**
   * Match the current history of key codes with the matcher target history.
   *
   * e.g. `Ctrl + Shift + KeyA` as a target input matches
   * the current input such as:
   * - `Ctrl + Shift + KeyA`
   * - `Ctrl + Shift + Alt + KeyA`
   * - `Ctrl + Shift + KeyA + KeyB`
   * - `Ctrl + Shift + KeyB + KeyA`
   *
   * This method treats inputs as 2 parts:
   *
   * ```
   * Ctrl + Shift + KeyA + KeyB + KeyC + KeyD
   * |- Modifier -|--------- History --------|
   * ```
   *
   * "History" is the history of input codes which should be a superset of
   * the target history.
   *
   * "Modifier" is the modifier keys which is ignored if `options.rawMod`
   * is `true`, otherwise it should be also superset of the target history.
   *
   * @param options How to compare
   * @returns `true` if the latest history is a superset of the target history,
   * otherwise `false`.
   */
  match(o?: KeyHoldOptions): boolean;
}

export class KeyHoldMatcher {
  readonly #tracker = new KeyHoldTracker();

  constructor(private readonly targetInput: KeyInput) {}

  /**
   * @returns `null` for the patterns that {@link KeyInput.parse} returns
   * `null` for.
   */
  static parse(pattern: string): KeyHoldMatcher | null {
    const targetInput = KeyInput.parse(pattern);
    return targetInput && new KeyHoldMatcher(targetInput);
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
    return { match: (o?: KeyHoldOptions) => stroke.holds(this.targetInput, o) };
  }
}
