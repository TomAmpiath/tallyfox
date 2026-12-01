import { describe, expect, it } from "vitest";
import {
  LEGACY_APP_HOST,
  shouldShowDomainMigrationBanner,
} from "./domain-migration";

describe("shouldShowDomainMigrationBanner", () => {
  it("shows on the legacy pages.dev host", () => {
    expect(shouldShowDomainMigrationBanner(LEGACY_APP_HOST)).toBe(true);
    expect(shouldShowDomainMigrationBanner("NANOBOARD.PAGES.DEV")).toBe(true);
  });

  it("hides on the new domain, localhost, and self-hosted origins", () => {
    expect(shouldShowDomainMigrationBanner("app.nanoboard.fyi")).toBe(false);
    expect(shouldShowDomainMigrationBanner("nanoboard.fyi")).toBe(false);
    expect(shouldShowDomainMigrationBanner("localhost")).toBe(false);
    expect(shouldShowDomainMigrationBanner("127.0.0.1")).toBe(false);
    expect(shouldShowDomainMigrationBanner("tasks.example.com")).toBe(false);
  });
});
