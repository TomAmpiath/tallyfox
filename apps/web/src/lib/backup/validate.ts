import { isRealDay } from "../calendar-day";
import {
  isApiPairs,
  isApiAuth,
  isHttpMethod,
} from "@/lib/api-client/validation";
import { isValidBase64DataUrlWithMime } from "@/lib/data-url";
import { STICKY_COLORS, TASK_PRIORITIES } from "@/lib/db/schema";
import { PAGE_IMAGE_ACCEPTED_MIME_TYPES } from "@/lib/pages/image-mime";
import type { BackupDocument, BackupTableName, BackupTables } from "./types";
import { BACKUP_MAX_RESTORABLE_VERSION } from "./types";

type Check = (value: unknown, record?: Record<string, unknown>) => boolean;

const isDay: Check = (value) => typeof value === "string" && isRealDay(value);
const isString: Check = (value) => typeof value === "string";
const isNumber: Check = (value) =>
  typeof value === "number" && Number.isFinite(value);
const isNonNegativeNumber: Check = (value) =>
  isNumber(value) && (value as number) >= 0;
const isBoolean: Check = (value) => typeof value === "boolean";
const isObject: Check = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isArray: Check = Array.isArray;

const isStringArray =
  (values: readonly string[]): Check =>
  (value) =>
    typeof value === "string" && values.includes(value);

const isPageLogo: Check = (value) => {
  if (value === null) return true;
  if (!isObject(value)) return false;
  const record = value as Record<string, unknown>;
  if (record.type === "emoji") {
    return isString(record.value) && (record.value as string).length > 0;
  }
  if (record.type === "icon") {
    return (
      isString(record.name) &&
      (record.name as string).length > 0 &&
      isString(record.color) &&
      (record.color as string).length > 0
    );
  }
  return false;
};

interface FieldSpec {
  field: string;
  check: Check;
  optional?: boolean;
}

function spec(field: string, check: Check, optional = false): FieldSpec {
  return optional ? { field, check, optional } : { field, check };
}

/**
 * Structural row validation, table by table: field presence and primitive
 * types only — the boundary against a corrupted or hand-mangled file.
 * Deliberately NOT checked: cross-row invariants (position ordering,
 * task-number continuity, referenced IDs existing, compound-key shape
 * beyond the two string fields) and anything deep inside Excalidraw scenes.
 * The file was written by this app; structure is what corruption breaks.
 *
 * Enum fields (task priority, sticky color) are checked against their
 * current value sets. This is part of the version contract, not a semantic
 * check: a value outside the set cannot have been written by any build of
 * the same format version, so it is corruption — and rendering an unknown
 * value would fail worse than rejecting the file. Adding a value to either
 * set therefore requires a backup format version bump.
 */
