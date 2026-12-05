import type { Project } from "@/lib/db/schema";
import type { WhiteboardGalleryEntry } from "@/lib/db/whiteboard-previews";
import { createCollator } from "@/lib/format";

export type GallerySortKey = "updatedAt" | "name";
export type GallerySortDirection = "asc" | "desc";

export interface GallerySort {
  key: GallerySortKey;
  direction: GallerySortDirection;
}

export const DEFAULT_GALLERY_SORT: GallerySort = {
  key: "updatedAt",
  direction: "desc",
};

export interface FilterAndSortGalleryOptions {
  searchQuery: string;
  sort: GallerySort;
  locale?: string;
}

function matchesProjectQuery(
  name: string,
  slug: string | undefined,
  normalizedQuery: string,
): boolean {
  if (normalizedQuery.length === 0) return true;
  if (name.toLowerCase().includes(normalizedQuery)) return true;
  if (slug && slug.toLowerCase().includes(normalizedQuery)) return true;
  return false;
}

/**
 * Filters and sorts whiteboard gallery entries in memory using only preview
 * rows and project metadata (never reading scene rows).
 */
export function filterAndSortGalleryEntries(
  entries: readonly WhiteboardGalleryEntry[],
  projectsById: ReadonlyMap<string, Project>,
  options: FilterAndSortGalleryOptions,
): WhiteboardGalleryEntry[] {
  const normalizedQuery = options.searchQuery.trim().toLowerCase();
  const filtered =
    normalizedQuery.length === 0
      ? [...entries]
      : entries.filter((entry) =>
          matchesProjectQuery(
            entry.projectName,
            projectsById.get(entry.projectId)?.slug,
            normalizedQuery,
          ),
        );

  const collator = createCollator(options.locale);
  const directionMultiplier = options.sort.direction === "asc" ? 1 : -1;

  return filtered.sort((a, b) => {
    if (options.sort.key === "name") {
      const nameDiff = collator.compare(a.projectName, b.projectName);
      if (nameDiff !== 0) return nameDiff * directionMultiplier;
      return b.updatedAt - a.updatedAt;
    }

    const updatedDiff = a.updatedAt - b.updatedAt;
    if (updatedDiff !== 0) return updatedDiff * directionMultiplier;
    return collator.compare(a.projectName, b.projectName);
  });
}

export interface PartitionedWhiteboardProjects {
  withoutWhiteboard: Project[];
  withWhiteboard: Project[];
}

/**
 * Splits projects into those ready to start a new whiteboard and those that
 * already have a drawing, preserving sidebar order and optionally filtering by
 * project name or key.
 */
export function partitionProjectsForWhiteboard(
  projects: readonly Project[],
  existingProjectIds: ReadonlySet<string>,
  searchQuery = "",
): PartitionedWhiteboardProjects {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const withoutWhiteboard: Project[] = [];
  const withWhiteboard: Project[] = [];

  for (const project of projects) {
    if (!matchesProjectQuery(project.name, project.slug, normalizedQuery)) {
      continue;
    }
    if (existingProjectIds.has(project.id)) {
      withWhiteboard.push(project);
    } else {
      withoutWhiteboard.push(project);
    }
  }

  return { withoutWhiteboard, withWhiteboard };
}
