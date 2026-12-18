# tallyfox — Context

tallyfox is a minimalist, local-first space for tasks: kanban board, list,
calendar, and timeline views, an Excalidraw whiteboard, and sticky notes. There is no
server — all data lives in the browser's IndexedDB via Dexie. This file is
the glossary for the domain; use these terms (not synonyms) in issues, specs,
code, and comments. If a needed concept isn't here, that's a signal to add it
here rather than to invent new language.

## Core concepts

- **Project** — the top-level unit of organization. Owns columns, tasks,
  labels, pages, API collections, and at most one whiteboard. Identified in the
  UI by its
  **project key** (the `slug` field, branded `ProjectKey`); tasks are addressed
  as `WR-1` (see **task key**).
- **Project key** — 1–5 uppercase letters/digits, first char a letter,
  globally unique (case-insensitive). Code and UI both use this term; "key"
  and "slug" refer to the same field (`WR` in `WR-1`).
- **Column** — a board lane within a project. Stable identity is the
  **`slug`** (`to-do`, etc.); the display `name` may change freely. The
  default set is backlog / to-do / in-progress / in-review / done. `isFinal`
  marks the completed column.
- **Task** — a work item in a project. Has a per-project sequential
  **`number`** and a human **task key** (`taskKey()`, e.g. `WR-1`).
  `status` mirrors the slug of its parent column and is written in sync.
- **Parent task** — a top-level **Task** (`parentId` absent) that has one or
  more **subtasks**. Tracks `done/total` rollup progress across its subtasks
  (final-column subtasks, active or archived, count as done) and cannot
  become a subtask while it has subtasks.
- **Subtask** — a full **Task** linked to a same-project **parent task** via
  `parentId`. Carries its own task key, column, priority, dates, labels, and
  resources, and appears on every work surface. Hierarchy is strictly
  single-level (parent → subtask): a subtask cannot have subtasks of its own.
- **Work surface** — any surface that shows tasks: board, list, calendar,
  timeline. "Removed from the board and every work surface" is the standard
  phrasing.
- **Reading surface** — a non-editable view of tasks. Board, List (grouped
  by status), Calendar (month grid).
- **Label** — a per-project colored tag. Assignments live in the
  **TaskLabel** join table (`&[taskId+labelId]`); re-attaching is a no-op.
- **Task resource** — a manual URL link on a task (resource type `"url"`).
  No file uploads, no external integrations.
- **Sticky** — a global, project-independent scratch note. Not attached to
  any project.
- **Whiteboard** — one freeform Excalidraw scene per project. Persisted as a
  single row holding the **scene triple** (`elements` / `appState` /
  `files`).
- **Scene triple** — the three parts of a saved whiteboard: non-deleted
  `elements`, a sanitized `appState` (durable whitelist only), and `files`
  pruned to live canvas references. Saved atomically as one row so elements
  never reference unpersisted files.
- **Whiteboard gallery** — the `/whiteboard` route; lists projects whose
  saved scene contains at least one non-deleted element. Backed by the
  **`whiteboardPreviews`** table, never by the multi-MB scene rows.
- **Preview** — a `whiteboardPreviews` row (`projectId` PK, thumbnail
  `dataUrl`). Exists if and only if the saved scene has ≥1 non-deleted
  element; written by content-ful saves, removed by emptied-canvas saves and
  on project deletion.
- **Timeline** — the per-project gantt-style work surface
  (`/project/$projectId/timeline`). Dated tasks render as status-colored
  bars on a fixed 40 logical px/day horizontal axis; undated tasks never
  render. A work surface, not a reading surface: the Timeline edits dates
  only — never text, titles, labels, or positions. Dates change by
  dragging bars to reschedule or resize them, or through the task drawer.
- **Page** — a per-project rich document (`/project/$projectId/pages/$pageId`,
  listed at `/project/$projectId/pages`). Stored as a lightweight metadata row
  in **`pages`** (`title`, `logo`, `isFavorite`, `isLocked`, optional
  `archivedAt`, timestamps) so list views and breadcrumb switchers stay fast
  without loading document bodies.
- **Page content** — a **`pageContents`** row keyed 1-to-1 by `pageId`,
  holding the lossless TipTap `JSONContent` document AST (`contentJson`) and
  derived normalized plain text (`contentText`) for document stats and
  on-demand body search.
- **Page asset** — a **`pageAssets`** row storing a local binary image `Blob`
  owned by a page (`pageId`, `projectId`, `name`, `mimeType`, `size`,
  `createdAt`). Referenced from `contentJson` by `assetId`, never inlined into
  `pages` or `pageContents`.
- **Pages directory** — the `/pages` route; a cross-project
  file-tree launcher listing active (non-archived) pages grouped under
  collapsible project folders in sidebar `position` order, linking directly
  to `/project/$projectId/pages/$pageId` and `/project/$projectId/pages`.
  Supports creating pages directly via a dialog without leaving `/pages`, while
  keeping per-page row mutation actions on the project Pages views. While
  idle, reads only **`projects`** and **`pages`** (never reading
  **`pageContents`** or **`pageAssets`**); scans `pageContents` on demand
  for `contentText` only when `searchQuery` is non-empty, and keeps
  TipTap, `lowlight`, and `emoji-data` out of the `/pages` route bundle
  (`ADR-0005`).

