const DRAFT_PREFIX = "cart-draft-";

export function readDraft<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : null;
  } catch {
    return null;
  }
}

export function writeDraft(key: string, value: unknown): void {
  if (typeof window === "undefined") throw new Error("Draft storage is only available in the browser.");
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    if (error instanceof DOMException && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED")) {
      throw new Error("Không đủ dung lượng trình duyệt để lưu bản nháp. Hãy giảm dung lượng ảnh/âm thanh rồi thử lại.");
    }
    throw error;
  }
}

export function draftKey(designId: string): string {
  return DRAFT_PREFIX + designId;
}
