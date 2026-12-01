export const LEGACY_APP_HOST = "tallyfox.pages.dev";
export const NEW_APP_URL = "https://app.tallyfox.fyi/";
export const DOMAIN_MIGRATION_DISMISS_KEY =
  "tallyfox:domain-migration-dismissed";

export function shouldShowDomainMigrationBanner(hostname: string): boolean {
  return hostname.toLowerCase() === LEGACY_APP_HOST;
}
