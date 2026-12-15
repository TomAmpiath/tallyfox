import { useLocation, useNavigate } from "@tanstack/react-router";
import { FileText, House, SplinePointer } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Github from "@/icons/brand/github";
import Stickies from "@/icons/stickies";

type NavButtonProps = {
  tooltip: string;
  isActive: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
};

function NavButton({
  tooltip,
  isActive,
  onClick,
  icon,
  label,
}: NavButtonProps) {
  return (
    <SidebarMenuButton
      tooltip={tooltip}
      isActive={isActive}
      size="default"
      className="h-8 text-[15px] text-muted-foreground transition-[width,height,padding,color] hover:text-primary data-[active=true]:text-primary data-[active=true]:hover:text-primary"
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
    </SidebarMenuButton>
  );
}

export function NavMain() {
  const navigate = useNavigate();
  const pathname = useLocation({
    select: (location) => location.pathname.replace(/\/+$/, ""),
  });
  const { t } = useTranslation("navigation");

  return (
    <SidebarGroup className="shrink-0 gap-1 px-3">
      <SidebarGroupContent>
        <SidebarMenu className="gap-0.5">
          <SidebarMenuItem className="flex flex-col gap-0.5">
            <NavButton
              tooltip={t("home")}
              isActive={pathname === "" || pathname === "/"}
              onClick={() => navigate({ to: "/" })}
              icon={<House aria-hidden="true" />}
              label={t("home")}
            />
            <NavButton
              tooltip={t("stickies")}
              isActive={pathname === "/stickies"}
              onClick={() => navigate({ to: "/stickies" })}
              icon={<Stickies className="shrink-0 size-4" aria-hidden="true" />}
              label={t("stickies")}
            />
            <NavButton
              tooltip={t("whiteboard")}
              isActive={pathname === "/whiteboard"}
              onClick={() => navigate({ to: "/whiteboard" })}
              icon={<SplinePointer aria-hidden="true" />}
              label={t("whiteboard")}
            />
            <NavButton
              tooltip={t("pages")}
              isActive={pathname === "/pages"}
              onClick={() => navigate({ to: "/pages" })}
              icon={<FileText aria-hidden="true" />}
              label={t("pages")}
            />
            <NavButton
              tooltip="GitHub"
              isActive={pathname === "/github"}
              onClick={() => navigate({ to: "/github" })}
              icon={<Github aria-hidden="true" />}
              label="GitHub"
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
