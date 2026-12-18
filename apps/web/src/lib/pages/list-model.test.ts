import { describe, expect, it } from "vitest";
import { makePage, makeProject, TEST_NOW } from "../db/test-db";
import {
  buildPagesDirectoryTree,
  countActivePageFilters,
  createPagesSearchIndex,
  createPageSwitcherSearchIndex,
  DEFAULT_PAGE_LIST_FILTERS,
  DEFAULT_PAGE_SORT,
  filterAndSortPages,
  filterSwitcherPages,
  hasActivePageFilters,
  parsePagesTab,
} from "./list-model";

describe("parsePagesTab", () => {
  it("normalizes unknown values to all and preserves archived", () => {
    expect(parsePagesTab(undefined)).toBe("all");
    expect(parsePagesTab("all")).toBe("all");
    expect(parsePagesTab("archived")).toBe("archived");
    expect(parsePagesTab("public")).toBe("all");
    expect(parsePagesTab(123)).toBe("all");
  });
});

describe("filterAndSortPages — tab partitioning", () => {
  it("partitions active pages into the all tab and archived pages into the archived tab", () => {
    const pages = [
      makePage({ id: "active-1", title: "Spec", updatedAt: TEST_NOW }),
      makePage({
        id: "archived-1",
        title: "Legacy",
        archivedAt: TEST_NOW + 1_000,
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "active-2",
        title: "Roadmap",
        updatedAt: TEST_NOW + 2_000,
      }),
    ];

    const allTab = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "",
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 5_000,
    });
    const archivedTab = filterAndSortPages(pages, {
      tab: "archived",
      searchQuery: "",
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 5_000,
    });

    expect(allTab.map((p) => p.id)).toEqual(["active-2", "active-1"]);
    expect(archivedTab.map((p) => p.id)).toEqual(["archived-1"]);
  });
});

