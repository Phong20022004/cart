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
  selectedKeys: string[];
  onToggleSelection: (item: CanvasLayerItem) => void;
  onRename: (key: string, name: string) => void;
  onReorder: (sourceKey: string, targetKey: string) => void;
  groups: Record<string, string>;
  groupNames: Record<string, string>;
  onRenameGroup: (groupId: string, name: string) => void;
  onSelectGroup: (keys: string[]) => void;
  onCreateGroup: (keys: string[]) => void;
  onAssignToGroup: (keys: string[], groupId: string) => void;
  onRemoveFromGroup: (keys: string[]) => void;
  onMergeGroups: (sourceGroupId: string, targetGroupId: string) => void;
  onMoveGroup: (groupId: string, direction: -1 | 1) => void;
  onDuplicateGroup: (groupId: string, keys: string[]) => void;
  onToggleGroupHidden: (groupId: string) => void;
  onToggleGroupLocked: (groupId: string) => void;
  onNudgeGroup: (groupId: string, dx: number, dy: number) => void;
  onRotateGroup: (groupId: string, delta: number) => void;
  onScaleGroup: (groupId: string, factor: number) => void;
  onSetGroupOpacity: (groupId: string, opacity: number) => void;
  onSetGroupTextColor: (groupId: string, color: string) => void;
  onSetGroupShapeColor: (groupId: string, color: string) => void;
  onSetGroupGraphicColor: (groupId: string, color: string) => void;
  onSetGroupBorder: (groupId:string,border:Partial<{color:string;width:number;style:"solid"|"dashed"|"dotted";radius:number}>)=>void;
  onSetGroupShadow: (groupId:string,shadow:Partial<{enabled:boolean;color:string;opacity:number;blur:number;spread:number;offsetX:number;offsetY:number}>)=>void;
  onResetGroup: (groupId: string) => void;
  layers: Record<string, number>;
  hidden: Record<string, boolean>;
  locked: Record<string, boolean>;
  onSelect: (item: CanvasLayerItem) => void;
  onToggleHidden: (key: string) => void;
  onToggleLocked: (key: string) => void;
  onMoveLayer: (key: string, direction: -1 | 1) => void;
};

