import type { ReactNode } from "react";
import { RootProvider } from "fumadocs-ui/provider/astro";
import { StaticSearchDialog } from "@/components/docs/search";

export interface ProviderProps {
  pathname: string;
  params?: Record<string, string | undefined>;
  children: ReactNode;
}

export function Provider({ pathname, params, children }: ProviderProps) {
  return (
    <RootProvider
      pathname={pathname}
      params={params}
      search={{
        SearchDialog: StaticSearchDialog,
      }}
    >
      {children}
    </RootProvider>
  );
}
