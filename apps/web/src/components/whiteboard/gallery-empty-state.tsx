import { useNavigate } from "@tanstack/react-router";
import { House, Plus, SplinePointer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../ui/empty";

type GalleryEmptyStateProps = {
  hasProjects: boolean;
  onStartWhiteboard: () => void;
};

/**
 * Empty state shown on `/whiteboard` when no project has drawn on its
 * whiteboard yet. When at least one project exists, offers a direct launcher
 * into a project's whiteboard alongside the way back Home.
 */
export function GalleryEmptyState({
  hasProjects,
  onStartWhiteboard,
}: GalleryEmptyStateProps) {
  const navigate = useNavigate();
  const { t } = useTranslation("whiteboard");

  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-12">
          <SplinePointer className="size-7" aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{t("emptyState.title")}</EmptyTitle>
        <EmptyDescription>{t("emptyState.description")}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center gap-2">
        {hasProjects && (
          <Button size="sm" onClick={onStartWhiteboard}>
            <Plus className="size-3.5" aria-hidden="true" />
            <span>{t("emptyState.startWhiteboard")}</span>
          </Button>
        )}
        <Button
          size="sm"
          variant={hasProjects ? "outline" : "default"}
          onClick={() => void navigate({ to: "/" })}
        >
          <House className="size-3.5" aria-hidden="true" />
          <span>{t("emptyState.backToHome")}</span>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
