import type { ReactNode } from "react";
import type * as PageTree from "fumadocs-core/page-tree";
import type { TOCItemType } from "fumadocs-core/toc";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  EditOnGitHub,
} from "fumadocs-ui/layouts/docs/page";
import { Provider } from "@/components/docs/provider";
import { baseOptions } from "@/lib/layout.shared";

export interface DocsViewProps {
  pathname: string;
  params?: Record<string, string | undefined>;
  tree: PageTree.Root;
  title: string;
  description?: string;
  toc: TOCItemType[];
  full?: boolean;
  editUrl?: string;
  children?: ReactNode;
}

export function DocsView({
  pathname,
  params,
  tree,
  title,
  description,
  toc,
  full,
  editUrl,
  children,
}: DocsViewProps) {
  return (
    <Provider pathname={pathname} params={params}>
      <DocsLayout {...baseOptions()} tree={tree}>
        <DocsPage toc={toc} full={full}>
          <DocsTitle>{title}</DocsTitle>
          {description && <DocsDescription>{description}</DocsDescription>}
          <DocsBody>{children}</DocsBody>
          {editUrl && (
            <div className="mt-6 flex items-center">
              <EditOnGitHub href={editUrl} />
            </div>
          )}
        </DocsPage>
      </DocsLayout>
    </Provider>
  );
}
