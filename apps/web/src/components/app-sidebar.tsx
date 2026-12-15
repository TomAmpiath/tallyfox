import type * as React from "react";

import { useTranslation } from "react-i18next";
import { NavMain } from "@/components/nav-main";
import { NavProjects } from "@/components/nav-projects";
import { ThemeSwitch } from "@/components/theme-switch";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { NavSecondary } from "./nav-secondary";
import { SidebarStorageStatus } from "./sidebar-storage-status";
import { BackgroundLogo } from "./common/logo";
import { Button } from "./ui/button";
import Github from "@/icons/brand/github";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { t } = useTranslation("navigation");
  return (
    <Sidebar collapsible="offcanvas" className="border-none" {...props}>
      <SidebarHeader className="p-3 pb-1.5">
        <span className="flex h-8 items-center px-2 font-heading text-primary text-lg font-semibold tracking-tight gap-2">
          <BackgroundLogo /> Nanoboard
        </span>
      </SidebarHeader>
      <SidebarContent className="h-full overflow-hidden gap-1 py-1">
        <NavMain />
        <NavProjects />
      </SidebarContent>
      <SidebarFooter className="p-3">
        <SidebarStorageStatus />
        <NavSecondary />
        <div className="flex items-center justify-between">
          <Button
            size="icon-sm"
            variant="outline"
            className="text-foreground"
            nativeButton={false}
            render={
              <a
                href="https://github.com/TomAmpiath/nanoboard"
                target="_blank"
                rel="noreferrer"
                aria-label={t("githubLabel")}
              />
            }
          >
            <Github />
          </Button>
          <ThemeSwitch />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
