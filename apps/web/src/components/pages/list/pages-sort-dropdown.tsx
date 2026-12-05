import { useTranslation } from "react-i18next";
import { SortDropdown } from "@/components/common/sort-dropdown";
import type {
  PageListSort,
  PageSortDirection,
  PageSortKey,
} from "@/lib/pages/list-model";

type PagesSortDropdownProps = {
  sort: PageListSort;
  onChange: (nextSort: PageListSort) => void;
};

export function PagesSortDropdown({ sort, onChange }: PagesSortDropdownProps) {
  const { t } = useTranslation("pages");

  const keyOptions: { value: PageSortKey; label: string }[] = [
    { value: "name", label: t("list.sort.name") },
    { value: "createdAt", label: t("list.sort.createdAt") },
    { value: "updatedAt", label: t("list.sort.updatedAt") },
  ];

  const directionOptions: { value: PageSortDirection; label: string }[] = [
    { value: "asc", label: t("list.sort.asc") },
    { value: "desc", label: t("list.sort.desc") },
  ];

  return (
    <SortDropdown
      sortKey={sort.key}
      direction={sort.direction}
      keyOptions={keyOptions}
      directionOptions={directionOptions}
      ariaLabel={t("list.sort.ariaLabel")}
      onChange={onChange}
    />
  );
}
