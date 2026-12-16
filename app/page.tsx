"use client";

import { useMemo, useState, type CSSProperties } from "react";

type CategoryId =
  | "wedding" | "birthday" | "grand-opening" | "first-birthday"
  | "graduation" | "anniversary" | "engagement" | "event"
  | "longevity" | "housewarming";

type Field = { key: string; label: string; placeholder: string; type?: string };
type CSSVars = CSSProperties & { "--paper": string; "--ink": string; "--font-scale": number };
type CategoryInfo = {
  id: CategoryId; name: string; subtitle: string; count: number;
  fields: Field[]; defaultTitle: string; defaultHost: string;
};

type Template = {
  id: string; category: CategoryId; name: string; description: string;
  style: number; palette: string; featured: boolean;
};

const categories: CategoryInfo[] = [
  { id: "wedding", name: "Wedding", subtitle: "Thiệp cưới", count: 17, defaultTitle: "Together Forever", defaultHost: "Minh & Anh",
    fields: [
      { key: "bride", label: "Tên cô dâu", placeholder: "Nguyễn ..." },
      { key: "groom", label: "Tên chú rể", placeholder: "Trần ..." },
      { key: "family", label: "Đại diện gia đình", placeholder: "Gia đình hai bên" },
      { key: "ceremony", label: "Lễ cưới / Tiệc cưới", placeholder: "Lễ thành hôn" },
      { key: "date", label: "Ngày tổ chức", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "11:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Tên nhà hàng, địa chỉ" },
      { key: "guest", label: "Lời mời / Người nhận", placeholder: "Trân trọng kính mời..." },
    ] },
  { id: "birthday", name: "Birthday", subtitle: "Sinh nhật", count: 17, defaultTitle: "A Birthday Celebration", defaultHost: "Linh",
    fields: [
      { key: "celebrant", label: "Tên người tổ chức sinh nhật", placeholder: "Tên chủ tiệc" },
      { key: "age", label: "Tuổi / Cột mốc", placeholder: "18 tuổi" },
      { key: "date", label: "Ngày sinh nhật", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "18:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ tổ chức" },
      { key: "theme", label: "Chủ đề / Dress code", placeholder: "Pastel, white party..." },
      { key: "guest", label: "Lời mời / Người nhận", placeholder: "Mời bạn đến chung vui..." },
    ] },
  { id: "grand-opening", name: "Grand Opening", subtitle: "Khai trương", count: 7, defaultTitle: "Grand Opening", defaultHost: "Tên cửa hàng / doanh nghiệp",
    fields: [
      { key: "business", label: "Tên thương hiệu / cửa hàng", placeholder: "Tên doanh nghiệp" },
      { key: "owner", label: "Chủ doanh nghiệp", placeholder: "Tên chủ cửa hàng" },
      { key: "date", label: "Ngày khai trương", placeholder: "", type: "date" },
      { key: "time", label: "Giờ đón khách / cắt băng", placeholder: "09:00" },
      { key: "venue", label: "Địa chỉ", placeholder: "Địa chỉ cửa hàng" },
      { key: "offer", label: "Ưu đãi khai trương", placeholder: "Ưu đãi đặc biệt..." },
    ] },
  { id: "first-birthday", name: "First Birthday", subtitle: "Thôi nôi / Sinh nhật 1 tuổi", count: 7, defaultTitle: "Our Little One Turns One", defaultHost: "Gia đình bé",
    fields: [
      { key: "child", label: "Tên em bé", placeholder: "Tên bé" },
      { key: "parents", label: "Tên ba mẹ", placeholder: "Ba ... & Mẹ ..." },
      { key: "date", label: "Ngày tổ chức", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "11:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Nhà hàng / địa chỉ" },
      { key: "theme", label: "Chủ đề trang trí", placeholder: "Gấu, mây, pastel..." },
    ] },
  { id: "graduation", name: "Graduation", subtitle: "Tốt nghiệp", count: 7, defaultTitle: "The Next Chapter", defaultHost: "Tên tân cử nhân",
    fields: [
      { key: "graduate", label: "Tên người tốt nghiệp", placeholder: "Họ và tên" },
      { key: "school", label: "Trường / Chuyên ngành", placeholder: "Tên trường, ngành học" },
      { key: "degree", label: "Bậc học / Khóa", placeholder: "Class of 2027" },
      { key: "date", label: "Ngày buổi lễ / tiệc", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "17:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ" },
    ] },
  { id: "anniversary", name: "Anniversary", subtitle: "Kỷ niệm", count: 7, defaultTitle: "Celebrating Us", defaultHost: "Tên người kỷ niệm",
    fields: [
      { key: "couple", label: "Tên người / cặp đôi", placeholder: "Tên hai người" },
      { key: "milestone", label: "Dịp kỷ niệm", placeholder: "10 năm, ngày thành lập..." },
      { key: "date", label: "Ngày tổ chức", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "18:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ" },
      { key: "message", label: "Thông điệp", placeholder: "Cùng nhìn lại hành trình..." },
    ] },
  { id: "engagement", name: "Engagement", subtitle: "Lễ đính hôn", count: 7, defaultTitle: "A Promise of Forever", defaultHost: "Tên hai gia đình",
    fields: [
      { key: "bride", label: "Tên cô dâu", placeholder: "Tên cô dâu" },
      { key: "groom", label: "Tên chú rể", placeholder: "Tên chú rể" },
      { key: "family", label: "Đại diện gia đình", placeholder: "Gia đình hai bên" },
      { key: "date", label: "Ngày lễ", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "09:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ tổ chức" },
    ] },
  { id: "event", name: "Event", subtitle: "Sự kiện", count: 7, defaultTitle: "You're Invited", defaultHost: "Ban tổ chức",
    fields: [
      { key: "eventName", label: "Tên sự kiện", placeholder: "Tên chương trình" },
      { key: "organizer", label: "Đơn vị tổ chức", placeholder: "Tên đơn vị" },
      { key: "date", label: "Ngày diễn ra", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "14:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ / nền tảng online" },
      { key: "agenda", label: "Nội dung / Lịch trình", placeholder: "Các hoạt động chính..." },
    ] },
  { id: "longevity", name: "Longevity", subtitle: "Mừng thọ", count: 7, defaultTitle: "Mừng Thọ", defaultHost: "Gia đình",
    fields: [
      { key: "honoree", label: "Tên người được mừng thọ", placeholder: "Ông / Bà ..." },
      { key: "age", label: "Tuổi mừng thọ", placeholder: "70, 80, 90..." },
      { key: "family", label: "Đại diện gia đình", placeholder: "Con cháu ..." },
      { key: "date", label: "Ngày tổ chức", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "11:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ" },
    ] },
  { id: "housewarming", name: "Housewarming", subtitle: "Tân gia", count: 7, defaultTitle: "A New Home, A New Beginning", defaultHost: "Gia đình",
    fields: [
      { key: "family", label: "Tên gia chủ", placeholder: "Tên gia đình" },
      { key: "address", label: "Địa chỉ nhà mới", placeholder: "Địa chỉ đầy đủ" },
      { key: "date", label: "Ngày nhập trạch / tiệc", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "17:00" },
      { key: "venue", label: "Địa điểm đón khách", placeholder: "Địa chỉ / chỉ dẫn" },
      { key: "message", label: "Lời nhắn", placeholder: "Rất mong được đón tiếp..." },
    ] },
];

