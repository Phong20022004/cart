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
  try {
    const stored = await readFromIndexedDb<T>(key);
    if (stored !== null) return stored;
  } catch {
    // Fall back to legacy localStorage when IndexedDB is unavailable.
  }

  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const legacy = JSON.parse(raw) as T;
    try {
      await writeToIndexedDb(key, legacy);
      window.localStorage.removeItem(key);
    } catch {
      // Keep the legacy copy if migration cannot complete.
    }
    return legacy;
  } catch {
    return null;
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
