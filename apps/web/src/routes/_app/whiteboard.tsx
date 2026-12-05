import { createFileRoute } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ExpandableSearchInput } from "@/components/common/expandable-search-input";
import Layout from "@/components/common/layout";
import { NoMatchesEmpty } from "@/components/common/no-matches-empty";
import {
  SortDropdown,
  type SortDirection,
  type SortOption,
} from "@/components/common/sort-dropdown";
import { GalleryCard } from "@/components/whiteboard/gallery-card";
import { GalleryEmptyState } from "@/components/whiteboard/gallery-empty-state";
import { GalleryHeader } from "@/components/whiteboard/gallery-header";
import {
  DEFAULT_GALLERY_SORT,
  filterAndSortGalleryEntries,
  type GallerySort,
  type GallerySortKey,
} from "@/components/whiteboard/gallery-model";
import { OpenWhiteboardDialog } from "@/components/whiteboard/open-whiteboard-dialog";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db/db";
import type { Project } from "@/lib/db/schema";
import { listWhiteboardGalleryData } from "@/lib/db/whiteboard-previews";
import { getActiveLocale } from "@/lib/format";
import { i18n } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

const EMPTY_PROJECTS: readonly Project[] = [];

export const Route = createFileRoute("/_app/whiteboard")({
  component: RouteComponent,
  head: () => {
    const title = i18n.t("seo:whiteboardTitle");
    const description = i18n.t("seo:whiteboardDescription");
    return pageMeta(title, description);
  },
});

function RouteComponent() {
  // One live query reading `whiteboardPreviews` and ordered `projects` once:
  // edits move and refresh cards, deletions and renames update in place — all
  // without navigation. Never reads scene rows or imports Excalidraw.
  const data = useLiveQuery(() => listWhiteboardGalleryData(db), []);

  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<GallerySort>(DEFAULT_GALLERY_SORT);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { t } = useTranslation("whiteboard");
  const activeLocale = getActiveLocale();

  const projects = data?.projects ?? EMPTY_PROJECTS;

  const projectsById = useMemo(
    () => new Map(projects.map((project) => [project.id, project])),
    [projects],
  );

  const existingProjectIds = useMemo(
    () => new Set((data?.entries ?? []).map((entry) => entry.projectId)),
    [data?.entries],
  );

  const visibleEntries = useMemo(() => {
    if (!data) return [];
    return filterAndSortGalleryEntries(data.entries, projectsById, {
      searchQuery,
      sort,
      locale: activeLocale,
    });
  }, [data, projectsById, searchQuery, sort, activeLocale]);

  const sortKeyOptions: SortOption<GallerySortKey>[] = [
    { value: "updatedAt", label: t("gallery.sort.updatedAt") },
    { value: "name", label: t("gallery.sort.name") },
  ];

  const sortDirectionOptions: SortOption<SortDirection>[] = [
    { value: "asc", label: t("gallery.sort.asc") },
    { value: "desc", label: t("gallery.sort.desc") },
  ];

  const hasProjects = projects.length > 0;

  const startButton = hasProjects ? (
    <Button size="sm" onClick={() => setDialogOpen(true)}>
      <Plus className="size-3.5" aria-hidden="true" />
      <span>{t("header.startWhiteboard")}</span>
    </Button>
  ) : undefined;

  return (
    <>
      <GalleryHeader headerActions={startButton} />
      <Layout.Content>
        <div className="h-full overflow-y-auto">
          {data === undefined ? null : data.entries.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <GalleryEmptyState
                hasProjects={hasProjects}
                onStartWhiteboard={() => setDialogOpen(true)}
              />
            </div>
          ) : (
            <div className="@container mx-auto w-full px-6 py-10 lg:px-10">
              <div className="mb-4 flex flex-wrap items-center justify-end gap-2 border-b border-border pb-2">
                <h1 className="mr-auto text-xl font-semibold">
                  {t("gallery.recentlyModified")}
                </h1>
                <ExpandableSearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  openLabel={t("gallery.search.open")}
                  placeholder={t("gallery.search.placeholder")}
                  clearLabel={t("gallery.search.clear")}
                />
                <SortDropdown
                  sortKey={sort.key}
                  direction={sort.direction}
                  keyOptions={sortKeyOptions}
                  directionOptions={sortDirectionOptions}
                  ariaLabel={t("gallery.sort.ariaLabel")}
                  onChange={setSort}
                />
              </div>

              {visibleEntries.length === 0 ? (
                <NoMatchesEmpty
                  title={t("gallery.noMatchesTitle")}
                  description={t("gallery.noMatchesDescription")}
                  className="py-12"
                />
              ) : (
                <div className="grid gap-3 @md:grid-cols-2 @3xl:grid-cols-3 @4xl:grid-cols-4 @6xl:grid-cols-5">
                  {visibleEntries.map((entry) => (
                    <GalleryCard key={entry.projectId} entry={entry} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Layout.Content>

      <OpenWhiteboardDialog
        open={dialogOpen}
        projects={projects}
        existingProjectIds={existingProjectIds}
        onOpenChange={setDialogOpen}
      />
    </>
  );
}