describe("filterAndSortPages — title and body search", () => {
  it("matches case-insensitively across page title, untitled fallback, and body contentText", () => {
    const pages = [
      makePage({
        id: "p-title",
        title: "Release Checklist",
        updatedAt: TEST_NOW + 3_000,
      }),
      makePage({
        id: "p-body",
        title: "Meeting Notes",
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-untitled",
        title: "",
        updatedAt: TEST_NOW + 1_000,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p-title", "Ship it"],
      ["p-body", "Discuss Dexie migration checklist before beta"],
      ["p-untitled", "Scratchpad"],
    ]);

    const checklistMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "  CHECKLIST ",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      untitledLabel: "Untitled",
      now: TEST_NOW + 5_000,
    });
    expect(checklistMatches.map((p) => p.id)).toEqual(["p-title", "p-body"]);

    const untitledMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "untitled",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      untitledLabel: "Untitled",
      now: TEST_NOW + 5_000,
    });
    expect(untitledMatches.map((p) => p.id)).toEqual(["p-untitled"]);

    // Blank/whitespace query ignores contentTextByPageId and returns every page in the tab.
    const blankQuery = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "   ",
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 5_000,
    });
    expect(blankQuery.map((p) => p.id)).toEqual([
      "p-title",
      "p-body",
      "p-untitled",
    ]);
  });

  it("ranks title matches above newer body-only matches and supports prefix, fuzzy (>=4 chars), diacritic folding, and multi-word AND", () => {
    const pages = [
      makePage({
        id: "p-body-newer",
        title: "Weekly Log",
        updatedAt: TEST_NOW + 10_000,
      }),
      makePage({
        id: "p-title-older",
        title: "Release Checklist",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-diacritic",
        title: "Résumé Draft",
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-short-cat",
        title: "Cat Grooming",
        updatedAt: TEST_NOW + 3_000,
      }),
      makePage({
        id: "p-short-car",
        title: "Car Maintenance",
        updatedAt: TEST_NOW + 4_000,
      }),
      makePage({
        id: "p-partial",
        title: "Release Notes",
        updatedAt: TEST_NOW + 5_000,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p-body-newer", "Review release checklist before shipping"],
      ["p-title-older", "Dexie migration steps"],
      ["p-diacritic", "Café notes"],
      ["p-short-cat", "Feeding schedule"],
      ["p-short-car", "Oil change"],
      ["p-partial", "General updates"],
    ]);

    // Title match outranks newer body-only match
    const titleBeatsBody = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "checklist",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 20_000,
    });
    expect(titleBeatsBody.map((p) => p.id)).toEqual([
      "p-title-older",
      "p-body-newer",
    ]);

    // Prefix search
    const prefixMatch = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "relea",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 20_000,
    });
    expect(prefixMatch.map((p) => p.id)).toEqual([
      "p-partial",
      "p-title-older",
      "p-body-newer",
    ]);

    // Fuzzy typo search on >= 4 char term
    const fuzzyMatch = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "checlist",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 20_000,
    });
    expect(fuzzyMatch.map((p) => p.id)).toEqual([
      "p-title-older",
      "p-body-newer",
    ]);

    // Short (< 4 char) terms do NOT fuzzy match
    const shortExact = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "cat",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 20_000,
    });
    expect(shortExact.map((p) => p.id)).toEqual(["p-short-cat"]);

    // Diacritic folding (title and body)
    const diacriticTitle = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "resume",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 20_000,
    });
    expect(diacriticTitle.map((p) => p.id)).toEqual(["p-diacritic"]);

    const diacriticBody = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "cafe",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 20_000,
    });
    expect(diacriticBody.map((p) => p.id)).toEqual(["p-diacritic"]);

    // Multi-word AND across title + body
    const multiWordAnd = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "release dexie",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 20_000,
    });
    expect(multiWordAnd.map((p) => p.id)).toEqual(["p-title-older"]);
  });

  it("falls back to substring matching for infixes, symbol-only terms, and CJK, ranking title > title+body > body and MiniSearch hits above fallback hits", () => {
    const pages = [
      makePage({
        id: "p-tier-body",
        title: "Scratchpad",
        updatedAt: TEST_NOW + 9_000,
      }),
      makePage({
        id: "p-tier-mixed",
        title: "Beta Notes",
        updatedAt: TEST_NOW + 8_000,
      }),
      makePage({
        id: "p-tier-title-b",
        title: "Zebra :: Beta",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-tier-title-a",
        title: "Alpha :: Beta",
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-cjk-token",
        title: "週次 会議 メモ",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-cjk-compound",
        title: "週次会議メモ",
        updatedAt: TEST_NOW + 5_000,
      }),
      makePage({
        id: "p-cjk-body",
        title: "議事録",
        updatedAt: TEST_NOW + 7_000,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p-tier-body", ":: alpha :: beta :: check_list"],
      ["p-tier-mixed", ":: details"],
      ["p-tier-title-a", "check_list"],
      ["p-tier-title-b", "notes"],
      ["p-cjk-token", "資料"],
      ["p-cjk-compound", "資料"],
      ["p-cjk-body", "昨日の会議について"],
    ]);

    // Infix substring (MiniSearch finds 0 results -> fallback)
    const infixMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "ck_li",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 20_000,
    });
    expect(infixMatches.map((p) => p.id)).toEqual([
      "p-tier-body",
      "p-tier-title-a",
    ]);

    // Symbol-only term skips MiniSearch and ranks tier 3 (all in title) > tier 2 (mixed) > tier 1 (body-only),
    // breaking equal-tier ties using the configured PageListSort.
    const symbolMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: ":: beta",
      contentTextByPageId,
      sort: { key: "name", direction: "asc" },
      filters: DEFAULT_PAGE_LIST_FILTERS,
      locale: "en-US",
      now: TEST_NOW + 20_000,
    });
    expect(symbolMatches.map((p) => p.id)).toEqual([
      "p-tier-title-a",
      "p-tier-title-b",
      "p-tier-mixed",
      "p-tier-body",
    ]);

    // CJK runs MiniSearch AND fallback: MiniSearch exact token hit outranks
    // fallback title hit, which outranks fallback body hit.
    const cjkMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "会議",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 20_000,
    });
    expect(cjkMatches.map((p) => p.id)).toEqual([
      "p-cjk-token",
      "p-cjk-compound",
      "p-cjk-body",
    ]);
  });

  it("supports reusable searchIndex, includeBody: false, and titleOverrides while preserving tab and filter constraints", () => {
    const pages = [
      makePage({
        id: "p-active",
        title: "Old Title",
        isFavorite: true,
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-archived",
        title: "Roadmap",
        archivedAt: TEST_NOW + 2_000,
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-body-only",
        title: "Misc",
        isFavorite: false,
        updatedAt: TEST_NOW + 3_000,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p-active", "General notes"],
      ["p-archived", "Archived roadmap"],
      ["p-body-only", "Roadmap milestones"],
    ]);

    const fullIndex = createPagesSearchIndex(pages, {
      contentTextByPageId,
      untitledLabel: "Untitled",
      titleOverrides: new Map([["p-active", "Roadmap Override"]]),
    });

    const activeMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "roadmap",
      searchIndex: fullIndex,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(activeMatches.map((p) => p.id)).toEqual(["p-active", "p-body-only"]);

    const favMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "roadmap",
      searchIndex: fullIndex,
      sort: DEFAULT_PAGE_SORT,
      filters: { favoritesOnly: true, createdDateRange: null },
      now: TEST_NOW + 10_000,
    });
    expect(favMatches.map((p) => p.id)).toEqual(["p-active"]);

    const titleOnlyIndex = createPagesSearchIndex(pages, {
      contentTextByPageId,
      untitledLabel: "Untitled",
      includeBody: false,
      titleOverrides: new Map([["p-active", ""]]),
    });

    const titleOnlyMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "roadmap",
      searchIndex: titleOnlyIndex,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(titleOnlyMatches.map((p) => p.id)).toEqual([]);

    const untitledOverrideMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "untitled",
      searchIndex: titleOnlyIndex,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(untitledOverrideMatches.map((p) => p.id)).toEqual(["p-active"]);
  });

  it("scopes prebuilt searchIndex to tab/filter candidates so excluded MiniSearch hits never suppress substring fallback", () => {
    const pages = [
      makePage({
        id: "p-archived-board",
        title: "Board Meeting",
        isFavorite: true,
        archivedAt: TEST_NOW + 1_000,
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-nonfav-board",
        title: "Board Notes",
        isFavorite: false,
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-storyboard",
        title: "Storyboard",
        isFavorite: true,
        updatedAt: TEST_NOW + 3_000,
      }),
    ];

    const prebuiltIndex = createPagesSearchIndex(pages, {
      untitledLabel: "Untitled",
    });

    // Neither "Board Meeting" (archived) nor "Board Notes" (non-favorite) is in
    // the active+favorite candidate set, so searching "board" must fall back to
    // infix matching and find "Storyboard".
    const activeFavMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "board",
      searchIndex: prebuiltIndex,
      sort: DEFAULT_PAGE_SORT,
      filters: { favoritesOnly: true, createdDateRange: null },
      now: TEST_NOW + 10_000,
    });
    expect(activeFavMatches.map((p) => p.id)).toEqual(["p-storyboard"]);
  });

  it("handles mixed symbol+typo queries and symbol-heavy tokens like #42 and v2.1", () => {
    const pages = [
      makePage({
        id: "p-checklist-sym",
        title: "Checklist ///",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-checklist-plain",
        title: "Checklist",
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-hash-42",
        title: "Issue #42",
        updatedAt: TEST_NOW + 3_000,
      }),
      makePage({
        id: "p-plain-42",
        title: "Answer 42",
        updatedAt: TEST_NOW + 4_000,
      }),
      makePage({
        id: "p-v21",
        title: "Release v2.1",
        updatedAt: TEST_NOW + 5_000,
      }),
      makePage({
        id: "p-v2",
        title: "Release v2",
        updatedAt: TEST_NOW + 6_000,
      }),
    ];

    const mixedTypo = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "checklst ///",
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(mixedTypo.map((p) => p.id)).toEqual(["p-checklist-sym"]);

    const hashMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "#42",
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(hashMatches.map((p) => p.id)).toContain("p-hash-42");

    const versionMatches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "v2.1",
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(versionMatches.map((p) => p.id)).toEqual(["p-v21"]);
  });

  it("ranks CJK fallback title hits above MiniSearch body-only hits while preserving MiniSearch score ordering within bands", () => {
    const pages = [
      makePage({
        id: "p-body-weak",
        title: "メモ 2",
        updatedAt: TEST_NOW + 6_000,
      }),
      makePage({
        id: "p-body-strong",
        title: "メモ",
        updatedAt: TEST_NOW + 4_000,
      }),
      makePage({
        id: "p-cjk-title",
        title: "定例会議メモ",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-ms-title",
        title: "定例 会議",
        updatedAt: TEST_NOW + 500,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p-body-weak", "定例 会議 の長い説明テキストと詳細な議事録と参考資料"],
      ["p-body-strong", "定例 会議"],
      ["p-cjk-title", "資料"],
      ["p-ms-title", "資料"],
    ]);

    const matches = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "定例 会議",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(matches.map((p) => p.id)).toEqual([
      "p-ms-title",
      "p-cjk-title",
      "p-body-strong",
      "p-body-weak",
    ]);
  });
});

