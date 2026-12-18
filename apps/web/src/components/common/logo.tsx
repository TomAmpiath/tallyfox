import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      to="/"
      className={`flex h-8 items-center px-2 font-heading text-lg font-semibold tracking-tight ${className}`}
    >
      <LogoIcon className="mr-2" /> Tallyfox
    </Link>
  );
}

type LogoIconProps = React.SVGProps<SVGSVGElement>;

export function LogoIcon({ "aria-label": ariaLabel, ...props }: LogoIconProps) {
  const { t } = useTranslation("common");
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      aria-label={ariaLabel ?? t("logo")}
      {...props}
    >
      <image href="/favicon.svg" width="24" height="24" />
    </svg>
  );
}
