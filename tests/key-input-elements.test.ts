// The mixin overrides attributeChangedCallback, which only the ts project's
// ts/types/custom-element.d.ts adds to HTMLElement. The test project excludes
// ts/, so declare the same member for these tests.
declare global {
  interface HTMLElement {
    attributeChangedCallback?(
      name: string,
      oldValue: string | null,
      newValue: string | null,
    ): void;
  }
}

type KeyInputElementsModule = typeof import("../ts/key-input-elements.ts");

/**
 * A minimal stand-in for HTMLInputElement. jsdom is not a dependency, and the
 * mixin only uses these members.
 */
class FakeInputElement extends EventTarget {
  #attributes = new Map<string, string>();

  value = "";
  selected = 0;

  get readOnly() {
    return this.hasAttribute("readonly");
  }
  set readOnly(b: boolean) {
    if (b) this.setAttribute("readonly", "");
    else this.removeAttribute("readonly");
  }

  get multiple() {
    return this.hasAttribute("multiple");
  }
  set multiple(b: boolean) {
    if (b) this.setAttribute("multiple", "");
    else this.removeAttribute("multiple");
  }

  get type() {
    return this.getAttribute("type") ?? "text";
  }

  select() {
    this.selected++;
  }

  getAttribute(name: string) {
    return this.#attributes.get(name) ?? null;
  }
  setAttribute(name: string, value: string) {
    this.#attributes.set(name, value);
  }
  removeAttribute(name: string) {
    this.#attributes.delete(name);
  }
  hasAttribute(name: string) {
    return this.#attributes.has(name);
  }

  attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null,
  ) {
    if (name === "type" && newValue !== null) this.removeAttribute(name);
  }
}

function keydown(code: string): Event {
  return Object.assign(new Event("keydown"), { code });
}

function restoreGlobal(name: string, descriptor?: PropertyDescriptor) {
  if (descriptor) {
    Object.defineProperty(globalThis, name, descriptor);
  } else {
    Reflect.deleteProperty(globalThis, name);
  }
}

const documentDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  "document",
);
const htmlInputElementDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  "HTMLInputElement",
);

let createElement: () => FakeInputElement;

beforeAll(async () => {
  // The module defines KeyInputElement extends HTMLInputElement at load time.
  Object.defineProperty(globalThis, "HTMLInputElement", {
    configurable: true,
    value: class extends EventTarget {},
  });
  const { mixinKeyInput }: KeyInputElementsModule =
    await import("../ts/key-input-elements.ts");
  const KeyInputMixin = mixinKeyInput(
    FakeInputElement as unknown as new () => HTMLInputElement,
  );
  createElement = () => new KeyInputMixin() as unknown as FakeInputElement;
});

afterAll(() => {
  restoreGlobal("HTMLInputElement", htmlInputElementDescriptor);
});

beforeEach(() => {
  // The value setter checks document.activeElement.
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { activeElement: null },
  });
});

afterEach(() => {
  restoreGlobal("document", documentDescriptor);
});

describe("mixinKeyInput", () => {
  it("keeps a held code when its keyup is lost", () => {
    const el = createElement();
    el.multiple = true;

    el.dispatchEvent(keydown("KeyA"));
    // No keyup for KeyA: it went to another element.
    el.dispatchEvent(keydown("KeyB"));

    expect(el.value).toBe("KeyA + KeyB");
  });

  it("forgets held codes on blur, so a lost keyup does not leak", () => {
    const el = createElement();
    el.multiple = true;

    el.dispatchEvent(keydown("KeyA"));
    // No keyup for KeyA: the focus moved away, so the element gets blur.
    el.dispatchEvent(new Event("blur"));
    el.dispatchEvent(keydown("KeyB"));

    expect(el.value).toBe("KeyB");
  });
});

// Marks this file as a module, so the declare global block is allowed.
export {};
