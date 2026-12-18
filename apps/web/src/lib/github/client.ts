import type { GitHubCredentials } from "@/lib/db/github";

/** GitHub traffic is opt-in; credentials never enter task data or response caches. */
export const isDesktopGitHub = () =>
  typeof location !== "undefined" &&
  location.origin === "http://127.0.0.1:47831";

export type GitHubUser = { login: string; html_url: string };
export type GitHubItem = {
  id: number | string;
  node_id: string;
  mergeStateStatus?: string;
  number: number;
  title: string;
  html_url: string;
  repository_url: string;
  updated_at: string;
  draft?: boolean;
  user: { login: string } | null;
};
export type GitHubResults = {
  items: GitHubItem[];
  total_count: number;
  incomplete_results: boolean;
};
export const categories = {
  authored: { title: "My open PRs", query: "is:pr is:open author:" },
  reviews: {
    title: "Review requests",
    query: "is:pr is:open review-requested:",
  },
  assigned: { title: "Assigned issues", query: "is:issue is:open assignee:" },
} as const;
export type GitHubCategory = keyof typeof categories;
export const PAGE_SIZE = 25;

export class GitHubAuthorizationError extends Error {
  constructor() {
    super(
      "GitHub rejected the saved credentials. Disconnect and connect again.",
    );
  }
}

async function githubRequest<T>(
  url: string,
  init: RequestInit,
  signal: AbortSignal,
): Promise<T> {
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(30_000)]);
  let status: number;
  let body: string;
  if (isDesktopGitHub()) {
    const response = await fetch("/api/http/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        method: init.method ?? "GET",
        headers: Object.fromEntries(new Headers(init.headers)),
        body: init.body,
      }),
      signal: requestSignal,
      credentials: "omit",
      cache: "no-store",
    });
    if (!response.ok)
      throw new Error(
        "GitHub could not be reached. Check your connection and restart Tallyfox’s local service if needed.",
      );
    const result = (await response.json()) as {
      status: number;
      body: string;
      truncated: boolean;
    };
    if (result.truncated)
      throw new Error("GitHub returned too much data. Try again.");
    status = result.status;
    body = result.body;
  } else {
    const response = await fetch(url, {
      ...init,
      signal: requestSignal,
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
    });
    status = response.status;
    body = await response.text();
  }
  if (status === 401) throw new GitHubAuthorizationError();
  if (status === 403 || status === 429)
    throw new Error(
      "GitHub denied access or its rate limit was reached. Check repository / organization access, or wait before refreshing.",
    );
  if (status < 200 || status >= 300)
    throw new Error(`GitHub request failed (${status}). Try again later.`);
  return JSON.parse(body) as T;
}

function api<T>(path: string, token: string, signal: AbortSignal): Promise<T> {
  return githubRequest(
    `https://api.github.com${path}`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
    },
    signal,
  );
}

export class GitHubQueryError extends Error {}

export async function githubQuery<T>(
  token: string,
  query: string,
  variables: Record<string, string | string[] | null>,
  signal: AbortSignal,
  { allowPartial = false } = {},
) {
  const response = await githubRequest<{ data?: T; errors?: unknown[] }>(
    "https://api.github.com/graphql",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
    },
    signal,
  );
  if (!response.data || (!allowPartial && response.errors?.length))
    throw new GitHubQueryError(
      "Could not load merge status. Check GitHub access and retry.",
    );
  return response.data;
}

export function getGitHubUser(token: string, signal: AbortSignal) {
  return api<GitHubUser>("/user", token, signal);
}

export function searchGitHub(
  token: string,
  login: string,
  category: GitHubCategory,
  page: number,
  signal: AbortSignal,
) {
  if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(login))
    throw new Error("GitHub returned an invalid account name.");
  const params = new URLSearchParams({
    q: `${categories[category].query}${login}`,
    sort: "updated",
    order: "desc",
    per_page: String(PAGE_SIZE),
    page: String(page),
  });
  return api<GitHubResults>(`/search/issues?${params}`, token, signal);
}

export type DeviceCode = {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
};

type OAuthResult = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
};

export const installationUrl =
  "https://github.com/apps/tallyfox-desktop/installations/new";

