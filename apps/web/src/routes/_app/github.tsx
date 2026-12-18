import { GitHubLink } from "@/components/github/github-link";
import { createFileRoute } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import Layout from "@/components/common/layout";
import { SidebarTriggerHeader } from "@/components/common/sidebar-trigger-header";
import { GitHubConnect } from "@/components/github/github-connect";
import { GitHubDashboard } from "@/components/github/github-dashboard";
import { Button } from "@/components/ui/button";
import Github from "@/icons/brand/github";
import { db } from "@/lib/db/db";
import { disconnectGitHub } from "@/lib/db/github";
import { installationUrl, isDesktopGitHub } from "@/lib/github/client";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_app/github")({
  component: GitHubPage,
  head: () =>
    pageMeta(
      "GitHub · Tallyfox",
      "Your pull requests, review requests, and assigned issues.",
    ),
});

function GitHubPage() {
  const login = useLiveQuery(async () => {
    if (!isDesktopGitHub()) return null;
    const account = await db.githubConnections.get("account");
    return account?.provider === "github-app" ? account.login : null;
  }, []);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState("");
  async function disconnect() {
    setDisconnecting(true);
    setError("");
    try {
      await disconnectGitHub(db);
    } catch {
      setError("Could not remove the local connection. Try again.");
    } finally {
      setDisconnecting(false);
    }
  }
  return (
    <>
      <Layout.Header className="items-center gap-1">
        <SidebarTriggerHeader />
        <div className="flex items-center gap-1.5">
          <Github className="size-4 shrink-0" aria-hidden="true" />
          <h1 className="text-sm font-semibold text-card-foreground">GitHub</h1>
        </div>
      </Layout.Header>
      <Layout.Content>
        <div className="h-full overflow-y-auto">
          <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 lg:px-8">
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {login === undefined ? (
              <p role="status" className="text-sm text-muted-foreground">
                Loading GitHub connection…
              </p>
            ) : login ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3">
                  <p className="text-sm">
                    Connected as{" "}
                    <GitHubLink
                      className="font-semibold hover:underline"
                      href={`https://github.com/${encodeURIComponent(login)}`}
                    >
                      @{login}
                    </GitHubLink>
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <GitHubLink
                      href={installationUrl}
                      className="text-xs text-muted-foreground underline"
                    >
                      Install or request access
                    </GitHubLink>
                    <GitHubLink
                      className="text-xs text-muted-foreground underline"
                      href="https://github.com/settings/applications"
                    >
                      Manage GitHub access
                    </GitHubLink>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void disconnect()}
                      disabled={disconnecting}
                    >
                      Disconnect
                    </Button>
                  </div>
                </div>
                <GitHubDashboard key={login} login={login} />
                <p className="text-xs text-muted-foreground">
                  Disconnect removes the saved credentials from this device. To
                  revoke authorization, use GitHub settings. Organization
                  policies and SSO may limit which repositories appear.
                </p>
              </>
            ) : (
              <GitHubConnect />
            )}
          </div>
        </div>
      </Layout.Content>
    </>
  );
}
