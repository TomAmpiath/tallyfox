import {
  categories,
  githubQuery,
  type GitHubItem,
  type GitHubResults,
} from "./client";

type PageInfo = { hasNextPage: boolean; endCursor: string | null };
type PullSearch = { issueCount: number; pageInfo: PageInfo; nodes: Pull[] };
type Reviews = {
  nodes: { state: string; author: { login: string } | null }[];
  pageInfo: PageInfo;
};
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
  latestOpinionatedReviews: Reviews;
};

// GitHub selects the last decision per reviewer. A later comment alone doesn't
// replace an approval, and a dismissed review is no longer an approval.
const reviewFields = `
  nodes { state author { login } }
  pageInfo { hasNextPage endCursor }
`;
const batchSize = 50;
const pullsQuery = `query AuthoredPulls($query: String!, $after: String) {
  search(query: $query, type: ISSUE, first: ${batchSize}, after: $after) {
    issueCount
    pageInfo { hasNextPage endCursor }
    nodes {
      ... on PullRequest {
        id number title url updatedAt isDraft state
        repository { nameWithOwner }
        author { login }
        latestOpinionatedReviews(first: 100) { ${reviewFields} }
      }
    }
  }
}`;
const reviewsQuery = `query MoreReviews($id: ID!, $after: String!) {
  node(id: $id) {
    ... on PullRequest {
      latestOpinionatedReviews(first: 100, after: $after) { ${reviewFields} }
    }
  }
}`;

async function countApprovals(token: string, pull: Pull, signal: AbortSignal) {
  const reviewers = new Set<string>();
  let reviews = pull.latestOpinionatedReviews;
  for (;;) {
    for (const { state, author } of reviews.nodes) {
      if (state === "APPROVED" && author)
        reviewers.add(author.login.toLowerCase());
    }
    if (!reviews.pageInfo.hasNextPage) return reviewers.size;
    const result = await githubQuery<{
      node: Pick<Pull, "latestOpinionatedReviews">;
    }>(
      token,
      reviewsQuery,
      { id: pull.id, after: reviews.pageInfo.endCursor },
      signal,
    );
    reviews = result.node.latestOpinionatedReviews;
  }
}

export async function searchAuthoredPulls(
  token: string,
  login: string,
  signal: AbortSignal,
): Promise<GitHubResults> {
  const query = `${categories.authored.query}${login} sort:updated-desc`;
  const items = new Map<string, GitHubItem>();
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
      if (pull.state !== "OPEN") continue;
      items.set(pull.id, {
        id: pull.id,
        number: pull.number,
        title: pull.title,
        html_url: pull.url,
        repository_url: `https://api.github.com/repos/${pull.repository.nameWithOwner}`,
        updated_at: pull.updatedAt,
        draft: pull.isDraft,
        user: pull.author,
        approvals: await countApprovals(token, pull, signal),
      });
    }
    after = search.pageInfo.endCursor;
    if (!search.pageInfo.hasNextPage || !after) break;
  }
  return {
    items: [...items.values()],
    total_count: total,
    incomplete_results: items.size < Math.min(total, 1000),
  };
}
