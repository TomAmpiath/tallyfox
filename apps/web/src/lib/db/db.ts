import Dexie, { type Table } from "dexie";
import type { GitHubConnection } from "./github";
import type {
  ApiCollection,
  ApiRequest,
  ApiEnvironment,
  ApiHistory,
  Column,
  Label,
  Page,
  PageAsset,
  PageContent,
  Project,
  Sticky,
  Task,
  TaskLabel,
  TaskResource,
  Whiteboard,
  WhiteboardPreview,
} from "./schema";
import { buildDefaultLabels, seedDatabase } from "./seed";

export class TallyfoxDB extends Dexie {
  githubConnections!: Table<GitHubConnection, string>;
  apiCollections!: Table<ApiCollection, string>;
  apiRequests!: Table<ApiRequest, string>;
  apiEnvironments!: Table<ApiEnvironment, string>;
  apiHistory!: Table<ApiHistory, string>;
  projects!: Table<Project, string>;
  columns!: Table<Column, string>;
  tasks!: Table<Task, string>;
  labels!: Table<Label, string>;
  taskLabels!: Table<TaskLabel, [string, string]>;
  taskResources!: Table<TaskResource, string>;
  stickies!: Table<Sticky, string>;
  whiteboards!: Table<Whiteboard, string>;
  whiteboardPreviews!: Table<WhiteboardPreview, string>;
  pages!: Table<Page, string>;
  pageContents!: Table<PageContent, string>;
  pageAssets!: Table<PageAsset, string>;

