/** Local file links store a path only; file contents never enter IndexedDB. */
export function normalizeLocalFilePath(value: string): string | null {
  let path = value.trim();
  if (path.startsWith("file:")) {
    try {
      const url = new URL(path);
      if (
        url.protocol !== "file:" ||
        (url.hostname && url.hostname !== "localhost") ||
        url.search ||
        url.hash
      )
        return null;
      path = decodeURIComponent(url.pathname).replace(/^\/(?=[a-z]:\/)/i, "");
    } catch {
      return null;
    }
  }
  if (/^[a-z]:[\\/]/i.test(path)) path = path.replaceAll("\\", "/");
  if (
    (!path.startsWith("/") && !/^[a-z]:\//i.test(path)) ||
    path.startsWith("//") ||
    Array.from(path).some(
      (char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127,
    )
  )
    return null;
  return path;
}

export function localFileName(path: string): string {
  return path.split("/").filter(Boolean).at(-1) || path;
}

export function localFileOpenUrl(path: string): string | null {
  const normalized = normalizeLocalFilePath(path);
  return normalized
    ? `nanoboard-file://open?path=${encodeURIComponent(normalized)}`
    : null;
}

export function localFileUri(path: string): string | null {
  const normalized = normalizeLocalFilePath(path);
  if (!normalized) return null;
  const parts = normalized.split("/");
  const drive = parts.shift();
  return `file:///${drive ? drive + "/" : ""}${parts.map(encodeURIComponent).join("/")}`;
}

/** Ask the local desktop service to show its native file chooser. */
export async function browseLocalFile(
  signal: AbortSignal,
): Promise<string | null> {
  const response = await fetch("/api/local-files/pick", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
    signal,
  });
  if (!response.ok)
    throw new Error(
      "Couldn’t open the file browser. Try again or enter a path.",
    );
  const result: unknown = await response.json();
  if (typeof result !== "object" || result === null || !("path" in result))
    throw new Error("Couldn’t read the selected file.");
  if (result.path === null) return null;
  const path =
    typeof result.path === "string"
      ? normalizeLocalFilePath(result.path)
      : null;
  if (!path) throw new Error("Select an existing local file.");
  return path;
}
