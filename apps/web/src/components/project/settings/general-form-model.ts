import type { UpdateProjectInput } from "@/lib/db/projects";
import type { Project } from "@/lib/db/schema";

export type ProjectGeneralSnapshot = Pick<
  Project,
  "name" | "slug" | "icon" | "description"
>;

export interface GeneralProjectDraft {
  name: string;
  slug: string;
  icon: string;
  description: string;
}

export function draftFromProject(
  project: ProjectGeneralSnapshot,
): GeneralProjectDraft {
  return {
    name: project.name,
    slug: project.slug,
    icon: project.icon,
    description: project.description ?? "",
  };
}

export function isGeneralDraftDirty(
  project: ProjectGeneralSnapshot,
  draft: GeneralProjectDraft,
): boolean {
  return (
    draft.name.trim() !== project.name ||
    draft.slug.trim().toUpperCase() !== project.slug ||
    draft.icon !== project.icon ||
    draft.description.trim() !== (project.description ?? "")
  );
}

export function canSaveGeneralDraft(
  project: ProjectGeneralSnapshot,
  draft: GeneralProjectDraft,
): boolean {
  return (
    draft.name.trim().length > 0 &&
    draft.slug.trim().length > 0 &&
    isGeneralDraftDirty(project, draft)
  );
}

export function generalSnapshotKey(
  project: Pick<Project, "id"> & ProjectGeneralSnapshot,
): string {
  return [
    project.id,
    project.name,
    project.slug,
    project.icon,
    project.description ?? "",
  ].join("\0");
}

export function buildGeneralProjectPatch(
  draft: GeneralProjectDraft,
): UpdateProjectInput {
  const description = draft.description.trim();
  return {
    name: draft.name.trim(),
    slug: draft.slug.trim(),
    icon: draft.icon,
    description: description.length > 0 ? description : null,
  };
}
