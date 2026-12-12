import type { Page, Project } from "../db/schema";
import {
  createPagesSearchIndex,
  searchPagesIndex,
  type PagesSearchIndex,
} from "./search";

export { createPagesSearchIndex, type PagesSearchIndex } from "./search";

export type PagesListTab = "all" | "archived";

export type PageSortKey = "name" | "createdAt" | "updatedAt";
export type PageSortDirection = "asc" | "desc";

export interface PageListSort {
  key: PageSortKey;
  direction: PageSortDirection;
}

export const PAGE_CREATED_DATE_FILTERS = [
  "today",
  "last_7_days",
  "last_14_days",
  "last_30_days",
] as const;

export type PageCreatedDateFilter = (typeof PAGE_CREATED_DATE_FILTERS)[number];

export interface PageListFilters {
  favoritesOnly: boolean;
  createdDateRange: PageCreatedDateFilter | null;
}

export const DEFAULT_PAGE_SORT: PageListSort = {
  key: "updatedAt",
  direction: "desc",
};

export const DEFAULT_PAGE_LIST_FILTERS: PageListFilters = {
  favoritesOnly: false,
  createdDateRange: null,
};

export interface FilterAndSortPagesOptions {
  tab: PagesListTab;
  searchQuery: string;
  contentTextByPageId?: ReadonlyMap<string, string>;
  searchIndex?: PagesSearchIndex;
  preferRelevance?: boolean;
  sort: PageListSort;
  filters: PageListFilters;
  /** Display fallback used when searching or sorting untitled pages. */
  untitledLabel?: string;
  /** Locale passed to `Intl.Collator` for Name sorting. */
  locale?: string;
  /** Reference epoch ms for Created date filters (defaults to `Date.now()`). */
  now?: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1_000;

export function parsePagesTab(value: unknown): PagesListTab {
  return value === "archived" ? "archived" : "all";
}

export function countActivePageFilters(filters: PageListFilters): number {
  let count = 0;
  if (filters.favoritesOnly) count += 1;
  if (filters.createdDateRange !== null) count += 1;
  return count;
}

export function hasActivePageFilters(filters: PageListFilters): boolean {
  return countActivePageFilters(filters) > 0;
}

function createdDateCutoff(range: PageCreatedDateFilter, now: number): number {
  switch (range) {
    case "today": {
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      return startOfDay.getTime();
    }
    case "last_7_days":
      return now - 7 * MS_PER_DAY;
    case "last_14_days":
      return now - 14 * MS_PER_DAY;
    case "last_30_days":
      return now - 30 * MS_PER_DAY;
  }
}

export function filterAndSortPages(
  pages: readonly Page[],
  options: FilterAndSortPagesOptions,
): Page[] {
  const {
    tab,
    searchQuery,
    contentTextByPageId,
    searchIndex,
    preferRelevance = true,
    sort,
    filters,
    untitledLabel = "",
    locale,
    now = Date.now(),
  } = options;
  const createdCutoff =
    filters.createdDateRange !== null
      ? createdDateCutoff(filters.createdDateRange, now)
      : null;

  const candidates = pages.filter((page) => {
    const archived = page.archivedAt !== undefined;
    if (tab === "archived" ? !archived : archived) {
      return false;
    }

    if (filters.favoritesOnly && !page.isFavorite) {
      return false;
    }

    if (createdCutoff !== null && page.createdAt < createdCutoff) {
      return false;
    }

    return true;
  });

  let scoreByPageId: Map<string, number> | null = null;
  if (searchQuery.trim().length > 0 && candidates.length > 0) {
    const index =
      searchIndex ??
      createPagesSearchIndex(candidates, {
        contentTextByPageId,
        untitledLabel,
      });
    const allowedIds = new Set(candidates.map((page) => page.id));
    scoreByPageId = searchPagesIndex(index, searchQuery, allowedIds);
  }

  const matched =
    scoreByPageId === null
      ? candidates
      : candidates.filter((page) => scoreByPageId.has(page.id));

  const factor = sort.direction === "asc" ? 1 : -1;
  const collator =
    sort.key === "name"
      ? new Intl.Collator(locale, { sensitivity: "base", numeric: true })
      : null;
  const relevanceScores = preferRelevance ? scoreByPageId : null;

  return matched.sort((a, b) => {
    if (relevanceScores !== null) {
      const scoreDiff =
        (relevanceScores.get(b.id) ?? 0) - (relevanceScores.get(a.id) ?? 0);
      if (Math.abs(scoreDiff) > 1e-9) {
        return scoreDiff;
      }
    }

    let primary: number;
    if (sort.key === "name" && collator) {
      const aName = a.title.trim() || untitledLabel;
      const bName = b.title.trim() || untitledLabel;
      primary = collator.compare(aName, bName);
    } else if (sort.key === "createdAt") {
      primary = a.createdAt - b.createdAt;
    } else {
      primary = a.updatedAt - b.updatedAt;
    }

    if (primary !== 0) {
      return primary * factor;
    }
    if (b.updatedAt !== a.updatedAt) {
      return b.updatedAt - a.updatedAt;
    }
    if (b.createdAt !== a.createdAt) {
      return b.createdAt - a.createdAt;
    }
    return a.id.localeCompare(b.id);
  });
}

export interface PagesDirectoryFolder {
  project: Project;
  pages: Page[];
  pageCount: number;
  isOpen: boolean;
}

export interface BuildPagesDirectoryTreeOptions extends Partial<
  Omit<FilterAndSortPagesOptions, "tab">
> {
  openOverrides?: ReadonlyMap<string, boolean>;
}

export interface PagesDirectoryTree {
  folders: PagesDirectoryFolder[];
  isFiltering: boolean;
}

/**
 * Builds the project-grouped Pages directory tree sorted by `project.position`,
 * delegating active-only filtering, title+body search, and per-folder sorting
 * to `filterAndSortPages`.
 */
export function buildPagesDirectoryTree(
  projects: readonly Project[],
  pages: readonly Page[],
  options: BuildPagesDirectoryTreeOptions = {},
): PagesDirectoryTree {
  const {
    openOverrides,
    searchQuery = "",
    contentTextByPageId,
    searchIndex,
    preferRelevance = true,
    sort = DEFAULT_PAGE_SORT,
    filters = DEFAULT_PAGE_LIST_FILTERS,
    untitledLabel,
    ...filterOptions
  } = options;
  const hasSearchQuery = searchQuery.trim().length > 0;
  const isFiltering = hasSearchQuery || hasActivePageFilters(filters);
  const resolvedSearchIndex = hasSearchQuery
    ? (searchIndex ??
      createPagesSearchIndex(
        pages.filter((page) => page.archivedAt === undefined),
        {
          contentTextByPageId,
          untitledLabel,
        },
      ))
    : undefined;

  const sortedProjects = [...projects].sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id),
  );

  const pagesByProject = new Map<string, Page[]>();
  for (const page of pages) {
    let group = pagesByProject.get(page.projectId);
    if (!group) {
      group = [];
      pagesByProject.set(page.projectId, group);
    }
    group.push(page);
  }

  const folders: PagesDirectoryFolder[] = [];

  for (const project of sortedProjects) {
    const projectPages = pagesByProject.get(project.id) ?? [];
    const matchingPages = filterAndSortPages(projectPages, {
      tab: "all",
      ...filterOptions,
      searchQuery,
      contentTextByPageId,
      searchIndex: resolvedSearchIndex,
      preferRelevance,
      sort,
      filters,
      untitledLabel,
    });

    if (isFiltering && matchingPages.length === 0) {
      continue;
    }

    const isOpen = isFiltering
      ? true
      : (openOverrides?.get(project.id) ?? matchingPages.length > 0);

    folders.push({
      project,
      pages: matchingPages,
      pageCount: matchingPages.length,
      isOpen,
    });
  }

  return {
    folders,
    isFiltering,
  };
}

