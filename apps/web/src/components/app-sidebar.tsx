import type * as React from "react";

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

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" className="border-none" {...props}>
      <SidebarHeader className="p-3 pb-1.5">
        <span className="flex h-8 items-center px-2 font-heading text-primary text-lg font-semibold tracking-tight gap-2">
          <BackgroundLogo /> Tallyfox
        </span>
      </SidebarHeader>
      <SidebarContent className="h-full overflow-hidden gap-1 py-1">
        <NavMain />
        <NavProjects />
      </SidebarContent>
      <SidebarFooter className="p-3">
        <SidebarStorageStatus />
        <NavSecondary />
        <div className="flex justify-end">
          <ThemeSwitch />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
