import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

/**
 * Shared empty state rendered when search or filters match zero pages in
 * either the project Pages list or the global `/pages` directory.
 */
export function PagesNoMatchesEmpty({ className }: { className?: string }) {
  const { t } = useTranslation("pages");

  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-12">
          <Search className="size-6" aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{t("list.noMatchesTitle")}</EmptyTitle>
        <EmptyDescription>{t("list.noMatchesDescription")}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
