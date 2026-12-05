import { createFileRoute } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Layout from "@/components/common/layout";
import { PagesDirectoryEmptyState } from "@/components/pages/directory/pages-directory-empty-state";
import { PagesDirectoryHeader } from "@/components/pages/directory/pages-directory-header";
import { PagesDirectoryTree } from "@/components/pages/directory/pages-directory-tree";
import { db } from "@/lib/db/db";
import { listPagesDirectory } from "@/lib/db/pages";
import { getActiveLocale } from "@/lib/format";
import { i18n } from "@/lib/i18n";
import { buildPagesDirectoryTree } from "@/lib/pages/list-model";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_app/pages")({
  component: RouteComponent,
  head: () => {
    const title = i18n.t("seo:pagesDirectoryTitle");
    const description = i18n.t("seo:pagesDirectoryDescription");
    return pageMeta(title, description);
  },
});

function RouteComponent() {
  const { t } = useTranslation("pages");
  const directory = useLiveQuery(() => listPagesDirectory(db), []);
  // Manual expand/collapse state stays strictly in memory for the current
  // visit so each arrival starts from the predictable default (non-empty open,
  // empty collapsed).
  const [openOverrides, setOpenOverrides] = useState<Map<string, boolean>>(
    () => new Map(),
  );

  const untitledLabel = t("untitled");
  const activeLocale = getActiveLocale();

  const tree = useMemo(() => {
    if (!directory) return null;
    return buildPagesDirectoryTree(directory.projects, directory.pages, {
      openOverrides,
      untitledLabel,
      locale: activeLocale,
    });
  }, [directory, openOverrides, untitledLabel, activeLocale]);

  function handleToggleFolder(projectId: string, open: boolean) {
    setOpenOverrides((prev) => {
      const next = new Map(prev);
      next.set(projectId, open);
      return next;
    });
  }

  return (
    <>
      <PagesDirectoryHeader />
      <Layout.Content>
        <div className="h-full overflow-y-auto">
          {directory === undefined ? null : directory.projects.length === 0 ? (
            <div className="flex h-full items-center justify-center p-6">
              <PagesDirectoryEmptyState />
            </div>
          ) : (
            <div className="mx-auto w-full max-w-4xl px-6 py-8 lg:px-10">
              <div className="rounded-lg border border-border bg-card">
                <PagesDirectoryTree
                  folders={tree?.folders ?? []}
                  onToggleFolder={handleToggleFolder}
                />
              </div>
            </div>
          )}
        </div>
      </Layout.Content>
    </>
  );
}
