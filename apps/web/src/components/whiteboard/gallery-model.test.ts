import { describe, expect, it } from "vitest";
import { DEFAULT_PROJECT_ICON, type Project } from "@/lib/db/schema";
import type { WhiteboardGalleryEntry } from "@/lib/db/whiteboard-previews";
import {
  DEFAULT_GALLERY_SORT,
  filterAndSortGalleryEntries,
  partitionProjectsForWhiteboard,
} from "./gallery-model";

function makeEntry(
  overrides: Partial<WhiteboardGalleryEntry> & { projectId: string },
): WhiteboardGalleryEntry {
  return {
    projectName: overrides.projectId,
    projectIcon: DEFAULT_PROJECT_ICON,
    dataUrl: "",
    updatedAt: 1_000,
    ...overrides,
  };
}

function makeProject(overrides: Partial<Project> & { id: string }): Project {
  return {
    name: overrides.id,
    slug: overrides.id.toUpperCase().slice(0, 4),
    icon: DEFAULT_PROJECT_ICON,
    position: 0,
    lastTaskNumber: 0,
    createdAt: 1_000,
    updatedAt: 1_000,
    ...overrides,
  };
}

describe("filterAndSortGalleryEntries", () => {
  const projects = [
    makeProject({
      id: "p-alpha",
      name: "Alpha Docs",
      slug: "ALP",
      position: 0,
    }),
    makeProject({ id: "p-beta", name: "Beta App", slug: "BET", position: 1 }),
    makeProject({
      id: "p-gamma",
      name: "Gamma Core",
      slug: "GAM",
      position: 2,
    }),
  ];
  const projectsById = new Map(projects.map((p) => [p.id, p]));

  const entries: WhiteboardGalleryEntry[] = [
    makeEntry({
      projectId: "p-beta",
      projectName: "Beta App",
      updatedAt: 2_000,
    }),
    makeEntry({
      projectId: "p-gamma",
      projectName: "Gamma Core",
      updatedAt: 5_000,
    }),
    makeEntry({
      projectId: "p-alpha",
      projectName: "Alpha Docs",
      updatedAt: 2_000,
    }),
  ];

  it("sorts by updatedAt descending by default with name tie-breaker", () => {
    const result = filterAndSortGalleryEntries(entries, projectsById, {
      searchQuery: "",
      sort: DEFAULT_GALLERY_SORT,
      locale: "en-US",
    });

    expect(result.map((e) => e.projectId)).toEqual([
      "p-gamma",
      "p-alpha",
      "p-beta",
    ]);
  });

  it("sorts by updatedAt ascending with name tie-breaker", () => {
    const result = filterAndSortGalleryEntries(entries, projectsById, {
      searchQuery: "",
      sort: { key: "updatedAt", direction: "asc" },
      locale: "en-US",
    });

    expect(result.map((e) => e.projectId)).toEqual([
      "p-alpha",
      "p-beta",
      "p-gamma",
    ]);
  });

  it("sorts by project name ascending and descending", () => {
    const asc = filterAndSortGalleryEntries(entries, projectsById, {
      searchQuery: "",
      sort: { key: "name", direction: "asc" },
      locale: "en-US",
    });
    expect(asc.map((e) => e.projectId)).toEqual([
      "p-alpha",
      "p-beta",
      "p-gamma",
    ]);

    const desc = filterAndSortGalleryEntries(entries, projectsById, {
      searchQuery: "",
      sort: { key: "name", direction: "desc" },
      locale: "en-US",
    });
    expect(desc.map((e) => e.projectId)).toEqual([
      "p-gamma",
      "p-beta",
      "p-alpha",
    ]);
  });

  it("breaks equal-name ties by updatedAt descending in both directions", () => {
    const tiedEntries: WhiteboardGalleryEntry[] = [
      makeEntry({
        projectId: "p-older",
        projectName: "Shared Name",
        updatedAt: 1_000,
      }),
      makeEntry({
        projectId: "p-newer",
        projectName: "Shared Name",
        updatedAt: 5_000,
      }),
    ];

    const asc = filterAndSortGalleryEntries(tiedEntries, new Map(), {
      searchQuery: "",
      sort: { key: "name", direction: "asc" },
      locale: "en-US",
    });
    expect(asc.map((e) => e.projectId)).toEqual(["p-newer", "p-older"]);

    const desc = filterAndSortGalleryEntries(tiedEntries, new Map(), {
      searchQuery: "",
      sort: { key: "name", direction: "desc" },
      locale: "en-US",
    });
    expect(desc.map((e) => e.projectId)).toEqual(["p-newer", "p-older"]);
  });

  it("matches case-insensitively by project name or project key", () => {
    const byName = filterAndSortGalleryEntries(entries, projectsById, {
      searchQuery: "  docs ",
      sort: DEFAULT_GALLERY_SORT,
      locale: "en-US",
    });
    expect(byName.map((e) => e.projectId)).toEqual(["p-alpha"]);

    const byKey = filterAndSortGalleryEntries(entries, projectsById, {
      searchQuery: "gam",
      sort: DEFAULT_GALLERY_SORT,
      locale: "en-US",
    });
    expect(byKey.map((e) => e.projectId)).toEqual(["p-gamma"]);
  });

  it("returns empty array when no entry matches the search query", () => {
    const result = filterAndSortGalleryEntries(entries, projectsById, {
      searchQuery: "nonexistent",
      sort: DEFAULT_GALLERY_SORT,
      locale: "en-US",
    });
    expect(result).toEqual([]);
  });
});

describe("partitionProjectsForWhiteboard", () => {
  it("splits projects into withoutWhiteboard and withWhiteboard preserving order", () => {
    const projects = [
      makeProject({ id: "p-1", name: "First", position: 0 }),
      makeProject({ id: "p-2", name: "Second", position: 1 }),
      makeProject({ id: "p-3", name: "Third", position: 2 }),
    ];

    const partitioned = partitionProjectsForWhiteboard(
      projects,
      new Set(["p-2"]),
    );

    expect(partitioned.withoutWhiteboard.map((p) => p.id)).toEqual([
      "p-1",
      "p-3",
    ]);
    expect(partitioned.withWhiteboard.map((p) => p.id)).toEqual(["p-2"]);
  });

  it("filters partitioned projects by search query against name and key", () => {
    const projects = [
      makeProject({
        id: "p-1",
        name: "Design System",
        slug: "DS",
        position: 0,
      }),
      makeProject({ id: "p-2", name: "Backend API", slug: "API", position: 1 }),
      makeProject({ id: "p-3", name: "Mobile App", slug: "MOB", position: 2 }),
    ];

    const partitioned = partitionProjectsForWhiteboard(
      projects,
      new Set(["p-2"]),
      "api",
    );

    expect(partitioned.withoutWhiteboard).toEqual([]);
    expect(partitioned.withWhiteboard.map((p) => p.id)).toEqual(["p-2"]);
  });
});
