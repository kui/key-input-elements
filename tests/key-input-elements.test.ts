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

/** The members the mixin adds to the stand-in element. */
type KeyInputElementStub = FakeInputElement & {
  rawMod: boolean;
  ignore: string | null;
  ignoreRegExp: RegExp | null;
  attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null,
  ): void;
};

/** The class the mixin returns, including the static members it declares. */
type KeyInputMixinClass = (new () => KeyInputElementStub) & {
  observedAttributes: string[];
};

/**
 * A minimal stand-in for HTMLInputElement. jsdom is not a dependency, and the
 * mixin only uses these members.
 */
class FakeInputElement extends EventTarget {
  #attributes = new Map<string, string>();
  #value = "";

  selected = 0;

  get value() {
    return this.#value;
  }
  set value(v: string) {
    this.#value = v;
  }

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
}

function keydown(code: string): Event {
  return Object.assign(new Event("keydown", { cancelable: true }), { code });
}

function keyup(code: string): Event {
  return Object.assign(new Event("keyup"), { code });
}

function setActiveElement(el: unknown) {
  (document as unknown as { activeElement: unknown }).activeElement = el;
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
const customElementsDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  "customElements",
);

let mixinKeyInput: KeyInputElementsModule["mixinKeyInput"];
let KeyInputElement: KeyInputElementsModule["KeyInputElement"];
let KeyInputMixin: KeyInputMixinClass;
let createElement: () => KeyInputElementStub;

