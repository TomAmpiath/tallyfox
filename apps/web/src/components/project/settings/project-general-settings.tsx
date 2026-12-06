import { ArrowUpFromLine, FileDown, Trash2 } from "lucide-react";
import { lazy, type ReactNode, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import ProjectDeleteDialog from "@/components/project/project-delete-dialog";
import ProjectIconPicker from "@/components/project/project-icon-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { db } from "@/lib/db/db";
import { PROJECT_NAME_MAX, updateProject } from "@/lib/db/projects";
import type { Project } from "@/lib/db/schema";
import { i18n } from "@/lib/i18n";
import { PROJECT_SLUG_MAX } from "@/lib/task-key";
import { toast } from "@/lib/toast";
import { errorMessage } from "@/lib/utils";
import {
  buildGeneralProjectPatch,
  canSaveGeneralDraft,
  draftFromProject,
  generalSnapshotKey,
  isGeneralDraftDirty,
} from "./general-form-model";

// Keep the task transfer dialogs (and crypto envelope) out of the initial bundle.
const ExportTasksDialog = lazy(() =>
  import("@/components/project/tasks-import-export/export-tasks-dialog").then(
    (m) => ({ default: m.ExportTasksDialog }),
  ),
);
const ImportTasksDialog = lazy(() =>
  import("@/components/project/tasks-import-export/import-tasks-dialog").then(
    (m) => ({ default: m.ImportTasksDialog }),
  ),
);

function SectionHeader({
  title,
  description,
  destructive = false,
}: {
  title: string;
  description: string;
  destructive?: boolean;
}) {
  return (
    <div className="space-y-1">
      <h2
        className={
          destructive
            ? "text-sm font-semibold text-destructive"
            : "text-sm font-semibold text-foreground"
        }
      >
        {title}
      </h2>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function SettingsActionRow({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="space-y-0.5">
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

function ProjectDetailsSection({ project }: { project: Project }) {
  const { t } = useTranslation("project");
  const [draft, setDraft] = useState(() => draftFromProject(project));
  const [saving, setSaving] = useState(false);

  const dirty = isGeneralDraftDirty(project, draft);
  const canSave = canSaveGeneralDraft(project, draft);
  const keyPreview = draft.slug.trim().toUpperCase() || project.slug;

  function handleReset() {
    setDraft(draftFromProject(project));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (saving || !canSave) return;
    setSaving(true);
    try {
      await updateProject(db, project.id, buildGeneralProjectPatch(draft));
      const message = i18n.t("project:settings.general.details.saved");
      toast.success(message);
    } catch (error) {
      const fallback = i18n.t("project:settings.general.errors.update");
      toast.error(errorMessage(error, fallback));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-3">
      <SectionHeader
        title={t("settings.general.details.title")}
        description={t("settings.general.details.description")}
      />
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="overflow-hidden rounded-xl border border-border bg-card"
      >
        <div className="space-y-5 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-muted-foreground">
                {t("settings.general.details.iconLabel")}
              </span>
              <ProjectIconPicker
                selected={draft.icon}
                onSelect={(icon) => setDraft((prev) => ({ ...prev, icon }))}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <label
                htmlFor="project-settings-name"
                className="block text-xs font-medium text-muted-foreground"
              >
                {t("settings.general.details.nameLabel")}
              </label>
              <Input
                id="project-settings-name"
                value={draft.name}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder={t("settings.general.details.namePlaceholder")}
                maxLength={PROJECT_NAME_MAX}
                className="text-sm"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="project-settings-key"
              className="block text-xs font-medium text-muted-foreground"
            >
              {t("settings.general.details.keyLabel")}
            </label>
            <Input
              id="project-settings-key"
              value={draft.slug}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, slug: event.target.value }))
              }
              maxLength={PROJECT_SLUG_MAX}
              className="max-w-36 font-mono text-sm uppercase"
              required
            />
            <p className="text-xs text-muted-foreground">
              {t("settings.general.details.keyHint", { example: keyPreview })}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="project-settings-description"
              className="block text-xs font-medium text-muted-foreground"
            >
              {t("settings.general.details.descriptionLabel")}
            </label>
            <textarea
              id="project-settings-description"
              value={draft.description}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  description: event.target.value,
                }))
              }
              rows={3}
              placeholder={t("settings.general.details.descriptionPlaceholder")}
              className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border/70 bg-muted/30 px-4 py-3 sm:px-5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!dirty || saving}
            onClick={handleReset}
          >
            {t("settings.general.details.reset")}
          </Button>
          <Button type="submit" size="sm" disabled={!canSave || saving}>
            {saving
              ? t("settings.general.details.saving")
              : t("settings.general.details.save")}
          </Button>
        </div>
      </form>
    </section>
  );
}

