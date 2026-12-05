import { describe, expect, it } from "vitest";
import enUS from "./locales/en-US.json";

describe("whiteboard extraction (ticket 12)", () => {
  it("covers gallery header and list-heading copy", () => {
    const whiteboard = enUS.whiteboard as unknown as Record<
      string,
      Record<string, unknown>
    >;
    expect(whiteboard.header?.title).toBe("Whiteboard");
    expect(whiteboard.gallery?.recentlyModified).toBe("Recently modified");
  });

  it("covers the gallery empty state and back-home action", () => {
    const whiteboard = enUS.whiteboard as unknown as Record<
      string,
      Record<string, unknown>
    >;
    expect(whiteboard.emptyState?.title).toBe("Nothing on the whiteboard yet.");
    expect(whiteboard.emptyState?.description).toBe(
      "Boards appear here once you draw something in a project's Whiteboard view.",
    );
    expect(whiteboard.emptyState?.backToHome).toBe("Back to Home");
  });

  it("covers canvas welcome and fullscreen copy", () => {
    const whiteboard = enUS.whiteboard as unknown as Record<
      string,
      Record<string, unknown>
    >;
    expect(whiteboard.canvas?.welcome).toBe("Welcome to the Whiteboard");
    expect(whiteboard.canvas?.enterFullscreen).toBe("Enter fullscreen");
    expect(whiteboard.canvas?.exitFullscreen).toBe("Exit fullscreen");
  });

  it("covers gallery search, sort, and project-picker dialog copy", () => {
    const whiteboard = enUS.whiteboard;
    expect(whiteboard.header.startWhiteboard).toBe("Start whiteboard");
    expect(whiteboard.emptyState.startWhiteboard).toBe("Start whiteboard");

    expect(whiteboard.gallery.search).toEqual({
      open: "Search whiteboards",
      placeholder: "Search by project name or key...",
      clear: "Clear search",
    });
    expect(whiteboard.gallery.sort).toEqual({
      ariaLabel: "Sort whiteboards",
      updatedAt: "Recently modified",
      name: "Name",
      asc: "Ascending",
      desc: "Descending",
    });
    expect(whiteboard.gallery.noMatchesTitle).toBe("No matching whiteboards");
    expect(whiteboard.gallery.noMatchesDescription).toBe(
      "Try a different project name or key.",
    );

    expect(whiteboard.dialog).toEqual({
      title: "Open a whiteboard",
      description:
        "Pick a project to start drawing or jump back into an existing board.",
      searchPlaceholder: "Filter projects...",
      emptyProjects: "Create a project first to use a whiteboard.",
      noMatches: "No matching projects.",
      readyToStart: "No whiteboard yet",
      existing: "Existing whiteboards",
      hasDrawing: "Has drawing",
    });
  });
});