export interface CreatePageSwitcherSearchIndexOptions {
  currentPageId?: string;
  displayTitle?: string;
  /** Display fallback used when indexing untitled pages. */
  untitledLabel?: string;
}

/**
 * Builds a title-only MiniSearch index for the breadcrumb page switcher,
 * overriding `currentPageId`'s title with live unsaved `displayTitle` when provided.
 */
export function createPageSwitcherSearchIndex(
  pages: readonly Pick<Page, "id" | "title">[],
  options: CreatePageSwitcherSearchIndexOptions = {},
): PagesSearchIndex {
  const { currentPageId, displayTitle, untitledLabel } = options;
  const titleOverrides =
    currentPageId !== undefined && displayTitle !== undefined
      ? new Map([[currentPageId, displayTitle]])
      : undefined;

  return createPagesSearchIndex(pages, {
    includeBody: false,
    untitledLabel,
    titleOverrides,
  });
}

export interface FilterSwitcherPagesOptions {
  query: string;
  currentPageId?: string;
  displayTitle?: string;
  /** Display fallback used when indexing untitled pages. */
  untitledLabel?: string;
  searchIndex?: PagesSearchIndex;
}

/**
 * Filters and ranks pages for the breadcrumb page switcher using title-only search.
 * Blank queries return a shallow copy in original input order unchanged.
 */
export function filterSwitcherPages(
  pages: readonly Page[],
  options: FilterSwitcherPagesOptions,
): Page[] {
  const { query, currentPageId, displayTitle, untitledLabel, searchIndex } =
    options;

  if (query.trim().length === 0) {
    return [...pages];
  }

  const resolvedIndex =
    searchIndex ??
    createPageSwitcherSearchIndex(pages, {
      currentPageId,
      displayTitle,
      untitledLabel,
    });

  const allowedIds = new Set(pages.map((page) => page.id));
  const scoreByPageId = searchPagesIndex(resolvedIndex, query, allowedIds);
  if (scoreByPageId === null) {
    return [...pages];
  }

  const matches: { page: Page; score: number; originalIndex: number }[] = [];
  for (
    let originalIndex = 0;
    originalIndex < pages.length;
    originalIndex += 1
  ) {
    const page = pages[originalIndex]!;
    const score = scoreByPageId.get(page.id);
    if (score !== undefined) {
      matches.push({ page, score, originalIndex });
    }
  }

  matches.sort((a, b) => {
    const scoreDiff = b.score - a.score;
    if (Math.abs(scoreDiff) > 1e-9) {
      return scoreDiff;
    }
    return a.originalIndex - b.originalIndex;
  });

  return matches.map((entry) => entry.page);
}
