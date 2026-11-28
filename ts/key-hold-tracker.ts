import type { KeyInputEqualsOptions, KeyInputLike } from "./key-input.js";
import { CodeHistory } from "./code-history.js";
import { modKeyCodeList } from "./key-codes.js";
import { KeyInput } from "./key-input.js";

/** A keyboard event as the tracker reads it. `KeyboardEvent` satisfies it. */
export interface KeyboardEventLike extends KeyInputLike {
  type: string;
}

export interface KeyHoldOptions {
  /**
   * Treat modifier keys as normal keys. If `true`, the modifier key flags are
   * ignored and the held codes such as `ControlLeft` are compared instead.
   *
   * @default false
   */
  rawMod?: boolean;
}

/**
 * One keydown or keyup as seen by a {@link KeyHoldTracker}. Later events do
 * not change it, so it can be asked any number of times, for any number of
 * patterns.
 */
export interface KeyStroke {
  /**
   * Whether `pattern` is held after this event, the rule of
   * `KeyHoldMatcher`. The held keys and modifiers must be a superset of the
   * pattern, in any order: `Ctrl + KeyA` is held by `Ctrl + Shift + KeyA`
   * and by `Ctrl + KeyB + KeyA`. On keyup, the released key is no longer
   * held.
   *
   * @returns `false` if `pattern` is `null`.
   */
  holds(pattern: KeyInput | null, options?: KeyHoldOptions): boolean;

  /**
   * Whether this event completes exactly `pattern`, the rule of
   * `KeyInputMatcher`. On keyup, the released key still counts as part of
   * the input.
   *
   * @returns `false` if `pattern` is `null`.
   * @see {@link KeyInputEqualsOptions}
   */
  is(pattern: KeyInput | null, options?: KeyInputEqualsOptions): boolean;
}

/**
 * Tracks the held keys from `keydown` and `keyup` events, so that one
 * tracker can match any number of key patterns.
 *
 * A keyup that never reaches the page leaves its key held, e.g. when the
 * key moves the focus to another window. A held modifier key is forgotten
 * when a later event has its flag, such as `ctrlKey`, set to `false`. For
 * the other keys, call {@link reset} on the `blur` of the window, e.g. with
 * {@link resetOnBlur}.
 */
export class KeyHoldTracker {
  readonly #held = new CodeHistory();

  keydown(event: KeyboardEventLike): KeyStroke {
    warnUnexpectedType(event, "keydown");
    this.#forgetReleasedModifiers(event);
    this.#held.put(event.code);
    const input = new KeyInput(event, this.#held.copy());
    return new Stroke(input, input);
  }

  keyup(event: KeyboardEventLike): KeyStroke {
    warnUnexpectedType(event, "keyup");
    this.#forgetReleasedModifiers(event);
    const input = new KeyInput(event, this.#held.copy());
    this.#held.remove(event.code);
    const holding = new KeyInput(event, this.#held.copy());
    return new Stroke(input, holding);
  }

  /** Forget all the held keys. */
  reset() {
    this.#held.clear();
  }

  /**
   * Forget the modifier keys whose flag on `event` is `false`, as their
   * keyup was lost. A missing flag says nothing, so it keeps them. The key
   * of the event itself is kept: is() of a keyup still needs it.
   */
  #forgetReleasedModifiers(event: KeyboardEventLike) {
    for (const [mod, codes] of modKeyCodeList) {
      if (event[`${mod}Key`] !== false) continue;
      for (const code of codes) {
        if (code !== event.code) this.#held.remove(code);
      }
    }
  }
}

/**
 * Call `tracker.reset()` on each `blur` of `target`, so that the keys whose
 * keyup was lost in another window are not held anymore. A
 * `KeyHoldMatcher` or a `KeyInputMatcher` can be passed as `tracker` too.
 *
 * @param target The `window` by default.
 * @returns A function that removes the listener.
 */
export function resetOnBlur(
  tracker: { reset(): void },
  target: EventTarget = window,
): () => void {
  const listener = () => {
    tracker.reset();
  };
  target.addEventListener("blur", listener);
  return () => {
    target.removeEventListener("blur", listener);
  };
}

class Stroke implements KeyStroke {
  constructor(
    /** The keys of the event, including the key released by a keyup. */
    private readonly input: KeyInput,
    /** The keys held after the event. */
    private readonly holding: KeyInput,
  ) {}

  holds(pattern: KeyInput | null, { rawMod = false }: KeyHoldOptions = {}) {
    return pattern?.isSubsetOf(this.holding, rawMod) ?? false;
  }

  is(pattern: KeyInput | null, options: KeyInputEqualsOptions = {}) {
    return pattern?.equals(this.input, options) ?? false;
  }
}

function warnUnexpectedType(
  event: KeyboardEventLike,
  expected: "keydown" | "keyup",
) {
  if (event.type !== expected) {
    console.warn("Unexpected event type: %s", event.type);
  }
}
