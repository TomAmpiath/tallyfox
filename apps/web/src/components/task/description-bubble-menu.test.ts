import { afterEach, describe, expect, it } from "vitest";
import { findClippingBoundary } from "./description-bubble-menu";

type FakeElement = {
  parentElement: FakeElement | null;
  overflow?: string;
  overflowX?: string;
  overflowY?: string;
};

function makeEl(
  parentElement: FakeElement | null,
  styles: Pick<FakeElement, "overflow" | "overflowX" | "overflowY"> = {},
): FakeElement {
  return {
    parentElement,
    overflow: styles.overflow ?? "visible",
    overflowX: styles.overflowX ?? "visible",
    overflowY: styles.overflowY ?? "visible",
  };
}

describe("findClippingBoundary", () => {
  const originalDocument = globalThis.document;

  afterEach(() => {
    if (originalDocument === undefined) {
      delete (globalThis as { document?: Document }).document;
    } else {
      globalThis.document = originalDocument;
    }
  });

  it("returns the nearest overflow-clipping ancestor above the editor", () => {
    const body = makeEl(null);
    const html = makeEl(null);
    globalThis.document = {
      body,
      documentElement: html,
    } as unknown as Document;

    const scrollViewport = makeEl(body, {
      overflow: "scroll",
      overflowX: "scroll",
      overflowY: "scroll",
    });
    const drawerPane = makeEl(scrollViewport, { overflowY: "auto" });
    const wrapper = makeEl(drawerPane);
    const editorDom = makeEl(wrapper);

    const getStyle = (el: Element) => el as unknown as CSSStyleDeclaration;

    const boundary = findClippingBoundary(
      editorDom as unknown as HTMLElement,
      getStyle,
    );
    expect(boundary).toBe(drawerPane);
  });

  it("falls back to the editor element when no ancestor clips overflow", () => {
    const body = makeEl(null);
    const html = makeEl(null);
    globalThis.document = {
      body,
      documentElement: html,
    } as unknown as Document;

    const wrapper = makeEl(body);
    const editorDom = makeEl(wrapper);

    const getStyle = (el: Element) => el as unknown as CSSStyleDeclaration;

    const boundary = findClippingBoundary(
      editorDom as unknown as HTMLElement,
      getStyle,
    );
    expect(boundary).toBe(editorDom);
  });
});
