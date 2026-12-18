import { palettes, type Theme } from "@/lib/theme-preference";

const modes = ["light", "dark"] as const satisfies readonly Theme[];
export const THEME_OPTIONS = palettes.flatMap((palette) =>
  modes.map((theme) => ({ value: palette + "-" + theme, palette, theme })),
);
