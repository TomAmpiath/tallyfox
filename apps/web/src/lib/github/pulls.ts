import {
  categories,
  delay,
  githubQuery,
  type GitHubItem,
  type GitHubResults,
} from "./client";

type PageInfo = { hasNextPage: boolean; endCursor: string | null };
type PullSearch = { issueCount: number; pageInfo: PageInfo; nodes: Pull[] };
type Pull = {
  id: string;
  number: number;
  title: string;
  url: string;
  repository: { nameWithOwner: string };
  updatedAt: string;
  isDraft: boolean;
  state: string;
  author: GitHubItem["user"];
  mergeStateStatus: string;
};

// mergeable alone only checks for conflicts. GitHub's detailed status
// also accounts for the target branch's merge requirements.
export function isReadyToMerge({ draft, mergeStateStatus }: GitHubItem) {
  return (
    !draft &&
    (mergeStateStatus === "CLEAN" ||
      mergeStateStatus === "HAS_HOOKS" ||
      mergeStateStatus === "UNSTABLE")
  );
}

const pullFields = `
  ... on PullRequest {
    id number title url updatedAt isDraft state mergeStateStatus
    repository { nameWithOwner }
    author { login }
  }
`;
const batchSize = 50;
const pullsQuery = `query AuthoredPulls($query: String!, $after: String) {
  search(query: $query, type: ISSUE, first: ${batchSize}, after: $after) {
    issueCount
    pageInfo { hasNextPage endCursor }
    nodes { ${pullFields} }
  }
}`;
const statusQuery = `query RefreshMergeStatus($ids: [ID!]!) {
  nodes(ids: $ids) { ${pullFields} }
}`;

export async function searchAuthoredPulls(
  token: string,
  login: string,
  signal: AbortSignal,
): Promise<GitHubResults> {
  const query = `${categories.authored.query}${login} sort:updated-desc`;
  const pulls = new Map<string, Pull>();
  let after: string | null = null;
  let total = 0;
  // Split only after collecting the search window so both sections can page
  // independently, including when the first ready PR is on a later page.
  for (let offset = 0; offset < 1000; offset += batchSize) {
    const { search }: { search: PullSearch } = await githubQuery(
      token,
      pullsQuery,
      { query, after },
      signal,
    );
    total = search.issueCount;
    for (const pull of search.nodes) {
      if (pull.state === "OPEN") pulls.set(pull.id, pull);
    }
    after = search.pageInfo.endCursor;
    if (!search.pageInfo.hasNextPage || !after) break;
  }

  // GitHub may still be computing a merge after a push. Retry only those
  // PRs once, leaving any unresolved entries in My open PRs until refresh.
  const pending = [...pulls.values()]
    .filter((pull) => !pull.isDraft && pull.mergeStateStatus === "UNKNOWN")
    .map((pull) => pull.id);
  if (pending.length) await delay(1500, signal);
  for (let i = 0; i < pending.length; i += batchSize) {
    const ids = pending.slice(i, i + batchSize);
    const { nodes } = await githubQuery<{ nodes: (Pull | null)[] }>(
      token,
      statusQuery,
      { ids },
      signal,
    );
    for (const pull of nodes) {
      if (!pull) continue;
      if (pull.state === "OPEN") pulls.set(pull.id, pull);
      else pulls.delete(pull.id);
    }
  }

  return {
    items: [...pulls.values()].map((pull) => ({
      id: pull.id,
      number: pull.number,
      title: pull.title,
      html_url: pull.url,
      repository_url: `https://api.github.com/repos/${pull.repository.nameWithOwner}`,
      updated_at: pull.updatedAt,
      draft: pull.isDraft,
      user: pull.author,
      mergeStateStatus: pull.mergeStateStatus,
    })),
    total_count: total,
    incomplete_results: pulls.size < Math.min(total, 1000),
  };
}
