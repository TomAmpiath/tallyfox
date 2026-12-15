import { createId } from "@paralleldrive/cuid2";
import type { ApiEnvironment, ApiHistory, ApiRequest } from "@/lib/db/schema";

const MAX_RESPONSE_BYTES = 1024 * 1024;
export function prepareApiRequest(
  request: ApiRequest,
  environment?: ApiEnvironment,
) {
  const variables = new Map(
    environment?.variables
      .filter((p) => p.enabled && p.name.trim())
      .map((p) => [p.name.trim(), p.value]),
  );
  const resolve = (value: string) =>
    value.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (_, name: string) => {
      const replacement = variables.get(name.trim());
      if (replacement === undefined)
        throw new Error(`Missing environment variable: ${name.trim()}`);
      return replacement;
    });
  const url = new URL(resolve(request.url));
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("Use an http:// or https:// URL.");
  if (url.username || url.password)
    throw new Error(
      "Use the Auth tab for credentials instead of embedding them in the URL.",
    );
  for (const p of request.params.filter((p) => p.enabled && p.name.trim()))
    url.searchParams.append(resolve(p.name), resolve(p.value));
  const headers = new Headers();
  for (const p of request.headers.filter((p) => p.enabled && p.name.trim()))
    headers.append(resolve(p.name), resolve(p.value));
  if (request.auth.type === "bearer")
    headers.set("Authorization", `Bearer ${resolve(request.auth.token)}`);
  if (request.auth.type === "basic") {
    const bytes = new TextEncoder().encode(
      `${resolve(request.auth.username)}:${resolve(request.auth.password)}`,
    );
    headers.set(
      "Authorization",
      `Basic ${btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))}`,
    );
  }
  let body: string | undefined;
  if (
    !["GET", "HEAD"].includes(request.method) &&
    request.bodyType !== "none"
  ) {
    body = resolve(request.body);
    const mime = {
      json: "application/json",
      text: "text/plain",
      form: "application/x-www-form-urlencoded",
    }[request.bodyType];
    if (request.bodyType === "json") JSON.parse(body);
    if (!headers.has("Content-Type")) headers.set("Content-Type", mime);
  }
  return {
    url: url.toString(),
    init: {
      method: request.method,
      headers,
      body,
      credentials: "omit",
      cache: "no-store",
    } satisfies RequestInit,
  };
}

/** The desktop service forwards locally; hosted installs send directly. */
export async function sendApiRequest(
  request: ApiRequest,
  environment: ApiEnvironment | undefined,
  signal: AbortSignal,
): Promise<ApiHistory> {
  const { url, init } = prepareApiRequest(request, environment);
  const started = performance.now();
  // The desktop launcher uses this fixed loopback origin. Hosted PWAs retain
  // direct fetch and its CORS rules; credentials never enter a remote proxy.
  if (
    typeof location !== "undefined" &&
    location.origin === "http://127.0.0.1:47831"
  ) {
    const bridge = await fetch("/api/http/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        method: init.method,
        headers: Object.fromEntries(init.headers),
        body: init.body,
      }),
      signal,
      cache: "no-store",
      credentials: "omit",
    });
    if (!bridge.ok) {
      throw new Error(
        bridge.status === 404
          ? "Restart Nanoboard’s local service to enable API requests."
          : "The local request service could not reach the API. Check the URL, connection and TLS certificate.",
      );
    }
    const result = (await bridge.json()) as Pick<
      ApiHistory,
      "status" | "statusText" | "headers" | "body" | "size" | "truncated"
    >;
    return {
      ...result,
      id: createId(),
      projectId: request.projectId,
      requestId: request.id,
      method: request.method,
      url,
      duration: Math.round(performance.now() - started),
      createdAt: Date.now(),
    };
  }
  const response = await fetch(url, { ...init, signal });
  const reader = response.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let truncated = false;
  try {
    if (reader) {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const remaining = MAX_RESPONSE_BYTES - size;
        chunks.push(value.subarray(0, remaining));
        size += Math.min(value.length, remaining);
        if (value.length > remaining) {
          truncated = true;
          await reader.cancel();
          break;
        }
      }
    }
  } finally {
    reader?.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return {
    id: createId(),
    projectId: request.projectId,
    requestId: request.id,
    method: request.method,
    url,
    status: response.status,
    statusText: response.statusText,
    headers: Array.from(response.headers, ([name, value]) => ({
      name,
      value,
      enabled: true,
    })),
    body: new TextDecoder().decode(bytes),
    size,
    truncated,
    duration: Math.round(performance.now() - started),
    createdAt: Date.now(),
  };
}
export function prettyResponse(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}
