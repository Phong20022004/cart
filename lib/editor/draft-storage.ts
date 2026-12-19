const DB_NAME = "cart-editor-storage";
const STORE_NAME = "drafts";
const DB_VERSION = 1;

function openDraftDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB không khả dụng."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Không thể mở kho bản nháp."));
    request.onblocked = () => reject(new Error("Kho lưu trữ đang bị chặn bởi một tab khác."));
  });
}

async function readFromIndexedDb<T>(key: string): Promise<T | null> {
  const database = await openDraftDatabase();
  try {
    return await new Promise<T | null>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(key);
      request.onsuccess = () => resolve((request.result as T | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Không thể đọc bản nháp."));
    });
  } finally {
    database.close();
  }
}

async function writeToIndexedDb(key: string, value: unknown): Promise<void> {
  const database = await openDraftDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(value, key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Không thể lưu bản nháp."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Đã hủy lưu bản nháp."));
    });
  } finally {
    database.close();
  }
}

export async function readDraft<T>(key: string): Promise<T | null> {
  if (typeof window === "undefined") return null;

  // An IndexedDB read error is not the same as an empty draft. Propagate it
  // so autosave cannot overwrite an existing but temporarily unreadable draft.
  if (typeof indexedDB !== "undefined") {
    // A failed IndexedDB read must propagate; only a confirmed missing key
    // permits migration from the legacy localStorage store.
    const stored = await readFromIndexedDb<T>(key);
    if (stored !== null) return stored;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const legacy = JSON.parse(raw) as T;
      await writeToIndexedDb(key, legacy);
      window.localStorage.removeItem(key);
      return legacy;
    } catch (error) {
      throw new Error("Không thể khôi phục bản nháp cũ. "+(error instanceof Error ? error.message : "Dữ liệu không hợp lệ."));
    }
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    throw new Error("Không thể đọc bản nháp cũ từ bộ nhớ trình duyệt.");
  }
}

export async function writeDraft(key: string, value: unknown): Promise<void> {
  if (typeof window === "undefined") {
    throw new Error("Kho lưu trữ chỉ khả dụng trong trình duyệt.");
  }

  // IndexedDB is the primary store. Do not duplicate large image/audio payloads
  // into localStorage when IndexedDB is full: that fallback usually fails too
  // and can make the browser's synchronous storage unresponsive.
  if (typeof indexedDB !== "undefined") {
    try {
      await writeToIndexedDb(key, value);
      return;
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Lỗi không xác định";
      throw new Error("Không thể lưu bản nháp vào bộ nhớ thiết bị. "+reason+" Hãy giảm dung lượng ảnh hoặc âm thanh rồi thử lại.");
    }
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error("Không thể lưu bản nháp. Bộ nhớ trình duyệt đã đầy hoặc bị giới hạn.");
  }
}

export function draftKey(designId: string): string {
  return "cart-draft-" + designId;
}


export type DraftVersion<T = Record<string, unknown>> = {
  id: string;
  createdAt: number;
  value: T;
};

const VERSION_LIMIT = 5;

export async function listDraftVersions<T>(key: string): Promise<DraftVersion<T>[]> {
  try {
    const versions = await readFromIndexedDb<DraftVersion<T>[]>(key + "-versions");
    return Array.isArray(versions) ? versions : [];
  } catch {
    return [];
  }
}

export async function saveDraftVersion<T>(key: string, value: T): Promise<void> {
  const existing = await listDraftVersions<T>(key);
  const latest = existing[0];
  // Avoid creating nearly identical recovery points during repeated saves.
  if (latest && Date.now() - latest.createdAt < 60_000) return;
  const version: DraftVersion<T> = {
    id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8),
    createdAt: Date.now(),
    value,
  };
  const next = [version, ...existing].slice(0, VERSION_LIMIT);
  await writeToIndexedDb(key + "-versions", next);
}

export async function restoreDraftVersion<T>(key: string, versionId: string): Promise<T | null> {
  const versions = await listDraftVersions<T>(key);
  const version = versions.find((item) => item.id === versionId);
  if (!version) return null;

  // Preserve the current working draft as a recovery point before replacing it.
  const current = await readDraft<T>(key);
  if (current !== null) {
    const backup: DraftVersion<T> = {
      id: "before-restore-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7),
      createdAt: Date.now(),
      value: current,
    };
    await writeToIndexedDb(key + "-versions", [backup, ...versions].slice(0, VERSION_LIMIT));
  }

  await writeDraft(key, version.value);
  return version.value;
}
