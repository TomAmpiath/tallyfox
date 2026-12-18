import { GitHubLink } from "@/components/github/github-link";
import { useEffect, useState } from "react";
import {
  CircleDot,
  TriangleAlert,
  ExternalLink,
  GitMerge,
  GitPullRequest,
  GitPullRequestArrow,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { isReadyToMerge } from "@/lib/github/pulls";
import {
  getConnectedApprovalCounts,
  searchConnectedGitHub,
} from "@/lib/github/session";
import {
  categories as searches,
  GitHubQueryError,
  githubItemUrl,
  PAGE_SIZE,
  type GitHubCategory,
  type GitHubResults,
} from "@/lib/github/client";

const categories = {
  ...searches,
  ready: { title: "Ready to Merge", query: searches.authored.query },
};
const pendingStatus: Record<string, string> = {
  BLOCKED: "Merge blocked",
  BEHIND: "Branch behind",
  DIRTY: "Merge conflicts",
  UNKNOWN: "Merge status pending",
  DRAFT: "Draft",
};

const icons = {
  ready: GitMerge,
  authored: GitPullRequest,
  reviews: GitPullRequestArrow,
  assigned: CircleDot,
};

function useGitHubSearch(
  login: string,
  category: GitHubCategory | "mergeStatus",
  page: number,
) {
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<{
    result?: GitHubResults;
    error?: string;
    useSearchFallback?: boolean;
    loading: boolean;
    updatedAt?: Date;
  }>({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true });
    void searchConnectedGitHub(login, category, page, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted)
          setState({ result, loading: false, updatedAt: new Date() });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setState({
            loading: false,
            useSearchFallback: cause instanceof GitHubQueryError,
            error:
              cause instanceof Error
                ? cause.message
                : "GitHub could not be loaded. Check your connection and try again.",
          });
      });
    return () => controller.abort();
  }, [login, category, page, retry]);
  return { ...state, retry: () => setRetry((value) => value + 1) };
}

function RemoteSection({
  login,
  category,
}: {
  login: string;
  category: GitHubCategory;
}) {
  const [page, setPage] = useState(1);
  const state = useGitHubSearch(login, category, page);
  return (
    <GitHubSection
      login={login}
      category={category}
      page={page}
      setPage={setPage}
      state={state}
    />
  );
}

function AuthoredSections({ login }: { login: string }) {
  const state = useGitHubSearch(login, "mergeStatus", 1);
  const [readyPage, setReadyPage] = useState(1);
  const [openPage, setOpenPage] = useState(1);
  const ready = [];
  const open = [];
  for (const item of state.result?.items ?? []) {
    if (isReadyToMerge(item)) ready.push(item);
    else open.push(item);
  }

  function section(
    category: "ready" | "authored",
    page: number,
    setPage: (page: number) => void,
    items: GitHubResults["items"],
  ) {
    const size = category === "ready" ? 5 : PAGE_SIZE;
    const result = state.result && {
      items: items.slice((page - 1) * size, page * size),
      total_count: items.length,
      incomplete_results: state.result.incomplete_results,
    };
    return (
      <GitHubSection
        login={login}
        category={category}
        page={page}
        setPage={setPage}
        pageSize={size}
        state={{ ...state, result }}
      />
    );
  }

  return (
    <>
      {section("ready", readyPage, setReadyPage, ready)}
      {state.useSearchFallback ? (
        <RemoteSection login={login} category="authored" />
      ) : (
        section("authored", openPage, setOpenPage, open)
      )}
      {(state.result?.total_count ?? 0) > 1000 && (
        <p className="order-first text-xs text-muted-foreground xl:col-span-3">
          Only the first 1,000 open PRs are grouped by merge status.{" "}
          <GitHubLink
            className="underline"
            href={`https://github.com/issues?q=${encodeURIComponent(searches.authored.query + login)}`}
          >
            Refine the search on GitHub
          </GitHubLink>
          .
        </p>
      )}
    </>
  );
}

function useApprovalCounts(login: string, items?: GitHubResults["items"]) {
  // Authored sections slice a new array on render. Fetch only when the
  // visible node IDs change, independently of the other section's page.
  const ids = items
    ?.map((item) => item.node_id)
    .filter(Boolean)
    .join(",");
  const [counts, setCounts] = useState<Map<string, number>>();
  useEffect(() => {
    if (!ids) return;
    const controller = new AbortController();
    const { signal } = controller;
    setCounts(undefined);
    void getConnectedApprovalCounts(login, ids.split(","), signal)
      .then((result) => {
        if (!signal.aborted) setCounts(result);
      })
      .catch(() => {
        if (!signal.aborted) setCounts(new Map());
      });
    return () => controller.abort();
  }, [login, ids]);
  return counts;
}

function ApprovalCount({
  count,
  loading,
}: {
  count?: number;
  loading: boolean;
}) {
  if (count === undefined)
    return (
      <span className="whitespace-nowrap text-muted-foreground">
        {loading ? "Loading approvals…" : "Approvals unavailable"}
      </span>
    );
  return (
    <span
      className={`whitespace-nowrap rounded-md px-1.5 py-0.5 font-medium tabular-nums ${count === 0 ? "bg-warning/10 text-warning-foreground" : "bg-success/10 text-success-foreground"}`}
      title="Current approvals from reviewers with write access"
    >
      {count} {count === 1 ? "approval" : "approvals"}
    </span>
  );
}

