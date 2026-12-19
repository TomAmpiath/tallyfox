import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { THEME_OPTIONS } from "@/constants/theme";
import {
  illustratedPalettes,
  palettes,
  parsePalette,
  parseTheme,
  toggleTheme,
} from "./theme-preference";

describe("workspace themes", () => {
  it("falls back safely for legacy and unrecognized palettes", () => {
    expect(parsePalette(undefined)).toBe("fox");
    expect(parsePalette("unknown")).toBe("fox");
    expect(parseTheme("dark")).toBe("dark");
  });
  it("recognizes every palette before the app loads", () => {
    const html = readFileSync(
      new URL("../../index.html", import.meta.url),
      "utf8",
    );
    const list = html.match(/(\[[^\]]+\])\.includes\(state\.palette\)/)?.[1];
    expect(JSON.parse(list ?? "[]")).toEqual(palettes);
  });

  it.each(illustratedPalettes)("ships the %s illustration locally", (name) => {
    const svg = readFileSync(
      new URL(`../../public/${name}.svg`, import.meta.url),
      "utf8",
    );
    expect(svg).toContain("<svg");
  });

  it("offers distinct choices with a matching opposite mode", () => {
    expect(new Set(THEME_OPTIONS.map((item) => item.value)).size).toBe(
      palettes.length * 2,
    );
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
