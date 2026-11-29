# key-input-elements

Custom elements to input key press events.

- [Demo](https://kui.github.io/key-input-elements/)
- [Demo source](https://github.com/kui/key-input-elements/blob/master/docs/index.html)
- [npm](https://www.npmjs.com/package/key-input-elements)

## Install

```sh
npm install key-input-elements
```

The package is ESM only and ships its TypeScript declarations.

## Usage

Register the custom elements once, and put a `key-input` element to your HTML.

```html
<script type="module">
  import { register } from "key-input-elements";
  register();
</script>
<input is="key-input" />
```

Then press `D` key, the `key-input` displays `KeyD`. And then press `D` key with any shift keys, it displays `Shift + KeyD`.

Without a bundler, import `js/key-input-registerer.js` of the package by its path instead, as the [demo](https://github.com/kui/key-input-elements/blob/master/docs/index.html) does, or map `key-input-elements` to it with an import map.

To match keyboard events against a key pattern such as `Ctrl + KeyA`, import `KeyInputMatcher` from `key-input-elements/event-matchers/key-input`, or `KeyHoldMatcher` from `key-input-elements/event-matchers/key-hold`.

To match keyboard events against several key patterns, import `KeyHoldTracker` from `key-input-elements/key-hold-tracker` instead of creating a matcher for each pattern. A tracker keeps the held keys once for all the patterns, so each event is passed to it only once. `keydown()` and `keyup()` return a stroke of the event, which answers `holds(pattern)` by the rule of `KeyHoldMatcher` and `is(pattern)` by the rule of `KeyInputMatcher`. A `null` pattern never matches.

```js
import {
  KeyHoldTracker,
  resetOnBlur,
} from "key-input-elements/key-hold-tracker";
import { KeyInput } from "key-input-elements/key-input";

const keys = new KeyHoldTracker();
const save = KeyInput.parse("Ctrl + KeyS");
const peek = KeyInput.parse("Space");

addEventListener("keydown", (e) => {
  const stroke = keys.keydown(e);
  if (stroke.is(save)) doSave(); // Ctrl + KeyS is pressed
  if (stroke.holds(peek)) showPeek(); // Space is held, with or without other keys
});
addEventListener("keyup", (e) => {
  if (!keys.keyup(e).holds(peek)) hidePeek();
});
resetOnBlur(keys);
```

A keyup that never reaches the page, e.g. after the focus moves to another window, leaves its key held. The tracker forgets a held modifier key when a later event has its flag, such as `ctrlKey`, set to `false`. For the other keys, `resetOnBlur(keys)` calls `keys.reset()` on each `blur` of the window, and returns a function that removes the listener. Pass an `EventTarget` as the second argument to listen on another target. A `KeyHoldMatcher` or a `KeyInputMatcher` can be passed instead of a tracker.

To compare key patterns by the same rules as the matchers, import `KeyInput` from `key-input-elements/key-input`. Use `equals` to check whether two patterns are the same keys, and `isSubsetOf` to check whether pressing one pattern also matches the other. `toString()` is a display form that merges the left and right modifier keys (`ShiftLeft` becomes `Shift`). It keeps the order of the pressed keys, so do not compare strings to compare patterns.

```js
import { KeyInput } from "key-input-elements/key-input";

const a = KeyInput.parse("KeyA + KeyB");
const b = KeyInput.parse("KeyB + KeyA");
a.equals(b); // true, although a.toString() !== b.toString()
KeyInput.parse("Space").isSubsetOf(KeyInput.parse("Space + KeyF")); // true
KeyInput.parse("ShiftLeft + KeyA").toString(); // "Shift + KeyA"
```

`KeyInput.parse()`, `KeyInputMatcher.parse()`, and `KeyHoldMatcher.parse()` return `null` when the pattern has no key to match:

- An empty pattern, or one with only whitespace, means that no key is assigned. It returns `null` without a warning.
- A pattern with an empty key, such as `Ctrl +` or `KeyA + + KeyB`, is invalid. It returns `null` and logs a warning.
- A pattern that names a modifier key after the leading modifier keys, such as `Ctrl`, `Shift` or `Ctrl + Shift`, is invalid. It returns `null` and logs a warning, because no key code is named like a modifier. Use the key code such as `ShiftLeft` to match a modifier key itself.

```js
import { KeyInputMatcher } from "key-input-elements/event-matchers/key-input";

const matcher = KeyInputMatcher.parse(pattern);
if (matcher === null) {
  // No key is assigned to this action.
}
```

See [demo](https://kui.github.io/key-input-elements/) for details.

## Browser support

Safari is not supported because it does not implement [customized built-in elements](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/is), such as `<input is="key-input">`.