const palettes = [
  ["#f3e9dc", "#a17b55"], ["#f5e5e8", "#a45d70"], ["#e6edf0", "#5e7887"],
  ["#f3edcf", "#9b8745"], ["#e6eee3", "#63816a"], ["#eee6f4", "#80628e"],
  ["#f4e3d1", "#ad7046"], ["#e2e8f6", "#6277a7"], ["#f1e4e0", "#986d62"],
  ["#e7e2d7", "#77715f"], ["#e8edf0", "#647d88"], ["#f7e9d8", "#b1844d"],
  ["#e8e3dc", "#92785d"], ["#f1e7ed", "#9c7186"], ["#e3eee9", "#5f8978"],
  ["#eee9d9", "#a18a55"], ["#e7e3f0", "#7b719d"],
];

const names: Record<CategoryId, string[]> = {
  wedding: ["Classic Ivory", "Botanical Romance", "Modern Minimal", "Golden Elegance", "Floral Garden", "Soft Watercolor", "Royal Burgundy", "Coastal Blue", "Vintage Letter", "Luxe Black Tie", "Sage Green", "Blush Petals", "The Royal Seal", "Ethereal Sky", "Terracotta Love", "Pearl White", "Midnight Romance"],
  birthday: ["Pastel Party", "Confetti Pop", "Little Star", "Neon Night", "Garden Picnic", "Candy Dream", "Golden Hour", "Blue Celebration", "Retro Disco", "Floral Birthday", "Minimal Chic", "Rainbow Joy", "Luxury Dinner", "Poolside Party", "Cute Doodles", "Midnight Sparkle", "Sweet Memories"],
  "grand-opening": ["Luxury Gold", "Modern Business", "Red Celebration", "Minimal Black", "Botanical Store", "Elegant Marble", "Bright Launch"],
  "first-birthday": ["Little Bear", "Cloud Nine", "Tiny Prince", "Tiny Princess", "Safari Baby", "Pastel Rainbow", "Woodland Friends"],
  graduation: ["New Chapter", "Classic Diploma", "Golden Future", "Modern Graduate", "Navy Honor", "Floral Congrats", "The Big Moment"],
  anniversary: ["Golden Years", "Our Story", "Timeless Love", "Silver Memories", "Modern Milestone", "Rose Romance", "Forever Us"],
  engagement: ["Promise Ring", "Ivory Vows", "Floral Promise", "Classic Red", "Modern Pair", "Golden Knot", "Garden Pledge"],
  event: ["Conference", "Gala Night", "Creative Meetup", "Tech Summit", "Workshop", "Festival", "Formal Reception"],
  longevity: ["Crane & Pine", "Longevity Peach", "Golden Blessing", "Elegant Red", "Jade Harmony", "Classic Calligraphy", "Family Celebration"],
  housewarming: ["New Beginnings", "Warm Home", "Modern Keys", "Olive Branch", "Sunday Brunch", "Minimal Nest", "Golden Door"],
};

