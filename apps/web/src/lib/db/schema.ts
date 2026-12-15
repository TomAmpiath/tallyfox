// Client-side data shapes.
// (no workspace, auth/session, or user references). Timestamps are epoch
// milliseconds; start/due dates stay `yyyy-mm-dd` strings so board/list/calendar
// grouping works unchanged.
//
// Excalidraw and TipTap types arrive through type-only imports: they are erased
// at build time, so heavy editors stay out of every bundle that only needs the
// row shape (only lazy editor chunks import the libraries at runtime).
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { JSONContent } from "@tiptap/core";

export const TASK_PRIORITIES = [
  "no-priority",
  "low",
  "medium",
  "high",
  "urgent",
] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

declare const columnSlugBrand: unique symbol;
/** Stable column identity; branded so slugs can't mix with display names. */
export type ColumnSlug = string & { readonly [columnSlugBrand]: true };

/** Central brand assertion: the single place a plain string becomes a slug. */
export function columnSlug(value: string): ColumnSlug {
  return value as ColumnSlug;
}

declare const dueDateBrand: unique symbol;
/** Calendar-day string in `yyyy-mm-dd` form. */
export type DueDateString = string & { readonly [dueDateBrand]: true };

declare const startDateBrand: unique symbol;
/** Calendar-day string in `yyyy-mm-dd` form; never after the task's dueDate. */
export type StartDateString = string & { readonly [startDateBrand]: true };

