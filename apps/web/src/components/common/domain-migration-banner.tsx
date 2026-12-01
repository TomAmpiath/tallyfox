import { ArrowRight, HardDriveDownload, X } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  DOMAIN_MIGRATION_DISMISS_KEY,
  NEW_APP_URL,
  shouldShowDomainMigrationBanner,
} from "@/lib/domain-migration";

const ExportBackupDialog = lazy(() =>
  import("@/components/setting/content/pages/data/export-backup-dialog").then(
    (module) => ({ default: module.ExportBackupDialog }),
  ),
);

function readSessionDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DOMAIN_MIGRATION_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function writeSessionDismissed(): void {
  try {
    window.sessionStorage.setItem(DOMAIN_MIGRATION_DISMISS_KEY, "1");
  } catch {
    // Ignore storage errors (private mode / restricted contexts).
  }
}

export function DomainMigrationBanner() {
  const { t } = useTranslation("navigation");
  const [dismissed, setDismissed] = useState(readSessionDismissed);
  const [exportOpen, setExportOpen] = useState(false);

  const visible =
    typeof window !== "undefined" &&
    shouldShowDomainMigrationBanner(window.location.hostname);

  if (!visible || dismissed) return null;

  const handleDismiss = () => {
    writeSessionDismissed();
    setDismissed(true);
  };

  return (
    <>
      <div
        role="region"
        aria-label={t("domainMigration.regionLabel")}
        className="relative flex shrink-0 flex-wrap items-center justify-center gap-x-3 h-8 gap-y-1.5 border-b border-black/15 bg-[#EBFC7C] px-3 py-1 pr-9 text-xs leading-snug text-[#111111]"
      >
        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#111111] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#111111]/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-1 focus-visible:ring-offset-[#EBFC7C]"
        >
          <HardDriveDownload aria-hidden="true" className="size-3 shrink-0" />
          {t("domainMigration.exportData")}
        </button>

        <a
          href={NEW_APP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex flex-wrap items-center gap-1 rounded-sm font-medium text-[#111111] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-1 focus-visible:ring-offset-[#EBFC7C]"
        >
          <span>{t("domainMigration.message")}</span>
          <span className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2">
            {t("domainMigration.checkItOut")}
            <ArrowRight
              aria-hidden="true"
              className="size-3 shrink-0 transition-transform group-hover:translate-x-0.5"
            />
          </span>
        </a>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t("domainMigration.dismiss")}
          className="absolute top-1/2 right-2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[#111111]/70 transition-colors hover:bg-black/10 hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      </div>

      {exportOpen && (
        <Suspense fallback={null}>
          <ExportBackupDialog open={exportOpen} onOpenChange={setExportOpen} />
        </Suspense>
      )}
    </>
  );
}
