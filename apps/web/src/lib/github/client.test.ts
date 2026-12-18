import { afterEach, expect, it, vi } from "vitest";
import {
  getAppClientId,
  startGitHubLogin,
  finishGitHubLogin,
  refreshGitHubLogin,
} from "./client";

const signal = new AbortController().signal;
const app = {
  id: 6286036,
  owner: { id: 74437170 },
  client_id: "public-id",
  permissions: { issues: "read", pull_requests: "read", metadata: "read" },
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it.each([
  { ...app, id: 1 },
  { ...app, owner: { id: 1 } },
  { ...app, permissions: { ...app.permissions, issues: "write" } },
  { ...app, permissions: { ...app.permissions, contents: "read" } },
  { ...app, permissions: { metadata: "read" } },
])(
  "rejects a different app, owner or permission set %#",
  async (registration) => {
    vi.stubGlobal("fetch", async () => Response.json(registration));
    await expect(getAppClientId(signal)).rejects.toThrow("read-only");
  },
);

it("uses device authorization and rotates GitHub App credentials without a client secret", async () => {
  vi.stubGlobal("location", { origin: "http://127.0.0.1:47831" });
  const requests: { url: string; body?: string }[] = [];
  const replies = [
    app,
    {
      device_code: "device",
      user_code: "display",
      verification_uri: "https://github.com/login/device",
      interval: 1,
      expires_in: 900,
    },
    { access_token: "first", refresh_token: "refresh", expires_in: 28800 },
    { access_token: "second", refresh_token: "rotated", expires_in: 28800 },
  ];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    expect(url).toBe("/api/http/send");
    requests.push(JSON.parse(String(init.body)));
    return Response.json({
      status: 200,
      body: JSON.stringify(replies.shift()),
      truncated: false,
    });
  });
  const id = await getAppClientId(signal);
  const device = await startGitHubLogin(id, signal);
  expect(requests[0].url).toBe("https://api.github.com/apps/tallyfox-desktop");
  expect(requests[1].body).toBe("client_id=public-id&scope=offline_access");
  vi.useFakeTimers();
  const pending = finishGitHubLogin(id, device, signal);
  await vi.advanceTimersByTimeAsync(1000);
  const first = await pending;
  expect(first.provider).toBe("github-app");
  const second = await refreshGitHubLogin(first.oauth);
  expect(second.oauth.refreshToken).toBe("rotated");
  expect(requests[3].body).toBe(
    "client_id=public-id&grant_type=refresh_token&refresh_token=refresh",
  );
  expect(JSON.stringify(requests)).not.toContain("client_secret");
});
