import { describe, expect, it } from "vitest";
import {
  buildGeneralProjectPatch,
  canSaveGeneralDraft,
  draftFromProject,
  generalSnapshotKey,
  isGeneralDraftDirty,
} from "./general-form-model";

const sampleProject = {
  id: "proj-1",
  name: "Nanoboard",
  slug: "NANO",
  icon: "Layout",
  description: "Local-first space",
};

describe("general settings form model", () => {
  it("hydrates a clean draft from a project and defaults missing description to empty", () => {
    const draft = draftFromProject(sampleProject);
    expect(draft).toEqual({
      name: "Nanoboard",
      slug: "NANO",
      icon: "Layout",
      description: "Local-first space",
    });
    expect(isGeneralDraftDirty(sampleProject, draft)).toBe(false);
    expect(canSaveGeneralDraft(sampleProject, draft)).toBe(false);

    const noDesc = draftFromProject({
      ...sampleProject,
      description: undefined,
    });
    expect(noDesc.description).toBe("");
    expect(
      isGeneralDraftDirty({ ...sampleProject, description: undefined }, noDesc),
    ).toBe(false);
  });

  it("ignores surrounding whitespace and lowercase slug differences that normalize identically", () => {
    const draft = {
      name: "  Nanoboard  ",
      slug: " nano ",
      icon: "Layout",
      description: "  Local-first space  ",
    };
    expect(isGeneralDraftDirty(sampleProject, draft)).toBe(false);
    expect(canSaveGeneralDraft(sampleProject, draft)).toBe(false);
  });

  it("marks draft dirty and saveable when any general detail changes", () => {
    const renamed = {
      ...draftFromProject(sampleProject),
      name: "Nanoboard v2",
    };
    expect(isGeneralDraftDirty(sampleProject, renamed)).toBe(true);
    expect(canSaveGeneralDraft(sampleProject, renamed)).toBe(true);

    const clearedDescription = {
      ...draftFromProject(sampleProject),
      description: "   ",
    };
    expect(isGeneralDraftDirty(sampleProject, clearedDescription)).toBe(true);
    expect(canSaveGeneralDraft(sampleProject, clearedDescription)).toBe(true);
  });

  it("blocks saving when required name or slug is blank", () => {
    expect(
      canSaveGeneralDraft(sampleProject, {
        ...draftFromProject(sampleProject),
        name: "   ",
      }),
    ).toBe(false);
    expect(
      canSaveGeneralDraft(sampleProject, {
        ...draftFromProject(sampleProject),
        slug: "  ",
      }),
    ).toBe(false);
  });

  it("changes snapshot key only when id or general fields change", () => {
    const base = generalSnapshotKey(sampleProject);
    expect(generalSnapshotKey({ ...sampleProject })).toBe(base);
    expect(
      generalSnapshotKey({ ...sampleProject, name: "Nanoboard v2" }),
    ).not.toBe(base);
    expect(generalSnapshotKey({ ...sampleProject, id: "proj-2" })).not.toBe(
      base,
    );
  });

  it("builds a trimmed update patch and converts blank description to null", () => {
    expect(
      buildGeneralProjectPatch({
        name: "  Roadmap  ",
        slug: " rmp ",
        icon: "Rocket",
        description: "  Ship Q4  ",
      }),
    ).toEqual({
      name: "Roadmap",
      slug: "rmp",
      icon: "Rocket",
      description: "Ship Q4",
    });

    expect(
      buildGeneralProjectPatch({
        name: "Roadmap",
        slug: "RMP",
        icon: "Rocket",
        description: "   ",
      }),
    ).toEqual({
      name: "Roadmap",
      slug: "RMP",
      icon: "Rocket",
      description: null,
    });
  });
});
