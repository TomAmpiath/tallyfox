import { useTranslation } from "react-i18next";
import { SettingsControlItem } from "../../../control-item";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { THEME_OPTIONS } from "@/constants/theme";
import { useThemeStore } from "@/store/theme";

export default function DefaultSettingPreferencesList() {
  const { theme, palette, setTheme } = useThemeStore();
  const { t } = useTranslation("settings");
  const labels = {
    fox: t("theme.fox"),
    ocean: t("theme.ocean"),
    forest: t("theme.forest"),
    iris: t("theme.iris"),
    rose: t("theme.rose"),
    slate: t("theme.slate"),
    alpine: t("theme.alpine"),
    dune: t("theme.dune"),
    harbor: t("theme.harbor"),
    blossom: t("theme.blossom"),
    aurora: t("theme.aurora"),
    meadow: t("theme.meadow"),
    light: t("theme.light"),
    dark: t("theme.dark"),
  };
  const items = THEME_OPTIONS.map((option) => ({
    ...option,
    label: labels[option.palette] + " · " + labels[option.theme],
  }));
  const selected = items.find(
    (item) => item.theme === theme && item.palette === palette,
  )!;
  return (
    <SettingsControlItem
      title={t("theme.title")}
      description={t("theme.description")}
      control={
        <Select
          items={items}
          value={selected.value}
          onValueChange={(value) => {
            const next = items.find((item) => item.value === value);
            if (next) setTheme(next.theme, next.palette);
          }}
        >
          <SelectTrigger
            aria-label={t("theme.title")}
            className="w-44 rounded-md"
          >
            <SelectValue>
              <Swatch {...selected} />
              {selected.label}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            <SelectGroup>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  <Swatch {...item} />
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      }
    />
  );
}

function Swatch({ palette, theme }: (typeof THEME_OPTIONS)[number]) {
  return (
    <svg
      aria-hidden="true"
      data-swatch={palette}
      className="size-[18px] shrink-0"
      viewBox="0 0 18 18"
    >
      <circle
        cx="9"
        cy="9"
        r="8.5"
        fill={theme === "dark" ? "var(--night)" : "var(--paper)"}
      />
      <path
        d="M9 .5a8.5 8.5 0 0 1 0 17Z"
        transform="rotate(40 9 9)"
        fill={theme === "dark" ? "var(--glow)" : "var(--ink)"}
      />
      <circle
        cx="9"
        cy="9"
        r="8.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".2"
      />
    </svg>
  );
}