beforeAll(async () => {
  // The module defines KeyInputElement extends HTMLInputElement at load time.
  Object.defineProperty(globalThis, "HTMLInputElement", {
    configurable: true,
    value: class extends EventTarget {},
  });
  const keyInputElements: KeyInputElementsModule =
    await import("../ts/key-input-elements.ts");
  mixinKeyInput = keyInputElements.mixinKeyInput;
  KeyInputElement = keyInputElements.KeyInputElement;
  KeyInputMixin = mixinKeyInput(
    FakeInputElement as unknown as new () => HTMLInputElement,
  ) as unknown as KeyInputMixinClass;
  createElement = () => new KeyInputMixin();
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

  it("forgets a code when its keyup arrives", () => {
    const el = createElement();
    el.multiple = true;

    el.dispatchEvent(keydown("KeyA"));
    el.dispatchEvent(keyup("KeyA"));
    el.dispatchEvent(keydown("KeyB"));

    expect(el.value).toBe("KeyB");
  });

  it("keeps only the newest key without multiple", () => {
    const el = createElement();

    el.dispatchEvent(keydown("KeyA"));
    el.dispatchEvent(keydown("KeyB"));

    expect(el.value).toBe("KeyB");
  });

  it("ignores the keys while it is read only", () => {
    const el = createElement();
    el.readOnly = true;

    el.dispatchEvent(keydown("KeyA"));

    expect(el.value).toBe("");
  });

  it("shows a lone modifier only with raw-mod", () => {
    const el = createElement();

    el.dispatchEvent(keydown("ShiftLeft"));
    expect(el.value).toBe("");

    el.rawMod = true;
    el.dispatchEvent(keydown("ShiftLeft"));
    expect(el.value).toBe("ShiftLeft");
  });

  it("sets and removes the raw-mod attribute", () => {
    const el = createElement();

    el.rawMod = true;
    expect(el.hasAttribute("raw-mod")).toBe(true);
    expect(el.getAttribute("raw-mod")).toBe("");

    el.rawMod = false;
    expect(el.hasAttribute("raw-mod")).toBe(false);
  });

  it("sets and removes the ignore attribute", () => {
    const el = createElement();
    expect(el.ignoreRegExp).toBeNull();

    el.ignore = "^KeyB$";
    expect(el.ignore).toBe("^KeyB$");
    expect(el.ignoreRegExp?.source).toBe("^KeyB$");

    el.ignore = null;
    expect(el.ignore).toBeNull();
    expect(el.hasAttribute("ignore")).toBe(false);
  });

  it("leaves the value and the change event alone for an ignored code", () => {
    const el = createElement();
    el.ignore = "^KeyB$";
    const changed = jest.fn();
    el.addEventListener("change", changed);

    el.dispatchEvent(keydown("KeyB"));

    expect(el.value).toBe("");
    expect(changed).not.toHaveBeenCalled();
  });

  it("dispatches a bubbling change event when it takes a key", () => {
    const el = createElement();
    let event: Event | undefined;
    el.addEventListener("change", (e) => {
      event = e;
    });

    el.dispatchEvent(keydown("KeyA"));

    expect(event?.bubbles).toBe(true);
  });

  it("prevents the default action for a key it takes", () => {
    const el = createElement();
    const event = keydown("KeyA");

    el.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it("leaves the default action alone for a lone modifier", () => {
    const el = createElement();
    const event = keydown("ShiftLeft");

    el.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });

  it("selects the value when it is set while the element has the focus", () => {
    const el = createElement();
    setActiveElement(el);

    el.value = "KeyA";

    expect(el.value).toBe("KeyA");
    expect(el.selected).toBe(1);
  });

  it("does not select the value when it is set while another element has the focus", () => {
    const el = createElement();
    setActiveElement(createElement());

    el.value = "KeyA";

    expect(el.selected).toBe(0);
  });

  it("selects the value when the element gets the focus", () => {
    const el = createElement();

    el.dispatchEvent(new Event("focus"));

    expect(el.selected).toBe(1);
  });

  it("warns and drops the type attribute when the type is not text", () => {
    class NumberInput extends FakeInputElement {
      constructor() {
        super();
        this.setAttribute("type", "number");
      }
      override get type() {
        return this.getAttribute("type") ?? "text";
      }
    }
    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    try {
      const el = new (mixinKeyInput(
        NumberInput as unknown as new () => HTMLInputElement,
      ))() as unknown as FakeInputElement;

      expect(warn).toHaveBeenCalledWith("KeyInputElement: type must be text");
      expect(el.hasAttribute("type")).toBe(false);
    } finally {
      warn.mockRestore();
    }
  });

  it("does not warn about the type when it is text", () => {
    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    try {
      const el = createElement();

      expect(warn).not.toHaveBeenCalled();
      expect(el.hasAttribute("type")).toBe(false);
    } finally {
      warn.mockRestore();
    }
  });

  it("ignores the change of an attribute other than type", () => {
    const el = createElement();
    el.setAttribute("type", "text");
    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    try {
      el.attributeChangedCallback("multiple", null, "");

      expect(warn).not.toHaveBeenCalled();
      expect(el.hasAttribute("multiple")).toBe(false);
      expect(el.getAttribute("type")).toBe("text");
    } finally {
      warn.mockRestore();
    }
  });

  it("keeps a type attribute of text from warning", () => {
    const el = createElement();
    el.setAttribute("type", "text");
    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    try {
      el.attributeChangedCallback("type", null, "text");

      expect(warn).not.toHaveBeenCalled();
      expect(el.hasAttribute("type")).toBe(false);
    } finally {
      warn.mockRestore();
    }
  });

  it("warns and removes the type attribute when it changes to a value other than text", () => {
    const el = createElement();
    // The browser sets the attribute before calling the callback.
    el.setAttribute("type", "number");
    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    try {
      el.attributeChangedCallback("type", null, "number");

      expect(warn).toHaveBeenCalledWith("KeyInputElement: type must be text");
      expect(el.hasAttribute("type")).toBe(false);
    } finally {
      warn.mockRestore();
    }
  });

  it("observes the type attribute", () => {
    expect(KeyInputMixin.observedAttributes).toEqual(["type"]);
  });

  it("registers the element as a customized built-in input", () => {
    const define = jest.fn();
    Object.defineProperty(globalThis, "customElements", {
      configurable: true,
      value: { define },
    });
    try {
      KeyInputElement.register();

      expect(define).toHaveBeenCalledWith("key-input", KeyInputElement, {
        extends: "input",
      });
    } finally {
      restoreGlobal("customElements", customElementsDescriptor);
    }
  });
});

// Marks this file as a module, so the declare global block is allowed.
export {};
