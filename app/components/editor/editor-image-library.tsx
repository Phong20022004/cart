"use client";

import styles from "./editor-image-library.module.css";

type ImageLibraryItem = { key: string; src: string; index: number };

type Props = {
  items: ImageLibraryItem[];
  targetKey: string;
  onTargetChange: (key: string) => void;
  onUpload: (files: FileList | null) => void | Promise<void>;
  onUse: (src: string) => void;
  onRemove: (index: number) => void;
};

const TARGETS = [
  { key: "coverPhoto", label: "Ảnh bìa" },
  { key: "photo", label: "Ảnh chính bên trong thiệp" },
];

export default function EditorImageLibrary({
  items,
  targetKey,
  onTargetChange,
  onUpload,
  onUse,
  onRemove,
}: Props) {
  const sizeMb = (items.reduce((sum, item) => sum + item.src.length * 0.75, 0) / 1024 / 1024).toFixed(2);

  return (
    <section className={styles.manager}>
      <label className={styles.upload}>
        <span>＋</span><b>Tải ảnh lên</b>
        <small>JPG, PNG, WebP · tối đa 8 MB/ảnh · tối đa 10 ảnh</small>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(event) => {
            void onUpload(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
      </label>
      <small className={styles.usage}>{items.length} / 10 ảnh · {sizeMb} MB ước tính</small>
      <label className={styles.target}>
        Chọn vị trí muốn sử dụng ảnh
        <select value={targetKey} onChange={(event) => onTargetChange(event.target.value)}>
          {TARGETS.map((target) => <option key={target.key} value={target.key}>{target.label}</option>)}
        </select>
      </label>
      {items.length === 0 ? (
        <div className={styles.empty}>
          <span>▧</span><b>Chưa có ảnh nào</b>
          <small>Tải ảnh lên để tạo thư viện riêng cho thiệp.</small>
        </div>
      ) : (
        <div className={styles.grid}>
          {items.map((item, index) => (
            <article className={styles.card} key={item.key}>
              <button type="button" className={styles.use} onClick={() => onUse(item.src)} title="Dùng ảnh tại vị trí đã chọn">
                <img src={item.src} alt={`Ảnh thư viện ${index + 1}`} />
                <span>Dùng ảnh</span>
              </button>
              <div><b>Ảnh {index + 1}</b><button type="button" onClick={() => onRemove(item.index)}>Xóa</button></div>
            </article>
          ))}
        </div>
      )}
      <p className={styles.tip}>Chọn ảnh trong thư viện rồi nhấn “Dùng ảnh” để thay ảnh tại vị trí đã chọn. Xóa ảnh khỏi thư viện không xóa ảnh đã đặt trên thiệp.</p>
    </section>
  );
}
