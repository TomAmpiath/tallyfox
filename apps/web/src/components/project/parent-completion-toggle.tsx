import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

/**
 * Toggle block controlling whether parent tasks in a project can move into a
 * final column while any subtask remains unfinished.
 */
export function ParentCompletionToggle({
  id,
  label,
  hint,
  checked,
  onCheckedChange,
  compact = false,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 border border-border p-3",
        compact ? "rounded-lg bg-muted/40" : "rounded-xl bg-muted/50",
      )}
    >
      <div className="space-y-0.5">
        <label
          htmlFor={id}
          className={cn(
            "block cursor-pointer font-medium text-foreground",
            compact ? "text-xs" : "text-sm",
          )}
        >
          {label}
        </label>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