function TaskBehaviorSection({ project }: { project: Project }) {
  const { t } = useTranslation("project");
  const [updating, setUpdating] = useState(false);

  async function handleBlockParentCompletionChange(checked: boolean) {
    if (updating) return;
    setUpdating(true);
    try {
      await updateProject(db, project.id, { blockParentCompletion: checked });
    } catch (error) {
      const fallback = i18n.t("project:settings.general.errors.update");
      toast.error(errorMessage(error, fallback));
    } finally {
      setUpdating(false);
    }
  }

  return (
    <section className="space-y-3">
      <SectionHeader
        title={t("settings.general.behavior.title")}
        description={t("settings.general.behavior.description")}
      />
      <div className="rounded-xl border border-border bg-card">
        <div className="flex items-start justify-between gap-4 p-4 sm:items-center sm:p-5">
          <div className="space-y-0.5">
            <label
              htmlFor="project-settings-block-parent"
              className="block cursor-pointer text-sm font-medium text-foreground"
            >
              {t("settings.general.behavior.blockParentCompletionLabel")}
            </label>
            <p className="text-xs text-muted-foreground">
              {t("settings.general.behavior.blockParentCompletionHint")}
            </p>
          </div>
          <Switch
            id="project-settings-block-parent"
            checked={Boolean(project.blockParentCompletion)}
            disabled={updating}
            onCheckedChange={(checked) =>
              void handleBlockParentCompletionChange(checked)
            }
          />
        </div>
      </div>
    </section>
  );
}

function TaskTransferSection({ project }: { project: Project }) {
  const { t } = useTranslation("project");
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [hasOpenedExport, setHasOpenedExport] = useState(false);
  const [hasOpenedImport, setHasOpenedImport] = useState(false);

  return (
    <section className="space-y-3">
      <SectionHeader
        title={t("settings.general.transfer.title")}
        description={t("settings.general.transfer.description")}
      />
      <div className="divide-y divide-border/70 rounded-xl border border-border bg-card">
        <SettingsActionRow
          title={t("settings.general.transfer.exportTitle")}
          description={t("settings.general.transfer.exportDescription")}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => {
                setHasOpenedExport(true);
                setExportOpen(true);
              }}
            >
              <ArrowUpFromLine className="size-4" aria-hidden="true" />
              {t("settings.general.transfer.exportButton")}
            </Button>
          }
        />

        <SettingsActionRow
          title={t("settings.general.transfer.importTitle")}
          description={t("settings.general.transfer.importDescription")}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => {
                setHasOpenedImport(true);
                setImportOpen(true);
              }}
            >
              <FileDown className="size-4" aria-hidden="true" />
              {t("settings.general.transfer.importButton")}
            </Button>
          }
        />
      </div>

      {hasOpenedExport && (
        <Suspense fallback={null}>
          <ExportTasksDialog
            projectId={project.id}
            projectName={project.name}
            open={exportOpen}
            onOpenChange={setExportOpen}
          />
        </Suspense>
      )}
      {hasOpenedImport && (
        <Suspense fallback={null}>
          <ImportTasksDialog
            projectId={project.id}
            projectName={project.name}
            open={importOpen}
            onOpenChange={setImportOpen}
          />
        </Suspense>
      )}
    </section>
  );
}

function DangerZoneSection({
  project,
  onDeleted,
}: {
  project: Project;
  onDeleted: () => void;
}) {
  const { t } = useTranslation("project");
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <section className="space-y-3">
      <SectionHeader
        title={t("settings.general.dangerZone.title")}
        description={t("settings.general.dangerZone.description")}
        destructive
      />
      <div className="rounded-xl border border-destructive/40 bg-destructive/[0.03]">
        <SettingsActionRow
          title={t("settings.general.dangerZone.deleteTitle")}
          description={t("settings.general.dangerZone.deleteDescription")}
          action={
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="shrink-0"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {t("settings.general.dangerZone.deleteButton")}
            </Button>
          }
        />
      </div>

      <ProjectDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        projectId={project.id}
        projectName={project.name}
        onDeleted={onDeleted}
      />
    </section>
  );
}

export function ProjectGeneralSettingsSkeleton() {
  return (
    <div className="h-full overflow-y-auto bg-background" aria-hidden="true">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8">
        <div className="space-y-2">
          <div className="h-6 w-28 animate-pulse rounded bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-px w-full bg-border" />
        <div className="h-64 animate-pulse rounded-xl border border-border bg-muted/30" />
        <div className="h-24 animate-pulse rounded-xl border border-border bg-muted/30" />
        <div className="h-36 animate-pulse rounded-xl border border-border bg-muted/30" />
      </div>
    </div>
  );
}

export function ProjectGeneralSettings({
  project,
  onDeleted,
}: {
  project: Project;
  onDeleted: () => void;
}) {
  const { t } = useTranslation("project");

  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {t("settings.general.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("settings.general.description")}
          </p>
        </header>

        <Separator />

        <ProjectDetailsSection
          key={generalSnapshotKey(project)}
          project={project}
        />
        <TaskBehaviorSection project={project} />
        <TaskTransferSection project={project} />
        <DangerZoneSection project={project} onDeleted={onDeleted} />
      </div>
    </div>
  );
}
