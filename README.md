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

To compare key patterns by the same rules as the matchers, import `KeyInput` from `key-input-elements/key-input`.

```js
import { KeyInput } from "key-input-elements/key-input";

const a = KeyInput.parse("ShiftLeft + KeyA");
const b = KeyInput.parse("Shift + KeyA");
a.equals(b); // true
KeyInput.parse("Space").isSubsetOf(KeyInput.parse("Space + KeyF")); // true
a.toString(); // "Shift + KeyA": use it as the normalized form of a pattern
```

See [demo](https://kui.github.io/key-input-elements/) for details.

## Browser support

Safari is not supported because it does not implement [customized built-in elements](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/is), such as `<input is="key-input">`.
