import { useTranslation } from "react-i18next";
import { NoMatchesEmpty } from "@/components/common/no-matches-empty";

/**
 * Shared empty state rendered when search or filters match zero pages in
 * either the project Pages list or the global `/pages` directory.
 */
export function PagesNoMatchesEmpty({ className }: { className?: string }) {
  const { t } = useTranslation("pages");

  return (
    <NoMatchesEmpty
      title={t("list.noMatchesTitle")}
      description={t("list.noMatchesDescription")}
      className={className}
    />
  );
}