describe("filterAndSortPages — sorting", () => {
  const samplePages = [
    makePage({
      id: "p-sprint-10",
      title: "Sprint 10",
      createdAt: TEST_NOW + 1_000,
      updatedAt: TEST_NOW + 3_000,
    }),
    makePage({
      id: "p-sprint-2",
      title: "sprint 2",
      createdAt: TEST_NOW + 3_000,
      updatedAt: TEST_NOW + 1_000,
    }),
    makePage({
      id: "p-untitled",
      title: "",
      createdAt: TEST_NOW + 2_000,
      updatedAt: TEST_NOW + 4_000,
    }),
    makePage({
      id: "p-alpha",
      title: "Alpha",
      createdAt: TEST_NOW + 4_000,
      updatedAt: TEST_NOW + 2_000,
    }),
  ];

  it("sorts by name asc and desc using natural case-insensitive collation with untitled fallback", () => {
    const asc = filterAndSortPages(samplePages, {
      tab: "all",
      searchQuery: "",
      sort: { key: "name", direction: "asc" },
      filters: DEFAULT_PAGE_LIST_FILTERS,
      untitledLabel: "Untitled",
      locale: "en-US",
      now: TEST_NOW + 10_000,
    });
    expect(asc.map((p) => p.id)).toEqual([
      "p-alpha",
      "p-sprint-2",
      "p-sprint-10",
      "p-untitled",
    ]);

    const desc = filterAndSortPages(samplePages, {
      tab: "all",
      searchQuery: "",
      sort: { key: "name", direction: "desc" },
      filters: DEFAULT_PAGE_LIST_FILTERS,
      untitledLabel: "Untitled",
      locale: "en-US",
      now: TEST_NOW + 10_000,
    });
    expect(desc.map((p) => p.id)).toEqual([
      "p-untitled",
      "p-sprint-10",
      "p-sprint-2",
      "p-alpha",
    ]);
  });

  it("sorts by createdAt and updatedAt in both ascending and descending directions", () => {
    const createdAsc = filterAndSortPages(samplePages, {
      tab: "all",
      searchQuery: "",
      sort: { key: "createdAt", direction: "asc" },
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(createdAsc.map((p) => p.id)).toEqual([
      "p-sprint-10",
      "p-untitled",
      "p-sprint-2",
      "p-alpha",
    ]);

    const createdDesc = filterAndSortPages(samplePages, {
      tab: "all",
      searchQuery: "",
      sort: { key: "createdAt", direction: "desc" },
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(createdDesc.map((p) => p.id)).toEqual([
      "p-alpha",
      "p-sprint-2",
      "p-untitled",
      "p-sprint-10",
    ]);

    const updatedAsc = filterAndSortPages(samplePages, {
      tab: "all",
      searchQuery: "",
      sort: { key: "updatedAt", direction: "asc" },
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(updatedAsc.map((p) => p.id)).toEqual([
      "p-sprint-2",
      "p-alpha",
      "p-sprint-10",
      "p-untitled",
    ]);

    const updatedDesc = filterAndSortPages(samplePages, {
      tab: "all",
      searchQuery: "",
      sort: { key: "updatedAt", direction: "desc" },
      filters: DEFAULT_PAGE_LIST_FILTERS,
      now: TEST_NOW + 10_000,
    });
    expect(updatedDesc.map((p) => p.id)).toEqual([
      "p-untitled",
      "p-sprint-10",
      "p-alpha",
      "p-sprint-2",
    ]);
  });
});

describe("filterAndSortPages — filters and active-filter helpers", () => {
  const MS_PER_DAY = 24 * 60 * 60 * 1_000;
  // Pick a local-noon reference timestamp so start-of-day is well separated from midnight.
  const REF_NOW = new Date(2026, 5, 15, 12, 0, 0, 0).getTime();

  const pages = [
    makePage({
      id: "p-today-fav",
      title: "Today Fav",
      isFavorite: true,
      createdAt: new Date(2026, 5, 15, 1, 0, 0, 0).getTime(),
      updatedAt: REF_NOW - 1_000,
    }),
    makePage({
      id: "p-3d",
      title: "Three Days",
      isFavorite: false,
      createdAt: REF_NOW - 3 * MS_PER_DAY,
      updatedAt: REF_NOW - 2_000,
    }),
    makePage({
      id: "p-10d-fav",
      title: "Ten Days Fav",
      isFavorite: true,
      createdAt: REF_NOW - 10 * MS_PER_DAY,
      updatedAt: REF_NOW - 3_000,
    }),
    makePage({
      id: "p-25d",
      title: "Twenty Five Days",
      isFavorite: false,
      createdAt: REF_NOW - 25 * MS_PER_DAY,
      updatedAt: REF_NOW - 4_000,
    }),
    makePage({
      id: "p-45d-fav",
      title: "Old Fav",
      isFavorite: true,
      createdAt: REF_NOW - 45 * MS_PER_DAY,
      updatedAt: REF_NOW - 5_000,
    }),
  ];

  it("reports active filter count accurately", () => {
    expect(hasActivePageFilters(DEFAULT_PAGE_LIST_FILTERS)).toBe(false);
    expect(countActivePageFilters(DEFAULT_PAGE_LIST_FILTERS)).toBe(0);

    expect(
      countActivePageFilters({ favoritesOnly: true, createdDateRange: null }),
    ).toBe(1);
    expect(
      hasActivePageFilters({ favoritesOnly: false, createdDateRange: "today" }),
    ).toBe(true);
    expect(
      countActivePageFilters({
        favoritesOnly: true,
        createdDateRange: "last_7_days",
      }),
    ).toBe(2);
  });

  it("filters by favoritesOnly and each Created date range independently and together", () => {
    const favoritesOnly = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "",
      sort: DEFAULT_PAGE_SORT,
      filters: { favoritesOnly: true, createdDateRange: null },
      now: REF_NOW,
    });
    expect(favoritesOnly.map((p) => p.id)).toEqual([
      "p-today-fav",
      "p-10d-fav",
      "p-45d-fav",
    ]);

    const today = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "",
      sort: DEFAULT_PAGE_SORT,
      filters: { favoritesOnly: false, createdDateRange: "today" },
      now: REF_NOW,
    });
    expect(today.map((p) => p.id)).toEqual(["p-today-fav"]);

    const last7 = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "",
      sort: DEFAULT_PAGE_SORT,
      filters: { favoritesOnly: false, createdDateRange: "last_7_days" },
      now: REF_NOW,
    });
    expect(last7.map((p) => p.id)).toEqual(["p-today-fav", "p-3d"]);

    const last14 = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "",
      sort: DEFAULT_PAGE_SORT,
      filters: { favoritesOnly: false, createdDateRange: "last_14_days" },
      now: REF_NOW,
    });
    expect(last14.map((p) => p.id)).toEqual([
      "p-today-fav",
      "p-3d",
      "p-10d-fav",
    ]);

    const last30 = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "",
      sort: DEFAULT_PAGE_SORT,
      filters: { favoritesOnly: false, createdDateRange: "last_30_days" },
      now: REF_NOW,
    });
    expect(last30.map((p) => p.id)).toEqual([
      "p-today-fav",
      "p-3d",
      "p-10d-fav",
      "p-25d",
    ]);

    // Combined: favorites + last_14_days + search; relevance ranks "Today Fav" first by default,
    // while preferRelevance: false lets explicit name ascending sort put "Ten Days Fav" first.
    const combinedByRelevance = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "fav",
      sort: { key: "name", direction: "asc" },
      filters: { favoritesOnly: true, createdDateRange: "last_14_days" },
      locale: "en-US",
      now: REF_NOW,
    });
    expect(combinedByRelevance.map((p) => p.id)).toEqual([
      "p-today-fav",
      "p-10d-fav",
    ]);

    const combinedByExplicitSort = filterAndSortPages(pages, {
      tab: "all",
      searchQuery: "fav",
      preferRelevance: false,
      sort: { key: "name", direction: "asc" },
      filters: { favoritesOnly: true, createdDateRange: "last_14_days" },
      locale: "en-US",
      now: REF_NOW,
    });
    expect(combinedByExplicitSort.map((p) => p.id)).toEqual([
      "p-10d-fav",
      "p-today-fav",
    ]);
  });
});

