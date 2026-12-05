import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type SortDirection = "asc" | "desc";

export type SortOption<T extends string> = {
  value: T;
  label: string;
};

type SortDropdownProps<K extends string> = {
  sortKey: K;
  direction: SortDirection;
  keyOptions: readonly SortOption<K>[];
  directionOptions: readonly SortOption<SortDirection>[];
  ariaLabel: string;
  onChange: (nextSort: { key: K; direction: SortDirection }) => void;
};

/**
 * Shared toolbar sort menu backed by radio groups so assistive technology
 * announces the selected sort field and direction natively.
 */
export function SortDropdown<K extends string>({
  sortKey,
  direction,
  keyOptions,
  directionOptions,
  ariaLabel,
  onChange,
}: SortDropdownProps<K>) {
  const activeLabel =
    keyOptions.find((option) => option.value === sortKey)?.label ??
    keyOptions[0]?.label ??
    "";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={ariaLabel}
            className="h-7 gap-1.5 px-2.5 text-xs font-medium"
          >
            {direction === "asc" ? (
              <ArrowUpNarrowWide className="size-3.5" aria-hidden="true" />
            ) : (
              <ArrowDownWideNarrow className="size-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{activeLabel}</span>
            <ChevronDown
              className="size-3 text-muted-foreground"
              aria-hidden="true"
            />
          </Button>
        }
      />
      <DropdownMenuContent align="end" side="bottom" className="w-44">
        <DropdownMenuRadioGroup
          value={sortKey}
          onValueChange={(nextKey) =>
            onChange({ key: nextKey as K, direction })
          }
        >
          {keyOptions.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className="text-xs"
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={direction}
          onValueChange={(nextDirection) =>
            onChange({
              key: sortKey,
              direction: nextDirection as SortDirection,
            })
          }
        >
          {directionOptions.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className="text-xs"
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
