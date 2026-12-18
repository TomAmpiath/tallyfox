import { GitHubLink } from "@/components/github/github-link";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, LoaderCircle } from "lucide-react";
import Github from "@/icons/brand/github";
import { Button } from "@/components/ui/button";

import { db } from "@/lib/db/db";
import { saveGitHubConnection } from "@/lib/db/github";
import {
  finishGitHubLogin,
  getGitHubUser,
  getAppClientId,
  installationUrl,
  isDesktopGitHub,
  startGitHubLogin,
  type DeviceCode,
} from "@/lib/github/client";

export function GitHubConnect() {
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

  async function connect() {
    operation.current?.abort();
    const controller = new AbortController();
    operation.current = controller;
    setError("");
    setBusy(true);
    try {
      const clientId = await getAppClientId(controller.signal);
      const code = await startGitHubLogin(clientId, controller.signal);
      controller.signal.throwIfAborted();
      setDevice(code);
      const credentials = await finishGitHubLogin(
        clientId,
        code,
        controller.signal,
      );
      const user = await getGitHubUser(credentials.token, controller.signal);
      controller.signal.throwIfAborted();
      await saveGitHubConnection(
        db,
        credentials,
        user.login,
        controller.signal,
      );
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
            <p className="text-sm">
              Sign in with your own GitHub account. Tallyfox requests read-only
              access to issues, pull requests and repository metadata.
            </p>
            <p className="text-sm text-muted-foreground">
              For private repositories, your organization must include them in
              its Tallyfox installation.{" "}
              <GitHubLink href={installationUrl} className="underline">
                Install or request access
              </GitHubLink>
            </p>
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
                <GitHubLink
                  className="inline-flex items-center gap-2 text-sm font-medium underline"
                  href={device.verification_uri}
                >
                  Continue on GitHub{" "}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </GitHubLink>
                <p className="text-xs text-muted-foreground">
                  Waiting for authorization. This code expires in{" "}
                  {Math.ceil(device.expires_in / 60)} minutes.
                </p>
              </div>
            ) : (
              <Button onClick={() => void connect()} disabled={busy}>
                {busy ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : (
                  <Github aria-hidden="true" />
                )}
                Connect GitHub account
              </Button>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Open Tallyfox with the desktop launcher to sign in to the GitHub
            App.
          </p>
        )}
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
          Access and refresh tokens are saved unencrypted in this browser’s
          local database and excluded from workspace backups. You can disconnect
          at any time. Only repositories allowed by your GitHub permissions will
          appear.
        </p>
      </div>
    </div>
  );
}
