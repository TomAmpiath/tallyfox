import { describe, expect, it } from "vitest";
import { THEME_OPTIONS } from "@/constants/theme";
import { parsePalette, parseTheme, toggleTheme } from "./theme-preference";

describe("workspace themes", () => {
  it("falls back safely for legacy and unrecognized palettes", () => {
    expect(parsePalette(undefined)).toBe("fox");
    expect(parsePalette("unknown")).toBe("fox");
    expect(parseTheme("dark")).toBe("dark");
  });
  it("offers sixteen distinct choices with a matching opposite mode", () => {
    expect(new Set(THEME_OPTIONS.map((item) => item.value)).size).toBe(16);
    for (const { palette, theme } of THEME_OPTIONS) {
      expect(parsePalette(palette)).toBe(palette);
      expect(THEME_OPTIONS).toContainEqual({
        palette,
        theme: toggleTheme(theme),
        value: palette + "-" + toggleTheme(theme),
      });
    }
  });
});
