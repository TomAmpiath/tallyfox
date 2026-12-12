import { createFileRoute } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Layout from "@/components/common/layout";
import { CreatePageDialog } from "@/components/pages/directory/create-page-dialog";
import { PagesDirectoryEmptyState } from "@/components/pages/directory/pages-directory-empty-state";
import { PagesDirectoryHeader } from "@/components/pages/directory/pages-directory-header";
import { PagesDirectoryTree } from "@/components/pages/directory/pages-directory-tree";
import { PagesAppliedFiltersBar } from "@/components/pages/list/pages-applied-filters-bar";
import { PagesFiltersPopover } from "@/components/pages/list/pages-filters-popover";
import { PagesNoMatchesEmpty } from "@/components/pages/list/pages-no-matches-empty";
import { PagesSearchInput } from "@/components/pages/list/pages-search-input";
import { PagesSortDropdown } from "@/components/pages/list/pages-sort-dropdown";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db/db";
import { listAllPageContentTexts, listPagesDirectory } from "@/lib/db/pages";
import { getActiveLocale } from "@/lib/format";
import { i18n } from "@/lib/i18n";
import {
  buildPagesDirectoryTree,
  createPagesSearchIndex,
  DEFAULT_PAGE_LIST_FILTERS,
  DEFAULT_PAGE_SORT,
  type PageListFilters,
  type PageListSort,
} from "@/lib/pages/list-model";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_app/pages")({
  component: RouteComponent,
  head: () => {
    const title = i18n.t("seo:pagesDirectoryTitle");
    const description = i18n.t("seo:pagesDirectoryDescription");
    return pageMeta(title, description);
  },
});

function RouteComponent() {
  const { t } = useTranslation("pages");
  const directory = useLiveQuery(() => listPagesDirectory(db), []);
  // Manual expand/collapse state stays strictly in memory for the current
  // visit so each arrival starts from the predictable default (non-empty open,
  // empty collapsed).
  const [openOverrides, setOpenOverrides] = useState<Map<string, boolean>>(
    () => new Map(),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<PageListSort>(DEFAULT_PAGE_SORT);
  const [sortOverriddenDuringSearch, setSortOverriddenDuringSearch] =
    useState(false);
  const [filters, setFilters] = useState<PageListFilters>(
    DEFAULT_PAGE_LIST_FILTERS,
  );
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createProjectId, setCreateProjectId] = useState<string | undefined>(
    undefined,
  );

  // Scan `pageContents` on demand ONLY while a non-empty search query is entered
  // so idle directory visits never read or structured-clone document ASTs.
  const isSearchActive = searchQuery.trim().length > 0;
  const contentTextByPageId = useLiveQuery(
    async () => (isSearchActive ? listAllPageContentTexts(db) : undefined),
    [isSearchActive],
  );

  const untitledLabel = t("untitled");
  const activeLocale = getActiveLocale();
  const directoryPages = directory?.pages;

  const searchIndex = useMemo(
    () =>
      !directoryPages || !isSearchActive
        ? undefined
        : createPagesSearchIndex(directoryPages, {
            contentTextByPageId,
            untitledLabel,
          }),
    [directoryPages, isSearchActive, contentTextByPageId, untitledLabel],
  );

  const tree = useMemo(() => {
    if (!directory) return null;
    return buildPagesDirectoryTree(directory.projects, directory.pages, {
      searchQuery,
      contentTextByPageId,
      searchIndex,
      preferRelevance: !sortOverriddenDuringSearch,
      sort,
      filters,
      openOverrides,
      untitledLabel,
      locale: activeLocale,
    });
  }, [
    directory,
    searchQuery,
    contentTextByPageId,
    searchIndex,
    sortOverriddenDuringSearch,
    sort,
    filters,
    openOverrides,
    untitledLabel,
    activeLocale,
  ]);

  function handleSearchChange(nextValue: string) {
    setSearchQuery(nextValue);
    if (nextValue.trim().length === 0) {
      setSortOverriddenDuringSearch(false);
    }
  }

  function handleSortChange(nextSort: PageListSort) {
    setSort(nextSort);
    if (isSearchActive) {
      setSortOverriddenDuringSearch(true);
    }
  }

  function handleToggleFolder(projectId: string, open: boolean) {
    // Matching folders auto-expand while search or filters are active; ignore
    // toggles so clearing search/filters restores prior manual state untouched.
    if (tree?.isFiltering) return;
    setOpenOverrides((prev) => {
      const next = new Map(prev);
      next.set(projectId, open);
      return next;
    });
  }

  function handleOpenCreateDialog(projectId?: string) {
    setCreateProjectId(projectId);
    setCreateDialogOpen(true);
  }

  function handlePageCreated(projectId: string) {
    // Ensure the target folder stays open when staying on `/pages` so the
    // newly created page is immediately visible even if the folder was empty.
    setOpenOverrides((prev) => {
      const next = new Map(prev);
      next.set(projectId, true);
      return next;
    });
  }

  const addPageButton =
    directory !== undefined && directory.projects.length > 0 ? (
      <Button size="sm" onClick={() => handleOpenCreateDialog()}>
        <Plus className="size-3.5" aria-hidden="true" />
        {t("list.addPage")}
      </Button>
    ) : undefined;

  return (
    <>
      <PagesDirectoryHeader headerActions={addPageButton} />
      <Layout.Content>
        <div className="h-full overflow-y-auto">
          {directory === undefined ? null : directory.projects.length === 0 ? (
            <div className="flex h-full items-center justify-center p-6">
              <PagesDirectoryEmptyState />
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-8 lg:px-10">
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-end gap-2 border-b border-border pb-2">
                  <h2 className="mr-auto">{t("directory.headerTitle")}</h2>
                  <PagesSearchInput
                    value={searchQuery}
                    onChange={handleSearchChange}
                  />
                  <PagesSortDropdown sort={sort} onChange={handleSortChange} />
                  <PagesFiltersPopover
                    filters={filters}
                    onChange={setFilters}
                  />
                </div>
                <PagesAppliedFiltersBar
                  filters={filters}
                  onChange={setFilters}
                  className="flex flex-wrap items-center gap-2"
                />
              </div>

              <div className="rounded-lg bg-card">
                {tree && tree.isFiltering && tree.folders.length === 0 ? (
                  <PagesNoMatchesEmpty className="py-12" />
                ) : (
                  <PagesDirectoryTree
                    folders={tree?.folders ?? []}
                    onToggleFolder={handleToggleFolder}
                    onCreatePage={handleOpenCreateDialog}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </Layout.Content>

      <CreatePageDialog
        open={createDialogOpen}
        projects={directory?.projects ?? []}
        initialProjectId={createProjectId}
        onOpenChange={setCreateDialogOpen}
        onCreated={(projectId) => handlePageCreated(projectId)}
      />
    </>
  );
}
