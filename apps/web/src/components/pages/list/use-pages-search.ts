import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useMemo, useState } from "react";
import { db } from "@/lib/db/db";
import {
  listAllPageContentTexts,
  listProjectPageContentTexts,
} from "@/lib/db/pages";
import type { Page } from "@/lib/db/schema";
import {
  createPagesSearchIndex,
  DEFAULT_PAGE_SORT,
  type PageListSort,
} from "@/lib/pages/list-model";

export interface UsePagesSearchOptions {
  pages: readonly Pick<Page, "id" | "title">[] | undefined;
  untitledLabel: string;
  /** Optional project scope; scans all projects when omitted. */
  projectId?: string;
}

/**
 * Manages pages search query, search-active sort override state, on-demand
 * `pageContents` body scanning, and the reusable MiniSearch index.
 */
export function usePagesSearch({
  pages,
  untitledLabel,
  projectId,
}: UsePagesSearchOptions) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<PageListSort>(DEFAULT_PAGE_SORT);
  const [sortOverriddenDuringSearch, setSortOverriddenDuringSearch] =
    useState(false);

  // Scan `pageContents` on demand ONLY while a non-empty search query is entered
  // so idle list/directory loads never read or structured-clone document bodies.
  const isSearchActive = searchQuery.trim().length > 0;
  const contentTextByPageId = useLiveQuery(async () => {
    if (!isSearchActive) return undefined;
    return projectId !== undefined
      ? listProjectPageContentTexts(db, projectId)
      : listAllPageContentTexts(db);
  }, [projectId, isSearchActive]);

  const searchIndex = useMemo(
    () =>
      !pages || !isSearchActive
        ? undefined
        : createPagesSearchIndex(pages, {
            contentTextByPageId,
            untitledLabel,
          }),
    [pages, isSearchActive, contentTextByPageId, untitledLabel],
  );

  const handleSearchChange = useCallback((nextValue: string) => {
    setSearchQuery(nextValue);
    if (nextValue.trim().length === 0) {
      setSortOverriddenDuringSearch(false);
    }
  }, []);

  const handleSortChange = useCallback(
    (nextSort: PageListSort) => {
      setSort(nextSort);
      if (isSearchActive) {
        setSortOverriddenDuringSearch(true);
      }
    },
    [isSearchActive],
  );

  const resetSearchState = useCallback(() => {
    setSearchQuery("");
    setSortOverriddenDuringSearch(false);
  }, []);

  return {
    searchQuery,
    sort,
    sortOverriddenDuringSearch,
    isSearchActive,
    contentTextByPageId,
    searchIndex,
    handleSearchChange,
    handleSortChange,
    resetSearchState,
  };
}