function GitHubSection({
  login,
  category,
  page,
  setPage,
  pageSize = PAGE_SIZE,
  state,
}: {
  login: string;
  category: keyof typeof categories;
  page: number;
  setPage: (page: number) => void;
  pageSize?: number;
  state: ReturnType<typeof useGitHubSearch>;
}) {
  const ready = category === "ready";

  const Icon = icons[category];
  const { result, loading, error } = state;
  const isPull = category !== "assigned";
  const approvals = useApprovalCounts(
    login,
    isPull ? result?.items : undefined,
  );
  const totalPages = Math.max(
    1,
    Math.ceil(Math.min(result?.total_count ?? 0, 1000) / pageSize),
  );
  const query = `${categories[category].query}${login}`;
  return (
    <section
      className={`min-w-0 self-start overflow-hidden rounded-xl border bg-card ${ready ? "xl:col-span-3" : ""}`}
      aria-label={categories[category].title}
      aria-busy={loading}
    >
      <div
        className={`flex flex-wrap items-center gap-2 border-b p-4 ${ready ? "bg-success/5" : ""}`}
      >
        <Icon
          className={`size-4 ${ready ? "text-success-foreground" : "text-primary"}`}
          aria-hidden="true"
        />
        <h2 className="text-sm font-semibold">{categories[category].title}</h2>
        {ready && (
          <span className="order-last w-full text-xs text-muted-foreground md:order-none md:w-auto">
            Based on GitHub’s merge status
          </span>
        )}
        <span className="ml-auto rounded-md bg-muted px-2 py-0.5 text-xs tabular-nums">
          {result?.total_count ?? "—"}
        </span>
      </div>
      {loading ? (
        <p
          role="status"
          className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />{" "}
          Loading GitHub…
        </p>
      ) : error ? (
        <div className="space-y-3 p-4">
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
          <Button variant="outline" size="sm" onClick={state.retry}>
            Retry
          </Button>
        </div>
      ) : (
        result && (
          <>
            {result.incomplete_results && (
              <p
                role="status"
                className="border-b p-3 text-xs text-muted-foreground"
              >
                GitHub returned partial results. Refresh to try again.
              </p>
            )}
            {result.items.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                {result.total_count === 0
                  ? ready
                    ? "No PRs are ready yet."
                    : "You’re all caught up here."
                  : "No items on this page. Try the previous page or refresh."}
              </p>
            ) : (
              <ul className="divide-y">
                {result.items.map((item) => {
                  const href = githubItemUrl(item.html_url);
                  const status = item.draft
                    ? "Draft"
                    : pendingStatus[item.mergeStateStatus ?? ""];
                  if (!href) return null;
                  return (
                    <li key={item.id}>
                      <GitHubLink
                        href={href}
                        className={`group block space-y-1.5 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2 ${ready ? "md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,30%)_auto] md:items-center md:gap-4 md:space-y-0" : ""}`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="min-w-0 break-words text-sm font-medium group-hover:text-primary">
                            {item.title}
                          </span>
                          <ExternalLink
                            className="mt-0.5 ml-auto size-3 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="min-w-0 break-words">
                            {item.repository_url.split("/repos/")[1]} #
                            {item.number}
                            {status ? ` · ${status}` : ""}
                          </span>
                          {isPull && (
                            <ApprovalCount
                              count={approvals?.get(item.node_id)}
                              loading={!!item.node_id && !approvals}
                            />
                          )}
                        </p>
                        {ready ? (
                          item.mergeStateStatus === "UNSTABLE" ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warning-foreground">
                              <TriangleAlert
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Checks not passing
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success-foreground">
                              <GitMerge
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              {item.mergeStateStatus === "HAS_HOOKS"
                                ? "Mergeable with hooks"
                                : "Mergeable"}
                            </span>
                          )
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            {item.user?.login ?? "Deleted account"} · Updated{" "}
                            <time dateTime={item.updated_at}>
                              {new Date(item.updated_at).toLocaleDateString()}
                            </time>
                          </p>
                        )}
                      </GitHubLink>
                    </li>
                  );
                })}
              </ul>
            )}
            {result.total_count > 1000 && (
              <p className="border-t px-4 py-3 text-xs text-muted-foreground">
                GitHub search exposes the first 1,000 matches.{" "}
                <GitHubLink
                  className="underline"
                  href={`https://github.com/issues?q=${encodeURIComponent(query)}`}
                >
                  Refine the search on GitHub
                </GitHubLink>
                .
              </p>
            )}
          </>
        )
      )}
      {(!ready || totalPages > 1) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
          <span className="text-xs text-muted-foreground">
            Page {page}
            {result ? ` of ${totalPages}` : ""}
          </span>
          <div className="flex gap-1">
            <Button
              size="xs"
              variant="outline"
              disabled={loading || page === 1}
              onClick={() => setPage(page - 1)}
              aria-label={`Previous page: ${categories[category].title}`}
            >
              Previous
            </Button>
            <Button
              size="xs"
              variant="outline"
              disabled={loading || !result || page >= totalPages}
              onClick={() => setPage(page + 1)}
              aria-label={`Next page: ${categories[category].title}`}
            >
              Next
            </Button>
          </div>
          {state.updatedAt && (
            <p className="w-full text-xs text-muted-foreground">
              Fetched at {state.updatedAt.toLocaleTimeString()}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export function GitHubDashboard({ login }: { login: string }) {
  const [revision, setRevision] = useState(0);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Your GitHub dashboard</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Open work across repositories you can access, most recently updated
            first.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setRevision((value) => value + 1)}
        >
          <RefreshCw aria-hidden="true" /> Refresh
        </Button>
      </div>
      <div key={revision} className="grid items-start gap-4 xl:grid-cols-3">
        <AuthoredSections login={login} />
        <RemoteSection login={login} category="reviews" />
        <RemoteSection login={login} category="assigned" />
      </div>
    </div>
  );
}
