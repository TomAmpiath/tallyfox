import { FilePlus2, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { PageEmojiIconPicker } from "@/components/pages/editor/page-emoji-icon-picker";
import { PageLogoIcon } from "@/components/pages/page-logo";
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
import { Kbd } from "@/components/ui/kbd";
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
import { formatMediumDate } from "@/lib/format";
import { i18n } from "@/lib/i18n";
import { getProjectIcon } from "@/lib/project-icons";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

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
 * Dialog for creating a Page directly from `/pages`, styled as a tactile
 * miniature document sheet with an interactive project filing path at the top,
 * a stamp-style lazy emoji/icon logo picker, optional H1 title (falling back
 * to "Untitled"), and live project-key + date metadata. Stays on `/pages`.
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

  const createdDateLabel = formatMediumDate(new Date());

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
      <DialogContent
        className="max-w-lg gap-0 overflow-hidden p-0"
        showCloseButton={false}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{t("directory.createDialog.title")}</DialogTitle>
          <DialogDescription>
            {t("directory.createDialog.description")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)}>
          <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-muted/35 px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-1.5 text-xs">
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
                  aria-label={t("directory.createDialog.projectLabel")}
                  className="h-7 max-w-52 gap-1.5 rounded-md border-border/80 bg-background px-2 text-xs font-medium shadow-2xs hover:bg-accent/50"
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
                        <span className="truncate text-foreground">
                          {selectedProject.name}
                        </span>
                      </>
                    ) : null}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent
                  align="start"
                  alignItemWithTrigger={false}
                  className="min-w-48 max-w-64"
                >
                  <SelectGroup>
                    {projects.map((project) => {
                      const ProjectIcon = getProjectIcon(project.icon);
                      return (
                        <SelectItem
                          key={project.id}
                          value={project.id}
                          className="cursor-pointer py-1.5 pl-2 text-xs"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <ProjectIcon
                              className="size-3.5 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span className="truncate">{project.name}</span>
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <span
                aria-hidden="true"
                className="select-none text-muted-foreground/45"
              >
                /
              </span>
              <span className="truncate font-medium text-muted-foreground">
                {t("directory.createDialog.title")}
              </span>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t("directory.createDialog.cancel")}
              disabled={submitting}
              onClick={resetAndClose}
              className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          </div>

          <div className="bg-muted/20">
            <div className="relative overflow-hidden bg-card px-5 pt-5 pb-6 shadow-xs">
              <div className="relative flex flex-col gap-3.5">
                <div className="flex items-start justify-between gap-2">
                  <PageEmojiIconPicker
                    value={logo}
                    onChange={setLogo}
                    onRemove={logo ? () => setLogo(null) : undefined}
                    disabled={submitting}
                    align="start"
                    trigger={
                      <button
                        type="button"
                        aria-label={
                          logo
                            ? t("logoPicker.changeLogo")
                            : t("logoPicker.addIcon")
                        }
                        style={
                          logo?.type === "icon"
                            ? {
                                backgroundColor: `color-mix(in srgb, ${logo.color} 12%, transparent)`,
                                borderColor: `color-mix(in srgb, ${logo.color} 28%, transparent)`,
                              }
                            : undefined
                        }
                        className={cn(
                          "group/stamp relative grid size-12 cursor-pointer place-items-center rounded-xl transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
                          logo
                            ? "border border-border bg-muted/50 hover:brightness-95 dark:hover:brightness-110"
                            : "border border-dashed border-border bg-muted/30 hover:border-foreground/30 hover:bg-accent/60",
                        )}
                      >
                        <PageLogoIcon
                          logo={logo}
                          className={logo ? "size-6" : "size-5"}
                          emojiClassName="size-6 text-2xl leading-none"
                        />
                        {!logo && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-1 -bottom-1 grid size-4 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-2xs transition-transform duration-150 group-hover/stamp:scale-105 group-hover/stamp:text-foreground motion-reduce:transition-none"
                          >
                            <Plus className="size-2.5" />
                          </span>
                        )}
                      </button>
                    }
                  />
                </div>

                <Input
                  unstyled
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  autoFocus
                  disabled={submitting}
                  aria-label={t("directory.createDialog.titleLabel")}
                  placeholder={t("directory.createDialog.titlePlaceholder")}
                  className="w-full **:data-[slot=input]:h-auto **:data-[slot=input]:px-0 **:data-[slot=input]:py-0.5 **:data-[slot=input]:text-2xl **:data-[slot=input]:leading-tight **:data-[slot=input]:font-semibold **:data-[slot=input]:tracking-tight **:data-[slot=input]:text-foreground **:data-[slot=input]:placeholder:text-muted-foreground/45 **:data-[slot=input]:outline-none"
                />

                <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                  {selectedProject && (
                    <span className="rounded bg-muted/80 px-1.5 py-0.5 text-[10px] font-medium tracking-wider text-foreground/75">
                      {selectedProject.slug}
                    </span>
                  )}
                  <span aria-hidden="true" className="text-muted-foreground/40">
                    ·
                  </span>
                  <span>{createdDateLabel}</span>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="items-center px-4 py-3 sm:justify-between">
            <div className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
              <Kbd>↵</Kbd>
              <span>{t("directory.createDialog.submit")}</span>
            </div>

            <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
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
                className="gap-1.5 bg-primary hover:bg-primary/90 disabled:opacity-50"
              >
                <FilePlus2 className="size-3.5" aria-hidden="true" />
                {submitting
                  ? t("directory.createDialog.creating")
                  : t("directory.createDialog.submit")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
