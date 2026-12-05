import { useNavigate } from "@tanstack/react-router";
import { FileText, House } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

/**
 * First-run empty state shown on `/pages` when zero projects exist in the
 * database: pages belong to projects, so there is no inline create flow here.
 */
export function PagesDirectoryEmptyState() {
  const navigate = useNavigate();
  const { t } = useTranslation("pages");

  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-12">
          <FileText className="size-7" aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{t("directory.emptyProjectsTitle")}</EmptyTitle>
        <EmptyDescription>
          {t("directory.emptyProjectsDescription")}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center gap-2">
        <Button size="sm" onClick={() => void navigate({ to: "/" })}>
          <House className="size-3.5" aria-hidden="true" />
          <span>{t("directory.backToHome")}</span>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