  // Keep the original IndexedDB name so upgrades open the existing workspace.
  constructor(name = "nanoboard") {
    super(name);
    // v2: per-project task numbers are store-enforced unique and column
    // contents carry an ordered compound index, so position allocation and
    // ordering read straight off the index. v1 profile data migrates
    // automatically (seed numbers already satisfy uniqueness).
    this.version(2).stores({
      projects: "&id, slug, position",
      columns: "&id, projectId, [projectId+position]",
      tasks:
        "&id, projectId, columnId, status, dueDate, [projectId+columnId+position], &[projectId+number]",
    });
    // v3: label palette per project plus the assignment join. The compound
    // primary key makes re-attaching an existing pair a no-op. The upgrade
    // backfills the default palette for pre-existing profiles.
    //
    // startDate needs no version bump or upgrade: it is an unindexed
    // optional property, so pre-existing rows simply read it as absent.
    this.version(3)
      .stores({
        projects: "&id, slug, position",
        columns: "&id, projectId, [projectId+position]",
        tasks:
          "&id, projectId, columnId, status, dueDate, [projectId+columnId+position], &[projectId+number]",
        labels: "&id, projectId, &[projectId+name]",
        taskLabels: "&[taskId+labelId], taskId, labelId",
      })
      .upgrade(async (tx) => {
        const projects = await tx.table("projects").toArray();
        const labels = buildDefaultLabels(
          projects.map((p: { id: string }) => p.id),
          Date.now(),
        );
        await tx.table("labels").bulkAdd(labels);
      });
    // v4: per-task manual URL links (external_link minus the
    // integration columns). A new empty table needs no upgrade function.
    this.version(4).stores({
      projects: "&id, slug, position",
      columns: "&id, projectId, [projectId+position]",
      tasks:
        "&id, projectId, columnId, status, dueDate, [projectId+columnId+position], &[projectId+number]",
      labels: "&id, projectId, &[projectId+name]",
      taskLabels: "&[taskId+labelId], taskId, labelId",
      taskResources: "&id, taskId",
    });
    // v5: global stickies note store.
    this.version(5).stores({
      projects: "&id, slug, position",
      columns: "&id, projectId, [projectId+position]",
      tasks:
        "&id, projectId, columnId, status, dueDate, [projectId+columnId+position], &[projectId+number]",
      labels: "&id, projectId, &[projectId+name]",
      taskLabels: "&[taskId+labelId], taskId, labelId",
      taskResources: "&id, taskId",
      stickies: "&id, position, createdAt, updatedAt",
    });
    // v6: per-project whiteboard scenes. The unique compound index `&[projectId]`
    // keeps one scene row per project at the store level; it is declared in
    // compound form (not `&projectId`) so multi-board support later is a matter
    // of widening it to e.g. &[projectId+name] — no data migration. The plain
    // `projectId` index exists for lookups: Dexie's where() cannot match a
    // single-key compound index, so reads go through the simple index while the
    // uniqueness constraint stays on the compound one. The row is created
    // lazily on the first save, so projects whose whiteboard was never opened
    // store nothing. A new empty table needs no upgrade function.
    this.version(6).stores({
      projects: "&id, slug, position",
      columns: "&id, projectId, [projectId+position]",
      tasks:
        "&id, projectId, columnId, status, dueDate, [projectId+columnId+position], &[projectId+number]",
      labels: "&id, projectId, &[projectId+name]",
      taskLabels: "&[taskId+labelId], taskId, labelId",
      taskResources: "&id, taskId",
      stickies: "&id, position, createdAt, updatedAt",
      whiteboards: "&id, projectId, &[projectId]",
    });
    // v7: per-project whiteboard previews — the lightweight "has content"
    // index the whiteboard gallery lists from, without ever touching the
    // multi-MB scene rows. The primary key on projectId enforces at most one
    // preview per project (matching the one-scene-per-project uniqueness),
    // and `updatedAt` is indexed for the gallery's recent-first ordering.
    // Rows are written only by content-ful scene saves and removed by
    // emptied-canvas saves and project deletion, so the table is empty on a
    // fresh boot and needs no upgrade function.
    this.version(7).stores({
      projects: "&id, slug, position",
      columns: "&id, projectId, [projectId+position]",
      tasks:
        "&id, projectId, columnId, status, dueDate, [projectId+columnId+position], &[projectId+number]",
      labels: "&id, projectId, &[projectId+name]",
      taskLabels: "&[taskId+labelId], taskId, labelId",
      taskResources: "&id, taskId",
      stickies: "&id, position, createdAt, updatedAt",
      whiteboards: "&id, projectId, &[projectId]",
      whiteboardPreviews: "&projectId, updatedAt",
    });
    // v8: project-scoped Pages split across three purpose-built tables:
    // lightweight metadata (`pages`), 1-to-1 TipTap JSON + derived plain text
    // (`pageContents`), and binary image blobs (`pageAssets`). Keeping bodies
    // and blobs out of `pages` ensures list queries and breadcrumb switchers
    // stay fast and bounded in RAM. Empty on upgrade, so no migration hook is
    // needed.
    this.version(8).stores({
      projects: "&id, slug, position",
      columns: "&id, projectId, [projectId+position]",
      tasks:
        "&id, projectId, columnId, status, dueDate, [projectId+columnId+position], &[projectId+number]",
      labels: "&id, projectId, &[projectId+name]",
      taskLabels: "&[taskId+labelId], taskId, labelId",
      taskResources: "&id, taskId",
      stickies: "&id, position, createdAt, updatedAt",
      whiteboards: "&id, projectId, &[projectId]",
      whiteboardPreviews: "&projectId, updatedAt",
      pages: "&id, projectId, [projectId+updatedAt]",
      pageContents: "&pageId, projectId",
      pageAssets: "&id, pageId, projectId",
    });
    // v9: index `parentId` on `tasks` for single-level parent-child subtask
    // lookups, detach-on-delete, and rollup reads. `parentId` is optional, so
    // pre-existing rows read it as absent and need no upgrade hook.
    this.version(9).stores({
      projects: "&id, slug, position",
      columns: "&id, projectId, [projectId+position]",
      tasks:
        "&id, projectId, columnId, status, dueDate, parentId, [projectId+columnId+position], &[projectId+number]",
      labels: "&id, projectId, &[projectId+name]",
      taskLabels: "&[taskId+labelId], taskId, labelId",
      taskResources: "&id, taskId",
      stickies: "&id, position, createdAt, updatedAt",
      whiteboards: "&id, projectId, &[projectId]",
      whiteboardPreviews: "&projectId, updatedAt",
      pages: "&id, projectId, [projectId+updatedAt]",
      pageContents: "&pageId, projectId",
      pageAssets: "&id, pageId, projectId",
    });
    // v10: local project API collections, requests, environments and bounded response history.
    this.version(10).stores({
      apiCollections: "&id, projectId",
      apiRequests: "&id, projectId, collectionId",
      apiEnvironments: "&id, projectId",
      apiHistory: "&id, projectId, requestId, [requestId+createdAt]",
    });
    // Device-local GitHub authorization is intentionally outside backup tables.
    this.version(11).stores({ githubConnections: "&id" });
    // Discard earlier OAuth and personal tokens that may have write access.
    this.version(12)
      .stores({ githubConnections: "&id" })
      .upgrade(async (tx) => {
        await tx.table("githubConnections").clear();
      });
    // Fresh databases are seeded with the demo workspace so first-time
    // visitors can interact with the app right away (see seed.ts). Gating
    // on MODE keeps the hook unregistered under vitest (MODE is "test"),
    // so tests always start from an empty database.
    if (import.meta.env.MODE !== "test") {
      this.on("populate", () => seedDatabase(this));
    }
  }
}

export const db = new TallyfoxDB();
