import { createId } from "@paralleldrive/cuid2";
import { useEffect, useRef, useState } from "react";
import { useBlocker } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Copy, Download, Save, Send, Square, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db/db";
import {
  clearApiHistory,
  deleteApiRequest,
  recordApiHistory,
  saveApiRequest,
} from "@/lib/db/api-client";
import {
  HTTP_METHODS,
  type ApiCollection,
  type ApiEnvironment,
  type ApiHistory,
  type ApiRequest,
} from "@/lib/db/schema";
import { prettyResponse, sendApiRequest } from "@/lib/api-client/transport";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { CodePane } from "./code-pane";
import { PairEditor } from "./pair-editor";

export const selectClass =
  "h-8 min-w-0 rounded-lg border border-input bg-background px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring";
export function RequestEditor({
  request,
  collections,
  environment,
  onDeleted,
  guardRef,
  active = true,
}: {
  request: ApiRequest;
  active?: boolean;
  collections: ApiCollection[];
  environment?: ApiEnvironment;
  onDeleted: () => void;
  guardRef: React.RefObject<(() => boolean) | null>;
}) {
  const { t } = useTranslation("project");
  const tabLabels = {
    params: t("api.params"),
    headers: t("api.headers"),
    auth: t("api.auth"),
    body: t("api.body"),
    history: t("api.history"),
  };
  const [draft, setDraft] = useState(request);
  const [saved, setSaved] = useState(JSON.stringify(request));
  const dirty = JSON.stringify(draft) !== saved;
  const [tab, setTab] = useState<"params" | "headers" | "auth" | "body">(
    request.bodyType === "none" ? "params" : "body",
  );
  const [responseTab, setResponseTab] = useState<
    "body" | "headers" | "history"
  >("body");
  const [rawResponse, setRawResponse] = useState(false);
  const [response, setResponse] = useState<ApiHistory | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const history = useLiveQuery(
    () =>
      db.apiHistory
        .where("requestId")
        .equals(request.id)
        .reverse()
        .sortBy("createdAt"),
    [request.id],
  );
  const shown = response ?? history?.[0];
  const allowLeave = () => !dirty || window.confirm(t("api.discardConfirm"));
  useBlocker({ shouldBlockFn: () => !allowLeave(), enableBeforeUnload: dirty });
  useEffect(() => {
    if (!active) return;
    guardRef.current = allowLeave;
    return () => {
      if (guardRef.current === allowLeave) guardRef.current = null;
    };
  });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);
  const patch = (value: Partial<ApiRequest>) =>
    setDraft((previous) => ({ ...previous, ...value }));
  async function save() {
    setSaving(true);
    const snapshot = draft;
    try {
      await saveApiRequest(db, {
        ...snapshot,
        // A folder can be removed while this draft stays open in another tab.
        collectionId: collections.some((c) => c.id === snapshot.collectionId)
          ? snapshot.collectionId
          : "",
      });
      if (mounted.current) {
        setSaved(JSON.stringify(snapshot));
        toast.success(t("api.saved"));
      }
    } catch (e) {
      toast.error(String(e));
    } finally {
      if (mounted.current) setSaving(false);
    }
  }
  async function send() {
    if (controller.current) return;
    const active = new AbortController();
    controller.current = active;
    setSending(true);
    setError("");
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      active.abort();
    }, 30000);
    try {
      const result = await sendApiRequest(draft, environment, active.signal);
      if (mounted.current) {
        setResponse(result);
        setResponseTab("body");
      }
      try {
        await recordApiHistory(db, result);
      } catch {
        if (mounted.current) toast.error(t("api.historySaveFailed"));
      }
    } catch (e) {
      if (mounted.current)
        setError(
          timedOut
            ? t("api.timeout")
            : active.signal.aborted
              ? t("api.cancelled")
              : `${e instanceof Error ? e.message : String(e)}. ${t("api.networkHelp")}`,
        );
    } finally {
      clearTimeout(timeout);
      controller.current = null;
      if (mounted.current) setSending(false);
    }
  }
  async function remove() {
    if (!window.confirm(t("api.deleteRequestConfirm"))) return;
    try {
      await deleteApiRequest(db, request.id);
      setSaved(JSON.stringify(draft));
      onDeleted();
    } catch (e) {
      toast.error(String(e));
    }
  }
  return (
    <div className="@container flex min-h-0 min-w-0 flex-1 flex-col overflow-auto">
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/10 px-3 py-2">
        <div className="min-w-40 flex-1">
          <Input
            aria-label={t("api.requestName")}
            value={draft.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </div>
        <select
          aria-label={t("api.folder")}
          className={selectClass}
          value={
            collections.some((c) => c.id === draft.collectionId)
              ? draft.collectionId
              : ""
          }
          onChange={(e) => patch({ collectionId: e.target.value })}
        >
          <option value="">{t("api.noFolder")}</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <Button
          variant="outline"
          size="sm"
          disabled={saving || !draft.name.trim()}
          onClick={() => void save()}
        >
          <Save />
          {dirty ? t("api.saveChanges") : t("api.saved")}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("api.duplicate")}
          onClick={() => {
            const copy = {
              ...draft,
              id: createId(),
              name: `${draft.name} (${t("api.copy")})`,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            void saveApiRequest(db, copy)
              .then(() => toast.success(t("api.duplicated")))
              .catch((e) => toast.error(String(e)));
          }}
        >
          <Copy />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("api.deleteRequest")}
          onClick={() => void remove()}
        >
          <Trash2 />
        </Button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 @min-[760px]:grid-cols-2">
        <section className="flex min-h-96 min-w-0 flex-col border-b @min-[760px]:border-r @min-[760px]:border-b-0">
          <form
            className="flex min-h-14 flex-wrap items-center gap-2 border-b px-3 py-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <select
              className={cn(selectClass, "font-mono font-semibold")}
              aria-label={t("api.method")}
              value={draft.method}
              onChange={(e) =>
                patch({ method: e.target.value as ApiRequest["method"] })
              }
            >
              {HTTP_METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <div className="min-w-44 flex-1">
              <Input
                aria-label={t("api.url")}
                placeholder="https://api.example.com/users"
                value={draft.url}
                onChange={(e) => patch({ url: e.target.value })}
                className="font-mono"
              />
            </div>
            {sending ? (
              <Button
                key="cancel"
                type="button"
                variant="outline"
                onClick={(event) => {
                  // Aborting can replace this control with Submit before the
                  // browser processes the click's default action.
                  event.preventDefault();
                  controller.current?.abort();
                }}
              >
                <Square />
                {t("api.cancel")}
              </Button>
            ) : (
              <Button key="send" type="submit" disabled={!draft.url.trim()}>
                <Send />
                {t("api.send")}
              </Button>
            )}
          </form>
          <div
            className="flex gap-1 border-b px-1"
            role="tablist"
            aria-label={t("api.requestOptions")}
          >
            {(["body", "params", "headers", "auth"] as const).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`request-${request.id}-tab-${key}`}
                aria-selected={tab === key}
                aria-controls={`request-${request.id}-options-panel`}
                onClick={() => setTab(key)}
                className={cn(
                  "cursor-pointer border-b-2 px-3 py-2 text-xs focus-visible:outline-2 focus-visible:outline-ring",
                  tab === key
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground",
                )}
              >
                {tabLabels[key]}
                {(key === "params" || key === "headers") &&
                  draft[key].filter((pair) => pair.enabled && pair.name.trim())
                    .length > 0 && (
                    <span className="ml-1 text-muted-foreground">
                      (
                      {
                        draft[key].filter(
                          (pair) => pair.enabled && pair.name.trim(),
                        ).length
                      }
                      )
                    </span>
                  )}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            className="flex min-h-0 flex-1 flex-col overflow-auto p-3"
            id={`request-${request.id}-options-panel`}
            aria-labelledby={`request-${request.id}-tab-${tab}`}
          >
            {(tab === "params" || tab === "headers") && (
              <PairEditor
                label={tabLabels[tab]}
                pairs={draft[tab]}
                onChange={(pairs) => patch({ [tab]: pairs })}
              />
            )}
            {tab === "auth" && (
              <div className="space-y-3">
                <select
                  aria-label={t("api.authType")}
                  className={selectClass}
                  value={draft.auth.type}
                  onChange={(e) =>
                    patch({
                      auth: {
                        ...draft.auth,
                        type: e.target.value as ApiRequest["auth"]["type"],
                      },
                    })
                  }
                >
                  <option value="none">{t("api.noAuth")}</option>
                  <option value="bearer">Bearer token</option>
                  <option value="basic">Basic auth</option>
                </select>
                {draft.auth.type === "bearer" && (
                  <Input
                    type="password"
                    autoComplete="off"
                    aria-label={t("api.token")}
                    placeholder={t("api.token")}
                    value={draft.auth.token}
                    onChange={(e) =>
                      patch({ auth: { ...draft.auth, token: e.target.value } })
                    }
                  />
                )}
                {draft.auth.type === "basic" && (
                  <div className="flex gap-2">
                    <Input
                      autoComplete="off"
                      aria-label={t("api.username")}
                      placeholder={t("api.username")}
                      value={draft.auth.username}
                      onChange={(e) =>
                        patch({
                          auth: { ...draft.auth, username: e.target.value },
                        })
                      }
                    />
                    <Input
                      type="password"
                      autoComplete="off"
                      aria-label={t("api.password")}
                      placeholder={t("api.password")}
                      value={draft.auth.password}
                      onChange={(e) =>
                        patch({
                          auth: { ...draft.auth, password: e.target.value },
                        })
                      }
                    />
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  {t("api.credentialsHelp")}
                </p>
              </div>
            )}
            {tab === "body" && (
              <div className="flex min-h-0 flex-1 flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label={t("api.bodyType")}
                    className={selectClass}
                    value={draft.bodyType}
                    onChange={(e) =>
                      patch({
                        bodyType: e.target.value as ApiRequest["bodyType"],
                      })
                    }
                  >
                    <option value="none">{t("api.noBody")}</option>
                    <option value="json">JSON / GraphQL JSON</option>
                    <option value="text">{t("api.rawText")}</option>
                    <option value="form">x-www-form-urlencoded</option>
                  </select>
                  {draft.bodyType === "json" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        try {
                          patch({
                            body: JSON.stringify(
                              JSON.parse(draft.body),
                              null,
                              2,
                            ),
                          });
                        } catch {
                          toast.error(t("api.invalidJson"));
                        }
                      }}
                    >
                      {t("api.formatJson")}
                    </Button>
                  )}
                </div>
                {draft.bodyType !== "none" && (
                  <CodePane
                    label={t("api.body")}
                    value={draft.body}
                    onChange={(body) => patch({ body })}
                  />
                )}
                {["GET", "HEAD"].includes(draft.method) && (
                  <p className="text-xs text-muted-foreground">
                    {t("api.noGetBody")}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
        <section
          className="flex min-h-96 min-w-0 flex-col"
          aria-label={t("api.response")}
          aria-busy={sending}
        >
          <div className="flex min-h-14 flex-wrap items-center gap-3 border-b px-3 py-2 text-xs">
            <h2 className="font-semibold">{t("api.response")}</h2>
            {shown && (
              <>
                <span
                  className={cn(
                    "rounded px-2 py-1 font-mono",
                    shown.status < 400
                      ? "bg-primary/10 text-primary"
                      : "bg-destructive/10 text-destructive",
                  )}
                >
                  {shown.status} {shown.statusText}
                </span>
                <span className="text-muted-foreground font-mono">
                  {shown.duration} ms · {(shown.size / 1024).toFixed(1)} KB
                </span>
              </>
            )}
            {sending && <span role="status">{t("api.sending")}</span>}
          </div>
          {error && (
            <p
              role="alert"
              className="m-3 rounded bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <div className="flex min-h-10 flex-wrap items-center gap-1 border-b px-2 py-1">
            {(["body", "headers", "history"] as const).map((key) => (
              <Button
                key={key}
                size="sm"
                variant={responseTab === key ? "secondary" : "ghost"}
                onClick={() => setResponseTab(key)}
              >
                {tabLabels[key]}
                {key === "history" && ` (${history?.length ?? 0})`}
              </Button>
            ))}
            {shown && responseTab === "body" && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto"
                  onClick={() => setRawResponse((raw) => !raw)}
                >
                  {rawResponse ? t("api.preview") : t("api.raw")}
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={t("api.copyResponse")}
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(shown.body)
                      .then(() => toast.success(t("api.responseCopied")))
                      .catch(() => toast.error(t("api.copyFailed")));
                  }}
                >
                  <Copy />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={t("api.downloadResponse")}
                  onClick={() => {
                    const url = URL.createObjectURL(
                      new Blob([shown.body], { type: "text/plain" }),
                    );
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "response.txt";
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }}
                >
                  <Download />
                </Button>
              </>
            )}
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-auto p-3">
            {responseTab === "history" ? (
              <div className="space-y-2">
                {!!history?.length && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void clearApiHistory(db, request.id)
                        .then(() => setResponse(null))
                        .catch((e) => toast.error(String(e)));
                    }}
                  >
                    {t("api.clearHistory")}
                  </Button>
                )}
                {history?.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    className="flex w-full cursor-pointer flex-wrap gap-3 rounded-lg border p-3 text-left text-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                    onClick={() => {
                      setResponse(row);
                      setResponseTab("body");
                    }}
                  >
                    <span className="font-mono">
                      {row.status} · {row.method}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{row.url}</span>
                    <time>{new Date(row.createdAt).toLocaleString()}</time>
                  </button>
                ))}
                {!history?.length && (
                  <p className="text-xs text-muted-foreground">
                    {t("api.noHistory")}
                  </p>
                )}
              </div>
            ) : shown ? (
              <>
                {shown.truncated && (
                  <p className="mb-2 text-xs text-muted-foreground">
                    {t("api.truncated")}
                  </p>
                )}
                <CodePane
                  label={tabLabels[responseTab]}
                  value={
                    responseTab === "body"
                      ? rawResponse
                        ? shown.body
                        : prettyResponse(shown.body)
                      : shown.headers
                          .map((h) => `${h.name}: ${h.value}`)
                          .join("\n")
                  }
                />
              </>
            ) : (
              <div className="flex min-h-40 flex-1 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                {t("api.sendToSee")}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
