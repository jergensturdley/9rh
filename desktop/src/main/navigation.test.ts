import { describe, expect, it } from "vitest";
import { isRendererNavigationAllowed } from "./navigation";

const RENDERER = "file:///Applications/9rh.app/Contents/Resources/app/out/renderer/index.html";

describe("renderer navigation policy", () => {
  it("allows only the exact bundled document in production", () => {
    expect(isRendererNavigationAllowed(RENDERER, RENDERER)).toBe(true);
    expect(isRendererNavigationAllowed("file:///tmp/dropped.html", RENDERER)).toBe(false);
    expect(isRendererNavigationAllowed(`${RENDERER}.html`, RENDERER)).toBe(false);
    expect(isRendererNavigationAllowed("https://example.com", RENDERER)).toBe(false);
  });

  it("allows the development server origin and rejects other origins", () => {
    expect(isRendererNavigationAllowed("http://localhost:5173/settings", RENDERER, "http://localhost:5173")).toBe(true);
    expect(isRendererNavigationAllowed("http://localhost:5174", RENDERER, "http://localhost:5173")).toBe(false);
    expect(isRendererNavigationAllowed(RENDERER, RENDERER, "http://localhost:5173")).toBe(false);
  });

  it("rejects malformed URLs and a malformed development server", () => {
    expect(isRendererNavigationAllowed("not a url", RENDERER)).toBe(false);
    expect(isRendererNavigationAllowed(RENDERER, RENDERER, "not a url")).toBe(false);
  });
});
