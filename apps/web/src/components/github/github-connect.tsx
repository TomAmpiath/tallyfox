import { useEffect, useRef, useState } from "react";
import { ExternalLink, LoaderCircle } from "lucide-react";
import Github from "@/icons/brand/github";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db/db";
import { saveGitHubConnection } from "@/lib/db/github";
import {
  finishGitHubLogin,
  getGitHubUser,
  isDesktopGitHub,
  startGitHubLogin,
  type DeviceCode,
} from "@/lib/github/client";

export function GitHubConnect() {
  const configuredClientId =
    (import.meta.env.VITE_GITHUB_CLIENT_ID as string | undefined)?.trim() ?? "";
  const [clientId, setClientId] = useState(configuredClientId);
  const [token, setToken] = useState("");
  const [device, setDevice] = useState<DeviceCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const operation = useRef<AbortController | null>(null);
  useEffect(() => () => operation.current?.abort(), []);

  function cancel() {
    operation.current?.abort();
    operation.current = null;
    setBusy(false);
    setDevice(null);
  }

  async function connect(method: "oauth" | "token") {
    operation.current?.abort();
    const controller = new AbortController();
    operation.current = controller;
    setError("");
    setBusy(true);
    try {
      let accessToken = token.trim();
      if (method === "oauth") {
        const code = await startGitHubLogin(clientId.trim(), controller.signal);
        if (controller.signal.aborted) return;
        setDevice(code);
        accessToken = await finishGitHubLogin(
          clientId.trim(),
          code,
          controller.signal,
        );
      }
      const user = await getGitHubUser(accessToken, controller.signal);
      controller.signal.throwIfAborted();
      await saveGitHubConnection(
        db,
        accessToken,
        user.login,
        controller.signal,
      );
      setToken("");
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error
            ? cause.message
            : "GitHub could not be connected. Try again.",
        );
    } finally {
      if (operation.current === controller) {
        setBusy(false);
        setDevice(null);
      }
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl rounded-xl border bg-card p-6 sm:p-8">
      <Github className="mb-5 size-9" aria-hidden="true" />
      <h2 className="text-xl font-semibold">Your GitHub work, in one place</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Connect your account to see your open pull requests, reviews waiting for
        you, and assigned issues across repositories.
      </p>
      <div className="mt-6 space-y-4">
        {isDesktopGitHub() ? (
          <>
            {!configuredClientId && (
              <div className="space-y-2">
                <label
                  className="text-sm font-medium"
                  htmlFor="github-client-id"
                >
                  GitHub OAuth client ID
                </label>
                <Input
                  id="github-client-id"
                  value={clientId}
                  onChange={(event) => setClientId(event.target.value)}
                  disabled={busy}
                  placeholder="OAuth app client ID"
                  autoComplete="off"
                />
                <p className="text-xs text-muted-foreground">
                  One-time app setup: register Nanoboard in{" "}
                  <a
                    className="underline"
                    href="https://github.com/settings/developers"
                    target="_blank"
                    rel="noreferrer"
                  >
                    GitHub developer settings
                  </a>
                  , enable Device Flow, and enter its public client ID. Do not
                  enter a client secret.
                </p>
              </div>
            )}
            {device ? (
              <div
                className="space-y-3 rounded-lg border bg-muted/30 p-4"
                role="status"
              >
                <p className="text-sm">
                  Enter this code on GitHub, then authorize access:
                </p>
                <p className="select-all font-mono text-2xl font-semibold tracking-widest">
                  {device.user_code}
                </p>
                <a
                  className="inline-flex items-center gap-2 text-sm font-medium underline"
                  href={device.verification_uri}
                  target="_blank"
                  rel="noreferrer"
                >
                  Continue on GitHub{" "}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
                <p className="text-xs text-muted-foreground">
                  Waiting for authorization. This code expires in{" "}
                  {Math.ceil(device.expires_in / 60)} minutes.
                </p>
              </div>
            ) : (
              <Button
                onClick={() => void connect("oauth")}
                disabled={busy || !clientId.trim()}
              >
                {busy ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : (
                  <Github aria-hidden="true" />
                )}
                Connect GitHub account
              </Button>
            )}
            <p className="text-xs text-muted-foreground">
              GitHub’s OAuth permissions include repository write access for
              private repositories. This dashboard only reads data.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Open Nanoboard with the desktop launcher for GitHub sign-in. In this
            browser, you can connect using a personal access token below.
          </p>
        )}
        <details
          className="rounded-lg border p-3"
          open={isDesktopGitHub() ? undefined : true}
        >
          <summary className="cursor-pointer text-sm font-medium">
            Connect with a personal access token
          </summary>
          <form
            className="mt-3 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void connect("token");
            }}
          >
            <p className="text-xs text-muted-foreground">
              Use a{" "}
              <a
                href="https://github.com/settings/tokens"
                className="underline"
                target="_blank"
                rel="noreferrer"
              >
                classic token
              </a>{" "}
              with repo and read:org scopes for private repositories and
              organization access. Organization approval or SSO authorization
              may also be required.
            </p>
            <label className="sr-only" htmlFor="github-token">
              GitHub personal access token
            </label>
            <Input
              id="github-token"
              type="password"
              autoComplete="off"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              disabled={busy}
              placeholder="GitHub personal access token"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={busy || !token.trim()}
            >
              Connect with token
            </Button>
          </form>
        </details>
        {busy && (
          <Button variant="ghost" onClick={cancel}>
            Cancel connection
          </Button>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Your access token is saved unencrypted in this browser’s local
          database and excluded from workspace backups. You can disconnect at
          any time. Only repositories allowed by your GitHub permissions will
          appear.
        </p>
      </div>
    </div>
  );
}
