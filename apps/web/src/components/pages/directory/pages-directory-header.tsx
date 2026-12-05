import { FileText } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Layout from "@/components/common/layout";
import { SidebarTriggerHeader } from "@/components/common/sidebar-trigger-header";

type PagesDirectoryHeaderProps = {
  headerActions?: ReactNode;
};

/**
 * Header for `/pages`: sidebar toggle plus the surface identity on the left,
 * and an optional create-page action on the right.
 */
export function PagesDirectoryHeader({
  headerActions,
}: PagesDirectoryHeaderProps) {
  const { t } = useTranslation("pages");
  return (
    <Layout.Header>
      <div className="flex w-full items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <SidebarTriggerHeader />
          <div className="flex items-center gap-1.5">
            <FileText className="size-4 shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold text-card-foreground">
              {t("directory.headerTitle")}
            </span>
          </div>
        </div>
        {headerActions}
      </div>
    </Layout.Header>
  );
}
