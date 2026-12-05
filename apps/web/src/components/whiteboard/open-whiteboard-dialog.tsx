import { useNavigate } from "@tanstack/react-router";
import { CornerDownLeft, Search, X } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import type { Project } from "@/lib/db/schema";
import { getProjectIcon } from "@/lib/project-icons";
import { cn } from "@/lib/utils";
import {
  partitionProjectsForWhiteboard,
  type PartitionedWhiteboardProjects,
} from "./gallery-model";

const EMPTY_PARTITION: PartitionedWhiteboardProjects = {
  withoutWhiteboard: [],
  withWhiteboard: [],
};

type OpenWhiteboardDialogProps = {
  open: boolean;
  projects: readonly Project[];
  existingProjectIds: ReadonlySet<string>;
  onOpenChange: (open: boolean) => void;
};

/**
 * Simple command-style project picker for `/whiteboard`: type to filter,
 * arrow keys + Enter (or click) to jump straight into a project's whiteboard
 * without creating an empty database row up front.
 */
export function OpenWhiteboardDialog({
  open,
  projects,
  existingProjectIds,
  onOpenChange,
}: OpenWhiteboardDialogProps) {
  const { t } = useTranslation("whiteboard");
  const { t: tCommon } = useTranslation("common");
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef(new Map<string, HTMLButtonElement>());
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const readyGroupId = `${baseId}-ready`;
  const existingGroupId = `${baseId}-existing`;

  const { withoutWhiteboard, withWhiteboard } = useMemo(() => {
    if (!open) return EMPTY_PARTITION;
    return partitionProjectsForWhiteboard(projects, existingProjectIds, query);
  }, [open, projects, existingProjectIds, query]);

  const orderedProjects = useMemo(
    () =>
      open
        ? [...withoutWhiteboard, ...withWhiteboard]
        : EMPTY_PARTITION.withoutWhiteboard,
    [open, withoutWhiteboard, withWhiteboard],
  );

  const clampedActiveIndex =
    orderedProjects.length === 0
      ? -1
      : Math.min(activeIndex, orderedProjects.length - 1);

  const activeProject =
    clampedActiveIndex >= 0 ? orderedProjects[clampedActiveIndex] : undefined;
  const activeOptionId = activeProject
    ? `${baseId}-option-${activeProject.id}`
    : undefined;

  const showGroupLabels =
    withoutWhiteboard.length > 0 && withWhiteboard.length > 0;

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setQuery("");
      setActiveIndex(0);
    }
    onOpenChange(nextOpen);
  }

  function handleSelectProject(projectId: string) {
    setQuery("");
    setActiveIndex(0);
    onOpenChange(false);
    void navigate({
      to: "/project/$projectId/whiteboard",
      params: { projectId },
    });
  }

  function moveActiveIndex(nextIndex: number) {
    setActiveIndex(nextIndex);
    const target = orderedProjects[nextIndex];
    if (target) {
      optionRefs.current.get(target.id)?.scrollIntoView({ block: "nearest" });
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (orderedProjects.length === 0) return;

    const currentIndex = clampedActiveIndex < 0 ? 0 : clampedActiveIndex;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActiveIndex((currentIndex + 1) % orderedProjects.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActiveIndex(
        (currentIndex - 1 + orderedProjects.length) % orderedProjects.length,
      );
      return;
    }

    if (event.key === "Enter") {
      const target = orderedProjects[currentIndex];
      if (!target) return;
      event.preventDefault();
      handleSelectProject(target.id);
    }
  }

  function setOptionRef(projectId: string, node: HTMLButtonElement | null) {
    if (node) {
      optionRefs.current.set(projectId, node);
    } else {
      optionRefs.current.delete(projectId);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-md gap-0 overflow-hidden p-0"
        showCloseButton={projects.length === 0}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{t("dialog.title")}</DialogTitle>
          <DialogDescription>{t("dialog.description")}</DialogDescription>
        </DialogHeader>

        {projects.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">
            {t("dialog.emptyProjects")}
          </p>
        ) : (
          <>
            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
              <Search
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded={orderedProjects.length > 0}
                aria-controls={listboxId}
                aria-activedescendant={activeOptionId}
                aria-autocomplete="list"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder={t("dialog.searchPlaceholder")}
                aria-label={t("dialog.searchPlaceholder")}
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/75"
                autoFocus
              />
              {query.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label={t("gallery.search.clear")}
                  className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : (
                <>
                  <Kbd className="hidden sm:inline-flex">Esc</Kbd>
                  <DialogClose
                    aria-label={tCommon("close")}
                    className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground sm:hidden"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </DialogClose>
                </>
              )}
            </div>

            <div
              id={listboxId}
              role="listbox"
              aria-label={t("dialog.title")}
              className="max-h-72 overflow-y-auto p-2"
            >
              {orderedProjects.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {t("dialog.noMatches")}
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {withoutWhiteboard.length > 0 && (
                    <div
                      role="group"
                      aria-labelledby={
                        showGroupLabels ? readyGroupId : undefined
                      }
                      className="flex flex-col gap-0.5"
                    >
                      {showGroupLabels && (
                        <span
                          id={readyGroupId}
                          className="px-2.5 pt-1 pb-1 text-[11px] font-medium text-muted-foreground"
                        >
                          {t("dialog.readyToStart")}
                        </span>
                      )}
                      {withoutWhiteboard.map((project, index) => (
                        <ProjectPickerRow
                          key={project.id}
                          optionId={`${baseId}-option-${project.id}`}
                          project={project}
                          isActive={index === clampedActiveIndex}
                          buttonRef={(node) => setOptionRef(project.id, node)}
                          onHover={() => setActiveIndex(index)}
                          onSelect={handleSelectProject}
                        />
                      ))}
                    </div>
                  )}

                  {withWhiteboard.length > 0 && (
                    <div
                      role="group"
                      aria-labelledby={
                        showGroupLabels ? existingGroupId : undefined
                      }
                      className="flex flex-col gap-0.5"
                    >
                      {showGroupLabels && (
                        <span
                          id={existingGroupId}
                          className="px-2.5 pt-1 pb-1 text-[11px] font-medium text-muted-foreground"
                        >
                          {t("dialog.existing")}
                        </span>
                      )}
                      {withWhiteboard.map((project, offset) => {
                        const index = withoutWhiteboard.length + offset;
                        return (
                          <ProjectPickerRow
                            key={project.id}
                            optionId={`${baseId}-option-${project.id}`}
                            project={project}
                            statusLabel={t("dialog.hasDrawing")}
                            isActive={index === clampedActiveIndex}
                            buttonRef={(node) => setOptionRef(project.id, node)}
                            onHover={() => setActiveIndex(index)}
                            onSelect={handleSelectProject}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

type ProjectPickerRowProps = {
  optionId: string;
  project: Project;
  statusLabel?: string;
  isActive: boolean;
  buttonRef: (node: HTMLButtonElement | null) => void;
  onHover: () => void;
  onSelect: (projectId: string) => void;
};

function ProjectPickerRow({
  optionId,
  project,
  statusLabel,
  isActive,
  buttonRef,
  onHover,
  onSelect,
}: ProjectPickerRowProps) {
  const ProjectIcon = getProjectIcon(project.icon);

  return (
    <button
      ref={buttonRef}
      id={optionId}
      type="button"
      role="option"
      aria-selected={isActive}
      tabIndex={-1}
      onMouseDown={(event) => event.preventDefault()}
      onMouseEnter={onHover}
      onClick={() => onSelect(project.id)}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors outline-none",
        isActive ? "bg-accent text-accent-foreground" : "text-foreground",
      )}
    >
      <ProjectIcon
        className="size-4 shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1 truncate font-medium">
        {project.name}
      </span>
      {statusLabel && (
        <span className="shrink-0 text-[11px] text-muted-foreground/80">
          {statusLabel}
        </span>
      )}
      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
        {project.slug}
      </span>
      <CornerDownLeft
        className={cn(
          "size-3.5 shrink-0 text-muted-foreground transition-opacity",
          isActive ? "opacity-100" : "opacity-0",
        )}
        aria-hidden="true"
      />
    </button>
  );
}
