import { useState, type ComponentProps, type MouseEvent } from "react";
import { isDesktopGitHub } from "@/lib/github/client";

type GitHubLinkProps = Omit<
  ComponentProps<"a">,
  "onClick" | "onAuxClick" | "target" | "rel"
> & { href: string };

/** Desktop links leave the app profile through the operating system browser. */
export function GitHubLink({ href, children, ...props }: GitHubLinkProps) {
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);

  async function open(event: MouseEvent<HTMLAnchorElement>) {
    if (!isDesktopGitHub()) return;
    event.preventDefault();
    if (opening) return;
    setOpening(true);
    setError("");
    try {
      const response = await fetch("/api/browser/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: href }),
        credentials: "omit",
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error("Browser launch failed");
    } catch {
      setError(
        "Could not open your browser. Restart Nanoboard’s local service and try again.",
      );
    } finally {
      setOpening(false);
    }
  }

  return (
    <>
      <a
        {...props}
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-busy={opening}
        onClick={(event) => void open(event)}
        onAuxClick={(event) => {
          if (event.button === 1) void open(event);
        }}
      >
        {children}
      </a>
      {error && (
        <span role="alert" className="block text-xs text-destructive">
          {error}
        </span>
      )}
    </>
  );
}
