"use client";

import { useMemo, useState } from "react";

export type CanvasLayerItem = {
  key: string;
  kind: "text" | "image" | "shape" | "graphic" | "block" | "widget";
  label: string;
};

type Props = {
  items: CanvasLayerItem[];
  selectedKey: string | null;
  layers: Record<string, number>;
  hidden: Record<string, boolean>;
  locked: Record<string, boolean>;
  onSelect: (item: CanvasLayerItem) => void;
  onToggleHidden: (key: string) => void;
  onToggleLocked: (key: string) => void;
  onMoveLayer: (key: string, direction: -1 | 1) => void;
};

export default function CanvasLayerManager({ items, selectedKey, layers, hidden, locked, onSelect, onToggleHidden, onToggleLocked, onMoveLayer }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "visible" | "hidden" | "locked">("all");
  const labels: Record<CanvasLayerItem["kind"], string> = { text: "Chữ", image: "Ảnh", shape: "Hình", graphic: "Nhãn dán", block: "Khối", widget: "Tiện ích" };
  const visibleItems = useMemo(() => items.filter(item => {
    const matches = (item.label + " " + labels[item.kind]).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
    const stateMatches = filter === "all" || (filter === "hidden" ? hidden[item.key] : filter === "locked" ? locked[item.key] : !hidden[item.key]);
    return matches && stateMatches;
  }).sort((a, b) => (layers[b.key] ?? 1) - (layers[a.key] ?? 1)), [items, search, filter, hidden, locked, layers]);
  return (
    <section className="canvas-layers-panel" aria-label="Quản lý lớp vật thể">
      <div className="canvas-layers-heading"><div><b>QUẢN LÝ LỚP VẬT THỂ</b><small>{items.length} lớp trên thiệp</small></div><span>{visibleItems.length}/{items.length}</span></div>
      <label className="canvas-layer-search"><span>Tìm vật thể</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Tên chữ, ảnh, sticker..." /></label>
      <div className="canvas-layer-filters">
        <button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>Tất cả</button>
        <button type="button" className={filter === "visible" ? "active" : ""} onClick={() => setFilter("visible")}>Đang hiện</button>
        <button type="button" className={filter === "hidden" ? "active" : ""} onClick={() => setFilter("hidden")}>Đang ẩn</button>
        <button type="button" className={filter === "locked" ? "active" : ""} onClick={() => setFilter("locked")}>Đang khóa</button>
      </div>
      <small className="canvas-layer-help">Lớp có chỉ số cao nằm phía trên. Chọn tên để chỉnh sửa; dùng các nút bên cạnh để sắp xếp.</small>
      {visibleItems.length === 0 ? <p className="canvas-layer-empty">{items.length === 0 ? "Chưa nhận diện được vật thể nào trên thiệp." : "Không tìm thấy vật thể phù hợp."}</p> : (
        <div className="canvas-layer-list">{visibleItems.map(item => (
          <div className={"canvas-layer-row " + (selectedKey === item.key ? "active " : "") + (hidden[item.key] ? "is-hidden " : "") + (locked[item.key] ? "is-locked" : "")} key={item.key}>
            <button type="button" className="canvas-layer-select" onClick={() => onSelect(item)} title={"Chọn " + item.label}>
              <span>{item.kind === "image" ? "▧" : item.kind === "shape" ? "◇" : item.kind === "graphic" ? "✿" : item.kind === "block" ? "▤" : item.kind === "widget" ? "▦" : "T"}</span>
              <span><b>{item.label}</b><small>{labels[item.kind]}</small></span><small className="canvas-layer-z">Z {layers[item.key] ?? 1}</small>
            </button>
            <button type="button" title={hidden[item.key] ? "Hiện lớp" : "Ẩn lớp"} aria-label={hidden[item.key] ? "Hiện lớp" : "Ẩn lớp"} onClick={() => onToggleHidden(item.key)}>{hidden[item.key] ? "◉" : "◌"}</button>
            <button type="button" title="Đưa lớp ra sau" aria-label="Đưa lớp ra sau" onClick={() => onMoveLayer(item.key, -1)}>↓</button>
            <button type="button" title="Đưa lớp lên trước" aria-label="Đưa lớp lên trước" onClick={() => onMoveLayer(item.key, 1)}>↑</button>
            <button type="button" title={locked[item.key] ? "Mở khóa lớp" : "Khóa lớp"} aria-label={locked[item.key] ? "Mở khóa lớp" : "Khóa lớp"} onClick={() => onToggleLocked(item.key)}>{locked[item.key] ? "🔒" : "🔓"}</button>
          </div>
        ))}</div>
      )}
      <div className="canvas-layer-footer"><span>{visibleItems.length} lớp đang hiển thị trong danh sách</span><button type="button" onClick={() => { setSearch(""); setFilter("all"); }}>Xóa bộ lọc</button></div>
    </section>
  );
}
