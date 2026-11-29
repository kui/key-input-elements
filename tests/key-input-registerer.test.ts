type RegistererModule = typeof import("../ts/key-input-registerer.ts");
type ElementsModule = typeof import("../ts/key-input-elements.ts");

const htmlInputElementDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  "HTMLInputElement",
);
const customElementsDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  "customElements",
);

let register: RegistererModule["register"];
let KeyInputElement: ElementsModule["KeyInputElement"];

function restoreGlobal(name: string, descriptor?: PropertyDescriptor) {
  if (descriptor) {
    Object.defineProperty(globalThis, name, descriptor);
  } else {
    Reflect.deleteProperty(globalThis, name);
  }
}

beforeAll(async () => {
  // The element class extends HTMLInputElement at load time.
  Object.defineProperty(globalThis, "HTMLInputElement", {
    configurable: true,
    value: class extends EventTarget {},
  });
  register = (await import("../ts/key-input-registerer.ts")).register;
  KeyInputElement = (await import("../ts/key-input-elements.ts"))
    .KeyInputElement;
});

afterAll(() => {
  restoreGlobal("HTMLInputElement", htmlInputElementDescriptor);
});

it("registers key-input as a customized built-in input", () => {
  const define = jest.fn();
  Object.defineProperty(globalThis, "customElements", {
    configurable: true,
    value: { define },
  });
  try {
    register();

    expect(define).toHaveBeenCalledWith("key-input", KeyInputElement, {
      extends: "input",
    });
  } finally {
    restoreGlobal("customElements", customElementsDescriptor);
  }
});
