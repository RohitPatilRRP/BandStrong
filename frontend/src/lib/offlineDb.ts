import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export interface SyncOperationItem {
  client_operation_id: string;
  operation_type: "log_set" | "complete_workout" | "log_food" | "toggle_habit" | "log_weight";
  payload: Record<string, unknown>;
  created_at: string;
}

interface BandstrongDB extends DBSchema {
  exercises: {
    key: string;
    value: Record<string, unknown>;
  };
  muscleGroups: {
    key: string;
    value: Record<string, unknown>;
  };
  foods: {
    key: string;
    value: Record<string, unknown>;
  };
  activeSession: {
    key: string;
    value: Record<string, unknown>;
  };
  syncQueue: {
    key: string;
    value: SyncOperationItem;
  };
}

let dbPromise: Promise<IDBPDatabase<BandstrongDB>> | null = null;

function getDb(): Promise<IDBPDatabase<BandstrongDB>> {
  if (!dbPromise) {
    dbPromise = openDB<BandstrongDB>("bandstrong-offline", 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("exercises")) {
          db.createObjectStore("exercises", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("muscleGroups")) {
          db.createObjectStore("muscleGroups", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("foods")) {
          db.createObjectStore("foods", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("activeSession")) {
          db.createObjectStore("activeSession", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("syncQueue")) {
          db.createObjectStore("syncQueue", { keyPath: "client_operation_id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function cacheItems(
  store: "exercises" | "muscleGroups" | "foods",
  items: Array<Record<string, unknown>>
): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(store, "readwrite");
  for (const item of items) {
    if (typeof item.id === "string") {
      await tx.store.put(item);
    }
  }
  await tx.done;
}

export async function getCachedItems<T = Record<string, unknown>>(
  store: "exercises" | "muscleGroups" | "foods"
): Promise<T[]> {
  const db = await getDb();
  return (await db.getAll(store)) as T[];
}

export async function saveActiveSessionLocal(session: Record<string, unknown>): Promise<void> {
  const db = await getDb();
  await db.put("activeSession", { ...session, id: "current" });
}

export async function getActiveSessionLocal<T = Record<string, unknown>>(): Promise<T | undefined> {
  const db = await getDb();
  return (await db.get("activeSession", "current")) as T | undefined;
}

export async function clearActiveSessionLocal(): Promise<void> {
  const db = await getDb();
  await db.delete("activeSession", "current");
}

export async function enqueueSyncOperation(op: Omit<SyncOperationItem, "client_operation_id" | "created_at">): Promise<SyncOperationItem> {
  const db = await getDb();
  const item: SyncOperationItem = {
    ...op,
    client_operation_id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  await db.put("syncQueue", item);
  return item;
}

export async function getPendingSyncOperations(): Promise<SyncOperationItem[]> {
  const db = await getDb();
  return db.getAll("syncQueue");
}

export async function removeSyncOperations(ids: string[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction("syncQueue", "readwrite");
  for (const id of ids) {
    await tx.store.delete(id);
  }
  await tx.done;
}
