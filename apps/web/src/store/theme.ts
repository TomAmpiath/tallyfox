import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  THEME_STORAGE_KEY,
  parsePalette,
  parseTheme,
  toggleTheme,
  type Palette,
  type Theme,
} from "@/lib/theme-preference";

interface ThemeStore {
  theme: Theme;
  palette: Palette;
  setTheme: (theme: Theme, palette: Palette) => void;
  toggleTheme: () => void;
}

export function applyThemeClass({ theme, palette }: ThemeStore): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.dataset.palette = palette;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", getComputedStyle(document.body).backgroundColor);
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      theme: "light",
      palette: "fox",
      setTheme: (theme, palette) => set({ theme, palette }),
      toggleTheme: () => set(({ theme }) => ({ theme: toggleTheme(theme) })),
    }),
    {
      name: THEME_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      merge: (saved, current) => {
        const state = saved as Partial<ThemeStore> | null;
        return {
          ...current,
          theme: parseTheme(state?.theme),
          palette: parsePalette(state?.palette),
        };
      },
    },
  ),
);