export default function CanvasLayerManager({ items, selectedKey, selectedKeys, onToggleSelection, onRename, onReorder, groups, groupNames, onRenameGroup, onSelectGroup, onCreateGroup, onAssignToGroup, onRemoveFromGroup, onMergeGroups, onMoveGroup, onDuplicateGroup, onToggleGroupHidden, onToggleGroupLocked, onNudgeGroup, onRotateGroup, onScaleGroup, onSetGroupOpacity, onSetGroupTextColor, onSetGroupShapeColor, onSetGroupGraphicColor, onSetGroupBorder, onSetGroupShadow, onResetGroup, layers, hidden, locked, onSelect, onToggleHidden, onToggleLocked, onMoveLayer }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "visible" | "hidden" | "locked">("all");
  const [renamingKey, setRenamingKey] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [renamingGroup, setRenamingGroup] = useState<string | null>(null);
  const [groupRenameValue, setGroupRenameValue] = useState("");
  const [targetGroupId, setTargetGroupId] = useState("");
  const labels: Record<CanvasLayerItem["kind"], string> = { text: "Chữ", image: "Ảnh", shape: "Hình", graphic: "Nhãn dán", block: "Khối", widget: "Tiện ích" };
  const visibleItems = useMemo(() => items.filter(item => {
    const matches = (item.label + " " + labels[item.kind]).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
    const stateMatches = filter === "all" || (filter === "hidden" ? hidden[item.key] : filter === "locked" ? locked[item.key] : !hidden[item.key]);
    return matches && stateMatches;
  }).sort((a, b) => (layers[b.key] ?? 1) - (layers[a.key] ?? 1)), [items, search, filter, hidden, locked, layers]);
  const groupedEntries = useMemo(() => {
    const buckets = new Map<string, CanvasLayerItem[]>();
    visibleItems.forEach(item => {
      const groupId = groups[item.key] || "";
      if (!buckets.has(groupId)) buckets.set(groupId, []);
      buckets.get(groupId)!.push(item);
    });
    return Array.from(buckets.entries()).flatMap(([groupId, members]) => groupId
      ? [{ type: "group" as const, groupId, members }, ...(!collapsedGroups[groupId] ? members.map(item => ({ type: "item" as const, item })) : [])]
      : members.map(item => ({ type: "item" as const, item })));
  }, [visibleItems, groups, collapsedGroups]);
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
      <small className="canvas-layer-help">Kéo vật thể vào tiêu đề nhóm để chuyển nhanh. Kéo một nhóm vào nhóm khác để gộp nhóm.</small>
      <div className="canvas-layer-group-tools">
        <button type="button" disabled={selectedKeys.length < 2} onClick={() => onCreateGroup(selectedKeys)}>＋ Tạo nhóm từ lựa chọn</button>
        <div className="canvas-layer-group-assign">
          <select aria-label="Chọn nhóm đích" value={targetGroupId} onChange={event => setTargetGroupId(event.target.value)}>
            <option value="">Chọn nhóm đích...</option>
            {Array.from(new Set(Object.values(groups))).filter(Boolean).map(groupId => <option key={groupId} value={groupId}>{groupNames[groupId] || "Nhóm vật thể"}</option>)}
          </select>
          <button type="button" disabled={!targetGroupId || selectedKeys.length === 0} onClick={() => onAssignToGroup(selectedKeys,targetGroupId)}>Chuyển vào nhóm</button>
        </div>
        <button type="button" className="canvas-layer-remove-group" disabled={selectedKeys.length === 0 || !selectedKeys.some(key=>groups[key])} onClick={() => onRemoveFromGroup(selectedKeys)}>Bỏ khỏi nhóm</button>
      </div>
      {visibleItems.length === 0 ? <p className="canvas-layer-empty">{items.length === 0 ? "Chưa nhận diện được vật thể nào trên thiệp." : "Không tìm thấy vật thể phù hợp."}</p> : (
        <div className="canvas-layer-list">
          {groupedEntries.map(entry => entry.type === "group" ? (
            <div className={"canvas-layer-group " + (dragKey === "group:" + entry.groupId ? "is-dragging" : "")} key={"group-" + entry.groupId} draggable onDragStart={event => { setDragKey("group:" + entry.groupId); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", "group:" + entry.groupId); }} onDragOver={event => { if (dragKey && dragKey !== "group:" + entry.groupId) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; } }} onDrop={event => { event.preventDefault(); const source = dragKey || event.dataTransfer.getData("text/plain"); if (source.startsWith("group:")) { const sourceGroupId = source.slice(6); if (sourceGroupId !== entry.groupId) onMergeGroups(sourceGroupId,entry.groupId); } else if (source) onAssignToGroup([source],entry.groupId); setDragKey(null); }} onDragEnd={() => setDragKey(null)}>
              <button type="button" className="canvas-layer-group-toggle" onClick={() => setCollapsedGroups(current => ({ ...current, [entry.groupId]: !current[entry.groupId] }))}>
                <span>{collapsedGroups[entry.groupId] ? "▸" : "▾"}</span><b>{groupNames[entry.groupId] || "Nhóm vật thể"}</b><small>{entry.members.length} lớp</small>
              </button>
              <button type="button" className="canvas-layer-group-select" onClick={() => onSelectGroup(entry.members.map(item => item.key))}>Chọn nhóm</button>
              <button type="button" className="canvas-layer-group-order" title="Đưa cả nhóm lên trước" aria-label="Đưa cả nhóm lên trước" onClick={() => onMoveGroup(entry.groupId,-1)}>↑</button>
              <button type="button" className="canvas-layer-group-order" title="Đưa cả nhóm ra sau" aria-label="Đưa cả nhóm ra sau" onClick={() => onMoveGroup(entry.groupId,1)}>↓</button>
              <button type="button" className="canvas-layer-group-duplicate" title="Nhân bản toàn bộ nhóm" aria-label="Nhân bản toàn bộ nhóm" onClick={() => onDuplicateGroup(entry.groupId,entry.members.map(item=>item.key))} disabled={entry.members.some(item=>locked[item.key])}>⧉</button>
              <button type="button" className="canvas-layer-group-state" title="Ẩn/hiện toàn bộ nhóm" aria-label="Ẩn/hiện toàn bộ nhóm" onClick={() => onToggleGroupHidden(entry.groupId)}>{items.filter(item=>groups[item.key]===entry.groupId).every(item=>hidden[item.key])?"◉":"◌"}</button>
              <button type="button" className="canvas-layer-group-state" title="Khóa/mở khóa toàn bộ nhóm" aria-label="Khóa/mở khóa toàn bộ nhóm" onClick={() => onToggleGroupLocked(entry.groupId)}>{items.filter(item=>groups[item.key]===entry.groupId).every(item=>locked[item.key])?"🔒":"🔓"}</button>
              <div className="canvas-layer-group-transform" onClick={event=>event.stopPropagation()}><button type="button" title="Dịch nhóm sang trái 10 px" aria-label="Dịch nhóm sang trái 10 px" disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onNudgeGroup(entry.groupId,-10,0)}>←</button><button type="button" title="Dịch nhóm sang phải 10 px" aria-label="Dịch nhóm sang phải 10 px" disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onNudgeGroup(entry.groupId,10,0)}>→</button><button type="button" title="Dịch nhóm lên 10 px" aria-label="Dịch nhóm lên 10 px" disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onNudgeGroup(entry.groupId,0,-10)}>↑</button><button type="button" title="Dịch nhóm xuống 10 px" aria-label="Dịch nhóm xuống 10 px" disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onNudgeGroup(entry.groupId,0,10)}>↓</button><button type="button" title="Xoay cả nhóm ngược chiều kim đồng hồ 15 độ" aria-label="Xoay cả nhóm ngược chiều kim đồng hồ 15 độ" disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onRotateGroup(entry.groupId,-15)}>↶</button><button type="button" title="Xoay cả nhóm theo chiều kim đồng hồ 15 độ" aria-label="Xoay cả nhóm theo chiều kim đồng hồ 15 độ" disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onRotateGroup(entry.groupId,15)}>↷</button><button type="button" title="Thu nhỏ cả nhóm 10%" aria-label="Thu nhỏ cả nhóm 10%" disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onScaleGroup(entry.groupId,.9)}>−</button><button type="button" title="Phóng to cả nhóm 10%" aria-label="Phóng to cả nhóm 10%" disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onScaleGroup(entry.groupId,1.1)}>＋</button><span className="canvas-layer-group-opacity-label">Màu chữ</span><input className="canvas-layer-group-text-color" type="color" title="Đổi màu chữ của các lớp văn bản trong nhóm" aria-label="Đổi màu chữ trong nhóm" defaultValue="#354b5e" onChange={event=>onSetGroupTextColor(entry.groupId,event.target.value)} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])||!items.some(item=>groups[item.key]===entry.groupId&&item.kind==="text")}/><span className="canvas-layer-group-opacity-label">Màu hình</span><input className="canvas-layer-group-text-color" type="color" title="Đổi màu hình khối trong nhóm" aria-label="Đổi màu hình khối trong nhóm" defaultValue="#d8b58a" onChange={event=>onSetGroupShapeColor(entry.groupId,event.target.value)} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])||!items.some(item=>groups[item.key]===entry.groupId&&item.kind==="shape")}/><span className="canvas-layer-group-opacity-label">Màu sticker</span><input className="canvas-layer-group-text-color" type="color" title="Đổi màu nhãn dán trong nhóm" aria-label="Đổi màu nhãn dán trong nhóm" defaultValue="#c49a57" onChange={event=>onSetGroupGraphicColor(entry.groupId,event.target.value)} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])||!items.some(item=>groups[item.key]===entry.groupId&&item.kind==="graphic")}/><span className="canvas-layer-group-opacity-label">Viền</span><input className="canvas-layer-group-text-color" type="color" title="Màu viền nhóm" aria-label="Màu viền nhóm" defaultValue="#c49a57" onChange={event=>onSetGroupBorder(entry.groupId,{color:event.target.value})} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])}/><select aria-label="Độ dày viền nhóm" defaultValue="1" onChange={event=>onSetGroupBorder(entry.groupId,{width:Number(event.target.value)})} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])}><option value="1">1 px</option><option value="2">2 px</option><option value="3">3 px</option><option value="4">4 px</option></select><select aria-label="Kiểu nét viền nhóm" defaultValue="solid" onChange={event=>onSetGroupBorder(entry.groupId,{style:event.target.value as "solid"|"dashed"|"dotted"})} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])}><option value="solid">Liền</option><option value="dashed">Đứt</option><option value="dotted">Chấm</option></select><span className="canvas-layer-group-opacity-label">Bo góc</span><select aria-label="Bo góc viền nhóm" defaultValue="0" onChange={event=>onSetGroupBorder(entry.groupId,{radius:Number(event.target.value)})} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])}><option value="0">0 px</option><option value="6">6 px</option><option value="12">12 px</option><option value="20">20 px</option></select><span className="canvas-layer-group-opacity-label">Bóng</span><input className="canvas-layer-group-text-color" type="color" title="Màu bóng nhóm" aria-label="Màu bóng nhóm" defaultValue="#49372d" onChange={event=>onSetGroupShadow(entry.groupId,{color:event.target.value})} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])}/><select aria-label="Độ mờ bóng nhóm" defaultValue="28" onChange={event=>onSetGroupShadow(entry.groupId,{opacity:Number(event.target.value)})} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])}><option value="15">15%</option><option value="28">28%</option><option value="45">45%</option><option value="65">65%</option></select><select aria-label="Độ nhòe bóng nhóm" defaultValue="14" onChange={event=>onSetGroupShadow(entry.groupId,{blur:Number(event.target.value)})} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])}><option value="4">4 px</option><option value="8">8 px</option><option value="14">14 px</option><option value="24">24 px</option><option value="36">36 px</option></select><select aria-label="Độ lệch dọc bóng nhóm" defaultValue="6" onChange={event=>onSetGroupShadow(entry.groupId,{offsetY:Number(event.target.value)})} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])}><option value="0">0 px</option><option value="3">3 px</option><option value="6">6 px</option><option value="12">12 px</option></select><span className="canvas-layer-group-opacity-label">Độ mờ</span>{[1,.75,.5,.25].map(value=><button type="button" key={value} className="canvas-layer-group-opacity" title={"Độ trong suốt "+Math.round(value*100)+"%"} aria-label={"Đặt độ trong suốt nhóm "+Math.round(value*100)+"%"} disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onSetGroupOpacity(entry.groupId,value)}>{Math.round(value*100)}%</button>)}<button type="button" className="canvas-layer-group-reset" title="Đặt lại vị trí, kích thước, góc xoay và độ trong suốt của nhóm" aria-label="Đặt lại định dạng nhóm" disabled={items.filter(item=>groups[item.key]===entry.groupId).some(item=>locked[item.key])} onClick={()=>onResetGroup(entry.groupId)}>Đặt lại</button></div>
              <button type="button" className="canvas-layer-group-rename" onClick={() => { setRenamingGroup(entry.groupId); setGroupRenameValue(groupNames[entry.groupId] || "Nhóm vật thể"); }} aria-label="Đổi tên nhóm">✎</button>
              {renamingGroup === entry.groupId && <form className="canvas-layer-group-form" onSubmit={event => { event.preventDefault(); const name = groupRenameValue.trim(); if (name) onRenameGroup(entry.groupId, name.slice(0, 60)); setRenamingGroup(null); }}><input autoFocus maxLength={60} value={groupRenameValue} onChange={event => setGroupRenameValue(event.target.value)} aria-label="Tên nhóm mới" /><button type="submit">Lưu</button><button type="button" onClick={() => setRenamingGroup(null)}>Hủy</button></form>}
            </div>
          ) : (
            <div className="canvas-layer-entry" key={entry.item.key}>
              <div className={"canvas-layer-row " + (selectedKey === entry.item.key ? "active " : "") + (selectedKeys.includes(entry.item.key) ? "multi-selected " : "") + (hidden[entry.item.key] ? "is-hidden " : "") + (locked[entry.item.key] ? "is-locked" : "")} draggable={!locked[entry.item.key]} onDragStart={event => { setDragKey(entry.item.key); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", entry.item.key); }} onDragOver={event => { if (dragKey && dragKey !== entry.item.key) event.preventDefault(); }} onDrop={event => { event.preventDefault(); const source = dragKey || event.dataTransfer.getData("text/plain"); if (source && source !== entry.item.key) onReorder(source, entry.item.key); setDragKey(null); }} onDragEnd={() => setDragKey(null)}>
                <input className="canvas-layer-check" type="checkbox" checked={selectedKeys.includes(entry.item.key)} onChange={() => onToggleSelection(entry.item)} aria-label={"Chọn nhiều lớp " + entry.item.label} />
                <button type="button" className="canvas-layer-select" onClick={() => onSelect(entry.item)} title={"Chọn " + entry.item.label}>
                  <span>{entry.item.kind === "image" ? "▧" : entry.item.kind === "shape" ? "◇" : entry.item.kind === "graphic" ? "✿" : entry.item.kind === "block" ? "▤" : entry.item.kind === "widget" ? "▦" : "T"}</span>
                  <span><b>{entry.item.label}</b><small>{labels[entry.item.kind]}</small></span><small className="canvas-layer-z">Z {layers[entry.item.key] ?? 1}</small>
                </button>
                <button type="button" className="canvas-layer-rename" title="Đổi tên lớp" aria-label={"Đổi tên " + entry.item.label} onClick={() => { setRenamingKey(entry.item.key); setRenameValue(entry.item.label); }}>✎</button>
                <button type="button" title={hidden[entry.item.key] ? "Hiện lớp" : "Ẩn lớp"} aria-label={hidden[entry.item.key] ? "Hiện lớp" : "Ẩn lớp"} onClick={() => onToggleHidden(entry.item.key)}>{hidden[entry.item.key] ? "◉" : "◌"}</button>
                <button type="button" title="Đưa lớp ra sau" aria-label="Đưa lớp ra sau" onClick={() => onMoveLayer(entry.item.key, -1)}>↓</button>
                <button type="button" title="Đưa lớp lên trước" aria-label="Đưa lớp lên trước" onClick={() => onMoveLayer(entry.item.key, 1)}>↑</button>
                <button type="button" title={locked[entry.item.key] ? "Mở khóa lớp" : "Khóa lớp"} aria-label={locked[entry.item.key] ? "Mở khóa lớp" : "Khóa lớp"} onClick={() => onToggleLocked(entry.item.key)}>{locked[entry.item.key] ? "🔒" : "🔓"}</button>
              </div>
              {renamingKey === entry.item.key && <form className="canvas-layer-rename-form" onSubmit={event => { event.preventDefault(); const next = renameValue.trim(); if (next) onRename(entry.item.key, next.slice(0, 60)); setRenamingKey(null); }}><input autoFocus maxLength={60} value={renameValue} onChange={event => setRenameValue(event.target.value)} aria-label="Tên lớp mới" /><button type="submit">Lưu</button><button type="button" onClick={() => setRenamingKey(null)}>Hủy</button></form>}
            </div>
          ))}
        </div>
      )}
      <div className="canvas-layer-footer"><span>{visibleItems.length} lớp · {selectedKeys.length} lớp đang chọn</span><button type="button" onClick={() => { setSearch(""); setFilter("all"); }}>Xóa bộ lọc</button></div>
    </section>
  );
}
