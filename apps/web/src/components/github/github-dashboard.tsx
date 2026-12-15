import { useEffect, useState } from "react";
import {
  CircleDot,
  ExternalLink,
  GitPullRequest,
  GitPullRequestArrow,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { GitHubConnection } from "@/lib/db/github";
import {
  categories,
  githubItemUrl,
  PAGE_SIZE,
  searchGitHub,
  type GitHubCategory,
  type GitHubResults,
} from "@/lib/github/client";

const icons = {
  authored: GitPullRequest,
  reviews: GitPullRequestArrow,
  assigned: CircleDot,
};

function GitHubSection({
  connection,
  category,
  revision,
}: {
  connection: GitHubConnection;
  category: GitHubCategory;
  revision: number;
}) {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<{
    result?: GitHubResults;
    error?: string;
    loading: boolean;
    updatedAt?: Date;
  }>({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true });
    void searchGitHub(
      connection.token,
      connection.login,
      category,
      page,
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted)
          setState({ result, loading: false, updatedAt: new Date() });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setState({
            loading: false,
            error:
              cause instanceof Error
                ? cause.message
                : "GitHub could not be loaded. Check your connection and try again.",
          });
      });
    return () => controller.abort();
  }, [connection.token, connection.login, category, page, revision, retry]);

  const Icon = icons[category];
  const { result, loading, error } = state;
  const totalPages = Math.max(
    1,
    Math.ceil(Math.min(result?.total_count ?? 0, 1000) / PAGE_SIZE),
  );
  const query = `${categories[category].query}${connection.login}`;
  return (
    <section
      className="min-w-0 self-start overflow-hidden rounded-xl border bg-card"
      aria-label={categories[category].title}
      aria-busy={loading}
    >
      <div className="flex items-center gap-2 border-b p-4">
        <Icon className="size-4 text-primary" aria-hidden="true" />
        <h2 className="text-sm font-semibold">{categories[category].title}</h2>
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
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRetry((value) => value + 1)}
          >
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
                  ? "You’re all caught up here."
                  : "No items on this page. Try the previous page or refresh."}
              </p>
            ) : (
              <ul className="divide-y">
                {result.items.map((item) => {
                  const href = githubItemUrl(item.html_url);
                  return (
                    <li key={item.id}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="group block space-y-1.5 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2"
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
                        <p className="break-words text-xs text-muted-foreground">
                          {item.repository_url.split("/repos/")[1]} #
                          {item.number}
                          {item.draft ? " · Draft" : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.user?.login ?? "Deleted account"} · Updated{" "}
                          <time dateTime={item.updated_at}>
                            {new Date(item.updated_at).toLocaleDateString()}
                          </time>
                        </p>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
            {result.total_count > 1000 && (
              <p className="border-t px-4 py-3 text-xs text-muted-foreground">
                GitHub search exposes the first 1,000 matches.{" "}
                <a
                  className="underline"
                  href={`https://github.com/issues?q=${encodeURIComponent(query)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Refine the search on GitHub
                </a>
                .
              </p>
            )}
          </>
        )
      )}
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
            onClick={() => setPage((value) => value - 1)}
            aria-label={`Previous page: ${categories[category].title}`}
          >
            Previous
          </Button>
          <Button
            size="xs"
            variant="outline"
            disabled={loading || !result || page >= totalPages}
            onClick={() => setPage((value) => value + 1)}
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
    </section>
  );
}

export function GitHubDashboard({
  connection,
}: {
  connection: GitHubConnection;
}) {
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
      <div className="grid items-start gap-4 xl:grid-cols-3">
        {(Object.keys(categories) as GitHubCategory[]).map((category) => (
          <GitHubSection
            key={`${category}-${revision}`}
            connection={connection}
            category={category}
            revision={revision}
          />
        ))}
      </div>
    </div>
  );
}
