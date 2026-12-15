import { createId } from "@paralleldrive/cuid2";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ChevronDown,
  ChevronRight,
  Download,
  FolderPlus,
  Globe,
  Plus,
  Search,
  Settings2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db/db";
import {
  deleteApiCollection,
  newApiRequest,
  saveApiCollection,
  saveApiRequest,
} from "@/lib/db/api-client";
import {
  downloadApiCollection,
  exportApiCollection,
  importApiCollection,
} from "@/lib/api-client/transfer";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { EnvironmentEditor } from "./environment-editor";
import { RequestEditor, selectClass } from "./request-editor";

export function ApiClient({ projectId }: { projectId: string }) {
  const { t } = useTranslation("project");
  const data = useLiveQuery(async () => {
    const [requests, collections, environments] = await Promise.all([
      db.apiRequests.where("projectId").equals(projectId).sortBy("name"),
      db.apiCollections.where("projectId").equals(projectId).sortBy("name"),
      db.apiEnvironments.where("projectId").equals(projectId).sortBy("name"),
    ]);
    return { requests, collections, environments };
  }, [projectId]);
  const [selectedId, setSelectedId] = useState("");
  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const [environmentId, setEnvironmentId] = useState("");
  const [environmentEditor, setEnvironmentEditor] = useState(false);
  const [newEnvironment, setNewEnvironment] = useState(false);
  const [search, setSearch] = useState("");
  const [folderName, setFolderName] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const guard = useRef<(() => boolean) | null>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const selected = data?.requests.find((r) => r.id === selectedId);
  const environment = data?.environments.find((e) => e.id === environmentId);
  const filtered =
    data?.requests.filter((r) =>
      `${r.name} ${r.url} ${r.method}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) ?? [];
  function select(id: string) {
    if (id === selectedId) return;
    setOpenedIds((ids) => (ids.includes(id) ? ids : [...ids, id]));
    setSelectedId(id);
  }
  async function create(collectionId = "") {
    setBusy(true);
    try {
      const request = newApiRequest(projectId, collectionId);
      request.name = t("api.newRequest");
      await saveApiRequest(db, request);
      setOpenedIds((ids) => [...ids, request.id]);
      setSelectedId(request.id);
      setSearch("");
      setCollapsed((previous) => {
        const next = new Set(previous);
        next.delete(collectionId);
        return next;
      });
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function createFolder() {
    if (!folderName?.trim()) return;
    setBusy(true);
    try {
      await saveApiCollection(db, {
        id: createId(),
        projectId,
        name: folderName,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      setFolderName(null);
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function removeFolder(id: string) {
    if (!window.confirm(t("api.deleteFolderConfirm"))) return;
    try {
      await deleteApiCollection(db, id);
    } catch (e) {
      toast.error(String(e));
    }
  }
  async function importFile(file: File) {
    setBusy(true);
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error(t("api.fileTooLarge"));
      const count = await importApiCollection(db, projectId, await file.text());
      toast.success(t("api.imported", { count }));
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return (
      <div role="status" className="p-6 text-sm text-muted-foreground">
        {t("api.loading")}
      </div>
    );
  const groups = [{ id: "", name: t("api.noFolder") }, ...data.collections];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
        <div className="flex items-center gap-2">
          <Globe className="size-4 text-muted-foreground" />
          <h1 className="text-sm font-semibold">{t("toolbar.apis")}</h1>
          <span className="text-xs text-muted-foreground">
            {t("api.requestCount", { count: data.requests.length })}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t("api.environment")}
            className={selectClass}
            value={environment?.id ?? ""}
            onChange={(e) => {
              setEnvironmentId(e.target.value);
              setEnvironmentEditor(false);
            }}
          >
            <option value="">{t("api.noEnvironment")}</option>
            {data.environments.map((env) => (
              <option key={env.id} value={env.id}>
                {env.name}
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("api.editEnvironment")}
            onClick={() => {
              setNewEnvironment(!environment);
              setEnvironmentEditor((v) => !v);
            }}
          >
            <Settings2 />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setNewEnvironment(true);
              setEnvironmentEditor(true);
            }}
          >
            {t("api.newEnvironment")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => importInput.current?.click()}
          >
            <Upload />
            {t("api.import")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void exportApiCollection(db, projectId)
                .then(downloadApiCollection)
                .catch((e) => toast.error(String(e)));
            }}
          >
            <Download />
            {t("api.export")}
          </Button>
          <input
            ref={importInput}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label={t("api.import")}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void importFile(file);
            }}
          />
        </div>
      </div>
      {environmentEditor && (
        <EnvironmentEditor
          key={newEnvironment ? "new" : environment?.id}
          projectId={projectId}
          environment={newEnvironment ? undefined : environment}
          onClose={() => setEnvironmentEditor(false)}
          onSaved={setEnvironmentId}
        />
      )}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside
          className="flex max-h-64 w-full shrink-0 flex-col border-b bg-muted/10 md:max-h-none md:w-64 md:border-r md:border-b-0"
          aria-label={t("api.savedRequests")}
        >
          <div className="space-y-3 border-b p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">
                {t("api.collections")}
              </span>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy}
                  aria-label={t("api.newFolder")}
                  onClick={() => setFolderName("")}
                >
                  <FolderPlus />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy}
                  aria-label={t("api.newRequest")}
                  onClick={() => void create()}
                >
                  <Plus />
                </Button>
              </div>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute z-10 top-2 left-2 size-3.5 text-muted-foreground" />
              <Input
                type="search"
                aria-label={t("api.search")}
                placeholder={t("api.search")}
                className="[&_input]:pl-7"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {folderName !== null && (
              <form
                className="flex gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  void createFolder();
                }}
              >
                <Input
                  autoFocus
                  aria-label={t("api.folderName")}
                  placeholder={t("api.folderName")}
                  value={folderName}
                  onChange={(e) => setFolderName(e.target.value)}
                />
                <Button
                  size="sm"
                  disabled={busy || !folderName.trim()}
                  type="submit"
                >
                  {t("api.add")}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFolderName(null)}
                >
                  {t("api.cancel")}
                </Button>
              </form>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {groups.map((group) => {
              const rows = filtered.filter(
                (r) =>
                  r.collectionId === group.id ||
                  (!group.id &&
                    !data.collections.some((c) => c.id === r.collectionId)),
              );
              if (!group.id && !rows.length) return null;
              return (
                <div key={group.id} className="mb-2">
                  {group.id && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-expanded={!collapsed.has(group.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-1 rounded px-1 py-2 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                        onClick={() =>
                          setCollapsed((previous) => {
                            const next = new Set(previous);
                            if (next.has(group.id)) next.delete(group.id);
                            else next.add(group.id);
                            return next;
                          })
                        }
                      >
                        {collapsed.has(group.id) ? (
                          <ChevronRight className="size-3 shrink-0" />
                        ) : (
                          <ChevronDown className="size-3 shrink-0" />
                        )}
                        <span className="truncate">{group.name}</span>
                        <span className="ml-auto text-muted-foreground">
                          {rows.length}
                        </span>
                      </button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={busy}
                        aria-label={t("api.addToFolder", { name: group.name })}
                        onClick={() => void create(group.id)}
                      >
                        <Plus />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t("api.deleteFolder", { name: group.name })}
                        onClick={() => void removeFolder(group.id)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                  {(!collapsed.has(group.id) || search) &&
                    rows.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        aria-current={r.id === selectedId ? "true" : undefined}
                        onClick={() => select(r.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
                          r.id === selectedId &&
                            "bg-accent text-accent-foreground",
                        )}
                      >
                        <span
                          className={cn(
                            "w-12 shrink-0 font-mono text-[10px] font-semibold",
                            r.method === "GET"
                              ? "text-primary"
                              : r.method === "DELETE"
                                ? "text-destructive"
                                : "text-muted-foreground",
                          )}
                        >
                          {r.method}
                        </span>
                        <span className="truncate">{r.name}</span>
                      </button>
                    ))}
                </div>
              );
            })}
            {!filtered.length && (
              <p className="p-3 text-xs text-muted-foreground">
                {search ? t("api.noMatches") : t("api.emptyList")}
              </p>
            )}
          </div>
        </aside>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {openedIds.length > 0 && (
            <div
              className="flex shrink-0 overflow-x-auto border-b bg-muted/20"
              aria-label={t("api.openRequests")}
            >
              {openedIds.map((id) => {
                const row = data.requests.find((r) => r.id === id);
                if (!row) return null;
                return (
                  <div
                    key={id}
                    className={cn(
                      "flex shrink-0 items-center border-r border-t-2",
                      selectedId === id
                        ? "border-t-primary bg-background"
                        : "border-t-transparent",
                    )}
                  >
                    <button
                      type="button"
                      aria-current={selectedId === id ? "page" : undefined}
                      className="flex max-w-56 cursor-pointer items-center gap-2 px-3 py-2 text-xs focus-visible:outline-2 focus-visible:outline-ring"
                      onClick={() => select(id)}
                    >
                      <span className="font-mono text-[10px] font-semibold text-primary">
                        {row.method}
                      </span>
                      <span className="truncate">{row.name}</span>
                    </button>
                    {selectedId === id && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="mr-1"
                        aria-label={t("api.closeRequest")}
                        onClick={() => {
                          if (guard.current?.() === false) return;
                          const next = openedIds.filter(
                            (value) => value !== id,
                          );
                          setOpenedIds(next);
                          setSelectedId(next.at(-1) ?? "");
                        }}
                      >
                        <X />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {openedIds.map((id) => {
            const row = data.requests.find((r) => r.id === id);
            if (!row) return null;
            return (
              <div
                key={id}
                className={cn(
                  "min-h-0 min-w-0 flex-1 flex-col",
                  selectedId === id ? "flex" : "hidden",
                )}
              >
                <RequestEditor
                  request={row}
                  active={selectedId === id}
                  collections={data.collections}
                  environment={environment}
                  guardRef={guard}
                  onDeleted={() => {
                    setOpenedIds((ids) => ids.filter((value) => value !== id));
                    setSelectedId("");
                  }}
                />
              </div>
            );
          })}
          {selected ? null : (
            <div className="flex min-h-64 min-w-0 flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <Globe className="size-8 text-muted-foreground/60" />
              <h2 className="text-lg font-semibold">{t("api.emptyTitle")}</h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                {t("api.emptyDescription")}
              </p>
              <Button disabled={busy} onClick={() => void create()}>
                <Plus />
                {t("api.newRequest")}
              </Button>
            </div>
          )}
        </div>
      </div>
      <p className="shrink-0 border-t px-4 py-2 text-[11px] text-muted-foreground">
        {t(
          location.origin === "http://127.0.0.1:47831"
            ? "api.desktopNote"
            : "api.browserNote",
        )}
      </p>
    </div>
  );
}