## Project APIs

- **APIs** — the per-project `/project/$projectId/apis` surface for saving and
  sending HTTP requests. Inspired by Restfox; stored locally, with no backend.
- **API collection** — a named flat folder of saved requests in one project.
  Removing a folder moves its requests to **Unfiled**.
- **API request** — a named HTTP method and URL, optional query parameters,
  headers, authentication, and body. Edits are explicit-save; sending uses the
  current draft. Open request tabs retain drafts until closed or leaving the API
  surface. Supports JSON (including GraphQL JSON), text and URL-encoded
  bodies. GET and HEAD ignore the body.
- **API environment** — a named per-project set of enabled key/value variables,
  substituted once using `{{name}}` in the URL, parameters, headers, auth and
  body. Missing referenced variables stop the request. Environment selection is
  temporary UI state.
- **API response history** — the latest 20 completed HTTP exchanges per saved
  request, including HTTP error responses; each body is capped at 1 MiB.
  Network failures are displayed without a history row. Requests time out after
  30 seconds and can be cancelled. Deleting a request removes its history.
- **API collection transfer** — Tallyfox API JSON import/export of a project's
  folders and requests, including request credentials. Import appends with new
  IDs; environments and history are preserved through whole-workspace backup,
  rather than collection transfer. Restfox/Postman/Insomnia formats are not
  supported.

The API sender is an explicit exception to the no-network rule: only the user
pressing Send calls an external endpoint. Hosted installs send directly from the
browser, subject to CORS and mixed-content rules. The desktop launcher uses the
existing loopback service to forward requests, avoiding browser CORS restrictions.
The bridge accepts only the local app origin, caps bodies, omits cookies, and
strips credentials on cross-host redirects. No remote proxy is used.
Saved credentials and variables are local plain data and are included in
workspace backups. Responses are rendered as text, never HTML.

## Task lifecycle

- **Archive (soft-archive)** — setting the `archivedAt` stamp on a task.
  Only tasks in a **final column** (a column with `isFinal: true`) can be
  archived, enforced at the data layer. Active = stamp absent.
- **Archives** — the per-project route and UI (`/project/$projectId/archives`)
  listing soft-archived tasks. Archived tasks are excluded from the board,
  list, calendar, timeline, counts, and stats everywhere except the Archives
  route and explicitly `includeArchived` reads.
- **Restore** — re-inserting an archived task in place (its original column
  and position).
- **Sweep** — the "Archive completed tasks" bulk action.

## Data and interchange

- **Demo workspace** — the seed content fresh databases start with. Not an
  entity; seeded rows are indistinguishable from user-created ones. Wiped
  and reseeded in dev via `resetTallyfoxToSeed()`.
- **Backup** — a **whole-workspace backup**: a self-describing JSON envelope
  (`format: "tallyfox-backup"`, versioned) with raw rows verbatim. Restore
  replaces everything, after a preview. For the user's own safekeeping.
- **Task transfer** — **Export/Import tasks** per project. Kaneo-compatible
  JSON interchange format; append-only, per-task outcomes, Markdown ↔ HTML
  for descriptions, `archivedAt` round-trip. For interoperability with other
  tools. Distinct from backup — do not conflate.
- **Interchange format** — the JSON layout used by task transfer
  (project metadata + tasks; ISO datetimes; `userId: null`).

## Identity and types

- **Branded string types** — `ProjectKey`, `ColumnSlug`, `DueDateString`,
  `StartDateString`. Branded at the boundary so slugs can't mix with names
  and `yyyy-mm-dd` dates never mix with epoch-ms timestamps.
- **Task key** — `taskKey(slug, number)` → e.g. `WR-1`. The human handle for
  a task; always derived, never stored.
- **cuid2** — the id format for all rows.

## Explicitly avoided terms

- **Workspace** — there is no workspace entity. It survives only in
  "whole-workspace backup" and "demo workspace" (adjectives). No workspace,
  application account, login, user, session, or role concepts exist.
- **Sync** — explicitly out of scope. Backup is a manual snapshot, not sync.
- **Server / cloud / backend** — tallyfox is local-first; "the browser
  is the database".
- **Encryption** — encrypted import/export is specced but **not
  implemented**; zero crypto code exists. Don't treat it as a feature.
- **Lane** — internal component naming only ("registerLaneRef", calendar
  lanes). Domain language is **Column**.
- **Status field** — `status` is the stored echo of the parent column's
  slug, not an independent field. Say "column" or "the task's column".

## GitHub

- **GitHub connection** — opt-in authorization of a GitHub account for the
  read-only `/github` dashboard. Stored in device-local `githubConnections`,
  excluded from workspace backups; disconnect removes the local credential.
- **GitHub dashboard** — authored open PRs, requested PR reviews, and assigned
  open issues across the repositories that the connection can access. Results
  stay in memory, with explicit pagination and refresh. No task sync.

GitHub is an explicit exception to the no-network / no-account rules above
(ADR-0007). Desktop sign-in uses the shared read-only Tallyfox Desktop GitHub App
with device flow through the local bridge. Hosted sign-in is unavailable.
