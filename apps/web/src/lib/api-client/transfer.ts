import { createId } from "@paralleldrive/cuid2";
import type { TallyfoxDB } from "@/lib/db/db";
import type { ApiCollection, ApiRequest } from "@/lib/db/schema";
import { validateApiRequest } from "@/lib/db/api-client";

export async function exportApiCollection(
  db: TallyfoxDB,
  projectId: string,
): Promise<string> {
  return db.transaction("r", [db.apiCollections, db.apiRequests], async () =>
    JSON.stringify(
      {
        format: "tallyfox-api-collection",
        version: 1,
        folders: await db.apiCollections
          .where("projectId")
          .equals(projectId)
          .toArray(),
        requests: await db.apiRequests
          .where("projectId")
          .equals(projectId)
          .toArray(),
      },
      null,
      2,
    ),
  );
}
export async function importApiCollection(
  db: TallyfoxDB,
  projectId: string,
  text: string,
): Promise<number> {
  const doc = JSON.parse(text) as Record<string, unknown>;
  if (
    !doc ||
    (doc.format !== "tallyfox-api-collection" &&
      doc.format !== "nanoboard-api-collection") ||
    doc.version !== 1 ||
    !Array.isArray(doc.folders) ||
    !Array.isArray(doc.requests)
  ) {
    throw new Error("Choose a Tallyfox API collection JSON file.");
  }
  const now = Date.now();
  const ids = new Map<string, string>();
  const folders: ApiCollection[] = doc.folders.map((value: unknown) => {
    if (!value || typeof value !== "object") throw new Error("Invalid folder.");
    const folder = value as Record<string, unknown>;
    if (
      typeof folder.id !== "string" ||
      typeof folder.name !== "string" ||
      !folder.name.trim() ||
      ids.has(folder.id)
    )
      throw new Error("Invalid folder.");
    const id = createId();
    ids.set(folder.id, id);
    return {
      id,
      projectId,
      name: folder.name.trim(),
      createdAt: now,
      updatedAt: now,
    };
  });
  const requests: ApiRequest[] = doc.requests.map((value: unknown) => {
    if (!value || typeof value !== "object")
      throw new Error("Invalid request.");
    const r = value as ApiRequest;
    validateApiRequest(r);
    if (
      typeof r.collectionId !== "string" ||
      (r.collectionId && !ids.has(r.collectionId))
    )
      throw new Error("Request folder not found.");
    return {
      id: createId(),
      projectId,
      collectionId: ids.get(r.collectionId) ?? "",
      name: r.name.trim(),
      method: r.method,
      url: r.url,
      params: r.params,
      headers: r.headers,
      auth: r.auth,
      bodyType: r.bodyType,
      body: r.body,
      createdAt: now,
      updatedAt: now,
    };
  });
  await db.transaction(
    "rw",
    [db.projects, db.apiCollections, db.apiRequests],
    async () => {
      if (!(await db.projects.get(projectId)))
        throw new Error("Project not found.");
      await db.apiCollections.bulkAdd(folders);
      await db.apiRequests.bulkAdd(requests);
    },
  );
  return requests.length;
}
export function downloadApiCollection(text: string): void {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "tallyfox-apis.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
