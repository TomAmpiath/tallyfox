import { Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ApiPair } from "@/lib/db/schema";

export function PairEditor({
  pairs,
  onChange,
  label,
}: {
  pairs: ApiPair[];
  onChange: (pairs: ApiPair[]) => void;
  label: string;
}) {
  const { t } = useTranslation("project");
  function patch(index: number, value: Partial<ApiPair>) {
    onChange(
      pairs.map((pair, i) => (i === index ? { ...pair, ...value } : pair)),
    );
  }
  return (
    <div className="space-y-2" aria-label={label}>
      {pairs.map((pair, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={pair.enabled}
            aria-label={t("api.enableRow", { index: index + 1 })}
            onChange={(e) => patch(index, { enabled: e.target.checked })}
            className="size-4 accent-primary"
          />
          <Input
            aria-label={t("api.rowName", { index: index + 1 })}
            placeholder={t("api.key")}
            value={pair.name}
            onChange={(e) => patch(index, { name: e.target.value })}
          />
          <Input
            aria-label={t("api.rowValue", { index: index + 1 })}
            placeholder={t("api.value")}
            value={pair.value}
            onChange={(e) => patch(index, { value: e.target.value })}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("api.removeRow", { index: index + 1 })}
            onClick={() => onChange(pairs.filter((_, i) => i !== index))}
          >
            <X />
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          onChange([...pairs, { name: "", value: "", enabled: true }])
        }
      >
        <Plus />
        {t("api.addRow")}
      </Button>
    </div>
  );
}
