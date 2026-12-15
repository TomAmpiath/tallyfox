import type { TallyfoxDB } from "./db";

/** Device-local secret; deliberately excluded from whole-workspace backups. */
export type GitHubConnection = {
  id: "account";
  token: string;
  login: string;
};

export async function saveGitHubConnection(
  db: TallyfoxDB,
  token: string,
  login: string,
) {
  await db.githubConnections.put({ id: "account", token, login });
}

export async function disconnectGitHub(db: TallyfoxDB) {
  await db.githubConnections.clear();
}
