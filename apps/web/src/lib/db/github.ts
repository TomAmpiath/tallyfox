import type { NanoboardDB } from "./db";

/** Device-local secret; deliberately excluded from whole-workspace backups. */
export type GitHubConnection = {
  id: "account";
  token: string;
  login: string;
};

export async function saveGitHubConnection(
  db: NanoboardDB,
  token: string,
  login: string,
  signal?: AbortSignal,
) {
  let onAbort: (() => void) | undefined;
  try {
    await db.transaction("rw", db.githubConnections, async (transaction) => {
      onAbort = () => transaction.abort();
      signal?.addEventListener("abort", onAbort, { once: true });
      signal?.throwIfAborted();
      await db.githubConnections.put({ id: "account", token, login });
      signal?.throwIfAborted();
    });
  } finally {
    if (onAbort) signal?.removeEventListener("abort", onAbort);
  }
}

export async function disconnectGitHub(db: NanoboardDB) {
  await db.githubConnections.clear();
}
