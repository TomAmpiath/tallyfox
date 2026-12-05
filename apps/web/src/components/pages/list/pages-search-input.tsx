import { useTranslation } from "react-i18next";
import { ExpandableSearchInput } from "@/components/common/expandable-search-input";

type PagesSearchInputProps = {
  value: string;
  onChange: (nextValue: string) => void;
};

/**
 * Plane-style expandable search control for the Pages list toolbar.
 */
export function PagesSearchInput({ value, onChange }: PagesSearchInputProps) {
  const { t } = useTranslation("pages");

  return (
    <ExpandableSearchInput
      value={value}
      onChange={onChange}
      openLabel={t("list.search.open")}
      placeholder={t("list.search.placeholder")}
      clearLabel={t("list.search.clear")}
    />
  );
}
