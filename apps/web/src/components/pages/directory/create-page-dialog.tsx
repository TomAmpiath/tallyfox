import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { PageEmojiIconPicker } from "@/components/pages/editor/page-emoji-icon-picker";
import { PageLogoIcon } from "@/components/pages/page-logo";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { db } from "@/lib/db/db";
import { createPage } from "@/lib/db/pages";
import type { PageLogo, Project } from "@/lib/db/schema";
import { i18n } from "@/lib/i18n";
import { getProjectIcon } from "@/lib/project-icons";
import { toast } from "@/lib/toast";

type CreatePageDialogProps = {
  open: boolean;
  projects: readonly Project[];
  initialProjectId?: string;
  onOpenChange: (open: boolean) => void;
  onCreated?: (projectId: string, pageId: string) => void;
};

function resolveSelectedProject(
  projects: readonly Project[],
  selectedProjectId: string | null,
  initialProjectId?: string,
): Project | undefined {
  const preferredId = selectedProjectId ?? initialProjectId;
  if (preferredId) {
    const match = projects.find((project) => project.id === preferredId);
    if (match) return match;
  }
  return projects[0];
}

/**
 * Dialog for creating a Page directly from `/pages`, with an optional
 * emoji/icon logo, optional title (falling back to "Untitled"), and a
 * required target project selector. Stays on `/pages` after creation.
 */
export function CreatePageDialog({
  open,
  projects,
  initialProjectId,
  onOpenChange,
  onCreated,
}: CreatePageDialogProps) {
  const { t } = useTranslation("pages");
  const [title, setTitle] = useState("");
  const [logo, setLogo] = useState<PageLogo | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  const selectedProject = resolveSelectedProject(
    projects,
    selectedProjectId,
    initialProjectId,
  );
  const resolvedProjectId = selectedProject?.id ?? "";
  const SelectedProjectIcon = selectedProject
    ? getProjectIcon(selectedProject.icon)
    : null;

  function resetAndClose() {
    setTitle("");
    setLogo(null);
    setSelectedProjectId(null);
    onOpenChange(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (submitting) return;
    if (!nextOpen) {
      resetAndClose();
      return;
    }
    onOpenChange(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting || !resolvedProjectId) return;
    setSubmitting(true);
    try {
      const pageId = await createPage(db, resolvedProjectId, {
        title: title.trim(),
        logo,
      });
      onCreated?.(resolvedProjectId, pageId);
      const createdMessage = i18n.t("pages:directory.createDialog.created");
      toast.success(createdMessage);
      resetAndClose();
    } catch (error) {
      const fallbackError = i18n.t("pages:list.errors.create");
      toast.error(error instanceof Error ? error.message : fallbackError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md" showCloseButton={false}>
        <DialogHeader className="gap-1.5 px-3 pt-4 pb-1">
          <DialogTitle className="sr-only">
            {t("directory.createDialog.title")}
          </DialogTitle>
          <Breadcrumb>
            <BreadcrumbList className="gap-1 text-xs">
              <BreadcrumbItem className="font-medium tracking-wide text-muted-foreground">
                {t("directory.headerTitle")}
              </BreadcrumbItem>
              <BreadcrumbSeparator className="[&>svg]:size-3.5" />
              <BreadcrumbItem className="font-medium text-foreground">
                {t("directory.createDialog.title")}
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <DialogDescription className="sr-only">
            {t("directory.createDialog.description")}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="space-y-4"
        >
          <div className="flex items-center gap-3 px-3 pt-2">
            <PageEmojiIconPicker
              value={logo}
              onChange={setLogo}
              onRemove={logo ? () => setLogo(null) : undefined}
              disabled={submitting}
              trigger={
                <button
                  type="button"
                  aria-label={
                    logo ? t("logoPicker.changeLogo") : t("logoPicker.addIcon")
                  }
                  className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg border border-border bg-muted/40 transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                >
                  <PageLogoIcon
                    logo={logo}
                    className="size-5"
                    emojiClassName="size-5 text-lg leading-none"
                  />
                </button>
              }
            />

            <Input
              unstyled
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              autoFocus
              disabled={submitting}
              aria-label={t("directory.createDialog.titleLabel")}
              placeholder={t("directory.createDialog.titlePlaceholder")}
              className="min-w-0 flex-1 [&_[data-slot=input]]:h-auto [&_[data-slot=input]]:px-0 [&_[data-slot=input]]:py-1.5 [&_[data-slot=input]]:text-xl [&_[data-slot=input]]:leading-tight [&_[data-slot=input]]:font-semibold [&_[data-slot=input]]:tracking-tight [&_[data-slot=input]]:text-foreground [&_[data-slot=input]]:placeholder:text-muted-foreground [&_[data-slot=input]]:outline-none"
            />
          </div>

          <div className="px-3">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 px-3 py-2.5">
              <label
                htmlFor="create-page-project"
                className="shrink-0 text-sm font-medium text-muted-foreground"
              >
                {t("directory.createDialog.projectLabel")}
              </label>

              <Select
                value={resolvedProjectId}
                onValueChange={(nextValue) => {
                  if (typeof nextValue === "string" && nextValue.length > 0) {
                    setSelectedProjectId(nextValue);
                  }
                }}
                disabled={submitting || projects.length === 0}
              >
                <SelectTrigger
                  id="create-page-project"
                  size="sm"
                  className="min-w-44 max-w-60 bg-background"
                >
                  <SelectValue
                    placeholder={t("directory.createDialog.projectPlaceholder")}
                  >
                    {selectedProject && SelectedProjectIcon ? (
                      <>
                        <SelectedProjectIcon
                          className="size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span className="truncate">{selectedProject.name}</span>
                      </>
                    ) : null}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="end" alignItemWithTrigger={false}>
                  <SelectGroup>
                    {projects.map((project) => {
                      const ProjectIcon = getProjectIcon(project.icon);
                      return (
                        <SelectItem key={project.id} value={project.id}>
                          <ProjectIcon
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <span>{project.name}</span>
                        </SelectItem>
                      );
                    })}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              onClick={resetAndClose}
              disabled={submitting}
              variant="outline"
              size="sm"
              className="border-border text-foreground hover:bg-accent"
            >
              {t("directory.createDialog.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={!resolvedProjectId || submitting}
              size="sm"
              className="bg-primary hover:bg-primary/90 disabled:opacity-50"
            >
              {submitting
                ? t("directory.createDialog.creating")
                : t("directory.createDialog.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