describe("buildPagesDirectoryTree", () => {
  it("orders folders by project position, excludes archived/orphan pages, and defaults non-empty open and empty collapsed", () => {
    const projects = [
      makeProject({ id: "proj-b", name: "Beta", position: 1 }),
      makeProject({ id: "proj-a", name: "Alpha", position: 0 }),
      makeProject({ id: "proj-c-2", name: "Gamma 2", position: 2 }),
      makeProject({ id: "proj-c-1", name: "Gamma 1", position: 2 }),
    ];
    const pages = [
      makePage({
        id: "p1",
        projectId: "proj-a",
        title: "Older",
        updatedAt: TEST_NOW,
      }),
      makePage({
        id: "p2",
        projectId: "proj-a",
        title: "Newer",
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-archived",
        projectId: "proj-b",
        title: "Archived",
        archivedAt: TEST_NOW,
      }),
      makePage({
        id: "p-orphan",
        projectId: "missing",
        title: "Orphan",
      }),
      makePage({
        id: "p3",
        projectId: "proj-c-1",
        title: "Gamma doc",
        updatedAt: TEST_NOW,
      }),
    ];

    const tree = buildPagesDirectoryTree(projects, pages);

    expect(tree.isFiltering).toBe(false);
    expect(tree.folders.map((folder) => folder.project.id)).toEqual([
      "proj-a",
      "proj-b",
      "proj-c-1",
      "proj-c-2",
    ]);
    expect(tree.folders.map((folder) => folder.pageCount)).toEqual([
      2, 0, 1, 0,
    ]);
    expect(tree.folders.map((folder) => folder.isOpen)).toEqual([
      true,
      false,
      true,
      false,
    ]);
    expect(
      tree.folders.map((folder) => folder.pages.map((page) => page.id)),
    ).toEqual([["p2", "p1"], [], ["p3"], []]);
    // Input order is preserved (not mutated).
    expect(projects.map((p) => p.id)).toEqual([
      "proj-b",
      "proj-a",
      "proj-c-2",
      "proj-c-1",
    ]);
  });

  it("applies manual openOverrides in memory without mutating the map and restores them after filtering clears", () => {
    const projects = [
      makeProject({ id: "proj-non-empty", name: "Engineering", position: 0 }),
      makeProject({ id: "proj-empty", name: "Scratch", position: 1 }),
    ];
    const pages = [
      makePage({
        id: "p1",
        projectId: "proj-non-empty",
        title: "Architecture",
        isFavorite: false,
      }),
    ];
    const openOverrides = new Map<string, boolean>([
      ["proj-non-empty", false],
      ["proj-empty", true],
    ]);

    const baseTree = buildPagesDirectoryTree(projects, pages, {
      openOverrides,
    });
    expect(baseTree.folders.map((f) => [f.project.id, f.isOpen])).toEqual([
      ["proj-non-empty", false],
      ["proj-empty", true],
    ]);

    // While filtering: 0-match folders are omitted and matching folders auto-open
    // without mutating the caller's openOverrides map.
    const filteredTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "Architecture",
      openOverrides,
    });
    expect(filteredTree.isFiltering).toBe(true);
    expect(
      filteredTree.folders.map((f) => [f.project.id, f.isOpen, f.pageCount]),
    ).toEqual([["proj-non-empty", true, 1]]);
    expect(filteredTree.folders[0]?.pages.map((p) => p.id)).toEqual(["p1"]);
    expect(openOverrides.get("proj-non-empty")).toBe(false);
    expect(openOverrides.get("proj-empty")).toBe(true);

    // Project names do not match page search queries.
    const projectNameSearch = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "Engineering",
      openOverrides,
    });
    expect(projectNameSearch.isFiltering).toBe(true);
    expect(projectNameSearch.folders).toEqual([]);

    // Clearing search restores all folders and prior manual overrides.
    const clearedTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "",
      openOverrides,
    });
    expect(clearedTree.isFiltering).toBe(false);
    expect(clearedTree.folders.map((f) => [f.project.id, f.isOpen])).toEqual([
      ["proj-non-empty", false],
      ["proj-empty", true],
    ]);
  });

  it("searches case-insensitively across titles, untitled fallback, and body contentText across projects while ignoring project names", () => {
    const projects = [
      makeProject({ id: "proj-alpha", name: "Apollo Mission", position: 0 }),
      makeProject({ id: "proj-beta", name: "Beta Docs", position: 1 }),
      makeProject({ id: "proj-gamma", name: "Gamma Ops", position: 2 }),
      makeProject({ id: "proj-empty", name: "Delta Empty", position: 3 }),
    ];
    const pages = [
      makePage({
        id: "p-title",
        projectId: "proj-alpha",
        title: "Offline Sync Strategy",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-archived",
        projectId: "proj-alpha",
        title: "Offline Archive",
        archivedAt: TEST_NOW,
      }),
      makePage({
        id: "p-untitled",
        projectId: "proj-beta",
        title: "   ",
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-body",
        projectId: "proj-gamma",
        title: "Runbook",
        updatedAt: TEST_NOW + 3_000,
      }),
      makePage({
        id: "p-other",
        projectId: "proj-gamma",
        title: "Changelog",
        updatedAt: TEST_NOW + 4_000,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p-title", "IndexedDB storage notes"],
      ["p-archived", "Archived offline notes"],
      ["p-untitled", "Scratchpad"],
      ["p-body", "Verify OFFLINE cache recovery steps"],
      ["p-other", "Release notes"],
    ]);

    // Cross-project search matching title in proj-alpha and body in proj-gamma.
    const offlineTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "  offline ",
      contentTextByPageId,
      untitledLabel: "Untitled",
    });
    expect(offlineTree.isFiltering).toBe(true);
    expect(offlineTree.folders.map((f) => f.project.id)).toEqual([
      "proj-alpha",
      "proj-gamma",
    ]);
    expect(offlineTree.folders.map((f) => f.pageCount)).toEqual([1, 1]);
    expect(offlineTree.folders.map((f) => f.pages.map((p) => p.id))).toEqual([
      ["p-title"],
      ["p-body"],
    ]);
    expect(offlineTree.folders.every((f) => f.isOpen)).toBe(true);

    // Search matching localized untitled fallback matches whitespace/empty title pages.
    const untitledTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "SANS TITRE",
      contentTextByPageId,
      untitledLabel: "Sans titre",
    });
    expect(untitledTree.isFiltering).toBe(true);
    expect(untitledTree.folders.map((f) => f.project.id)).toEqual([
      "proj-beta",
    ]);
    expect(untitledTree.folders.map((f) => f.pageCount)).toEqual([1]);
    expect(untitledTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p-untitled",
    ]);

    // Explicit negative check: query matching ONLY a project's name returns empty folders.
    const projectNameOnly = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "Apollo Mission",
      contentTextByPageId,
      untitledLabel: "Untitled",
    });
    expect(projectNameOnly.isFiltering).toBe(true);
    expect(projectNameOnly.folders).toEqual([]);

    // Search without contentTextByPageId (e.g. while body scan is pending) still matches titles safely.
    const titleOnlyPendingBody = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "Runbook",
      untitledLabel: "Untitled",
    });
    expect(titleOnlyPendingBody.isFiltering).toBe(true);
    expect(titleOnlyPendingBody.folders.map((f) => f.project.id)).toEqual([
      "proj-gamma",
    ]);
    expect(titleOnlyPendingBody.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p-body",
    ]);
  });

  it("sorts pages inside every folder for all sort keys and directions while preserving folder project.position order", () => {
    const projects = [
      makeProject({ id: "proj-second", name: "Zeta", position: 1 }),
      makeProject({ id: "proj-first", name: "Alpha", position: 0 }),
    ];
    const pages = [
      makePage({
        id: "a-sprint-10",
        projectId: "proj-first",
        title: "Sprint 10",
        createdAt: TEST_NOW + 1_000,
        updatedAt: TEST_NOW + 3_000,
      }),
      makePage({
        id: "a-sprint-2",
        projectId: "proj-first",
        title: "sprint 2",
        createdAt: TEST_NOW + 3_000,
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "a-untitled",
        projectId: "proj-first",
        title: "",
        createdAt: TEST_NOW + 2_000,
        updatedAt: TEST_NOW + 4_000,
      }),
      makePage({
        id: "b-new",
        projectId: "proj-second",
        title: "Bravo",
        createdAt: TEST_NOW + 5_000,
        updatedAt: TEST_NOW + 5_000,
      }),
      makePage({
        id: "b-old",
        projectId: "proj-second",
        title: "Alpha",
        createdAt: TEST_NOW + 1_000,
        updatedAt: TEST_NOW + 1_000,
      }),
    ];

    // Default sort is updatedAt descending.
    const defaultTree = buildPagesDirectoryTree(projects, pages);
    expect(defaultTree.folders.map((f) => f.project.id)).toEqual([
      "proj-first",
      "proj-second",
    ]);
    expect(defaultTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "a-untitled",
      "a-sprint-10",
      "a-sprint-2",
    ]);
    expect(defaultTree.folders[1]?.pages.map((p) => p.id)).toEqual([
      "b-new",
      "b-old",
    ]);

    const nameAsc = buildPagesDirectoryTree(projects, pages, {
      sort: { key: "name", direction: "asc" },
      untitledLabel: "Untitled",
      locale: "en-US",
    });
    expect(nameAsc.folders.map((f) => f.project.id)).toEqual([
      "proj-first",
      "proj-second",
    ]);
    expect(nameAsc.folders[0]?.pages.map((p) => p.id)).toEqual([
      "a-sprint-2",
      "a-sprint-10",
      "a-untitled",
    ]);
    expect(nameAsc.folders[1]?.pages.map((p) => p.id)).toEqual([
      "b-old",
      "b-new",
    ]);

    const nameDesc = buildPagesDirectoryTree(projects, pages, {
      sort: { key: "name", direction: "desc" },
      untitledLabel: "Untitled",
      locale: "en-US",
    });
    expect(nameDesc.folders[0]?.pages.map((p) => p.id)).toEqual([
      "a-untitled",
      "a-sprint-10",
      "a-sprint-2",
    ]);
    expect(nameDesc.folders[1]?.pages.map((p) => p.id)).toEqual([
      "b-new",
      "b-old",
    ]);

    const createdAsc = buildPagesDirectoryTree(projects, pages, {
      sort: { key: "createdAt", direction: "asc" },
    });
    expect(createdAsc.folders[0]?.pages.map((p) => p.id)).toEqual([
      "a-sprint-10",
      "a-untitled",
      "a-sprint-2",
    ]);

    const createdDesc = buildPagesDirectoryTree(projects, pages, {
      sort: { key: "createdAt", direction: "desc" },
    });
    expect(createdDesc.folders[0]?.pages.map((p) => p.id)).toEqual([
      "a-sprint-2",
      "a-untitled",
      "a-sprint-10",
    ]);

    const updatedAsc = buildPagesDirectoryTree(projects, pages, {
      sort: { key: "updatedAt", direction: "asc" },
    });
    expect(updatedAsc.folders[0]?.pages.map((p) => p.id)).toEqual([
      "a-sprint-2",
      "a-sprint-10",
      "a-untitled",
    ]);
  });

  it("filters by Favorites and Created date ranges independently and combined with search and sort, auto-expanding matching folders and restoring openOverrides on clear", () => {
    const MS_PER_DAY = 24 * 60 * 60 * 1_000;
    const REF_NOW = new Date(2026, 5, 15, 12, 0, 0, 0).getTime();

    const projects = [
      makeProject({ id: "proj-1", name: "Core", position: 0 }),
      makeProject({ id: "proj-2", name: "Design", position: 1 }),
      makeProject({ id: "proj-3", name: "Archive-less Empty", position: 2 }),
    ];
    const pages = [
      makePage({
        id: "p1-today-fav",
        projectId: "proj-1",
        title: "Zeta Spec",
        isFavorite: true,
        createdAt: new Date(2026, 5, 15, 8, 0, 0, 0).getTime(),
        updatedAt: REF_NOW - 1_000,
      }),
      makePage({
        id: "p1-10d-fav",
        projectId: "proj-1",
        title: "Alpha Spec",
        isFavorite: true,
        createdAt: REF_NOW - 10 * MS_PER_DAY,
        updatedAt: REF_NOW - 2_000,
      }),
      makePage({
        id: "p2-3d",
        projectId: "proj-2",
        title: "Component Tokens",
        isFavorite: false,
        createdAt: REF_NOW - 3 * MS_PER_DAY,
        updatedAt: REF_NOW - 3_000,
      }),
      makePage({
        id: "p2-20d-fav",
        projectId: "proj-2",
        title: "Motion Spec",
        isFavorite: true,
        createdAt: REF_NOW - 20 * MS_PER_DAY,
        updatedAt: REF_NOW - 4_000,
      }),
      makePage({
        id: "p2-45d",
        projectId: "proj-2",
        title: "Legacy Plan",
        isFavorite: false,
        createdAt: REF_NOW - 45 * MS_PER_DAY,
        updatedAt: REF_NOW - 5_000,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p1-today-fav", "Roadmap spec details"],
      ["p1-10d-fav", "Architecture roadmap"],
      ["p2-3d", "Design tokens guide"],
      ["p2-20d-fav", "Animation guidelines"],
      ["p2-45d", "Old plan"],
    ]);

    // User manually collapsed proj-1 and expanded empty proj-3 before filtering.
    const openOverrides = new Map<string, boolean>([
      ["proj-1", false],
      ["proj-3", true],
    ]);

    // Favorites only: hides proj-3 (0 matches), auto-expands proj-1 despite override=false.
    const favoritesTree = buildPagesDirectoryTree(projects, pages, {
      filters: { favoritesOnly: true, createdDateRange: null },
      openOverrides,
      now: REF_NOW,
    });
    expect(favoritesTree.isFiltering).toBe(true);
    expect(
      favoritesTree.folders.map((f) => [f.project.id, f.isOpen, f.pageCount]),
    ).toEqual([
      ["proj-1", true, 2],
      ["proj-2", true, 1],
    ]);
    expect(favoritesTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p1-today-fav",
      "p1-10d-fav",
    ]);
    expect(favoritesTree.folders[1]?.pages.map((p) => p.id)).toEqual([
      "p2-20d-fav",
    ]);

    // Created date: today
    const todayTree = buildPagesDirectoryTree(projects, pages, {
      filters: { favoritesOnly: false, createdDateRange: "today" },
      openOverrides,
      now: REF_NOW,
    });
    expect(todayTree.isFiltering).toBe(true);
    expect(todayTree.folders.map((f) => f.project.id)).toEqual(["proj-1"]);
    expect(todayTree.folders[0]?.isOpen).toBe(true);
    expect(todayTree.folders[0]?.pageCount).toBe(1);
    expect(todayTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p1-today-fav",
    ]);

    // Created date: last_7_days
    const last7Tree = buildPagesDirectoryTree(projects, pages, {
      filters: { favoritesOnly: false, createdDateRange: "last_7_days" },
      openOverrides,
      now: REF_NOW,
    });
    expect(
      last7Tree.folders.map((f) => [
        f.project.id,
        f.pageCount,
        f.pages.map((p) => p.id),
      ]),
    ).toEqual([
      ["proj-1", 1, ["p1-today-fav"]],
      ["proj-2", 1, ["p2-3d"]],
    ]);

    // Created date: last_14_days
    const last14Tree = buildPagesDirectoryTree(projects, pages, {
      filters: { favoritesOnly: false, createdDateRange: "last_14_days" },
      openOverrides,
      now: REF_NOW,
    });
    expect(
      last14Tree.folders.map((f) => [
        f.project.id,
        f.pageCount,
        f.pages.map((p) => p.id),
      ]),
    ).toEqual([
      ["proj-1", 2, ["p1-today-fav", "p1-10d-fav"]],
      ["proj-2", 1, ["p2-3d"]],
    ]);

    // Created date: last_30_days
    const last30Tree = buildPagesDirectoryTree(projects, pages, {
      filters: { favoritesOnly: false, createdDateRange: "last_30_days" },
      openOverrides,
      now: REF_NOW,
    });
    expect(
      last30Tree.folders.map((f) => [
        f.project.id,
        f.pageCount,
        f.pages.map((p) => p.id),
      ]),
    ).toEqual([
      ["proj-1", 2, ["p1-today-fav", "p1-10d-fav"]],
      ["proj-2", 2, ["p2-3d", "p2-20d-fav"]],
    ]);

    // Combined: favorites + last_14_days + body search; relevance ranks p1-10d-fav first
    // even when sort is name descending, while preferRelevance: false applies explicit sort.
    const combinedTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "roadmap",
      contentTextByPageId,
      sort: { key: "name", direction: "asc" },
      filters: { favoritesOnly: true, createdDateRange: "last_14_days" },
      openOverrides,
      locale: "en-US",
      now: REF_NOW,
    });
    expect(combinedTree.isFiltering).toBe(true);
    expect(combinedTree.folders.map((f) => f.project.id)).toEqual(["proj-1"]);
    expect(combinedTree.folders[0]?.isOpen).toBe(true);
    expect(combinedTree.folders[0]?.pageCount).toBe(2);
    expect(combinedTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p1-10d-fav",
      "p1-today-fav",
    ]);

    const combinedByRelevanceOverNameDesc = buildPagesDirectoryTree(
      projects,
      pages,
      {
        searchQuery: "roadmap",
        contentTextByPageId,
        sort: { key: "name", direction: "desc" },
        filters: { favoritesOnly: true, createdDateRange: "last_14_days" },
        openOverrides,
        locale: "en-US",
        now: REF_NOW,
      },
    );
    expect(
      combinedByRelevanceOverNameDesc.folders[0]?.pages.map((p) => p.id),
    ).toEqual(["p1-10d-fav", "p1-today-fav"]);

    const combinedByExplicitSort = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "roadmap",
      contentTextByPageId,
      preferRelevance: false,
      sort: { key: "name", direction: "desc" },
      filters: { favoritesOnly: true, createdDateRange: "last_14_days" },
      openOverrides,
      locale: "en-US",
      now: REF_NOW,
    });
    expect(combinedByExplicitSort.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p1-today-fav",
      "p1-10d-fav",
    ]);

    // Combined filters with 0 matches yield empty folders.
    const emptyCombined = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "animation",
      contentTextByPageId,
      filters: { favoritesOnly: true, createdDateRange: "today" },
      openOverrides,
      now: REF_NOW,
    });
    expect(emptyCombined.isFiltering).toBe(true);
    expect(emptyCombined.folders).toEqual([]);

    // Clearing search while a filter stays active keeps filtering active.
    const onlyFilterRemaining = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "",
      filters: { favoritesOnly: true, createdDateRange: null },
      openOverrides,
      now: REF_NOW,
    });
    expect(onlyFilterRemaining.isFiltering).toBe(true);
    expect(
      onlyFilterRemaining.folders.map((f) => [f.project.id, f.isOpen]),
    ).toEqual([
      ["proj-1", true],
      ["proj-2", true],
    ]);

    // Clearing search and filters restores all folders (including empty proj-3)
    // and leaves prior manual openOverrides completely untouched.
    const restoredTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "",
      filters: DEFAULT_PAGE_LIST_FILTERS,
      openOverrides,
      now: REF_NOW,
    });
    expect(restoredTree.isFiltering).toBe(false);
    expect(
      restoredTree.folders.map((f) => [
        f.project.id,
        f.isOpen,
        f.pageCount,
        f.pages.map((p) => p.id),
      ]),
    ).toEqual([
      ["proj-1", false, 2, ["p1-today-fav", "p1-10d-fav"]],
      ["proj-2", true, 3, ["p2-3d", "p2-20d-fav", "p2-45d"]],
      ["proj-3", true, 0, []],
    ]);
    expect(openOverrides).toEqual(
      new Map<string, boolean>([
        ["proj-1", false],
        ["proj-3", true],
      ]),
    );
  });

  it("builds one shared search index across all pages rather than per-folder indexes", () => {
    const projects = [
      makeProject({ id: "proj-a", name: "Core", position: 0 }),
      makeProject({ id: "proj-b", name: "Archive", position: 1 }),
    ];
    const pages = [
      makePage({
        id: "p-a-rare-title",
        projectId: "proj-a",
        title: "Apollo",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-a-common-title",
        projectId: "proj-a",
        title: "Guide",
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({ id: "p-b-1", projectId: "proj-b", title: "Guide 1" }),
      makePage({ id: "p-b-2", projectId: "proj-b", title: "Guide 2" }),
      makePage({ id: "p-b-3", projectId: "proj-b", title: "Guide 3" }),
      makePage({ id: "p-b-4", projectId: "proj-b", title: "Guide 4" }),
      makePage({ id: "p-b-5", projectId: "proj-b", title: "Guide 5" }),
    ];
    const contentTextByPageId = new Map([
      ["p-a-rare-title", "guide"],
      ["p-a-common-title", "apollo"],
    ]);

    const tree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "apollo guide",
      contentTextByPageId,
    });

    // Across the whole directory, "apollo" is rarer than "guide", so matching
    // "apollo" in the title outranks matching "guide" in the title even though
    // proj-a alone has 1 title hit for each term.
    expect(tree.folders.map((f) => f.project.id)).toEqual(["proj-a"]);
    expect(tree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p-a-rare-title",
      "p-a-common-title",
    ]);
  });

  it("supports cross-project fuzzy, prefix, multi-word, diacritic, and fallback search while preserving folder order and per-folder relevance or explicit sort override", () => {
    const projects = [
      makeProject({ id: "proj-early-1", name: "Early One", position: 0 }),
      makeProject({ id: "proj-early-2", name: "Early Two", position: 0 }),
      makeProject({ id: "proj-late", name: "Checklist Hub", position: 2 }),
      makeProject({ id: "proj-empty", name: "Empty", position: 3 }),
    ];
    const pages = [
      makePage({
        id: "p-e2-body-newer",
        projectId: "proj-early-2",
        title: "Weekly Log",
        updatedAt: TEST_NOW + 10_000,
      }),
      makePage({
        id: "p-e2-title-older",
        projectId: "proj-early-2",
        title: "Release Checklist",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-e1-diacritic",
        projectId: "proj-early-1",
        title: "Résumé Draft",
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-late-title",
        projectId: "proj-late",
        title: "Checklist",
        updatedAt: TEST_NOW + 500,
      }),
      makePage({
        id: "p-late-cjk",
        projectId: "proj-late",
        title: "議事録",
        updatedAt: TEST_NOW + 600,
      }),
      makePage({
        id: "p-e1-infix",
        projectId: "proj-early-1",
        title: "alpha_check_list",
        updatedAt: TEST_NOW + 700,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p-e2-body-newer", "Review release checklist before shipping"],
      ["p-e2-title-older", "Dexie migration steps"],
      ["p-e1-diacritic", "Café checklist notes"],
      ["p-late-title", "Release checklist"],
      ["p-late-cjk", "会議メモ"],
      ["p-e1-infix", "Internal notes"],
    ]);

    // Fuzzy typo (>= 4 chars): ranks title hit above newer body-only hit per folder,
    // while keeping proj-early-1 -> proj-early-2 -> proj-late by project.position + id.
    const fuzzyTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "checlist",
      contentTextByPageId,
      sort: DEFAULT_PAGE_SORT,
    });
    expect(fuzzyTree.folders.map((f) => f.project.id)).toEqual([
      "proj-early-1",
      "proj-early-2",
      "proj-late",
    ]);
    expect(fuzzyTree.folders.every((f) => f.isOpen)).toBe(true);
    expect(fuzzyTree.folders[1]?.pages.map((p) => p.id)).toEqual([
      "p-e2-title-older",
      "p-e2-body-newer",
    ]);

    // Explicit sort override (preferRelevance: false) restores updatedAt desc inside each folder
    // while still keeping project.position folder order.
    const explicitSortTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "checlist",
      contentTextByPageId,
      preferRelevance: false,
      sort: { key: "updatedAt", direction: "desc" },
    });
    expect(explicitSortTree.folders.map((f) => f.project.id)).toEqual([
      "proj-early-1",
      "proj-early-2",
      "proj-late",
    ]);
    expect(explicitSortTree.folders[1]?.pages.map((p) => p.id)).toEqual([
      "p-e2-body-newer",
      "p-e2-title-older",
    ]);

    // Prefix search across folders
    const prefixTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "relea",
      contentTextByPageId,
    });
    expect(prefixTree.folders.map((f) => f.project.id)).toEqual([
      "proj-early-2",
      "proj-late",
    ]);

    // Multi-word AND across title + body
    const multiWordTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "release dexie",
      contentTextByPageId,
    });
    expect(multiWordTree.folders.map((f) => f.project.id)).toEqual([
      "proj-early-2",
    ]);
    expect(multiWordTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p-e2-title-older",
    ]);

    // Diacritic folding in title and body
    const diacriticTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "resume cafe",
      contentTextByPageId,
    });
    expect(diacriticTree.folders.map((f) => f.project.id)).toEqual([
      "proj-early-1",
    ]);
    expect(diacriticTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p-e1-diacritic",
    ]);

    // Substring fallback for infix and CJK
    const infixTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "ck_li",
      contentTextByPageId,
    });
    expect(infixTree.folders.map((f) => f.project.id)).toEqual([
      "proj-early-1",
    ]);
    expect(infixTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p-e1-infix",
    ]);

    const cjkTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "会議",
      contentTextByPageId,
    });
    expect(cjkTree.folders.map((f) => f.project.id)).toEqual(["proj-late"]);
    expect(cjkTree.folders[0]?.pages.map((p) => p.id)).toEqual(["p-late-cjk"]);

    // Project name exclusion
    const projectNameOnly = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "Early One",
      contentTextByPageId,
    });
    expect(projectNameOnly.folders).toEqual([]);
  });

  it("reuses a prebuilt searchIndex across queries and folders without requiring contentTextByPageId", () => {
    const projects = [
      makeProject({ id: "proj-a", name: "Alpha", position: 0 }),
      makeProject({ id: "proj-b", name: "Beta", position: 1 }),
    ];
    const pages = [
      makePage({
        id: "p-a",
        projectId: "proj-a",
        title: "Weekly Log",
        updatedAt: TEST_NOW + 5_000,
      }),
      makePage({
        id: "p-b",
        projectId: "proj-b",
        title: "Roadmap",
        updatedAt: TEST_NOW + 1_000,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p-a", "Milestone roadmap planning"],
      ["p-b", "Quarterly goals"],
    ]);

    const prebuiltIndex = createPagesSearchIndex(pages, {
      contentTextByPageId,
      untitledLabel: "Untitled",
      titleOverrides: new Map([["p-a", "Roadmap Plan"]]),
    });

    const tree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "roadmap",
      searchIndex: prebuiltIndex,
    });

    expect(tree.isFiltering).toBe(true);
    expect(tree.folders.map((f) => f.project.id)).toEqual(["proj-a", "proj-b"]);
    expect(tree.folders[0]?.pages.map((p) => p.id)).toEqual(["p-a"]);
    expect(tree.folders[1]?.pages.map((p) => p.id)).toEqual(["p-b"]);
  });

  it("excludes archived pages from the default directory searchIndex so they never suppress fallback or skew IDF", () => {
    const projects = [
      makeProject({ id: "proj-a", name: "Core", position: 0 }),
      makeProject({ id: "proj-b", name: "Archive", position: 1 }),
    ];
    const pages = [
      makePage({
        id: "p-storyboard",
        projectId: "proj-a",
        title: "Storyboard",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-archived-board",
        projectId: "proj-b",
        title: "Board Meeting",
        archivedAt: TEST_NOW + 2_000,
      }),
    ];

    const fallbackTree = buildPagesDirectoryTree(projects, pages, {
      searchQuery: "board",
    });
    expect(fallbackTree.folders.map((f) => f.project.id)).toEqual(["proj-a"]);
    expect(fallbackTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p-storyboard",
    ]);

    // Archived pages must not skew IDF between active pages when searchIndex is omitted.
    const idfPages = [
      makePage({
        id: "p-active-rare",
        projectId: "proj-a",
        title: "Apollo",
        updatedAt: TEST_NOW + 3_000,
      }),
      makePage({
        id: "p-active-common",
        projectId: "proj-a",
        title: "Guide",
        updatedAt: TEST_NOW + 2_000,
      }),
      makePage({
        id: "p-arch-1",
        projectId: "proj-b",
        title: "Apollo 1",
        archivedAt: TEST_NOW,
      }),
      makePage({
        id: "p-arch-2",
        projectId: "proj-b",
        title: "Apollo 2",
        archivedAt: TEST_NOW,
      }),
      makePage({
        id: "p-arch-3",
        projectId: "proj-b",
        title: "Apollo 3",
        archivedAt: TEST_NOW,
      }),
      makePage({
        id: "p-arch-4",
        projectId: "proj-b",
        title: "Apollo 4",
        archivedAt: TEST_NOW,
      }),
    ];
    const contentTextByPageId = new Map([
      ["p-active-rare", "guide"],
      ["p-active-common", "apollo"],
    ]);

    const idfTree = buildPagesDirectoryTree(projects, idfPages, {
      searchQuery: "apollo guide",
      contentTextByPageId,
    });
    // Among active pages, "apollo" and "guide" have identical frequency, so
    // equal relevance ties break by updatedAt desc ("p-active-rare" first).
    // If archived "Apollo 1..4" were indexed, "guide" would look rarer and
    // falsely boost "p-active-common" above "p-active-rare".
    expect(idfTree.folders[0]?.pages.map((p) => p.id)).toEqual([
      "p-active-rare",
      "p-active-common",
    ]);
  });
});

