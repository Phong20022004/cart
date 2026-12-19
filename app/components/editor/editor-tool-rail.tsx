"use client";

const TOOLS = [
  ["templates", "▧", "Mẫu"],
  ["text", "T", "Chữ"],
  ["image", "▧", "Hình ảnh"],
  ["shapes", "◇", "Hình"],
  ["layers", "▤", "Lớp"],
  ["blocks", "▦", "Khối mẫu"],
  ["graphics", "✿", "Đồ họa"],
  ["effects", "✧", "Hiệu ứng"],
  ["music", "♫", "Âm thanh"],
  ["widgets", "⊞", "Tiện ích"],
] as const;

type Props = {
  activeTool: string;
  onChange: (tool: string) => void;
};

export default function EditorToolRail({ activeTool, onChange }: Props) {
  return (
    <nav className="studio-toolrail" aria-label="Công cụ chỉnh sửa">
      {TOOLS.map(([id, icon, label]) => (
        <button
          type="button"
          key={id}
          className={activeTool === id ? "active" : ""}
          onClick={() => onChange(id)}
          title={label}
          aria-current={activeTool === id ? "page" : undefined}
        >
          <span aria-hidden="true">{icon}</span>
          <small>{label}</small>
        </button>
      ))}
    </nav>
  );
}
