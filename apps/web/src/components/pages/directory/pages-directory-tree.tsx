import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronRight, Lock, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageLogoIcon } from "@/components/pages/page-logo";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Page } from "@/lib/db/schema";
import { formatMediumDate, getActiveLocale } from "@/lib/format";
import type { PagesDirectoryFolder } from "@/lib/pages/list-model";
import { getProjectIcon } from "@/lib/project-icons";
import { cn } from "@/lib/utils";

type PagesDirectoryTreeProps = {
  folders: readonly PagesDirectoryFolder[];
  onToggleFolder: (projectId: string, open: boolean) => void;
};

type DirectoryPageRowProps = {
  projectId: string;
  page: Page;
  activeLocale: string;
};

function DirectoryPageRow({
  projectId,
  page,
  activeLocale,
}: DirectoryPageRowProps) {
  const { t } = useTranslation("pages");
  const displayTitle = page.title.trim() || t("untitled");
  const updatedDate = formatMediumDate(new Date(page.updatedAt), activeLocale);

  return (
    <Link
      to="/project/$projectId/pages/$pageId"
      params={{ projectId, pageId: page.id }}
      className="flex min-h-9 items-center justify-between gap-3 rounded-md px-2 py-1.5 text-[13px] transition-colors outline-none hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <PageLogoIcon logo={page.logo} />
        <span
          className="min-w-0 truncate font-medium text-foreground"
          title={displayTitle}
        >
          {displayTitle}
        </span>
        {page.isLocked && (
          <Tooltip>
            <TooltipTrigger
              render={
                <span
                  role="img"
                  aria-label={t("detail.locked")}
                  className="inline-flex shrink-0 items-center text-muted-foreground"
                >
                  <Lock className="size-3.5" aria-hidden="true" />
                </span>
              }
            />
            <TooltipContent>{t("detail.locked")}</TooltipContent>
          </Tooltip>
        )}
        {page.isFavorite && (
          <Tooltip>
            <TooltipTrigger
              render={
                <span
                  role="img"
                  aria-label={t("directory.favoriteIndicator")}
                  className="inline-flex shrink-0 items-center"
                >
                  <Star
                    className="size-3.5 fill-amber-400 text-amber-500"
                    aria-hidden="true"
                  />
                </span>
              }
            />
            <TooltipContent>{t("directory.favoriteIndicator")}</TooltipContent>
          </Tooltip>
        )}
      </div>
      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
        {updatedDate}
      </span>
    </Link>
  );
}

type DirectoryFolderRowProps = {
  folder: PagesDirectoryFolder;
  activeLocale: string;
  onToggle: (projectId: string, open: boolean) => void;
};

function DirectoryFolderRow({
  folder,
  activeLocale,
  onToggle,
}: DirectoryFolderRowProps) {
  const { t } = useTranslation("pages");
  const { project, pages, pageCount, isOpen } = folder;
  const ProjectIcon = getProjectIcon(project.icon);
  const openProjectLabel = t("directory.openProjectPages", {
    project: project.name,
  });

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={(nextOpen) => onToggle(project.id, nextOpen)}
    >
      <div className="group/folder flex items-center gap-1 rounded-md pr-1 transition-colors hover:bg-accent/50">
        <CollapsibleTrigger className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
              isOpen && "rotate-90",
            )}
          />
          <ProjectIcon
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <span className="min-w-0 truncate font-medium text-foreground">
            {project.name}
          </span>
          <span
            aria-label={t("directory.pageCount", { count: pageCount })}
            className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground"
          >
            {pageCount}
          </span>
        </CollapsibleTrigger>

        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                to="/project/$projectId/pages"
                params={{ projectId: project.id }}
                aria-label={openProjectLabel}
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity outline-none hover:bg-accent hover:text-foreground group-hover/folder:opacity-100 group-focus-within/folder:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring max-sm:opacity-100"
              >
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <TooltipContent>{openProjectLabel}</TooltipContent>
        </Tooltip>
      </div>

      <CollapsibleContent>
        <div className="ml-4 flex flex-col gap-0.5 border-l border-border/60 py-0.5 pl-3">
          {pages.length === 0 ? (
            <Link
              to="/project/$projectId/pages"
              params={{ projectId: project.id }}
              className="flex min-h-8 items-center rounded-md px-2 py-1.5 text-[13px] text-muted-foreground transition-colors outline-none hover:bg-accent/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t("directory.emptyFolder")}
            </Link>
          ) : (
            pages.map((page) => (
              <DirectoryPageRow
                key={page.id}
                projectId={project.id}
                page={page}
                activeLocale={activeLocale}
              />
            ))
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * Read-only collapsible cross-project file tree rendered inside `/pages`.
 * Each project folder toggles independently and provides a sibling link to
 * that project's Pages view; each page row links directly to the document.
 */
export function PagesDirectoryTree({
  folders,
  onToggleFolder,
}: PagesDirectoryTreeProps) {
  const { t } = useTranslation("pages");
  const activeLocale = getActiveLocale();

  return (
    <TooltipProvider delay={300}>
      <nav
        aria-label={t("directory.treeAriaLabel")}
        className="flex flex-col gap-0.5 p-2"
      >
        {folders.map((folder) => (
          <DirectoryFolderRow
            key={folder.project.id}
            folder={folder}
            activeLocale={activeLocale}
            onToggle={onToggleFolder}
          />
        ))}
      </nav>
    </TooltipProvider>
  );
}
