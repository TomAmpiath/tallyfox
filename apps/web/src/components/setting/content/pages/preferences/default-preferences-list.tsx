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
  const items = THEME_OPTIONS.map((option) => ({
    ...option,
    label: t(`theme.${option.palette}`) + " · " + t(`theme.${option.theme}`),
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
    <span
      aria-hidden="true"
      data-swatch={palette}
      data-mode={theme}
      className="theme-swatch"
    />
  );
}