/** Central brand assertion: the single place a plain string becomes a start date. */
export function startDate(value: string): StartDateString {
  return value as StartDateString;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon: string;
  position: number;
  lastTaskNumber: number;
  /** When true, blocks moving a parent task into a final column while subtasks remain incomplete. */
  blockParentCompletion?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Column {
  id: string;
  projectId: string;
  name: string;
  /** Stable identity (e.g. "to-do"); display name may change freely. */
  slug: ColumnSlug;
  position: number;
  isFinal: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Task {
  id: string;
  projectId: string;
  columnId: string;
  /** Mirrors the parent column's slug; always written in sync with columnId. */
  status: ColumnSlug;
  /** Optional same-project parent task id; absent means top-level / standalone. */
  parentId?: string;
  title: string;
  description: string;
  position: number;
  /** Per-project sequential number, allocated from project.lastTaskNumber. */
  number: number;
  priority: TaskPriority;
  /** ISO date string (yyyy-mm-dd) */
  startDate?: StartDateString;
  /** ISO date string (yyyy-mm-dd) */
  dueDate?: DueDateString;
  /**
   * Soft-archive stamp (epoch ms); absent means active. Like the dates,
   * unindexed and optional — no version bump, no row migration.
   */
  archivedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Label {
  id: string;
  /** Palette scope: labels belong to exactly one project. */
  projectId: string;
  name: string;
  /** One of the LABEL_COLORS values. */
  color: string;
  createdAt: number;
  updatedAt: number;
}

export interface TaskLabel {
  /** Assignment join; the compound key makes re-attach a store-level no-op. */
  taskId: string;
  labelId: string;
}

export interface TaskResource {
  id: string;
  taskId: string;
  /**
   * The type of the resource, e.g. "url" for manual links.
   * integration columns, which cannot exist without a server.
   */
  resourceType: string;
  /** Mirrors `url` for manual links; display fallback. */
  externalId: string;
  url: string;
  title: string | null;
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_PROJECT_ICON = "Layout";

export const DEFAULT_COLUMNS: {
  name: string;
  slug: ColumnSlug;
  position: number;
  isFinal: boolean;
}[] = [
  { name: "Backlog", slug: columnSlug("backlog"), position: 0, isFinal: false },
  { name: "To Do", slug: columnSlug("to-do"), position: 1, isFinal: false },
  {
    name: "In Progress",
    slug: columnSlug("in-progress"),
    position: 2,
    isFinal: false,
  },
  {
    name: "In Review",
    slug: columnSlug("in-review"),
    position: 3,
    isFinal: false,
  },
  { name: "Completed", slug: columnSlug("done"), position: 4, isFinal: true },
];

export const STICKY_COLORS = [
  "gray",
  "peach",
  "pink",
  "orange",
  "green",
  "light-blue",
  "dark-blue",
  "purple",
] as const;

export type StickyColorKey = (typeof STICKY_COLORS)[number];

export interface Sticky {
  id: string;
  contentHtml: string;
  backgroundColor: StickyColorKey;
  position: number;
  createdAt: number;
  updatedAt: number;
}

/**
 * One freeform whiteboard scene per project. `elements`/`appState`/`files` are
 * Excalidraw's scene triple, persisted together in this single row so a save
 * can never leave elements referencing files that didn't persist (which is why
 * none of the reference app's split-file-store machinery applies here).
 */
export interface Whiteboard {
  id: string;
  projectId: string;
  /** Non-deleted elements only; deleted ones are stripped before persisting. */
  elements: readonly ExcalidrawElement[];
  /** Sanitized to the durable whitelist (no selection/dialog/cursor state). */
  appState: Partial<AppState>;
  /** Image files by FileId (data URLs), pruned to live canvas references. */
  files: BinaryFiles;
  createdAt: number;
  updatedAt: number;
}

/**
 * Lightweight per-project whiteboard preview: the "has content" index the
 * gallery lists from, deliberately kept apart from the multi-MB scene rows.
 * A project has at most one preview row (the primary key on projectId), and
 * it exists only while the project's saved scene holds at least one
 * non-deleted element: content-ful save flushes upsert it, emptied-canvas
 * flushes and project deletion remove it. Rows may carry an empty `dataUrl`
 * until a rendered thumbnail is stored for them.
 */
export interface WhiteboardPreview {
  /** Primary key; one preview per project, mirroring the scene row. */
  projectId: string;
  /** Thumbnail data URL; empty until a rendered thumbnail is stored. */
  dataUrl: string;
  /** Epoch ms of the last content-ful save; gallery ordering + staleness. */
  updatedAt: number;
}

/** Discriminated logo chosen for a page header and list row. */
export type PageLogo =
  | { type: "emoji"; value: string }
  | { type: "icon"; name: string; color: string };

/**
 * Lightweight per-project page metadata (~200 bytes). Deliberately kept apart
 * from `PageContent` and `PageAsset` so list views and breadcrumb switchers
 * never structured-clone document ASTs or image blobs.
 */
export interface Page {
  id: string;
  projectId: string;
  /** Empty string for untitled pages; UI renders a localized "Untitled" fallback. */
  title: string;
  logo: PageLogo | null;
  isFavorite: boolean;
  isLocked: boolean;
  /** Soft-archive stamp (epoch ms); absent means active. */
  archivedAt?: number;
  createdAt: number;
  updatedAt: number;
}

/**
 * Document payload for a Page, keyed 1-to-1 by `pageId`. Loaded only for the
 * mounted editor and scanned by `projectId` only when list search is active.
 */
export interface PageContent {
  /** Primary key; 1-to-1 with Page.id. */
  pageId: string;
  projectId: string;
  /** Lossless TipTap JSONContent document AST. */
  contentJson: JSONContent;
  /** Normalized plain text derived from contentJson for search and stats. */
  contentText: string;
}

/**
 * Binary image asset owned by a Page. Stored as a raw Blob and referenced by
 * `assetId` inside `PageContent.contentJson` rather than inlined as base64.
 */
export interface PageAsset {
  id: string;
  pageId: string;
  projectId: string;
  name: string;
  mimeType: string;
  size: number;
  blob: Blob;
  createdAt: number;
}

export const HTTP_METHODS = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];
export interface ApiPair {
  name: string;
  value: string;
  enabled: boolean;
}
export interface ApiAuth {
  type: "none" | "bearer" | "basic";
  token: string;
  username: string;
  password: string;
}
export interface ApiCollection {
  id: string;
  projectId: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}
export interface ApiRequest {
  id: string;
  projectId: string;
  collectionId: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: ApiPair[];
  headers: ApiPair[];
  auth: ApiAuth;
  bodyType: "none" | "json" | "text" | "form";
  body: string;
  createdAt: number;
  updatedAt: number;
}
export interface ApiEnvironment {
  id: string;
  projectId: string;
  name: string;
  variables: ApiPair[];
  createdAt: number;
  updatedAt: number;
}
export interface ApiHistory {
  id: string;
  projectId: string;
  requestId: string;
  method: HttpMethod;
  url: string;
  status: number;
  statusText: string;
  headers: ApiPair[];
  body: string;
  duration: number;
  size: number;
  truncated: boolean;
  createdAt: number;
}
