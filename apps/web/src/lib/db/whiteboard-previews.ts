import type { NanoboardDB } from "./db";
import type { Project, WhiteboardPreview } from "./schema";

/**
 * The whiteboard preview store: a lightweight per-project "has content" index
 * for the whiteboard gallery, deliberately separate from the multi-MB scene
 * rows. Exactly one row per project exists while its saved scene holds at
 * least one non-deleted element — content-ful save flushes upsert it
 * (refreshing the freshness stamp), emptied-canvas flushes and project
 * deletion remove it, so the table never accumulates orphans. The stored
 * thumbnail may be empty until a rendered one is written.
 *
 * Like the backup module, these functions take the database instance as a
 * parameter instead of reaching for the singleton — that is what keeps them
 * isolated and testable on fake-indexeddb (see test-db.ts).
 */

/** Reads a project's preview row, if it has one. */
export async function getWhiteboardPreview(
  db: NanoboardDB,
  projectId: string,
): Promise<WhiteboardPreview | undefined> {
  return db.whiteboardPreviews.get(projectId);
}

/**
 * Upserts the project's preview row: the primary key on projectId makes a
 * repeated save update the existing row in place — advancing the freshness
 * stamp — instead of piling up rows. `dataUrl` may be empty until a rendered
 * thumbnail is stored for the row.
 */
export async function saveWhiteboardPreview(
  db: NanoboardDB,
  projectId: string,
  dataUrl: string,
): Promise<void> {
  await db.whiteboardPreviews.put({
    projectId,
    dataUrl,
    updatedAt: Date.now(),
  });
}

/**
 * Removes the project's preview row. A no-op when the row is absent, which
 * is the ordinary case for projects whose whiteboard was never drawn on.
 */
export async function deleteWhiteboardPreview(
  db: NanoboardDB,
  projectId: string,
): Promise<void> {
  await db.whiteboardPreviews.delete(projectId);
}

/** One flattened gallery card: the preview joined with its project. */
export interface WhiteboardGalleryEntry {
  projectId: string;
  projectName: string;
  projectIcon: string;
  /** Thumbnail data URL; empty when the card shows the placeholder. */
  dataUrl: string;
  /** The preview row's freshness stamp; drives the most-recent-first order. */
  updatedAt: number;
}

function sortGalleryEntries(
  entries: WhiteboardGalleryEntry[],
): WhiteboardGalleryEntry[] {
  return entries.sort(
    (a, b) =>
      b.updatedAt - a.updatedAt ||
      (a.projectId < b.projectId ? -1 : a.projectId > b.projectId ? 1 : 0),
  );
}

/**
 * The gallery listing: every project with a preview row (the "has content"
 * index — scene rows are never read here), joined with its project for the
 * card's title, icon, and navigation target, ordered most-recently-edited
 * first with ties broken by project id. The data layer stays pure: locale
 * collation of names happens at the presentation boundary (see the route),
 * so this layer never couples to i18n. A preview whose project row is gone
 * is dropped rather than rendered as a ghost card (the deletion transaction
 * already evicts previews with their project, so this only guards against
 * out-of-band drift). Called from a live query, so every table it reads is
 * observed: edits, deletions, and renames all re-run it.
 */
export async function listWhiteboardGallery(
  db: NanoboardDB,
): Promise<WhiteboardGalleryEntry[]> {
  const previews = await db.whiteboardPreviews.toArray();
  const projects = await db.projects.bulkGet(
    previews.map((preview) => preview.projectId),
  );
  const entries: WhiteboardGalleryEntry[] = [];
  for (const [index, preview] of previews.entries()) {
    const project = projects[index];
    if (!project) continue;
    entries.push({
      projectId: preview.projectId,
      projectName: project.name,
      projectIcon: project.icon,
      dataUrl: preview.dataUrl,
      updatedAt: preview.updatedAt,
    });
  }
  return sortGalleryEntries(entries);
}

/**
 * Combined payload for `/whiteboard`: the gallery preview entries plus the
 * ordered project list for the project-picker dialog and project-key search.
 */
export interface WhiteboardGalleryData {
  entries: WhiteboardGalleryEntry[];
  projects: Project[];
}

/**
 * Loads `/whiteboard` in a single pass: one `whiteboardPreviews` read and one
 * ordered `projects` read (never reading scene rows and avoiding a redundant
 * second `projects` table scan). Called from a live query so edits, deletions,
 * reorders, and renames all propagate reactively.
 */
export async function listWhiteboardGalleryData(
  db: NanoboardDB,
): Promise<WhiteboardGalleryData> {
  const [previews, projects] = await Promise.all([
    db.whiteboardPreviews.toArray(),
    db.projects.orderBy("position").toArray(),
  ]);
  const projectsById = new Map(
    projects.map((project) => [project.id, project]),
  );
  const entries: WhiteboardGalleryEntry[] = [];
  for (const preview of previews) {
    const project = projectsById.get(preview.projectId);
    if (!project) continue;
    entries.push({
      projectId: preview.projectId,
      projectName: project.name,
      projectIcon: project.icon,
      dataUrl: preview.dataUrl,
      updatedAt: preview.updatedAt,
    });
  }
  return { entries: sortGalleryEntries(entries), projects };
}
