import { HTTP_METHODS } from "@/lib/db/schema";
export function isApiPair(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p.name === "string" &&
    typeof p.value === "string" &&
    typeof p.enabled === "boolean"
  );
}
export function isApiPairs(value: unknown): boolean {
  return Array.isArray(value) && value.every(isApiPair);
}
export function isApiAuth(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const a = value as Record<string, unknown>;
  return (
    ["none", "bearer", "basic"].includes(String(a.type)) &&
    [a.token, a.username, a.password].every((v) => typeof v === "string")
  );
}
export function isHttpMethod(value: unknown): boolean {
  return HTTP_METHODS.some((method) => method === value);
}
