import { createId } from "@paralleldrive/cuid2";
import type { NanoboardDB } from "./db";
import type {
  ApiCollection,
  ApiEnvironment,
  ApiHistory,
  ApiRequest,
} from "./schema";
import { isApiAuth, isApiPairs, isHttpMethod } from "../api-client/validation";

export function newApiRequest(
  projectId: string,
  collectionId = "",
): ApiRequest {
  return {
    id: createId(),
    projectId,
    collectionId,
    name: "New request",
    method: "GET",
    url: "",
    params: [],
    headers: [],
    auth: { type: "none", token: "", username: "", password: "" },
    bodyType: "none",
    body: "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}
export function validateApiRequest(request: ApiRequest): void {
  if (
    !request.name.trim() ||
    !isHttpMethod(request.method) ||
    !isApiPairs(request.params) ||
    !isApiPairs(request.headers) ||
    !isApiAuth(request.auth) ||
    !["none", "json", "text", "form"].includes(request.bodyType) ||
    typeof request.url !== "string" ||
    typeof request.body !== "string"
  ) {
    throw new Error(
      "Invalid request. Check the name, method, headers and body.",
    );
  }
}
export async function saveApiRequest(
  db: NanoboardDB,
  request: ApiRequest,
): Promise<void> {
  validateApiRequest(request);
  await db.transaction(
    "rw",
    [db.projects, db.apiRequests, db.apiCollections],
    async () => {
      if (!(await db.projects.get(request.projectId)))
        throw new Error("Project not found.");
      const existing = await db.apiRequests.get(request.id);
      if (existing && existing.projectId !== request.projectId)
        throw new Error("Request belongs to another project.");
      if (request.collectionId) {
        const collection = await db.apiCollections.get(request.collectionId);
        if (collection?.projectId !== request.projectId)
          throw new Error("Folder not found in this project.");
      }
      await db.apiRequests.put({
        ...request,
        name: request.name.trim(),
        updatedAt: Date.now(),
      });
    },
  );
}
export async function saveApiCollection(
  db: NanoboardDB,
  collection: ApiCollection,
): Promise<void> {
  if (!collection.name.trim()) throw new Error("Enter a folder name.");
  await db.transaction("rw", [db.projects, db.apiCollections], async () => {
    if (!(await db.projects.get(collection.projectId)))
      throw new Error("Project not found.");
    const old = await db.apiCollections.get(collection.id);
    if (old && old.projectId !== collection.projectId)
      throw new Error("Folder belongs to another project.");
    await db.apiCollections.put({
      ...collection,
      name: collection.name.trim(),
      updatedAt: Date.now(),
    });
  });
}
export async function deleteApiCollection(
  db: NanoboardDB,
  id: string,
): Promise<void> {
  await db.transaction("rw", [db.apiCollections, db.apiRequests], async () => {
    // Keep requests when removing a folder.
    await db.apiRequests
      .where("collectionId")
      .equals(id)
      .modify({ collectionId: "" });
    await db.apiCollections.delete(id);
  });
}
export async function deleteApiRequest(
  db: NanoboardDB,
  id: string,
): Promise<void> {
  await db.transaction("rw", [db.apiRequests, db.apiHistory], async () => {
    await db.apiHistory.where("requestId").equals(id).delete();
    await db.apiRequests.delete(id);
  });
}
export async function saveApiEnvironment(
  db: NanoboardDB,
  environment: ApiEnvironment,
): Promise<void> {
  if (!environment.name.trim() || !isApiPairs(environment.variables))
    throw new Error("Enter an environment name and valid variables.");
  await db.transaction("rw", [db.projects, db.apiEnvironments], async () => {
    if (!(await db.projects.get(environment.projectId)))
      throw new Error("Project not found.");
    const old = await db.apiEnvironments.get(environment.id);
    if (old && old.projectId !== environment.projectId)
      throw new Error("Environment belongs to another project.");
    await db.apiEnvironments.put({
      ...environment,
      name: environment.name.trim(),
      updatedAt: Date.now(),
    });
  });
}
export async function deleteApiEnvironment(
  db: NanoboardDB,
  id: string,
): Promise<void> {
  await db.apiEnvironments.delete(id);
}
export async function recordApiHistory(
  db: NanoboardDB,
  response: ApiHistory,
): Promise<void> {
  await db.transaction("rw", [db.apiRequests, db.apiHistory], async () => {
    if (
      (await db.apiRequests.get(response.requestId))?.projectId !==
      response.projectId
    )
      return;
    await db.apiHistory.add(response);
    const rows = await db.apiHistory
      .where("requestId")
      .equals(response.requestId)
      .sortBy("createdAt");
    await db.apiHistory.bulkDelete(
      rows.slice(0, Math.max(0, rows.length - 20)).map((row) => row.id),
    );
  });
}
export async function clearApiHistory(
  db: NanoboardDB,
  requestId: string,
): Promise<void> {
  await db.apiHistory.where("requestId").equals(requestId).delete();
}