const TABLE_FIELD_SPECS: Record<BackupTableName, FieldSpec[]> = {
  apiCollections: [
    spec("id", isString),
    spec("projectId", isString),
    spec("createdAt", isNumber),
    spec("name", isString),
    spec("updatedAt", isNumber),
  ],
  apiEnvironments: [
    spec("id", isString),
    spec("projectId", isString),
    spec("createdAt", isNumber),
    spec("name", isString),
    spec("variables", isApiPairs),
    spec("updatedAt", isNumber),
  ],
  apiRequests: [
    spec("id", isString),
    spec("projectId", isString),
    spec("createdAt", isNumber),
    spec("name", isString),
    spec("updatedAt", isNumber),
    spec("collectionId", isString),
    spec("method", isHttpMethod),
    spec("url", isString),
    spec("params", isApiPairs),
    spec("headers", isApiPairs),
    spec("auth", isApiAuth),
    spec("bodyType", isStringArray(["none", "json", "text", "form"])),
    spec("body", isString),
  ],
  apiHistory: [
    spec("id", isString),
    spec("projectId", isString),
    spec("createdAt", isNumber),
    spec("requestId", isString),
    spec("method", isHttpMethod),
    spec("url", isString),
    spec("status", isNumber),
    spec("statusText", isString),
    spec("headers", isApiPairs),
    spec("body", isString),
    spec("duration", isNonNegativeNumber),
    spec("size", isNonNegativeNumber),
    spec("truncated", isBoolean),
  ],
  projects: [
    spec("id", isString),
    spec("name", isString),
    spec("slug", isString),
    spec("icon", isString),
    spec("position", isNumber),
    spec("lastTaskNumber", isNumber),
    spec("description", isString, true),
    spec("blockParentCompletion", isBoolean, true),
    spec("createdAt", isNumber),
    spec("updatedAt", isNumber),
  ],
  columns: [
    spec("id", isString),
    spec("projectId", isString),
    spec("name", isString),
    spec("slug", isString),
    spec("position", isNumber),
    spec("isFinal", isBoolean),
    spec("createdAt", isNumber),
    spec("updatedAt", isNumber),
  ],
  tasks: [
    spec("id", isString),
    spec("projectId", isString),
    spec("columnId", isString),
    spec("status", isString),
    spec("parentId", isString, true),
    spec("title", isString),
    spec("description", isString),
    spec("position", isNumber),
    spec("number", isNumber),
    spec("priority", isStringArray(TASK_PRIORITIES)),
    spec("startDate", isDay, true),
    spec("dueDate", isDay, true),
    // Archive stamp (epoch ms): absent on pre-feature backups and active
    // tasks alike, a finite number when present. Wrong type = corruption.
    spec("archivedAt", isNumber, true),
    spec("createdAt", isNumber),
    spec("updatedAt", isNumber),
  ],
  labels: [
    spec("id", isString),
    spec("projectId", isString),
    spec("name", isString),
    spec("color", isString),
    spec("createdAt", isNumber),
    spec("updatedAt", isNumber),
  ],
  taskLabels: [spec("taskId", isString), spec("labelId", isString)],
  taskResources: [
    spec("id", isString),
    spec("taskId", isString),
    spec("resourceType", isString),
    spec("externalId", isString),
    spec("url", isString),
    spec("title", (value) => value === null || isString(value)),
    spec("createdAt", isNumber),
    spec("updatedAt", isNumber),
  ],
  stickies: [
    spec("id", isString),
    spec("contentHtml", isString),
    spec("backgroundColor", isStringArray(STICKY_COLORS)),
    spec("position", isNumber),
    spec("createdAt", isNumber),
    spec("updatedAt", isNumber),
  ],
  whiteboards: [
    spec("id", isString),
    spec("projectId", isString),
    spec("elements", isArray),
    spec("appState", isObject),
    spec("files", isObject),
    spec("createdAt", isNumber),
    spec("updatedAt", isNumber),
  ],
  whiteboardPreviews: [
    spec("projectId", isString),
    spec("dataUrl", isString),
    spec("updatedAt", isNumber),
  ],
  pages: [
    spec("id", isString),
    spec("projectId", isString),
    spec("title", isString),
    spec("logo", isPageLogo),
    spec("isFavorite", isBoolean),
    spec("isLocked", isBoolean),
    spec("archivedAt", isNumber, true),
    spec("createdAt", isNumber),
    spec("updatedAt", isNumber),
  ],
  pageContents: [
    spec("pageId", isString),
    spec("projectId", isString),
    spec("contentJson", isObject),
    spec("contentText", isString),
  ],
  pageAssets: [
    spec("id", isString),
    spec("pageId", isString),
    spec("projectId", isString),
    spec("name", isString),
    spec("mimeType", isStringArray(PAGE_IMAGE_ACCEPTED_MIME_TYPES)),
    spec("size", isNonNegativeNumber),
    spec("dataUrl", (value, record) =>
      isValidBase64DataUrlWithMime(
        value,
        PAGE_IMAGE_ACCEPTED_MIME_TYPES,
        typeof record?.mimeType === "string" ? record.mimeType : undefined,
      ),
    ),
    spec("createdAt", isNumber),
  ],
};

/**
 * Reject a document whose format version is newer than this app can
 * restore. Older versions are accepted — their missing tables read as
 * empty and their older row shapes must still pass today's structural
 * checks, which is the migration contract: a version bump here is only
 * allowed alongside a validator that still accepts every older version's
 * rows. The cap is the newest restorable version: a v2 file (the encrypted
 * envelope) is restorable, a plain writer still stamps v1.
 */
export function assertSupportedBackupVersion(document: {
  version: number;
}): void {
  if (document.version > BACKUP_MAX_RESTORABLE_VERSION) {
    throw new Error(
      "This backup was made by a newer version of tallyfox — update the app first, then restore.",
    );
  }
}

/**
 * Throw if any row in the document fails its table's structural checks.
 * Runs before any database write, so a corrupt file can never reach the
 * restore transaction.
 */
export function assertValidBackupTables(tables: BackupTables): void {
  for (const [tableName, fields] of Object.entries(TABLE_FIELD_SPECS) as [
    BackupTableName,
    FieldSpec[],
  ][]) {
    const rows = tables[tableName] as unknown[];
    rows.forEach((row, index) => {
      if (typeof row !== "object" || row === null || Array.isArray(row)) {
        throw new Error(
          `This backup is corrupted — table "${tableName}", row ${index + 1} is not a valid row.`,
        );
      }
      const record = row as Record<string, unknown>;
      for (const { field, check, optional } of fields) {
        const value = record[field];
        if (optional && value === undefined) continue;
        if (!check(value, record)) {
          throw new Error(
            `This backup is corrupted — table "${tableName}", row ${index + 1} has an invalid "${field}" field.`,
          );
        }
      }
    });
  }
}

/**
 * Full structural gate for a parsed document: version policy first (a newer
 * file must be rejected regardless of its contents), then row structure.
 */
export function assertValidBackupDocument(document: BackupDocument): void {
  assertSupportedBackupVersion(document);
  assertValidBackupTables(document.tables);
}