const templates: Template[] = categories.flatMap((category) =>
  names[category.id].map((name, index) => ({
    id: category.id + "-" + (index + 1),
    category: category.id,
    name,
    description: category.subtitle + " · " + name,
    style: index,
    palette: palettes[index % palettes.length][0],
    featured: index === 0 || index === 3 || index === 6,

  })),
);

const extras: Field[] = [
  { key: "photo", label: "Ảnh bìa (URL ảnh)", placeholder: "https://..." },
  { key: "video", label: "Video giới thiệu (URL)", placeholder: "https://..." },
  { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
  { key: "contact", label: "Thông tin liên hệ / RSVP", placeholder: "Số điện thoại, email..." },
  { key: "guestList", label: "Danh sách khách / nhóm nhận thiệp (nếu cần)", placeholder: "Tên khách hoặc nhóm khách..." },
];

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<CategoryId | "all">("all");
  const [selected, setSelected] = useState<Template | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [passwordEnabled, setPasswordEnabled] = useState(false);
  const [password, setPassword] = useState("");
  const [hint, setHint] = useState("");
  const [showExtra, setShowExtra] = useState(false);
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState<"recommended" | "name" | "code">("recommended");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [previewOpened, setPreviewOpened] = useState(false);
  const [textAlign, setTextAlign] = useState<"center" | "left" | "right">("center");
  const [layoutMode, setLayoutMode] = useState<"classic" | "editorial" | "compact">("classic");
  const [fontScale, setFontScale] = useState(1);

  const visibleTemplates = useMemo(() => {
    const filtered = templates.filter((template) => {
      const categoryMatch = activeCategory === "all" || template.category === activeCategory;
      const textMatch = (template.name + " " + template.description + " " + template.id).toLowerCase().includes(search.trim().toLowerCase());
      const featuredMatch = !featuredOnly || template.featured;
      return categoryMatch && textMatch && featuredMatch;
    });
    return filtered.sort((a, b) => {
      if (sortMode === "name") return a.name.localeCompare(b.name);
      if (sortMode === "code") return a.id.localeCompare(b.id);
      return Number(b.featured) - Number(a.featured) || a.style - b.style;
    });
  }, [activeCategory, search, sortMode, featuredOnly]);

  const selectedCategory = selected ? categories.find((item) => item.id === selected.category)! : null;
  const setField = (key: string, value: string) => setValues((old) => ({ ...old, [key]: value }));

  function openEditor(template: Template) {
    const category = categories.find((item) => item.id === template.category)!;
    const initial: Record<string, string> = { title: category.defaultTitle, host: category.defaultHost };
    category.fields.forEach((field) => { initial[field.key] = ""; });
    extras.forEach((field) => { initial[field.key] = ""; });
    setValues(initial);
    setPasswordEnabled(false);
    setPassword("");
    setHint("");
    setShowExtra(false);
    setPreviewOpened(false);
    setLayoutMode(template.category === "wedding" ? "editorial" : "classic");
    setTextAlign("center");
    setFontScale(1);
    setSelected(template);
  }

  function closeEditor() { setSelected(null); }

  return (
    <main>
      <header className="navbar">
        <a className="logo" href="#">INVITATION<span>.</span></a>
        <nav aria-label="Main navigation"><a href="#templates">Bộ sưu tập</a><a href="#features">Tính năng</a><a href="#about">Giới thiệu</a></nav>
        <a className="login" href="#templates">Tạo thiệp ngay</a>
      </header>

      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">DIGITAL INVITATION STUDIO</span>
          <h1>Mỗi lời mời<br />là một <i>kỷ niệm đẹp.</i></h1>
          <p>Tạo thiệp mời trực tuyến cho những cột mốc quan trọng. Chọn mẫu, cá nhân hóa nội dung và xem trước ngay lập tức.</p>
          <a href="#templates" className="primary">Khám phá bộ sưu tập ↗</a>
          <div className="hero-stats"><span><b>10</b> loại thiệp</span><span><b>90</b> mẫu thiết kế</span><span><b>100%</b> tùy chỉnh</span></div>
        </div>
        <div className="hero-art">
          <div className="hero-card hero-card-back">A SPECIAL DAY</div>
          <div className="invitation-card"><span>YOU ARE INVITED</span><div className="hero-flower">✿</div><h2>A Beautiful<br /><i>Celebration</i></h2><p>LOVE · JOY · HAPPINESS</p><small>WITH OUR WARMEST INVITATION</small></div>
        </div>
      </section>

      <section className="templates" id="templates">
        <div className="section-heading"><div><span className="eyebrow">90 DESIGNS · 10 OCCASIONS</span><h2>Chọn mẫu thiệp của bạn</h2><p className="section-subtitle">Mỗi dịp có phong cách và trường thông tin riêng.</p></div><span className="count">{visibleTemplates.length} / 90 MẪU</span></div>
        <div className="category-pills">
          <button className={activeCategory === "all" ? "active" : ""} onClick={() => setActiveCategory("all")}>Tất cả <small>90</small></button>
          {categories.map((category) => <button key={category.id} className={activeCategory === category.id ? "active" : ""} onClick={() => setActiveCategory(category.id)}>{category.name}<small>{category.count}</small></button>)}
        </div>
        <div className="template-tools">
          <input aria-label="Tìm mẫu thiệp" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên mẫu, loại thiệp hoặc mã mẫu..." />
          <div className="template-filter-controls">
            <label className="featured-filter"><input type="checkbox" checked={featuredOnly} onChange={(event) => setFeaturedOnly(event.target.checked)} /> Mẫu đề xuất</label>
            <label className="sort-filter">Sắp xếp
              <select value={sortMode} onChange={(event) => setSortMode(event.target.value as typeof sortMode)}>
                <option value="recommended">Đề xuất</option><option value="name">Tên A–Z</option><option value="code">Mã mẫu</option>
              </select>
            </label>
          </div>
        </div>
        <div className="template-grid">
          {visibleTemplates.map((item) => {
            const cat = categories.find((entry) => entry.id === item.category)!;
            return <article className="template" key={item.id}>
              <button className={"template-art design design-" + (item.style % 17)} style={{ "--paper": item.palette, "--ink": palettes[item.style % palettes.length][1] } as CSSVars} onClick={() => openEditor(item)} aria-label={"Chọn mẫu " + item.name}>
                <span className="design-top">{cat.name.toUpperCase()}</span><span className="design-ornament">{["✿", "❀", "✧", "❋", "❦", "✺", "❈", "◇", "✴"][item.style % 9]}</span>
                <span className="design-title">{item.name}</span><span className="design-script">{cat.id === "wedding" || cat.id === "engagement" ? "Together with love" : cat.id === "birthday" || cat.id === "first-birthday" ? "A day to remember" : "You are invited"}</span>
                <span className="design-line"></span><span className="design-bottom">SAVE THE DATE · 2027</span><span className="template-number">{String(item.style + 1).padStart(2, "0")}</span>
              </button>
              <div className="template-info"><div><div className="template-title-row"><h3>{item.name}</h3>{item.featured && <span className="template-featured">ĐỀ XUẤT</span>}</div><p>{cat.name} · Mã {item.id.toUpperCase()}</p></div><button onClick={() => openEditor(item)}>Xem & tùy chỉnh ↗</button></div>
            </article>;
          })}
          {visibleTemplates.length === 0 && <div className="empty-state">Không tìm thấy mẫu phù hợp. Thử từ khóa khác nhé.</div>}
        </div>
      </section>

      <section className="features" id="features"><span className="eyebrow">SIMPLE · PERSONAL · MEMORABLE</span><h2>Mọi thứ cần thiết để tạo<br />một lời mời thật riêng.</h2>
        <div className="feature-grid"><div><span>01</span><h3>90 mẫu cho 10 dịp</h3><p>Từ lễ cưới, sinh nhật đến khai trương, tốt nghiệp, mừng thọ và tân gia.</p></div><div><span>02</span><h3>Biểu mẫu theo từng dịp</h3><p>Nhập đúng thông tin cần thiết cho từng loại thiệp, không phải form chung một kiểu.</p></div><div><span>03</span><h3>Xem trước trực tiếp</h3><p>Quan sát nội dung thay đổi ngay trên bản xem trước khi chỉnh sửa.</p></div></div>
      </section>
      <footer id="about"><a className="logo" href="#">INVITATION<span>.</span></a><p>Gửi lời mời. Lưu giữ khoảnh khắc.</p><small>© 2026 Online Invitation Studio</small></footer>

      {selected && selectedCategory && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor(); }}>
        <section className="editor" role="dialog" aria-modal="true" aria-labelledby="editor-title">
          <div className="editor-header"><div><span className="eyebrow">TRÌNH CHỈNH SỬA THIỆP · {selectedCategory.name.toUpperCase()}</span><h2 id="editor-title">{selected.name}</h2></div><button className="close" onClick={closeEditor} aria-label="Đóng">×</button></div>
          <div className="editor-body">
            <div className="editor-form">
              <label htmlFor="inv-title">Tiêu đề thiệp</label><input id="inv-title" value={values.title ?? ""} onChange={(e) => setField("title", e.target.value)} />
              <label htmlFor="inv-host">Người gửi / Chủ tiệc / Đơn vị</label><input id="inv-host" value={values.host ?? ""} onChange={(e) => setField("host", e.target.value)} />
              {selectedCategory.fields.map((field) => <div className="field" key={field.key}><label htmlFor={"field-" + field.key}>{field.label}</label><input id={"field-" + field.key} type={field.type ?? "text"} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)} /></div>)}
              <button className="secondary-action" onClick={() => setShowExtra((old) => !old)}>{showExtra ? "Ẩn" : "＋ Thêm"} thông tin bổ sung</button>
              {showExtra && extras.map((field) => <div className="field" key={field.key}><label htmlFor={"field-" + field.key}>{field.label}</label><input id={"field-" + field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)} /></div>)}
              <div className="security-toggle"><div><b>Bảo vệ thiệp bằng mật mã</b><p>Khách cần nhập mật mã mới xem được thiệp.</p></div><input aria-label="Bật bảo vệ mật mã" type="checkbox" checked={passwordEnabled} onChange={(e) => setPasswordEnabled(e.target.checked)} /></div>
              {passwordEnabled && <><label htmlFor="inv-password">Mật mã (số hoặc chữ/ký tự)</label><input id="inv-password" type="password" autoComplete="new-password" placeholder="Nhập mật mã" value={password} onChange={(e) => setPassword(e.target.value)} /><label htmlFor="inv-hint">Gợi ý mật mã (không bắt buộc)</label><input id="inv-hint" placeholder="Ví dụ: ngày kỷ niệm của chúng tôi" value={hint} onChange={(e) => setHint(e.target.value)} /><p className="security-note">Lưu ý: giao diện hiện mới cho phép cấu hình và xem trước. Chưa có máy chủ xác thực nên chưa thể dùng mật mã này để bảo vệ thiệp thật.</p></>}
              <button className="primary full" onClick={() => window.print()}>In / Lưu bản xem trước</button>
              <p className="security-note">Bản hiện tại là trình tạo và xem trước phía trình duyệt; chức năng xuất bản đường dẫn, lưu dữ liệu và xác thực mật mã cần kết nối backend.</p>
            </div>
            <div className="preview-column">
              <div className="layout-controls">
                <div className="layout-control"><label htmlFor="layout-mode">Bố cục</label><select id="layout-mode" value={layoutMode} onChange={(e) => setLayoutMode(e.target.value as typeof layoutMode)}><option value="classic">Cổ điển</option><option value="editorial">Tạp chí</option><option value="compact">Tối giản</option></select></div>
                <div className="layout-control"><label htmlFor="text-align">Căn chữ</label><select id="text-align" value={textAlign} onChange={(e) => setTextAlign(e.target.value as typeof textAlign)}><option value="center">Ở giữa</option><option value="left">Bên trái</option><option value="right">Bên phải</option></select></div>
                <div className="layout-control scale-control"><label htmlFor="font-scale">Cỡ chữ <b>{Math.round(fontScale * 100)}%</b></label><input id="font-scale" type="range" min="0.8" max="1.3" step="0.05" value={fontScale} onChange={(e) => setFontScale(Number(e.target.value))} /></div>
              </div>
              <div className={"preview-stage " + (previewOpened ? "is-opened" : "")}>
                <div className={"preview-card design design-" + (selected.style % 17) + " layout-" + layoutMode + (previewOpened ? " is-opened" : "")} style={{ "--paper": selected.palette, "--ink": palettes[selected.style % palettes.length][1], "--font-scale": fontScale, textAlign } as CSSVars}>
                  <div className={"cover-face " + (selected.category === "wedding" ? "wedding-cover" : "")}>
                    {selected.category === "wedding" ? <>
                      <span className="magazine-kicker">THE WEDDING EDITION · NO. 01</span>
                      <span className="magazine-rule"></span>
                      <span className="magazine-overline">A STORY OF TWO HEARTS</span>
                      <h2 className="magazine-title">{values.title || "Our Love Begins"}</h2>
                      <div className="magazine-couple">{values.bride || "Tên cô dâu"} <i>&</i> {values.groom || "Tên chú rể"}</div>
                      {values.photo ? <img className="magazine-cover-photo" src={values.photo} alt="Ảnh bìa thiệp cưới" /> : <div className="magazine-photo-placeholder"><span>✦</span><small>YOUR PHOTO HERE</small></div>}
                      <div className="magazine-cover-footer"><span>{values.date || "THE WEDDING DAY"}</span><span>ISSUE · 2027</span></div>
                      <small className="magazine-open-hint">MỞ THIỆP ĐỂ KHÁM PHÁ CÂU CHUYỆN</small>
                    </> : <>
                      <span className="design-top">{selectedCategory.name.toUpperCase()}</span><span className="design-ornament">{["✿", "❀", "✧", "❋", "❦", "✺", "❈", "◇", "✴"][selected.style % 9]}</span><h2>{values.title || selected.name}</h2><h3>{values.host}</h3><span className="design-line"></span><small>TOUCH TO OPEN</small>
                    </>}
                  </div>
                  <div className={"inside-face " + (selected.category === "wedding" ? "wedding-inside" : "")}>
                    {selected.category === "wedding" ? <>
                      <div className="magazine-inside-head"><span>OUR LOVE BEGINS</span><span>THE WEDDING JOURNAL · 2027</span></div>
                      <h2 className="inside-couple">{values.bride || "Tên cô dâu"} <i>&</i> {values.groom || "Tên chú rể"}</h2>
                      <p className="magazine-intro">{values.guest || "Trân trọng kính mời bạn đến chung vui và chứng kiến khoảnh khắc đặc biệt trong hành trình của chúng tôi."}</p>
                      <div className="magazine-event-grid">
                        <div><small>THE DATE</small><b>{values.date || "Ngày cưới"}</b></div>
                        <div><small>THE TIME</small><b>{values.time || "Thời gian"}</b></div>
                        <div className="magazine-venue"><small>THE PLACE</small><b>{values.venue || "Địa điểm tổ chức"}</b></div>
                      </div>
                      <div className="magazine-columns">
                        <section><span>01 / INTERVIEW</span><h3>Our story</h3><p>{values.ceremony || "Một hành trình yêu thương, một lời hẹn ước và một ngày chúng tôi muốn sẻ chia cùng bạn."}</p></section>
                        <section><span>02 / GALLERY</span><h3>Moments</h3>{values.photo ? <img src={values.photo} alt="Khoảnh khắc của đôi uyên ương" /> : <div className="gallery-placeholder">A COLLECTION OF MEMORIES</div>}</section>
                      </div>
                      <div className="magazine-rsvp">WITH LOVE · WE CAN'T WAIT TO SEE YOU</div>
                    </> : <>
                      <span className="design-top">A SPECIAL INVITATION</span><h2>{values.title || selected.name}</h2><h3>{values.host}</h3>
                      {selectedCategory.fields.filter((field) => values[field.key]).map((field) => <p key={field.key}><b>{field.label}:</b> {values[field.key]}</p>)}
                      <span className="design-line"></span><small>WE WOULD LOVE TO SEE YOU</small>
                    </>}
                  </div>
                </div>
              </div>
              <div className="preview-actions"><button className="secondary-action" onClick={() => setPreviewOpened((old) => !old)}>{previewOpened ? "↶ Đóng thiệp" : "✧ Xem hiệu ứng mở thiệp"}</button><p className="preview-label">XEM TRƯỚC · {selectedCategory.name.toUpperCase()}</p></div>
            </div>
          </div>
        </section>
      </div>}
    </main>
  );
}
