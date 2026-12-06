import { Check } from "lucide-react";
import { Fragment, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface PopoverOption {
  key: string;
  label: React.ReactNode;
  disabled?: boolean;
  disabledTooltip?: string;
}

/**
 * Shared single-select popover shell behind the task property pickers.
 * The pick resolves true on success (popover closes) and false on
 * failure (stays open under the error toast).
 */
export default function TaskOptionPopover({
  options,
  selectedKey,
  onSelect,
  align = "start",
  children,
}: {
  options: PopoverOption[];
  selectedKey: string;
  onSelect: (key: string) => Promise<boolean>;
  align?: "start" | "center" | "end";
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-48 p-0" align={align}>
        <TooltipProvider>
          <div>
            {options.map((option, index) => {
              const hasDisabledTooltip = Boolean(
                option.disabled && option.disabledTooltip,
              );
              const item = (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={option.disabled}
                  aria-disabled={option.disabled || undefined}
                  tabIndex={hasDisabledTooltip ? -1 : undefined}
                  className={cn(
                    "h-8 w-full justify-start gap-2 rounded-none px-2",
                    index === 0 && "rounded-t-md",
                    index === options.length - 1 && "rounded-b-md",
                    option.disabled && "text-muted-foreground opacity-50",
                  )}
                  onClick={() => {
                    if (option.disabled) return;
                    void onSelect(option.key).then((ok) => {
                      if (ok) setOpen(false);
                    });
                  }}
                >
                  {option.label}
                  {selectedKey === option.key && (
                    <Check className="ml-auto h-4 w-4" />
                  )}
                </Button>
              );

              if (hasDisabledTooltip) {
                return (
                  <Tooltip key={option.key}>
                    <TooltipTrigger
                      render={
                        <span
                          role="button"
                          aria-disabled="true"
                          tabIndex={0}
                          className="block w-full cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                        />
                      }
                    >
                      {item}
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {option.disabledTooltip}
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return <Fragment key={option.key}>{item}</Fragment>;
            })}
          </div>
        </TooltipProvider>
      </PopoverContent>
    </Popover>
  );
}
