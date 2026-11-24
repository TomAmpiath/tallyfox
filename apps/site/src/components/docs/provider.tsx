import type { ReactNode } from "react";
import { RootProvider } from "fumadocs-ui/provider/astro";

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
        options: {
          type: "static",
          api: "/api/search.json",
        },
      }}
    >
      {children}
    </RootProvider>
  );
}
