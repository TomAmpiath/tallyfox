import { getApprovalCounts, searchAuthoredPulls } from "./pulls";
import { db } from "@/lib/db/db";
import {
  getGitHubConnection,
  rotateGitHubCredentials,
  type GitHubConnection,
} from "@/lib/db/github";
import {
  GitHubAuthorizationError,
  refreshGitHubLogin,
  searchGitHub,
  type GitHubCategory,
} from "./client";

// Share one rotation across dashboard sections. The Web Lock also serializes
// desktop tabs so only one of them spends GitHub's single-use refresh token.
const rotations = new Map<string, Promise<string>>();

function renew(connection: GitHubConnection) {
  const { token, login } = connection;
  const pending = rotations.get(token);
  if (pending) return pending;
  const rotation = navigator.locks
    .request("tallyfox-github-refresh", async () => {
      const current = await getGitHubConnection(db, login);
      if (current.token !== token) return current.token;
      if (!current.oauth) throw new GitHubAuthorizationError();
      const next = await refreshGitHubLogin(current.oauth);
      return rotateGitHubCredentials(db, current, next);
    })
    .finally(() => rotations.delete(token));
  rotations.set(token, rotation);
  return rotation;
}

export function searchConnectedGitHub(
  login: string,
  category: GitHubCategory | "mergeStatus",
  page: number,
  signal: AbortSignal,
) {
  return withGitHubToken(login, signal, (token) =>
    category === "mergeStatus"
      ? searchAuthoredPulls(token, login, signal)
      : searchGitHub(token, login, category, page, signal),
  );
}

export function getConnectedApprovalCounts(
  login: string,
  ids: string[],
  signal: AbortSignal,
) {
  return withGitHubToken(login, signal, (token) =>
    getApprovalCounts(token, ids, signal),
  );
}

async function withGitHubToken<T>(
  login: string,
  signal: AbortSignal,
  search: (token: string) => Promise<T>,
) {
  const connection = await getGitHubConnection(db, login);
  signal.throwIfAborted();
  const expiresAt = connection.oauth?.expiresAt;
  if (!expiresAt || expiresAt > Date.now() + 60_000) {
    try {
      return await search(connection.token);
    } catch (error) {
      if (!(error instanceof GitHubAuthorizationError) || !connection.oauth)
        throw error;
    }
  }
  const token = await renew(connection);
  signal.throwIfAborted();
  return search(token);
}