// Resolve only the public registration. A renamed or reassigned slug must
// never turn into a sign-in prompt for a different developer or broader grant.
export async function getAppClientId(signal: AbortSignal) {
  const app = await githubRequest<{
    id?: number;
    owner?: { id: number };
    client_id?: string;
    permissions?: Record<string, string>;
  }>(
    "https://api.github.com/apps/tallyfox-desktop",
    {
      headers: { Accept: "application/vnd.github+json" },
    },
    signal,
  );
  const allowed = ["metadata", "issues", "pull_requests"];
  const permissions = app.permissions;
  if (
    app.id !== 6286036 ||
    app.owner?.id !== 74437170 ||
    !app.client_id ||
    !permissions ||
    allowed.some((key) => permissions[key] !== "read") ||
    Object.keys(permissions).some((key) => !allowed.includes(key))
  ) {
    throw new Error(
      "Tallyfox could not verify its read-only GitHub App. Update Tallyfox or contact the maintainer.",
    );
  }
  return app.client_id;
}

function credentials(clientId: string, result: OAuthResult): GitHubCredentials {
  if (!result.access_token) throw new GitHubAuthorizationError();
  if (!result.refresh_token) throw new GitHubAuthorizationError();
  return {
    provider: "github-app",
    token: result.access_token,
    oauth: {
      clientId,
      refreshToken: result.refresh_token,
      expiresAt: result.expires_in
        ? Date.now() + result.expires_in * 1000
        : undefined,
    },
  };
}

async function oauth<T>(
  path: string,
  params: Record<string, string>,
  signal: AbortSignal,
) {
  if (!isDesktopGitHub())
    throw new Error(
      "Open Tallyfox with the desktop launcher to sign in to GitHub.",
    );
  return githubRequest<T>(
    `https://github.com/login/${path}`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(params).toString(),
    },
    signal,
  );
}

export async function startGitHubLogin(clientId: string, signal: AbortSignal) {
  const result = await oauth<DeviceCode & OAuthResult>(
    "device/code",
    {
      client_id: clientId,
      scope: "offline_access",
    },
    signal,
  );
  if (
    result.error ||
    !result.device_code ||
    !result.user_code ||
    !Number.isFinite(result.expires_in) ||
    !Number.isFinite(result.interval) ||
    result.expires_in <= 0 ||
    result.interval <= 0 ||
    result.verification_uri !== "https://github.com/login/device"
  )
    throw new Error(
      "GitHub sign-in could not start. Check that Device Flow is enabled for the Tallyfox GitHub App.",
    );
  return result;
}

export function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal.addEventListener("abort", abort, { once: true });
  });
}

export async function finishGitHubLogin(
  clientId: string,
  device: DeviceCode,
  signal: AbortSignal,
) {
  const deadline = Date.now() + device.expires_in * 1000;
  let interval = device.interval * 1000;
  while (Date.now() < deadline) {
    await delay(Math.min(interval, Math.max(0, deadline - Date.now())), signal);
    if (Date.now() >= deadline) break;
    const result = await oauth<OAuthResult>(
      "oauth/access_token",
      {
        client_id: clientId,
        device_code: device.device_code,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      },
      signal,
    );
    if (result.access_token) return credentials(clientId, result);
    if (result.error === "slow_down") {
      interval += 5000;
      continue;
    }
    if (result.error === "authorization_pending") continue;
    if (result.error === "access_denied")
      throw new Error(
        "GitHub authorization was declined. You can connect again when ready.",
      );
    if (result.error === "expired_token") break;
    throw new Error(
      "GitHub authorization failed. Check the GitHub App settings and try again.",
    );
  }
  throw new Error(
    "The GitHub sign-in code expired. Connect again to get a new code.",
  );
}

export async function refreshGitHubLogin({
  clientId,
  refreshToken,
}: NonNullable<GitHubCredentials["oauth"]>) {
  // Rotation consumes the refresh token. Let it finish even if a panel unmounts.
  const result = await oauth<OAuthResult>(
    "oauth/access_token",
    {
      client_id: clientId,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    },
    AbortSignal.timeout(30_000),
  );
  if (result.error === "bad_refresh_token")
    throw new GitHubAuthorizationError();
  if (!result.access_token || !result.refresh_token)
    throw new Error("GitHub could not renew the connection. Try again later.");
  return credentials(clientId, result);
}

export function githubItemUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.origin === "https://github.com" && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
