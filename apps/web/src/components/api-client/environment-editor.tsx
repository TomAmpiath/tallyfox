import { createId } from "@paralleldrive/cuid2";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PairEditor } from "./pair-editor";
import type { ApiEnvironment } from "@/lib/db/schema";
import { db } from "@/lib/db/db";
import { deleteApiEnvironment, saveApiEnvironment } from "@/lib/db/api-client";
import { toast } from "@/lib/toast";

export function EnvironmentEditor({
  projectId,
  environment,
  onClose,
  onSaved,
}: {
  projectId: string;
  environment?: ApiEnvironment;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const { t } = useTranslation("project");
  const [draft, setDraft] = useState<ApiEnvironment>(
    () =>
      environment ?? {
        id: createId(),
        projectId,
        name: "",
        variables: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
  );
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      await saveApiEnvironment(db, draft);
      onSaved(draft.id);
      onClose();
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!window.confirm(t("api.deleteEnvironmentConfirm"))) return;
    setBusy(true);
    try {
      await deleteApiEnvironment(db, draft.id);
      onSaved("");
      onClose();
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="border-b bg-muted/20 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{t("api.environment")}</h2>
        <Button variant="ghost" size="sm" onClick={onClose}>
          {t("api.close")}
        </Button>
      </div>
      <Input
        aria-label={t("api.environmentName")}
        placeholder={t("api.environmentName")}
        value={draft.name}
        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
      />
      <p className="text-xs text-muted-foreground">{t("api.variablesHelp")}</p>
      <PairEditor
        label={t("api.variables")}
        pairs={draft.variables}
        onChange={(variables) => setDraft({ ...draft, variables })}
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => void save()}
          disabled={busy || !draft.name.trim()}
        >
          {t("api.saveEnvironment")}
        </Button>
        {environment && (
          <Button
            variant="destructive"
            size="sm"
            disabled={busy}
            onClick={() => void remove()}
          >
            {t("api.delete")}
          </Button>
        )}
      </div>
    </section>
  );
}
