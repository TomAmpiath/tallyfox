import { describe, expect, it } from "vitest";
import { createBackupDocument } from "./create";
import {
  applyBackupDocument,
  backupTableCounts,
  parseBackupDocument,
} from "./apply";
import { boardFiltersStorageKey } from "../storage/project-storage";
import { getWhiteboard, saveWhiteboardScene } from "../db/whiteboards";
import { serializeBackupDocument } from "./serialize";
import { assertValidBackupDocument } from "./validate";
import {
  buildTestContents,
  createMemoryStorage,
  createTestDb,
  makePage,
  makePageAsset,
  makePageContent,
  makeProject,
  makeTask,
  makeWhiteboardPreview,
  seedTestDb,
  TEST_NOW,
  TEST_PAGE_ASSET_BYTES,
  type TestDbContents,
} from "../db/test-db";

/** A populated workspace distinct from buildTestContents(): extra rows the
 * round-trip target must NOT retain after a replace-all restore. */
function buildOtherContents(): TestDbContents {
  const contents = buildTestContents(TEST_NOW + 60_000);
  contents.projects.push({
    ...contents.projects[0],
    id: "project-extra",
    name: "Extra project",
    slug: "EP",
    position: 1,
  });
  contents.stickies.push({
    ...contents.stickies[0],
    id: "sticky-extra",
    position: 1,
  });
  contents.tasks.push(
    makeTask({
      id: "task-extra",
      number: 9,
      createdAt: TEST_NOW + 60_000,
      updatedAt: TEST_NOW + 60_000,
    }),
  );
  // A preview only the target has: a replace-all restore must evict it.
  contents.whiteboardPreviews.push(
    makeWhiteboardPreview({ projectId: "project-extra" }),
  );
  // Pages, contents, and assets only the target has: restore must evict them.
  contents.pages.push(
    makePage({
      id: "page-extra",
      projectId: "project-extra",
      title: "Extra page",
      createdAt: TEST_NOW + 60_000,
      updatedAt: TEST_NOW + 60_000,
    }),
  );
  contents.pageContents.push(
    makePageContent({
      pageId: "page-extra",
      projectId: "project-extra",
      contentText: "Extra body",
    }),
  );
  contents.pageAssets.push(
    makePageAsset({
      id: "page-asset-extra",
      pageId: "page-extra",
      projectId: "project-extra",
      name: "extra.webp",
      blob: new Blob([new Uint8Array([1, 2, 3, 4])], { type: "image/webp" }),
      createdAt: TEST_NOW + 60_000,
    }),
  );
  return contents;
}

async function normalizeAssets(assets: TestDbContents["pageAssets"]) {
  return Promise.all(
    assets.map(async ({ blob, ...rest }) => ({
      ...rest,
      blobType: blob.type,
      blobSize: blob.size,
      bytes: Array.from(new Uint8Array(await blob.arrayBuffer())),
    })),
  );
}

async function readAllTables(db: Parameters<typeof applyBackupDocument>[0]) {
  return {
    projects: await db.projects.toArray(),
    columns: await db.columns.toArray(),
    tasks: await db.tasks.toArray(),
    labels: await db.labels.toArray(),
    taskLabels: await db.taskLabels.toArray(),
    taskResources: await db.taskResources.toArray(),
    stickies: await db.stickies.toArray(),
    whiteboards: await db.whiteboards.toArray(),
    whiteboardPreviews: await db.whiteboardPreviews.toArray(),
    pages: await db.pages.toArray(),
    pageContents: await db.pageContents.toArray(),
    pageAssets: await normalizeAssets(await db.pageAssets.toArray()),
  };
}

async function normalizeContents(contents: TestDbContents) {
  return {
    projects: contents.projects,
    columns: contents.columns,
    tasks: contents.tasks,
    labels: contents.labels,
    taskLabels: contents.taskLabels,
    taskResources: contents.taskResources,
    stickies: contents.stickies,
    whiteboards: contents.whiteboards,
    whiteboardPreviews: contents.whiteboardPreviews,
    pages: contents.pages,
    pageContents: contents.pageContents,
    pageAssets: await normalizeAssets(contents.pageAssets),
  };
}

