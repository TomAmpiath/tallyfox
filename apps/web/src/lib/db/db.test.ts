import Dexie from "dexie";
import { describe, expect, it } from "vitest";
import { TallyfoxDB } from "./db";
import {
  createTestDb,
  makeTask,
  makeWhiteboardPreview,
  seedTestDb,
  TEST_NOW,
  TEST_PAGE_ASSET_BYTES,
} from "./test-db";

describe("TallyfoxDB on fake-indexeddb", () => {
  it("opens the real schema on a fresh database and leaves it empty", async () => {
    const db = createTestDb();

    expect(db).toBeInstanceOf(TallyfoxDB);

    await db.open();

    // Demo seeding is unregistered under vitest (see db.ts), so a fresh
    // database starts empty.
    expect(await db.projects.count()).toBe(0);
    expect(await db.columns.count()).toBe(0);
    expect(await db.tasks.count()).toBe(0);
    expect(await db.labels.count()).toBe(0);
    expect(await db.taskLabels.count()).toBe(0);
    expect(await db.taskResources.count()).toBe(0);
    expect(await db.stickies.count()).toBe(0);
    expect(await db.whiteboards.count()).toBe(0);
    expect(await db.whiteboardPreviews.count()).toBe(0);
    expect(await db.pages.count()).toBe(0);
    expect(await db.pageContents.count()).toBe(0);
    expect(await db.pageAssets.count()).toBe(0);

    await db.close();
  });

  it("round-trips representative rows through all twelve tables", async () => {
    const db = createTestDb();

    await seedTestDb(db);

    // Counts are exactly what the representative contents hold — seedTestDb
    // wipes the (empty) fresh-boot database rather than appending to it.
    expect(await db.projects.count()).toBe(1);
    expect(await db.columns.count()).toBe(3);
    expect(await db.tasks.count()).toBe(2);
    expect(await db.labels.count()).toBe(2);
    expect(await db.taskLabels.count()).toBe(1);
    expect(await db.taskResources.count()).toBe(1);
    expect(await db.stickies.count()).toBe(1);
    expect(await db.whiteboards.count()).toBe(1);
    expect(await db.whiteboardPreviews.count()).toBe(1);
    expect(await db.pages.count()).toBe(1);
    expect(await db.pageContents.count()).toBe(1);
    expect(await db.pageAssets.count()).toBe(1);

    // Tasks: per-project numbering, dates, and the status mirror of the
    // parent column's slug.
    const task = await db.tasks.get("task-2");
    expect(task?.title).toBe("Wire up the label picker");
    expect(task?.number).toBe(2);
    expect(task?.status).toBe("in-progress");
    expect(task?.priority).toBe("high");
    expect(task?.startDate).toBe("2026-01-02");
    expect(task?.dueDate).toBe("2026-01-31");

    // The join table is keyed on the [taskId, labelId] compound primary key.
    expect(await db.taskLabels.get(["task-1", "label-bug"])).toEqual({
      taskId: "task-1",
      labelId: "label-bug",
    });

    // Manual URL link row.
    const resource = await db.taskResources.get("resource-1");
    expect(resource?.url).toBe("https://example.com/guide");
    expect(resource?.resourceType).toBe("url");
    expect(resource?.title).toBe("Guide");

    // Sticky note.
    const sticky = await db.stickies.get("sticky-1");
    expect(sticky?.backgroundColor).toBe("peach");
    expect(sticky?.contentHtml).toBe("<p>Remember the milk</p>");

    // Whiteboard: the Excalidraw scene triple survives a write/read cycle,
    // including the data-URL image file.
    const whiteboard = await db.whiteboards.get("whiteboard-1");
    expect(whiteboard?.projectId).toBe("project-1");
    expect(whiteboard?.elements[0]?.type).toBe("rectangle");
    expect(whiteboard?.appState.viewBackgroundColor).toBe("#fefefe");
    expect(whiteboard?.files["file-1"]?.dataURL).toMatch(
      /^data:image\/png;base64,/,
    );

    // Preview: keyed by projectId (the primary key itself), holding the
    // thumbnail data URL and the freshness stamp.
    const preview = await db.whiteboardPreviews.get("project-1");
    expect(preview?.dataUrl).toMatch(/^data:image\/jpeg;base64,/);
    expect(preview?.updatedAt).toBe(TEST_NOW);

    // Pages: metadata, 1-to-1 document payload, and binary image asset.
    const page = await db.pages.get("page-1");
    expect(page?.title).toBe("Architecture notes");
    expect(page?.logo).toEqual({ type: "emoji", value: "📘" });
    expect(page?.isFavorite).toBe(true);

    const content = await db.pageContents.get("page-1");
    expect(content?.contentText).toBe("Overview\nLocal-first architecture.");

    const asset = await db.pageAssets.get("page-asset-1");
    expect(asset?.name).toBe("diagram.png");
    expect(asset?.mimeType).toBe("image/png");
    expect(new Uint8Array(await asset!.blob.arrayBuffer())).toEqual(
      TEST_PAGE_ASSET_BYTES,
    );

    await db.close();
  });

  it("keeps databases isolated from each other", async () => {
    const dbA = createTestDb();
    const dbB = createTestDb();

    expect(dbA.name).not.toBe(dbB.name);

    await seedTestDb(dbA);

    // A holds the representative project; B, untouched, is its own store —
    // it neither sees A's rows nor shares its name.
    expect(await dbA.projects.get("project-1")).toBeDefined();
    expect(await dbB.projects.get("project-1")).toBeUndefined();

    await dbA.close();
    await dbB.close();
  });

  it("enforces the declared schema's store-level constraints", async () => {
    const db = createTestDb();

    await seedTestDb(db);

    // v2 schema: per-project task numbers are store-enforced unique
    // (&[projectId+number]), so a second task with number 1 in the same
    // project is rejected at the store level.
    const duplicate = makeTask({ id: "task-duplicate", number: 1 });
    await expect(db.tasks.add(duplicate)).rejects.toThrow();

    // v7 schema: the preview store's primary key is projectId itself, so a
    // second preview row for the same project is rejected at the store
    // level — one preview row per project, like the scene row.
    const duplicatePreview = makeWhiteboardPreview({ projectId: "project-1" });
    await expect(db.whiteboardPreviews.add(duplicatePreview)).rejects.toThrow();

    await db.close();
  });

  it("drops legacy credentials while keeping project tasks on upgrade", async () => {
    const name = "github-upgrade-" + crypto.randomUUID();
    const legacy = new Dexie(name);
    legacy.version(11).stores({ githubConnections: "&id", tasks: "&id" });
    await legacy
      .table("githubConnections")
      .put({ id: "account", login: "legacy", token: "old" });
    await legacy.table("tasks").put(makeTask({ id: "keep" }));
    legacy.close();
    const upgraded = new TallyfoxDB(name);
    try {
      expect(await upgraded.githubConnections.count()).toBe(0);
      expect(await upgraded.tasks.get("keep")).toBeDefined();
    } finally {
      await upgraded.delete();
    }
  });

  it("upgrades v8 databases with indexed parentId and preserves existing rows without parentId", async () => {
    const dbName = "tallyfox-v8-upgrade-test";
    const legacyDb = new Dexie(dbName);
    legacyDb.version(8).stores({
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
    await legacyDb.open();
    await legacyDb.table("tasks").add(makeTask({ id: "legacy-parent" }));
    await legacyDb.close();

    const upgradedDb = new TallyfoxDB(dbName);
    await upgradedDb.open();
    expect(upgradedDb.verno).toBe(12);
    const parent = await upgradedDb.tasks.get("legacy-parent");
    expect(parent?.parentId).toBeUndefined();
    expect("parentId" in parent!).toBe(false);

    await upgradedDb.tasks.add(
      makeTask({
        id: "new-child",
        parentId: "legacy-parent",
        number: 2,
      }),
    );
    const children = await upgradedDb.tasks
      .where("parentId")
      .equals("legacy-parent")
      .toArray();
    expect(children.map((task) => task.id)).toEqual(["new-child"]);

    await upgradedDb.close();
    await Dexie.delete(dbName);
  });
});
