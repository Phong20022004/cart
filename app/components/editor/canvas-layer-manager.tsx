"use client";

export type CanvasLayerItem = {
  key: string;
  kind: "text" | "image" | "shape" | "graphic" | "block" | "widget";
  label: string;
};

type CanvasLayerManagerProps = {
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

export default function CanvasLayerManager({
  items,
  selectedKey,
  layers,
  hidden,
  locked,
  onSelect,
  onToggleHidden,
  onToggleLocked,
  onMoveLayer,
}: CanvasLayerManagerProps) {
  return (
    <section className="canvas-layers-panel">
      <b>CÁC LỚP TRÊN THIỆP</b>
      <small>Chọn lớp để chỉnh sửa; có thể ẩn hoặc khóa từng đối tượng.</small>
      {items.length === 0 ? (
        <p>Chưa nhận diện được nội dung có thể chỉnh sửa. Hãy chọn chữ hoặc ảnh trên bản xem trước.</p>
      ) : (
        items.map((item) => (
          <div className={"canvas-layer-row " + (selectedKey === item.key ? "active" : "")} key={item.key}>
            <button type="button" className="canvas-layer-select" onClick={() => onSelect(item)}>
              <span>{item.kind === "image" ? "▧" : item.kind === "shape" ? "◇" : item.kind === "graphic" ? "✿" : item.kind === "block" ? "▤" : item.kind === "widget" ? "▦" : "T"}</span>
              <span>{item.label}</span>
              <small>{layers[item.key] || 1}</small>
            </button>
            <button
              type="button"
              title={hidden[item.key] ? "Hiện lớp" : "Ẩn lớp"}
              aria-label={hidden[item.key] ? "Hiện lớp" : "Ẩn lớp"}
              onClick={() => onToggleHidden(item.key)}
            >
              {hidden[item.key] ? "◉" : "◌"}
            </button>
            <button type="button" title="Đưa lớp ra sau" aria-label="Đưa lớp ra sau" onClick={() => onMoveLayer(item.key, -1)}>↓</button>
            <button type="button" title="Đưa lớp lên trước" aria-label="Đưa lớp lên trước" onClick={() => onMoveLayer(item.key, 1)}>↑</button>
            <button
              type="button"
              title={locked[item.key] ? "Mở khóa lớp" : "Khóa lớp"}
              aria-label={locked[item.key] ? "Mở khóa lớp" : "Khóa lớp"}
              onClick={() => onToggleLocked(item.key)}
            >
              {locked[item.key] ? "🔒" : "🔓"}
            </button>
          </div>
        ))
      )}
    </section>
  );
}
