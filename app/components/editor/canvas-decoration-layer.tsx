"use client";

import type { CSSProperties } from "react";
import type { CanvasShape, InsertedGraphic, GraphicSticker } from "../../editor/catalogs";

type CanvasDecorationLayerProps = {
  graphics: InsertedGraphic[];
  shapes: CanvasShape[];
  selectedKey: string | null;
  positions: Record<string, { x: number; y: number }>;
  rotations: Record<string, number>;
  layers: Record<string, number>;
  graphicSizes: Record<string, number>;
  graphicColors: Record<string, string>;
  stickers: GraphicSticker[];
  onDelete: (key: string, kind: "graphic" | "shape") => void;
};

const SHAPE_LABELS: Record<CanvasShape["type"], string> = {
  line: "Đường kẻ",
  rectangle: "Hình chữ nhật",
  square: "Hình vuông",
  circle: "Hình tròn",
  triangle: "Tam giác",
  star: "Ngôi sao",
  heart: "Trái tim",
  diamond: "Hình thoi",
  hexagon: "Lục giác",
  pentagon: "Ngũ giác",
  arrow: "Mũi tên",
};

export default function CanvasDecorationLayer({
  graphics,
  shapes,
  selectedKey,
  positions,
  rotations,
  layers,
  graphicSizes,
  graphicColors,
  stickers,
  onDelete,
}: CanvasDecorationLayerProps) {
  return (
    <>
      {graphics.map((entry, index) => {
        const sticker = stickers.find((item) => item.id === entry.stickerId);
        if (!sticker) return null;
        const style: CSSProperties = {
          position: "absolute",
          left: "50%",
          top: `${18 + (index % 8) * 8}%`,
          transform: "translate(-50%,-50%)",
          color: graphicColors[entry.id] || sticker.color,
          zIndex: layers[entry.id] || 3,
          rotate: (rotations[entry.id] || 0) + "deg",
          fontSize: (graphicSizes[entry.id] || 44) + "px",
          translate: (positions[entry.id]?.x || 0) + "px " + (positions[entry.id]?.y || 0) + "px",
        };
        return (
          <div
            key={entry.id}
            data-canvas-graphic="true"
            data-canvas-edit-key={entry.id}
            className={"canvas-inserted-graphic graphic-style-" + sticker.style + (selectedKey === entry.id ? " canvas-item-selected" : "")}
            style={style}
          >
            {sticker.glyph}
            {selectedKey === entry.id && <button type="button" className="canvas-item-delete" aria-label={"Xóa "+sticker.name} title="Xóa chi tiết" onPointerDown={event=>event.stopPropagation()} onClick={event=>{event.stopPropagation();onDelete(entry.id,"graphic");}}>×</button>}
          </div>
        );
      })}
      {shapes.map((shape, index) => {
        const style: CSSProperties & { "--shape-color": string } = {
          position: "absolute",
          left: "50%",
          top: `${35 + index * 7}%`,
          marginLeft: -shape.width / 2,
          width: shape.width,
          height: shape.height,
          background: shape.color,
          borderColor: shape.color,
          "--shape-color": shape.color,
          zIndex: layers[shape.id] || 2,
          rotate: (rotations[shape.id] || 0) + "deg",
          translate: (positions[shape.id]?.x || 0) + "px " + (positions[shape.id]?.y || 0) + "px",
        };
        return (
          <div
            key={shape.id}
            data-canvas-shape="true"
            data-canvas-edit-key={shape.id}
            aria-label={SHAPE_LABELS[shape.type]}
            className={"canvas-inserted-shape shape-type-" + shape.type + (selectedKey === shape.id ? " canvas-item-selected" : "")}
            style={style}
          >
            {selectedKey === shape.id && <button type="button" className="canvas-item-delete" aria-label={"Xóa "+SHAPE_LABELS[shape.type]} title="Xóa chi tiết" onPointerDown={event=>event.stopPropagation()} onClick={event=>{event.stopPropagation();onDelete(shape.id,"shape");}}>×</button>}
          </div>
        );
      })}
    </>
  );
}