describe("parseBackupDocument", () => {
  it("rejects text that is not JSON at all", () => {
    expect(() => parseBackupDocument("this is not json")).toThrow(
      /not valid JSON/,
    );
  });

  it("rejects JSON without the tallyfox backup format identifier", () => {
    expect(() => parseBackupDocument('{"foo": 1}')).toThrow(/tallyfox backup/);
    expect(() => parseBackupDocument('{"format": "other-app"}')).toThrow(
      /tallyfox backup/,
    );
  });

  it("parses a serialized document back to an equal document", async () => {
    const db = createTestDb();
    await seedTestDb(db);
    const document = await createBackupDocument(db);

    const parsed = parseBackupDocument(serializeBackupDocument(document));

    expect(parsed).toEqual(document);
    const legacy = JSON.stringify({ ...document, format: "nanoboard-backup" });
    expect(parseBackupDocument(legacy)).toEqual(document);
    await db.close();
  });

  it("tolerates a file missing known tables and ignores unknown ones", () => {
    const parsed = parseBackupDocument(
      JSON.stringify({
        format: "tallyfox-backup",
        version: 1,
        tables: {
          projects: [],
          stickies: [
            {
              id: "sticky-1",
              contentHtml: "<p>Remember the milk</p>",
              backgroundColor: "peach",
              position: 0,
              createdAt: 0,
              updatedAt: 0,
            },
          ],
          brandNewTable: [{ id: "x" }],
        },
      }),
    );

    expect(parsed.tables.projects).toEqual([]);
    expect(parsed.tables.stickies).toEqual([
      {
        id: "sticky-1",
        contentHtml: "<p>Remember the milk</p>",
        backgroundColor: "peach",
        position: 0,
        createdAt: 0,
        updatedAt: 0,
      },
    ]);
    expect(parsed.tables.tasks).toEqual([]);
    expect(parsed.tables.whiteboardPreviews).toEqual([]);
    expect(parsed.tables.pages).toEqual([]);
    expect(parsed.tables.pageContents).toEqual([]);
    expect(parsed.tables.pageAssets).toEqual([]);
    expect(Object.keys(parsed.tables)).not.toContain("brandNewTable");
  });

  it.each([
    [
      "a table that is not a list",
      { tasks: {} },
      /"tasks" table is not a list/,
    ],
    [
      "a pages table that is not a list",
      { pages: {} },
      /"pages" table is not a list/,
    ],
    ["a tables map that is a list", [], /no data tables/],
  ])("rejects %s instead of reading it as empty", (_label, tables, message) => {
    expect(() =>
      parseBackupDocument(
        JSON.stringify({ format: "tallyfox-backup", version: 1, tables }),
      ),
    ).toThrow(message);
  });

  it("rejects a non-integer format version", () => {
    expect(() =>
      parseBackupDocument(
        JSON.stringify({ format: "tallyfox-backup", version: Number.NaN }),
      ),
    ).toThrow(/no format version/);
  });
});

describe("backupTableCounts", () => {
  it("counts rows per table", async () => {
    const db = createTestDb();
    const contents = buildTestContents();
    await seedTestDb(db, contents);
    const document = await createBackupDocument(db);

    expect(backupTableCounts(document)).toEqual({
      apiCollections: 0,
      apiRequests: 0,
      apiEnvironments: 0,
      apiHistory: 0,

      projects: 1,
      columns: 3,
      tasks: 2,
      labels: 2,
      taskLabels: 1,
      taskResources: 1,
      stickies: 1,
      whiteboards: 1,
      whiteboardPreviews: 1,
      pages: 1,
      pageContents: 1,
      pageAssets: 1,
    });

    await db.close();
  });
});

