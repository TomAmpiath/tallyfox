import { FileText } from "lucide-react";
import { useTranslation } from "react-i18next";
import Layout from "@/components/common/layout";
import { SidebarTriggerHeader } from "@/components/common/sidebar-trigger-header";

/**
 * Title-only header for `/pages`: sidebar toggle plus the surface identity.
 * Mirrors the Whiteboard gallery header without create controls.
 */
export function PagesDirectoryHeader() {
  const { t } = useTranslation("pages");
  return (
    <Layout.Header>
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-1">
          <SidebarTriggerHeader />
          <div className="flex items-center gap-1.5">
            <FileText className="size-4 shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold text-card-foreground">
              {t("directory.headerTitle")}
            </span>
          </div>
        </div>
      </div>
    </Layout.Header>
  );
}
