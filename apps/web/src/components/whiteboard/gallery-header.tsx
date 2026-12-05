import { SplinePointer } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SidebarTriggerHeader } from "../common/sidebar-trigger-header";
import Layout from "../common/layout";

type GalleryHeaderProps = {
  headerActions?: ReactNode;
};

/**
 * Header for `/whiteboard`: sidebar toggle plus page identity on the left,
 * and an optional start-whiteboard action on the right.
 */
export function GalleryHeader({ headerActions }: GalleryHeaderProps) {
  const { t } = useTranslation("whiteboard");
  return (
    <Layout.Header>
      <div className="flex w-full items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <SidebarTriggerHeader />
          <div className="flex items-center gap-1.5">
            <SplinePointer className="size-4 shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold text-card-foreground">
              {t("header.title")}
            </span>
          </div>
        </div>
        {headerActions}
      </div>
    </Layout.Header>
  );
}
