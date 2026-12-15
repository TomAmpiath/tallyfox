import { Menu, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { siteConfig } from "@/lib/site";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  function closeAndRestoreFocus() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const canPortal = open && typeof document !== "undefined";

  return (
    <div className="lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        className="inline-flex size-8 items-center justify-center rounded-full border border-[var(--landing-rail)] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {open ? (
          <X className="size-4" aria-hidden="true" />
        ) : (
          <Menu className="size-4" aria-hidden="true" />
        )}
      </button>

      {canPortal &&
        createPortal(
          <div className="lg:hidden">
            <div
              aria-hidden="true"
              onClick={closeAndRestoreFocus}
              className="fixed inset-0 top-16 z-40 bg-black/20 backdrop-blur-[1px] dark:bg-black/50"
            />
            <nav
              id={panelId}
              aria-label="Mobile navigation"
              className="fixed inset-x-0 top-16 z-50 border-b border-[var(--landing-rail)] bg-background/98 px-5 py-4 shadow-lg backdrop-blur-md sm:px-8"
            >
              <div className="flex flex-col gap-1">
                {siteConfig.navLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/90 transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-accent)]"
                  >
                    {item.label}
                  </a>
                ))}
                <a
                  href={siteConfig.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-accent)]"
                >
                  GitHub
                </a>
              </div>
              <div className="mt-4 border-t border-[var(--landing-rail)] pt-4">
                <a
                  href={siteConfig.appUrl}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--landing-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  {siteConfig.appLabel}
                </a>
              </div>
            </nav>
          </div>,
          document.body,
        )}
    </div>
  );
}
