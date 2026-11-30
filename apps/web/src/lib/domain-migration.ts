export const LEGACY_APP_HOST = "nanoboard.pages.dev";
export const NEW_APP_URL = "https://app.nanoboard.fyi/";
export const DOMAIN_MIGRATION_DISMISS_KEY =
  "nanoboard:domain-migration-dismissed";

export function shouldShowDomainMigrationBanner(hostname: string): boolean {
  return hostname.toLowerCase() === LEGACY_APP_HOST;
}