describe("filterSwitcherPages", () => {
  it("returns a shallow copy in original input order when query is blank", () => {
    const pages = [
      makePage({ id: "p-first", title: "Zebra", updatedAt: TEST_NOW }),
      makePage({ id: "p-second", title: "Alpha", updatedAt: TEST_NOW + 5_000 }),
      makePage({ id: "p-third", title: "", updatedAt: TEST_NOW + 1_000 }),
    ];

    const emptyResult = filterSwitcherPages(pages, { query: "" });
    const whitespaceResult = filterSwitcherPages(pages, {
      query: "   \t\n ",
      currentPageId: "p-first",
      displayTitle: "Renamed Zebra",
      untitledLabel: "Untitled",
    });

    expect(emptyResult.map((p) => p.id)).toEqual([
      "p-first",
      "p-second",
      "p-third",
    ]);
    expect(emptyResult).not.toBe(pages);
    expect(whitespaceResult.map((p) => p.id)).toEqual([
      "p-first",
      "p-second",
      "p-third",
    ]);
    expect(whitespaceResult).not.toBe(pages);
  });

  it("supports title-only prefix, length-gated fuzzy (4+ chars vs 1-3 chars), multi-word AND, and NFD diacritic folding", () => {
    const pages = [
      makePage({ id: "p-release-notes", title: "Release Notes" }),
      makePage({ id: "p-release-checklist", title: "Release Checklist" }),
      makePage({ id: "p-audit-checklist", title: "Audit Checklist" }),
      makePage({ id: "p-cat", title: "Cat Grooming" }),
      makePage({ id: "p-car", title: "Car Maintenance" }),
      makePage({ id: "p-diacritic", title: "Résumé Draft" }),
    ];

    // Prefix matching
    const prefixMatches = filterSwitcherPages(pages, { query: "relea" });
    expect(prefixMatches.map((p) => p.id)).toEqual([
      "p-release-notes",
      "p-release-checklist",
    ]);

    // Fuzzy typo matching for 4+ char terms
    const fuzzyLongMatches = filterSwitcherPages(pages, { query: "checlist" });
    expect(fuzzyLongMatches.map((p) => p.id)).toEqual([
      "p-release-checklist",
      "p-audit-checklist",
    ]);

    // 1-3 char terms do NOT fuzzy match
    const shortExactMatches = filterSwitcherPages(pages, { query: "cat" });
    expect(shortExactMatches.map((p) => p.id)).toEqual(["p-cat"]);
    const shortTypoMatches = filterSwitcherPages(pages, { query: "cta" });
    expect(shortTypoMatches).toEqual([]);

    // Multi-word AND
    const multiWordMatches = filterSwitcherPages(pages, {
      query: "release checklist",
    });
    expect(multiWordMatches.map((p) => p.id)).toEqual(["p-release-checklist"]);

    // NFD diacritic folding
    const diacriticMatches = filterSwitcherPages(pages, { query: "resume" });
    expect(diacriticMatches.map((p) => p.id)).toEqual(["p-diacritic"]);
  });

  it("supports infix, symbol-only, and CJK fallback matching", () => {
    const pages = [
      makePage({ id: "p-infix", title: "release_check_list" }),
      makePage({ id: "p-symbol-1", title: "Zebra :: Beta" }),
      makePage({ id: "p-symbol-2", title: "Alpha :: Beta" }),
      makePage({ id: "p-cjk-compound", title: "週次会議メモ" }),
      makePage({ id: "p-cjk-token", title: "週次 会議 メモ" }),
    ];

    // Infix substring fallback
    expect(
      filterSwitcherPages(pages, { query: "ck_li" }).map((p) => p.id),
    ).toEqual(["p-infix"]);

    // Symbol-only fallback preserves original order for equal-tier matches
    expect(
      filterSwitcherPages(pages, { query: ":: beta" }).map((p) => p.id),
    ).toEqual(["p-symbol-1", "p-symbol-2"]);

    // CJK runs MiniSearch AND fallback: exact token hit outranks compound substring hit
    expect(
      filterSwitcherPages(pages, { query: "会議" }).map((p) => p.id),
    ).toEqual(["p-cjk-token", "p-cjk-compound"]);
  });

  it("ranks by relevance score descending and breaks equal-score ties by original input index", () => {
    const pages = [
      makePage({
        id: "p-fuzzy-match",
        title: "Architecture",
        updatedAt: TEST_NOW + 10_000,
      }),
      makePage({
        id: "p-tie-first",
        title: "Roadmap Plan",
        updatedAt: TEST_NOW + 1_000,
      }),
      makePage({
        id: "p-longer-title",
        title: "Roadmap Quarterly Review Planning Notes",
        updatedAt: TEST_NOW + 20_000,
      }),
      makePage({
        id: "p-tie-second",
        title: "Plan Roadmap",
        updatedAt: TEST_NOW + 50_000,
      }),
    ];

    // Equal-score ties ("Roadmap Plan" vs "Plan Roadmap") keep original order
    // (p-tie-first before p-tie-second), both outranking the longer title.
    const ranked = filterSwitcherPages(pages, { query: "roadmap" });
    expect(ranked.map((p) => p.id)).toEqual([
      "p-tie-first",
      "p-tie-second",
      "p-longer-title",
    ]);
  });

  it("applies live displayTitle override for currentPageId and localized untitled fallback", () => {
    const pages = [
      makePage({ id: "p-current", title: "Old Draft Title" }),
      makePage({ id: "p-untitled", title: "   " }),
      makePage({ id: "p-other", title: "Architecture Notes" }),
    ];

    // Live displayTitle matches new title and stops matching stale page.title
    expect(
      filterSwitcherPages(pages, {
        query: "renamed",
        currentPageId: "p-current",
        displayTitle: "Live Renamed Spec",
        untitledLabel: "Untitled",
      }).map((p) => p.id),
    ).toEqual(["p-current"]);

    expect(
      filterSwitcherPages(pages, {
        query: "old draft",
        currentPageId: "p-current",
        displayTitle: "Live Renamed Spec",
        untitledLabel: "Untitled",
      }),
    ).toEqual([]);

    // Clearing live displayTitle to empty string falls back to localized untitledLabel
    expect(
      filterSwitcherPages(pages, {
        query: "sans titre",
        currentPageId: "p-current",
        displayTitle: "",
        untitledLabel: "Sans titre",
      }).map((p) => p.id),
    ).toEqual(["p-current", "p-untitled"]);

    // Localized untitled fallback matches whitespace/empty titles
    expect(
      filterSwitcherPages(pages, {
        query: "sans titre",
        untitledLabel: "Sans titre",
      }).map((p) => p.id),
    ).toEqual(["p-untitled"]);
  });

  it("reuses a prebuilt title-only createPageSwitcherSearchIndex across queries", () => {
    const pages = [
      makePage({ id: "p-current", title: "Stale Title" }),
      makePage({ id: "p-untitled", title: "" }),
      makePage({ id: "p-notes", title: "Deployment Runbook" }),
    ];

    const searchIndex = createPageSwitcherSearchIndex(pages, {
      currentPageId: "p-current",
      displayTitle: "Release Checklist",
      untitledLabel: "Untitled",
    });

    expect(searchIndex.includeBody).toBe(false);

    expect(
      filterSwitcherPages(pages, {
        query: "checklist",
        searchIndex,
      }).map((p) => p.id),
    ).toEqual(["p-current"]);

    expect(
      filterSwitcherPages(pages, {
        query: "stale",
        searchIndex,
      }),
    ).toEqual([]);

    expect(
      filterSwitcherPages(pages, {
        query: "runbook",
        searchIndex,
      }).map((p) => p.id),
    ).toEqual(["p-notes"]);

    expect(
      filterSwitcherPages(pages, {
        query: "untitled",
        searchIndex,
      }).map((p) => p.id),
    ).toEqual(["p-untitled"]);
  });
});
