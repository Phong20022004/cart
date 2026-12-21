"use client";

type Props = {
  title: string;
  subtitle: string;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void | Promise<void>;
  onExportPdf: () => void;
  saveStatus: "idle" | "pending" | "saving" | "saved" | "error";
  onTogglePreview: () => void;
  onDemoPreview: () => void;
  onClose: () => void;
};

export default function EditorTopbar({
  title,
  subtitle,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  onExportPdf,
  saveStatus,
  onTogglePreview,
  onDemoPreview,
  onClose,
}: Props) {
  return (
    <header className="studio-topbar">
      <a className="studio-brand" href="#" onClick={(event) => { event.preventDefault(); onClose(); }}>
        CART<span>✦</span>
      </a>
      <div className="studio-document">
        <b>{title}</b>
        <small>Bản nháp · {subtitle}</small>
      </div>
      <div className="studio-top-actions">
        <button type="button" className="studio-icon-button" onClick={onUndo} disabled={!canUndo} title="Hoàn tác (Ctrl/Cmd+Z)">↶ Hoàn tác</button>
        <button type="button" className="studio-icon-button" onClick={onRedo} disabled={!canRedo} title="Làm lại (Ctrl/Cmd+Shift+Z)">↷ Làm lại</button>
        <small className="studio-save-status" role="status" aria-live="polite">{saveStatus === "pending" ? "Chờ lưu…" : saveStatus === "saving" ? "Đang lưu…" : saveStatus === "saved" ? "Đã tự động lưu" : saveStatus === "error" ? "Lưu thất bại" : "Tự động lưu"}</small>
        <button type="button" className="studio-save" onClick={() => { void onSave(); }}>💾 Lưu nháp</button>
        <button type="button" className="studio-icon-button" onClick={onExportPdf} title="In hoặc lưu thiệp thành PDF">⇩ PDF</button>
        <button type="button" className="studio-demo-preview" onClick={onDemoPreview} aria-label="Xem thử bản demo thiệp">▶ Xem demo</button>
        <button type="button" className="studio-preview-button" onClick={onTogglePreview} aria-label="Xem thử thiệp">◉ Xem thử</button>
        <button type="button" className="studio-publish" disabled title="Cần backend để xuất bản đường link">Xuất bản ↗</button>
        <button type="button" className="close studio-close" onClick={onClose} aria-label="Đóng">×</button>
      </div>
    </header>
  );
}
