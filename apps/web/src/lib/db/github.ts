import type { TallyfoxDB } from "./db";

/** Device-local secret; deliberately excluded from whole-workspace backups. */
export type GitHubCredentials = {
  provider: "github-app";
  token: string;
  oauth: {
    clientId: string;
    refreshToken: string;
    expiresAt?: number;
  };
};

export type GitHubConnection = GitHubCredentials & {
  id: "account";
  login: string;
};

export async function getGitHubConnection(db: TallyfoxDB, login: string) {
  const current = await db.githubConnections.get("account");
  if (current?.provider !== "github-app" || current.login !== login)
    throw new Error("GitHub account changed. Reload the dashboard.");
  return current;
}

export async function saveGitHubConnection(
  db: TallyfoxDB,
  credentials: GitHubCredentials,
  login: string,
  signal?: AbortSignal,
) {
  let onAbort: (() => void) | undefined;
  try {
    await db.transaction("rw", db.githubConnections, async (transaction) => {
      onAbort = () => transaction.abort();
      signal?.addEventListener("abort", onAbort, { once: true });
      signal?.throwIfAborted();
      await db.githubConnections.put({ id: "account", ...credentials, login });
      signal?.throwIfAborted();
    });
  } finally {
    if (onAbort) signal?.removeEventListener("abort", onAbort);
  }
}

// A disconnect or a new sign-in during the network request must win.
export async function rotateGitHubCredentials(
  db: TallyfoxDB,
  previous: GitHubConnection,
  credentials: GitHubCredentials,
) {
  return db.transaction("rw", db.githubConnections, async () => {
    const current = await getGitHubConnection(db, previous.login);
    if (current.token !== previous.token) return current.token;
    await db.githubConnections.put({
      id: "account",
      login: current.login,
      ...credentials,
    });
    return credentials.token;
  });
}

export async function disconnectGitHub(db: TallyfoxDB) {
  await db.githubConnections.clear();
}