describe("applyBackupDocument", () => {
  it("round-trips: export from one database, restore into another, identical state including binary pageAssets", async () => {
    const source = createTestDb();
    const contents = buildTestContents();
    await seedTestDb(source, contents);
    const document = await createBackupDocument(source);
    const text = serializeBackupDocument(document);

    const target = createTestDb();
    await seedTestDb(target, buildOtherContents());
    await applyBackupDocument(target, parseBackupDocument(text));

    expect(await readAllTables(target)).toEqual(
      await normalizeContents(contents),
    );
    const restoredAsset = await target.pageAssets.get("page-asset-1");
    expect(restoredAsset?.blob).toBeInstanceOf(Blob);
    expect(new Uint8Array(await restoredAsset!.blob.arrayBuffer())).toEqual(
      TEST_PAGE_ASSET_BYTES,
    );

    await source.close();
    await target.close();
  });

  it("round-trips archive state: backup → restore → backup preserves archivedAt on tasks and pages", async () => {
    const source = createTestDb();
    const contents = buildTestContents();
    contents.tasks[0] = { ...contents.tasks[0], archivedAt: TEST_NOW + 7 };
    contents.pages[0] = { ...contents.pages[0], archivedAt: TEST_NOW + 11 };
    await seedTestDb(source, contents);
    const first = await createBackupDocument(source);
    const text = serializeBackupDocument(first);

    const target = createTestDb();
    await seedTestDb(target, buildOtherContents());
    await applyBackupDocument(target, parseBackupDocument(text));
    const second = await createBackupDocument(target);

    // The re-exported document's rows are byte-identical to the original export.
    expect(second.tables.tasks).toEqual(first.tables.tasks);
    expect(second.tables.tasks[0]?.archivedAt).toBe(TEST_NOW + 7);
    expect(second.tables.tasks[1]?.archivedAt).toBeUndefined();
    expect(second.tables.pages).toEqual(first.tables.pages);
    expect(second.tables.pages[0]?.archivedAt).toBe(TEST_NOW + 11);
    expect(second.tables.pageAssets).toEqual(first.tables.pageAssets);

    await source.close();
    await target.close();
  });

  it("restores a pre-feature backup whose task rows lack archivedAt", async () => {
    const source = createTestDb();
    const contents = buildTestContents();
    await seedTestDb(source, contents);
    const document = await createBackupDocument(source);
    // A backup produced before archiving existed: the field is simply
    // absent from every task row.
    const legacyText = JSON.stringify({
      ...document,
      tables: {
        ...document.tables,
        tasks: document.tables.tasks.map((task) => {
          const row = { ...task };
          delete row.archivedAt;
          return row;
        }),
      },
    });

    const target = createTestDb();
    await seedTestDb(target, buildOtherContents());
    await applyBackupDocument(target, parseBackupDocument(legacyText));

    expect(await readAllTables(target)).toEqual(
      await normalizeContents(contents),
    );

    await source.close();
    await target.close();
  });

  it("round-trips tasks.parentId and projects.blockParentCompletion verbatim across create -> validate -> apply", async () => {
    const source = createTestDb();
    const contents = buildTestContents();
    contents.projects = [
      { ...contents.projects[0]!, blockParentCompletion: true },
      makeProject({
        id: "project-2",
        name: "Casual project",
        slug: "CP",
        position: 1,
        lastTaskNumber: 0,
        blockParentCompletion: false,
      }),
    ];
    contents.tasks = [
      contents.tasks[0]!,
      { ...contents.tasks[1]!, parentId: contents.tasks[0]!.id },
    ];
    await seedTestDb(source, contents);

    const exported = await createBackupDocument(source);
    const parsed = parseBackupDocument(serializeBackupDocument(exported));
    expect(() => assertValidBackupDocument(parsed)).not.toThrow();

    const target = createTestDb();
    await seedTestDb(target, buildOtherContents());
    await applyBackupDocument(target, parsed);

    expect(await readAllTables(target)).toEqual(
      await normalizeContents(contents),
    );
    const restoredParent = await target.tasks.get("task-1");
    const restoredSubtask = await target.tasks.get("task-2");
    expect("parentId" in restoredParent!).toBe(false);
    expect(restoredSubtask?.parentId).toBe("task-1");
    expect(
      await target.tasks.where("parentId").equals("task-1").toArray(),
    ).toEqual([restoredSubtask]);
    expect(
      (await target.projects.get("project-1"))?.blockParentCompletion,
    ).toBe(true);
    expect(
      (await target.projects.get("project-2"))?.blockParentCompletion,
    ).toBe(false);

    const reexported = await createBackupDocument(target);
    expect(reexported.tables.projects).toEqual(exported.tables.projects);
    expect(reexported.tables.tasks).toEqual(exported.tables.tasks);

    await source.close();
    await target.close();
  });

  it("restores a legacy backup omitting tasks.parentId and projects.blockParentCompletion cleanly", async () => {
    const source = createTestDb();
    const contents = buildTestContents();
    await seedTestDb(source, contents);
    const document = await createBackupDocument(source);

    const legacyText = JSON.stringify({
      ...document,
      tables: {
        ...document.tables,
        projects: document.tables.projects.map((project) => {
          const row = { ...project };
          delete row.blockParentCompletion;
          return row;
        }),
        tasks: document.tables.tasks.map((task) => {
          const row = { ...task };
          delete row.parentId;
          return row;
        }),
      },
    });

    const parsed = parseBackupDocument(legacyText);
    expect(() => assertValidBackupDocument(parsed)).not.toThrow();

    const target = createTestDb();
    await seedTestDb(target, buildOtherContents());
    await applyBackupDocument(target, parsed);

    expect(await readAllTables(target)).toEqual(
      await normalizeContents(contents),
    );
    for (const task of await target.tasks.toArray()) {
      expect("parentId" in task).toBe(false);
    }
    for (const project of await target.projects.toArray()) {
      expect(project.blockParentCompletion).toBeUndefined();
    }

    await source.close();
    await target.close();
  });

  it("rejects a document with a mistyped archivedAt before writing anything", async () => {
    const source = createTestDb();
    await seedTestDb(source);
    const document = await createBackupDocument(source);
    (document.tables.tasks[0] as { archivedAt: unknown }).archivedAt =
      "yesterday";

    const target = createTestDb();
    const original = buildOtherContents();
    await seedTestDb(target, original);

    await expect(applyBackupDocument(target, document)).rejects.toThrow(
      /corrupted[\s\S]*"tasks", row 1[\s\S]*"archivedAt"/,
    );

    // The gate runs before the restore transaction: the database is untouched.
    expect(await readAllTables(target)).toEqual(
      await normalizeContents(original),
    );

    await source.close();
    await target.close();
  });

  it("rejects a document with a mistyped parentId or blockParentCompletion before writing anything", async () => {
    const source = createTestDb();
    await seedTestDb(source);

    const badParentDoc = await createBackupDocument(source);
    (badParentDoc.tables.tasks[0] as { parentId: unknown }).parentId = 42;

    const badProjectDoc = await createBackupDocument(source);
    (
      badProjectDoc.tables.projects[0] as { blockParentCompletion: unknown }
    ).blockParentCompletion = "true";

    const target = createTestDb();
    const original = buildOtherContents();
    await seedTestDb(target, original);

    await expect(applyBackupDocument(target, badParentDoc)).rejects.toThrow(
      /corrupted[\s\S]*"tasks", row 1[\s\S]*"parentId"/,
    );
    await expect(applyBackupDocument(target, badProjectDoc)).rejects.toThrow(
      /corrupted[\s\S]*"projects", row 1[\s\S]*"blockParentCompletion"/,
    );

    expect(await readAllTables(target)).toEqual(
      await normalizeContents(original),
    );

    await source.close();
    await target.close();
  });

  it("rejects a document with a malformed pageAssets dataUrl before touching the database", async () => {
    const source = createTestDb();
    await seedTestDb(source);
    const document = await createBackupDocument(source);
    document.tables.pageAssets[0] = {
      ...document.tables.pageAssets[0]!,
      dataUrl: "data:image/png;base64,NOT_VALID_BASE64!",
    };

    const target = createTestDb();
    const original = buildOtherContents();
    await seedTestDb(target, original);

    await expect(applyBackupDocument(target, document)).rejects.toThrow(
      /corrupted[\s\S]*"pageAssets", row 1[\s\S]*"dataUrl"/,
    );

    expect(await readAllTables(target)).toEqual(
      await normalizeContents(original),
    );

    await source.close();
    await target.close();
  });

  it.each([
    [
      "image/svg+xml payload with matching mimeType",
      "image/svg+xml",
      "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+",
    ],
    [
      "text/html payload with matching mimeType",
      "text/html",
      "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
    ],
    [
      "image/svg+xml dataUrl disguised under image/png mimeType",
      "image/png",
      "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+",
    ],
    [
      "text/html dataUrl disguised under image/png mimeType",
      "image/png",
      "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
    ],
  ])(
    "rejects unsafe %s in pageAssets before any database write",
    async (_label, mimeType, dataUrl) => {
      const source = createTestDb();
      await seedTestDb(source);
      const document = await createBackupDocument(source);
      document.tables.pageAssets[0] = {
        ...document.tables.pageAssets[0]!,
        mimeType,
        dataUrl,
      };

      const target = createTestDb();
      const original = buildOtherContents();
      await seedTestDb(target, original);

      await expect(applyBackupDocument(target, document)).rejects.toThrow(
        /corrupted[\s\S]*"pageAssets", row 1/,
      );

      expect(await readAllTables(target)).toEqual(
        await normalizeContents(original),
      );

      await source.close();
      await target.close();
    },
  );

  it("restores over a populated app, removing rows the backup doesn't contain", async () => {
    const source = createTestDb();
    const contents = buildTestContents();
    await seedTestDb(source, contents);
    const document = await createBackupDocument(source);

    const target = createTestDb();
    await seedTestDb(target, buildOtherContents());
    await applyBackupDocument(target, document);

    // The extra rows unique to the target are gone, and the target now
    // matches the source exactly.
    expect(await target.projects.get("project-extra")).toBeUndefined();
    expect(await target.stickies.get("sticky-extra")).toBeUndefined();
    expect(await target.tasks.get("task-extra")).toBeUndefined();
    expect(
      await target.whiteboardPreviews.get("project-extra"),
    ).toBeUndefined();
    expect(await target.pages.get("page-extra")).toBeUndefined();
    expect(await target.pageContents.get("page-extra")).toBeUndefined();
    expect(await target.pageAssets.get("page-asset-extra")).toBeUndefined();
    expect(await target.projects.count()).toBe(1);
    expect(await target.tasks.count()).toBe(2);
    expect(await target.stickies.count()).toBe(1);
    expect(await target.pages.count()).toBe(1);
    expect(await target.pageContents.count()).toBe(1);
    expect(await target.pageAssets.count()).toBe(1);
    // Previews are replaced wholesale like every other table: the target's
    // stale row (older timestamp) is gone, the backup's row is all that's left.
    expect(await target.whiteboardPreviews.toArray()).toEqual(
      contents.whiteboardPreviews,
    );

    await source.close();
    await target.close();
  });

  it("leaves the database untouched when a row fails a store-level constraint", async () => {
    const source = createTestDb();
    await seedTestDb(source);
    const document = await createBackupDocument(source);
    // Corrupt the document: a second task reusing task-1's per-project
    // number violates the store-enforced unique [projectId+number] index.
    document.tables.tasks.push(makeTask({ id: "task-duplicate", number: 1 }));

    const target = createTestDb();
    const original = buildOtherContents();
    await seedTestDb(target, original);

    await expect(applyBackupDocument(target, document)).rejects.toThrow();

    // Atomic: nothing was wiped, nothing was half-inserted.
    expect(await readAllTables(target)).toEqual(
      await normalizeContents(original),
    );

    await source.close();
    await target.close();
  });

  it("leaves the database untouched when two preview rows share a project", async () => {
    const source = createTestDb();
    await seedTestDb(source);
    const document = await createBackupDocument(source);
    // Corrupt the document: a second preview for the same project violates
    // the store-enforced primary key on projectId.
    document.tables.whiteboardPreviews.push(
      makeWhiteboardPreview({
        projectId: "project-1",
        updatedAt: TEST_NOW + 1,
      }),
    );

    const target = createTestDb();
    const original = buildOtherContents();
    await seedTestDb(target, original);

    await expect(applyBackupDocument(target, document)).rejects.toThrow();

    expect(await readAllTables(target)).toEqual(
      await normalizeContents(original),
    );

    await source.close();
    await target.close();
  });

  it("rejects a structurally broken document before writing anything", async () => {
    const source = createTestDb();
    await seedTestDb(source);
    const document = await createBackupDocument(source);
    // A structural break the parser would have caught: the apply path must
    // not trust its caller to have parsed the file first.
    (document.tables.whiteboardPreviews[0] as { dataUrl: unknown }).dataUrl =
      42;

    const target = createTestDb();
    const original = buildOtherContents();
    await seedTestDb(target, original);

    await expect(applyBackupDocument(target, document)).rejects.toThrow(
      /corrupted[\s\S]*"whiteboardPreviews", row 1[\s\S]*"dataUrl"/,
    );

    expect(await readAllTables(target)).toEqual(
      await normalizeContents(original),
    );

    await source.close();
    await target.close();
  });

  it("restores an empty backup into a populated app, wiping it", async () => {
    const empty = parseBackupDocument(
      JSON.stringify({ format: "tallyfox-backup", version: 1, tables: {} }),
    );

    const target = createTestDb();
    await seedTestDb(target);
    await applyBackupDocument(target, empty);

    for (const table of [
      target.projects,
      target.columns,
      target.tasks,
      target.labels,
      target.taskLabels,
      target.taskResources,
      target.stickies,
      target.whiteboards,
      target.whiteboardPreviews,
      target.pages,
      target.pageContents,
      target.pageAssets,
    ]) {
      expect(await table.count()).toBe(0);
    }

    await target.close();
  });

  it("applies a legacy pre-Pages v1 backup without pages tables, leaving page tables empty", async () => {
    // A backup produced before Pages existed: only the original 9 tables are
    // present in the file.
    const source = createTestDb();
    await seedTestDb(source, buildTestContents());
    const document = await createBackupDocument(source);
    const legacyTables: Record<string, unknown> = { ...document.tables };
    delete legacyTables.pages;
    delete legacyTables.pageContents;
    delete legacyTables.pageAssets;
    const legacyText = JSON.stringify({ ...document, tables: legacyTables });

    const target = createTestDb();
    await seedTestDb(target, buildOtherContents());
    const parsed = parseBackupDocument(legacyText);
    await applyBackupDocument(target, parsed);

    expect(await target.projects.toArray()).toEqual(parsed.tables.projects);
    expect(await target.whiteboards.toArray()).toEqual(
      parsed.tables.whiteboards,
    );
    expect(await target.pages.count()).toBe(0);
    expect(await target.pageContents.count()).toBe(0);
    expect(await target.pageAssets.count()).toBe(0);

    await source.close();
    await target.close();
  });

  it("applies a legacy backup without a previews table, leaving previews empty", async () => {
    // A backup produced before previews existed: the envelope carries the
    // older table set, everything else identical.
    const source = createTestDb();
    await seedTestDb(source, buildTestContents());
    const document = await createBackupDocument(source);
    const legacyTables: Record<string, unknown> = { ...document.tables };
    delete legacyTables.whiteboardPreviews;
    const legacyText = JSON.stringify({ ...document, tables: legacyTables });

    const target = createTestDb();
    await seedTestDb(target, buildOtherContents());
    const parsed = parseBackupDocument(legacyText);
    await applyBackupDocument(target, parsed);

    // The workspace rows restore; the preview store reads as empty, so
    // legacy boards fall back to the placeholder path.
    expect(await target.projects.toArray()).toEqual(parsed.tables.projects);
    expect(await target.whiteboards.toArray()).toEqual(
      parsed.tables.whiteboards,
    );
    expect(await target.whiteboardPreviews.count()).toBe(0);

    await source.close();
    await target.close();
  });

  it("sweeps per-project board filters and clears whiteboard row-identity cache on apply", async () => {
    const source = createTestDb();
    await seedTestDb(source, buildTestContents());
    const document = await createBackupDocument(source);

    const target = createTestDb();
    await seedTestDb(target, buildOtherContents());
    // Prime whiteboard cache on target with a different row id for project-1.
    await target.whiteboards.clear();
    await target.whiteboards.add({
      id: "stale-wb-id",
      projectId: "project-1",
      elements: [],
      appState: {},
      files: {},
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    });
    expect((await getWhiteboard(target, "project-1"))?.id).toBe("stale-wb-id");

    const storage = createMemoryStorage({
      [boardFiltersStorageKey("project-extra")]: JSON.stringify({
        labels: ["x"],
      }),
      "tallyfox-theme": "dark",
    });

    await applyBackupDocument(target, document, { storage });

    // Per-project filters swept; global prefs survive.
    expect(storage.entries.has(boardFiltersStorageKey("project-extra"))).toBe(
      false,
    );
    expect(storage.entries.get("tallyfox-theme")).toBe("dark");

    // Saving a whiteboard scene after restore must NOT resurrect `stale-wb-id`.
    await saveWhiteboardScene(target, "project-1", {
      elements: [],
      appState: {},
      files: {},
    });
    expect(
      (await target.whiteboards.where("projectId").equals("project-1").first())
        ?.id,
    ).toBe("whiteboard-1");

    await source.close();
    await target.close();
  });
});
