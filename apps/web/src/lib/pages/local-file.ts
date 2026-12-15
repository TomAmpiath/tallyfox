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
      path = decodeURIComponent(url.pathname);
    } catch {
      return null;
    }
  }
  if (
    !path.startsWith("/") ||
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
  return normalized
    ? `file://${normalized.split("/").map(encodeURIComponent).join("/")}`
    : null;
}
