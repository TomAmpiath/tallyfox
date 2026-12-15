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
) {
  await db.githubConnections.put({ id: "account", token, login });
}

export async function disconnectGitHub(db: NanoboardDB) {
  await db.githubConnections.clear();
}
