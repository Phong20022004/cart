"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

type CategoryId =
  | "wedding" | "birthday" | "greeting" | "grand-opening" | "first-birthday"
  | "graduation" | "anniversary" | "engagement" | "event"
  | "longevity" | "housewarming";

type Field = { key: string; label: string; placeholder: string; type?: string };
type CSSVars = CSSProperties & { "--paper": string; "--ink": string; "--category-accent"?: string; "--font-scale": number };
type CategoryInfo = {
  id: CategoryId; name: string; subtitle: string; count: number;
  fields: Field[]; defaultTitle: string; defaultHost: string;
};

type GuestRecord = {
  id: string; name: string; email: string; phone: string; group: string;
  templateId: string; inviteCode: string;
  sentStatus: "Chưa gửi" | "Đã gửi"; openedStatus: "Chưa mở" | "Đã mở";
  rsvpStatus: "Chưa phản hồi" | "Tham dự" | "Không tham dự";
};
type WeddingMode = "vertical" | "flip";
type Template = {
  id: string; category: CategoryId; name: string; description: string;
  style: number; palette: string; featured: boolean; weddingMode?: WeddingMode;
};

const categories: CategoryInfo[] = [
  { id: "wedding", name: "Wedding", subtitle: "Thiệp cưới", count: 50, defaultTitle: "Together Forever", defaultHost: "Minh & Anh",
    fields: [
      { key: "bride", label: "Tên cô dâu", placeholder: "Nguyễn ..." },
      { key: "groom", label: "Tên chú rể", placeholder: "Trần ..." },
      { key: "family", label: "Đại diện gia đình", placeholder: "Gia đình hai bên" },
      { key: "ceremony", label: "Lễ cưới / Tiệc cưới", placeholder: "Lễ thành hôn" },
      { key: "date", label: "Ngày tổ chức", placeholder: "", type: "date" },
      { key: "time", label: "Giờ tổ chức", placeholder: "11:00", type: "time" },
      { key: "anniversaryDate", label: "Ngày kỷ niệm / ngày bắt đầu yêu", placeholder: "", type: "date" },
      { key: "story", label: "Câu chuyện tình yêu", placeholder: "Chia sẻ hành trình của hai bạn..." },
      { key: "venueName", label: "Tên địa điểm / nhà hàng", placeholder: "Tên nhà hàng, sảnh tiệc..." },
      { key: "venue", label: "Địa chỉ đầy đủ", placeholder: "Số nhà, đường, phường, thành phố..." },
      { key: "mapUrl", label: "Liên kết Google Maps", placeholder: "https://maps.google.com/..." },
      { key: "brideParents", label: "Bố mẹ / đại diện nhà gái", placeholder: "Ông ... và bà ..." },
      { key: "brideAddress", label: "Địa chỉ gia đình nhà gái", placeholder: "Địa chỉ đầy đủ" },
      { key: "groomParents", label: "Bố mẹ / đại diện nhà trai", placeholder: "Ông ... và bà ..." },
      { key: "groomAddress", label: "Địa chỉ gia đình nhà trai", placeholder: "Địa chỉ đầy đủ" },
      { key: "lunarDate", label: "Ngày âm lịch", placeholder: "Ngày ... tháng ... năm ..." },
      { key: "eventTimezone", label: "Múi giờ sự kiện (IANA)", placeholder: "Asia/Ho_Chi_Minh" },
      { key: "receptionTime", label: "Giờ đón khách / khai tiệc", placeholder: "17:30", type: "time" },
      { key: "ceremonyTime", label: "Giờ làm lễ", placeholder: "15:30", type: "time" },
      { key: "dressCode", label: "Dress code / màu trang phục", placeholder: "Pastel, xanh sage, kem..." },
      { key: "dressColors", label: "Mã màu dress code (cách nhau bằng dấu phẩy)", placeholder: "#dce8df, #f3e8d7, #9bb8ad" },
      { key: "timeline", label: "Timeline (mỗi dòng: giờ | hoạt động)", placeholder: "15:30 | Đón khách\\n16:00 | Làm lễ\\n17:30 | Khai tiệc\\n19:00 | Chúc mừng" },
      { key: "gallery", label: "Album ảnh cưới (URL, phân cách bằng dấu phẩy)", placeholder: "https://anh-1.jpg, https://anh-2.jpg" },
      { key: "weddingMessage", label: "Thông điệp / lời cảm ơn", placeholder: "Cảm ơn bạn đã đồng hành..." },
      { key: "brideBank", label: "Ngân hàng cô dâu", placeholder: "Tên ngân hàng" },
      { key: "brideAccount", label: "Số tài khoản cô dâu", placeholder: "Số tài khoản" },
      { key: "brideAccountName", label: "Chủ tài khoản cô dâu", placeholder: "NGUYEN VAN A" },
      { key: "brideQr", label: "URL ảnh QR cô dâu", placeholder: "https://.../qr-bride.png" },
      { key: "groomBank", label: "Ngân hàng chú rể", placeholder: "Tên ngân hàng" },
      { key: "groomAccount", label: "Số tài khoản chú rể", placeholder: "Số tài khoản" },
      { key: "groomAccountName", label: "Chủ tài khoản chú rể", placeholder: "TRAN VAN B" },
      { key: "groomQr", label: "URL ảnh QR chú rể", placeholder: "https://.../qr-groom.png" },
      { key: "guest", label: "Lời ngỏ / Lời mời", placeholder: "Trân trọng kính mời..." },
    ] },
  { id: "birthday", name: "Birthday", subtitle: "Sinh nhật", count: 37, defaultTitle: "A Birthday Celebration", defaultHost: "Linh",
    fields: [
      { key: "celebrant", label: "Tên người tổ chức sinh nhật", placeholder: "Tên chủ tiệc" },
      { key: "age", label: "Tuổi / Cột mốc", placeholder: "18 tuổi" },
      { key: "date", label: "Ngày sinh nhật", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "18:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ tổ chức" },
      { key: "theme", label: "Chủ đề / Dress code", placeholder: "Pastel, white party..." },
      { key: "photo", label: "Ảnh bìa / Ảnh nhân vật chính (URL)", placeholder: "https://..." },
      { key: "gallery", label: "Album ảnh (các URL, phân cách bằng dấu phẩy)", placeholder: "https://anh-1.jpg, https://anh-2.jpg" },
      { key: "story", label: "Lời nhắn / Kỷ niệm", placeholder: "Những khoảnh khắc đáng nhớ..." },
      { key: "venueName", label: "Tên địa điểm tổ chức", placeholder: "Nhà hàng / quán cà phê / tại nhà..." },
      { key: "mapUrl", label: "Liên kết bản đồ / chỉ đường", placeholder: "https://maps.google.com/..." },
      { key: "contactName", label: "Tên người liên hệ / phụ huynh", placeholder: "Tên ba mẹ / người tổ chức" },
      { key: "contactPhone", label: "Số điện thoại liên hệ", placeholder: "090..." },
      { key: "guest", label: "Lời mời / Người nhận", placeholder: "Mời bạn đến chung vui..." },
    ] },
  { id: "greeting", name: "Greeting Cards", subtitle: "Thiệp chúc mừng", count: 37, defaultTitle: "With Love & Gratitude", defaultHost: "Người gửi",
    fields: [
      { key: "occasion", label: "Dịp chúc mừng", placeholder: "Ngày Phụ nữ Việt Nam 20/10" },
      { key: "recipient", label: "Tên người nhận", placeholder: "Tên người được chúc mừng" },
      { key: "sender", label: "Tên người / tập thể gửi", placeholder: "Tên người gửi hoặc tập thể" },
      { key: "dedication", label: "Lời đề tặng trên bìa", placeholder: "Dành tặng người phụ nữ tuyệt vời..." },
      { key: "photo", label: "Ảnh chân dung / ảnh chủ đề (URL)", placeholder: "https://..." },
      { key: "message", label: "Lời chúc chính", placeholder: "Viết lời chúc chân thành..." },
      { key: "highlight", label: "Thông điệp điểm nhấn", placeholder: "Một lời cảm ơn đặc biệt..." },
      { key: "gallery", label: "Album ảnh (URL, phân cách bằng dấu phẩy)", placeholder: "https://anh-1.jpg, https://anh-2.jpg..." },
      { key: "galleryCaption", label: "Chú thích album", placeholder: "Những khoảnh khắc đáng nhớ" },
      { key: "closing", label: "Lời chào kết", placeholder: "Chúc bạn luôn rạng rỡ và hạnh phúc!" },
      { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
    ] },
  { id: "grand-opening", name: "Grand Opening", subtitle: "Khai trương", count: 12, defaultTitle: "Grand Opening", defaultHost: "Tên cửa hàng / doanh nghiệp",
    fields: [
      { key: "business", label: "Tên thương hiệu / cửa hàng", placeholder: "Tên doanh nghiệp" },
      { key: "owner", label: "Chủ doanh nghiệp", placeholder: "Tên chủ cửa hàng" },
      { key: "date", label: "Ngày khai trương", placeholder: "", type: "date" },
      { key: "time", label: "Giờ đón khách / cắt băng", placeholder: "09:00" },
      { key: "venue", label: "Địa chỉ", placeholder: "Địa chỉ cửa hàng" },
      { key: "offer", label: "Ưu đãi khai trương", placeholder: "Ưu đãi đặc biệt..." },
    ] },
  { id: "first-birthday", name: "First Birthday", subtitle: "Thôi nôi / Sinh nhật 1 tuổi", count: 12, defaultTitle: "Our Little One Turns One", defaultHost: "Gia đình bé",
    fields: [
      { key: "child", label: "Tên em bé", placeholder: "Tên bé" },
      { key: "parents", label: "Tên ba mẹ", placeholder: "Ba ... & Mẹ ..." },
      { key: "date", label: "Ngày tổ chức", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "11:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Nhà hàng / địa chỉ" },
      { key: "theme", label: "Chủ đề trang trí", placeholder: "Gấu, mây, pastel..." },
    ] },
  { id: "graduation", name: "Graduation", subtitle: "Tốt nghiệp", count: 37, defaultTitle: "The Next Chapter", defaultHost: "Tên tân cử nhân",
    fields: [
      { key: "graduate", label: "Tên người tốt nghiệp", placeholder: "Họ và tên" },
      { key: "school", label: "Trường / Chuyên ngành", placeholder: "Tên trường, ngành học" },
      { key: "degree", label: "Bậc học / Khóa", placeholder: "Class of 2027" },
      { key: "date", label: "Ngày buổi lễ / tiệc", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "17:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ" },
    ] },
  { id: "anniversary", name: "Anniversary", subtitle: "Kỷ niệm", count: 37, defaultTitle: "Celebrating Us", defaultHost: "Tên người kỷ niệm",
    fields: [
      { key: "couple", label: "Tên cá nhân / cặp đôi / đơn vị", placeholder: "Tên hai người hoặc tổ chức" },
      { key: "milestone", label: "Dịp kỷ niệm / số năm", placeholder: "10 năm yêu nhau, 20 năm thành lập..." },
      { key: "anniversaryDate", label: "Ngày kỷ niệm gốc", placeholder: "", type: "date" },
      { key: "date", label: "Ngày tổ chức buổi tiệc", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "18:00" },
      { key: "venueName", label: "Tên địa điểm", placeholder: "Nhà hàng / sảnh tiệc" },
      { key: "venue", label: "Địa chỉ chi tiết", placeholder: "Địa chỉ tổ chức" },
      { key: "mapUrl", label: "Liên kết bản đồ / chỉ đường", placeholder: "https://maps.google.com/..." },
      { key: "guestRole", label: "Vai trò / chức danh khách mời", placeholder: "Quý đối tác, thành viên gia đình..." },
      { key: "tableNumber", label: "Khu vực / số bàn", placeholder: "Bàn VIP 01" },
      { key: "dressCode", label: "Dress code", placeholder: "Black tie, elegant..." },
      { key: "intro", label: "Lời dẫn / thư mời", placeholder: "Trân trọng kính mời..." },
      { key: "timeline", label: "Timeline chương trình (mỗi dòng: giờ | nội dung)", placeholder: "18:00 | Đón khách\\n18:30 | Khai mạc\\n19:00 | Dùng tiệc\\n20:00 | Văn nghệ & giao lưu" },
      { key: "photo", label: "Ảnh kỷ niệm 1 (URL)", placeholder: "https://..." },
      { key: "photo2", label: "Ảnh kỷ niệm 2 (URL)", placeholder: "https://..." },
      { key: "photo3", label: "Ảnh kỷ niệm 3 (URL)", placeholder: "https://..." },
      { key: "message", label: "Thông điệp / lời cảm ơn", placeholder: "Cùng nhìn lại hành trình và gửi lời tri ân..." },
      { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
    ] },
  { id: "engagement", name: "Engagement", subtitle: "Lễ đính hôn", count: 12, defaultTitle: "A Promise of Forever", defaultHost: "Tên hai gia đình",
    fields: [
      { key: "bride", label: "Tên cô dâu", placeholder: "Tên cô dâu" },
      { key: "groom", label: "Tên chú rể", placeholder: "Tên chú rể" },
      { key: "family", label: "Đại diện gia đình", placeholder: "Gia đình hai bên" },
      { key: "date", label: "Ngày lễ", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "09:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ tổ chức" },
    ] },
  { id: "event", name: "Event", subtitle: "Sự kiện", count: 37, defaultTitle: "You're Invited", defaultHost: "Ban tổ chức",
    fields: [
      { key: "eventName", label: "Tên sự kiện", placeholder: "Tên chương trình" },
      { key: "organizer", label: "Đơn vị tổ chức", placeholder: "Tên đơn vị" },
      { key: "date", label: "Ngày diễn ra", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "14:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ / nền tảng online" },
      { key: "agenda", label: "Nội dung / Lịch trình", placeholder: "Các hoạt động chính..." },
    ] },
  { id: "longevity", name: "Longevity", subtitle: "Mừng thọ", count: 12, defaultTitle: "Mừng Thọ", defaultHost: "Gia đình",
    fields: [
      { key: "honoree", label: "Tên người được mừng thọ", placeholder: "Ông / Bà ..." },
      { key: "age", label: "Tuổi mừng thọ", placeholder: "70, 80, 90..." },
      { key: "family", label: "Đại diện gia đình", placeholder: "Con cháu ..." },
      { key: "date", label: "Ngày tổ chức", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "11:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ" },
    ] },
  { id: "housewarming", name: "Housewarming", subtitle: "Tân gia", count: 12, defaultTitle: "A New Home, A New Beginning", defaultHost: "Gia đình",
    fields: [
      { key: "family", label: "Tên gia chủ", placeholder: "Tên gia đình" },
      { key: "address", label: "Địa chỉ nhà mới", placeholder: "Địa chỉ đầy đủ" },
      { key: "date", label: "Ngày nhập trạch / tiệc", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "17:00" },
      { key: "venue", label: "Địa điểm đón khách", placeholder: "Địa chỉ / chỉ dẫn" },
      { key: "message", label: "Lời nhắn", placeholder: "Rất mong được đón tiếp..." },
    ] },
].filter((category) => ["wedding", "graduation", "birthday", "event", "anniversary", "greeting"].includes(category.id));

const palettes = [
  ["#f3e9dc", "#a17b55"], ["#f5e5e8", "#a45d70"], ["#e6edf0", "#5e7887"],
  ["#f3edcf", "#9b8745"], ["#e6eee3", "#63816a"], ["#eee6f4", "#80628e"],
  ["#f4e3d1", "#ad7046"], ["#e2e8f6", "#6277a7"], ["#f1e4e0", "#986d62"],
  ["#e7e2d7", "#77715f"], ["#e8edf0", "#647d88"], ["#f7e9d8", "#b1844d"],
  ["#e8e3dc", "#92785d"], ["#f1e7ed", "#9c7186"], ["#e3eee9", "#5f8978"],
  ["#eee9d9", "#a18a55"], ["#e7e3f0", "#7b719d"],
  ["#e9e1d5", "#74634f"], ["#f4e8dc", "#a36f52"], ["#e5e9ef", "#52657d"],
  ["#e9eee6", "#617a64"], ["#f2e4e7", "#a05f70"],
  ["#e3eee8", "#527c6a"], ["#f7e5eb", "#b56d86"], ["#e4eaf5", "#526d9c"],
  ["#f5eadb", "#b18b56"], ["#f0e5d5", "#9a443e"], ["#f1f0ec", "#4f5b61"],
  ["#eee8f7", "#80699e"], ["#e4eee8", "#3f745f"], ["#f4e3d7", "#b66f4c"],
  ["#f7f1e7", "#aa8c67"], ["#e7e5f0", "#6d668b"], ["#e6eee8", "#648c7c"],
  ["#f8e8ee", "#b66c88"], ["#e9f1df", "#6c8a60"], ["#25213f", "#d5a8ff"],
  ["#f5e5d5", "#ad805a"], ["#e7edff", "#566fbd"], ["#f9e9f4", "#b77ca6"],
  ["#e4e7f7", "#626da5"], ["#e2f1e9", "#438b72"], ["#f2e8da", "#9b7754"],
  ["#eee7fa", "#8870a9"], ["#f7ebd8", "#b28a4c"], ["#f0e6d8", "#9d7655"],
  ["#f5ecd8", "#a77c36"],
  ["#f8e6eb", "#b66d83"],
  ["#e4eef5", "#527c98"],
  ["#e3eee7", "#4e8067"],
  ["#ece5f5", "#80649c"],
  ["#f7e5d8", "#b56e50"],
  ["#f2efe8", "#817865"],
  ["#e6eaf7", "#6879a9"],
  ["#e4f0e2", "#5f8d67"],
  ["#29263d", "#d9bb78"],
  ["#f8e9df", "#bd8068"],
  ["#e9edf1", "#617889"],
  ["#e4edf5", "#416a91"],
  ["#242331", "#d8bd86"],
  ["#182a3d", "#54d6d0"],
  ["#e7efe4", "#5e8060"],
  ["#f3e7d1", "#9c713a"],
  ["#f6e5d8", "#bd684e"],
  ["#edf0f1", "#526875"],
  ["#f4e3e2", "#a34f52"],
  ["#e2eff0", "#4d8991"],
  ["#eee7f3", "#80638f"],
  ["#f4ebd9", "#a47d4c"],
  ["#28263c", "#d9a7c4"],
];

const names: Record<CategoryId, string[]> = {
  wedding: ["Romantic Beige · W01", "Floral Wedding · W02", "Luxury Gold · W03", "Classic Wedding Book · W04", "Modern Wedding Album · W05", "Elegant Rose · W06", "Royal Burgundy", "Coastal Blue", "Vintage Letter", "Luxe Black Tie", "Sage Green", "Blush Petals", "The Royal Seal", "Ethereal Sky", "Terracotta Love", "Pearl White", "Midnight Romance", "Moonlit Vows", "Olive Garden", "Sculpted Ivory", "Sakura Promise", "Cinematic Love", "Jade Harmony", "Cherry Blossom", "Royal Sapphire", "Champagne Garden", "Vietnamese Heritage", "Minimalist Editorial", "Lavender Promise", "Emerald Palace", "Sunset Terracotta", "Pearl Lace", "Celestial Night", "Lotus Serenity", "Amour Atelier", "The Ivory Chapel", "Garden of Vows", "Celestial Vows", "Royal Renaissance", "Satin & Champagne", "Blue Porcelain", "Monsoon Romance", "Lotus Dynasty", "The Grand Ballroom", "Opal Elegance", "Velvet Vows", "Eternal Garden", "Pearl Symphony", "Golden Pavilion", "The Love Chronicle"],
  birthday: ["Pastel Party", "Confetti Pop", "Little Star", "Neon Night", "Garden Picnic", "Candy Dream", "Golden Hour", "Blue Celebration", "Retro Disco", "Floral Birthday", "Minimal Chic", "Rainbow Joy", "Luxury Dinner", "Poolside Party", "Cute Doodles", "Midnight Sparkle", "Sweet Memories", "Chrome Birthday", "Buttercream Bloom", "Y2K Birthday", "Citrus Celebration", "Velvet Birthday", "Pearl Balloon", "Enchanted Garden", "Disco Fever", "Pink Champagne", "Superhero Bash", "Kawaii Dream", "Midnight Galaxy", "Tropical Fiesta", "Vintage Postcard", "Lavender Cake", "Royal Celebration", "Boho Picnic", "Aurora Birthday", "Garden Cake", "Starlight Soirée"],
  greeting: ["20/10 · Blooming Gratitude", "8/3 · A Day for Her", "20/11 · Thank You, Teacher", "Birthday Wishes", "Christmas Warmth", "New Year Blessings", "Mother's Day", "Father's Day", "Congratulations", "Best Wishes", "Thank You with Love", "Just for You", "Golden Laurel", "Sakura Wishes", "Ocean Blue", "Emerald Thanks", "Royal Purple", "Sunset Celebration", "Minimal Ivory", "Blue Hydrangea", "Tropical Joy", "Midnight Gold", "Peach Blossom", "Modern Confetti", "Golden Magnolia", "Warm Hugs", "Radiant Thanks", "Lily of Grace", "Cobalt Wishes", "Blush Letter", "Sunrise Bloom", "The Gratitude Edit", "Daisy Day", "Velvet Wishes", "Silver Lining", "Kindred Hearts", "Petal Celebration"],
  "grand-opening": ["Luxury Gold", "Modern Business", "Red Celebration", "Minimal Black", "Botanical Store", "Elegant Marble", "Bright Launch", "Architectural Grid", "Emerald Signature", "Cobalt Launch", "Champagne Opening", "Studio Monogram"],
  "first-birthday": ["Little Bear", "Cloud Nine", "Tiny Prince", "Tiny Princess", "Safari Baby", "Pastel Rainbow", "Woodland Friends", "Bunny Meadow", "Little Astronaut", "Storybook Garden", "Peachy Clouds", "Mini Safari Club"],
  graduation: ["New Chapter", "Classic Diploma", "Golden Future", "Modern Graduate", "Navy Honor", "Floral Congrats", "The Big Moment", "Editorial Class", "Ivy League", "Modern Blueprint", "Champagne Graduate", "Future in Motion", "Ivy Laureate", "Golden Tassel", "Navy Distinction", "The Scholar", "Future Bound", "Laurel & Light", "Modern Diploma", "Champagne Class", "Blue Horizon", "Floral Honors", "The Next Era", "Legacy Graduate", "Midnight Commencement", "Pearl Achievement", "Crimson Scholar", "Sage Success", "The Final Chapter", "Silver Laurels", "Cobalt Future", "Ivory & Ink", "Classical Honors", "Aurora Graduate", "Golden Horizon", "The Graduate Edit", "Evergreen Future"],
  anniversary: ["Golden Years", "Our Story", "Timeless Love", "Silver Memories", "Modern Milestone", "Rose Romance", "Forever Us", "Champagne Notes", "Modern Heirloom", "Olive & Ivory", "The Memory Edit", "Candlelight Years", "Diamond Jubilee", "Ruby Romance", "Sapphire Soirée", "Pearl Anniversary", "Golden Chapter", "Silver Elegance", "Vintage Memories", "Blooming Years", "Midnight Toast", "Heritage Celebration", "Milestone Mosaic", "Forever in Bloom", "Crystal Years", "Amethyst Memories", "Coral Celebration", "The Love Archive", "Rose Gold Chapter", "Everlasting Vows", "Our Golden Story", "Velvet Anniversary", "Starlit Memories", "The Anniversary Edit", "Garden of Years", "Timeless Portrait", "The Milestone Book"],
  engagement: ["Promise Ring", "Ivory Vows", "Floral Promise", "Classic Red", "Modern Pair", "Golden Knot", "Garden Pledge", "Champagne Promise", "Modern Heirloom Ring", "Olive Vows", "Satin Ceremony", "The Engagement Edit"],
  event: ["Conference", "Gala Night", "Creative Meetup", "Tech Summit", "Workshop", "Festival", "Formal Reception", "Monochrome Forum", "Electric Culture", "Editorial Summit", "Soft Geometry", "After Hours", "Aurora Conference", "Black Tie Gala", "Neon Tech Summit", "Botanical Garden", "Art Deco Premiere", "Summer Festival", "Minimal Editorial", "Crimson Ceremony", "Coastal Meetup", "Royal Banquet", "Creative Workshop", "Midnight After Hours", "Aurora Awards", "Corporate Prestige", "Innovation Forum", "The Exhibition Edit", "Product Launch Luxe", "Cultural Night", "Summit in Blue", "Emerald Conference", "The Annual Gathering", "Modern Awards Night", "Festival of Lights", "Ivory Symposium", "Signature Reception"],
  longevity: ["Crane & Pine", "Longevity Peach", "Golden Blessing", "Elegant Red", "Jade Harmony", "Classic Calligraphy", "Family Celebration", "Jade Pavilion", "Pine & Cloud", "Golden Peony", "Red Seal Blessing", "Evergreen Blessing"],
  housewarming: ["New Beginnings", "Warm Home", "Modern Keys", "Olive Branch", "Sunday Brunch", "Minimal Nest", "Golden Door", "Sunday Atelier", "Terracotta Home", "Japandi Welcome", "The New Address", "Olive Housewarming"],
};

const templates: Template[] = categories.flatMap((category) =>
  names[category.id].map((name, index) => ({
    id: category.id === "wedding" && index < 6 ? "W0" + (index + 1) : category.id + "-" + (index + 1),
    category: category.id,
    name,
    description: category.subtitle + " · " + name,
    style: index,
    palette: palettes[index % palettes.length][0],
    featured: index === 0 || index === 3 || index === 6,
    weddingMode: category.id === "wedding" ? (index < 3 || (index >= 22 && index % 2 === 0) ? "vertical" : "flip") : undefined,

  })),
);

function parseGuestCsv(text: string): Array<{name:string;email:string;phone:string;group:string;template:string}> {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if ((ch === "," || ch === ";" || ch === "\t") && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
  if (rows.length < 2) throw new Error("Tệp không có dữ liệu khách mời hoặc chỉ có dòng tiêu đề.");
  const normalize = (v:string) => v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/[^a-z0-9]/g,"");
  const headers = rows[0].map(normalize);
  const find = (aliases:string[]) => headers.findIndex(h => aliases.includes(h));
  const nameI=find(["name","fullname","guest","guestname","ten","tenkhach","tenkhachmoi","hoten","hovaten","nguoinhan","recipient"]);
  if(nameI<0) throw new Error("Không tìm thấy cột tên khách. Hãy đặt tên cột là Tên khách hoặc Name.");
  const emailI=find(["email","mail","emailaddress"]), phoneI=find(["phone","mobile","sodienthoai","dienthoai","sdt"]), groupI=find(["group","nhom","loaikhach","table"]), templateI=find(["template","mauthiep","thiepmau","templateid"]);
  return rows.slice(1).filter(r=>r[nameI]?.trim()).map(r=>({name:r[nameI].trim(),email:emailI>=0?(r[emailI]||"").trim():"",phone:phoneI>=0?(r[phoneI]||"").trim():"",group:groupI>=0?(r[groupI]||"").trim():"",template:templateI>=0?(r[templateI]||"").trim():""}));
}

async function loadScript(src:string):Promise<void> {
  const existing=document.querySelector('script[src="'+src+'"]');
  if(existing) return;
  await new Promise<void>((resolve,reject)=>{const script=document.createElement("script");script.src=src;script.async=true;script.onload=()=>resolve();script.onerror=()=>reject(new Error("Không tải được thư viện Google Picker."));document.head.appendChild(script);});
}

type PickerBuilderLike = { addView:(view:unknown)=>PickerBuilderLike; setOAuthToken:(token:string)=>PickerBuilderLike; setDeveloperKey:(key:string)=>PickerBuilderLike; setAppId:(id:string)=>PickerBuilderLike; setCallback:(cb:(data:{action:string;docs?:Array<{id:string;name:string;mimeType:string}>})=>void)=>PickerBuilderLike; build:()=>{setVisible:(visible:boolean)=>void} };

async function chooseGoogleDriveGuestFile():Promise<{name:string;csv:string}> {
  const apiKey=process.env.NEXT_PUBLIC_GOOGLE_API_KEY;
  const clientId=process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const appId=process.env.NEXT_PUBLIC_GOOGLE_APP_ID;
  if(!apiKey||!clientId||!appId) throw new Error("CART chưa được cấu hình Google Drive. Cần NEXT_PUBLIC_GOOGLE_API_KEY, NEXT_PUBLIC_GOOGLE_CLIENT_ID và NEXT_PUBLIC_GOOGLE_APP_ID.");
  await loadScript("https://accounts.google.com/gsi/client");
  await loadScript("https://apis.google.com/js/api.js");
  const w=window as unknown as {gapi:{load:(name:string,cb:()=>void)=>void};google:{accounts:{oauth2:{initTokenClient:(config:{client_id:string;scope:string;callback:(response:{access_token?:string;error?:string})=>void})=>{requestAccessToken:()=>void}}};picker:{PickerBuilder:new()=>{addView:(view:unknown)=>PickerBuilderLike;setOAuthToken:(token:string)=>PickerBuilderLike;setDeveloperKey:(key:string)=>PickerBuilderLike;setAppId:(id:string)=>PickerBuilderLike;setCallback:(cb:(data:{action:string;docs?:Array<{id:string;name:string;mimeType:string} >})=>void)=>PickerBuilderLike;build:()=>{setVisible:(visible:boolean)=>void}};DocsView:new(mime?:string)=>{setIncludeFolders:(v:boolean)=>void;setSelectFolderEnabled:(v:boolean)=>void;setMimeTypes:(v:string)=>void};Action:{PICKED:string;CANCEL:string}}}};
  await new Promise<void>(resolve=>w.gapi.load("picker",resolve));
  const token=await new Promise<string>((resolve,reject)=>{const client=w.google.accounts.oauth2.initTokenClient({client_id:clientId,scope:"https://www.googleapis.com/auth/drive.readonly",callback:(response)=>response.access_token?resolve(response.access_token):reject(new Error(response.error||"Không cấp được quyền đọc Google Drive."))});client.requestAccessToken();});
  const picked=await new Promise<{id:string;name:string;mimeType:string}>((resolve,reject)=>{
    const view=new w.google.picker.DocsView();view.setIncludeFolders(false);view.setSelectFolderEnabled(false);view.setMimeTypes("text/csv,application/vnd.google-apps.spreadsheet");
    const picker=new w.google.picker.PickerBuilder().addView(view).setOAuthToken(token).setDeveloperKey(apiKey).setAppId(appId).setCallback(data=>{if(data.action===w.google.picker.Action.PICKED&&data.docs?.[0]) resolve(data.docs[0]);else if(data.action===w.google.picker.Action.CANCEL) reject(new Error("Bạn đã hủy chọn tệp Google Drive."));}).build();
    picker.setVisible(true);
  });
  const url=picked.mimeType==="application/vnd.google-apps.spreadsheet"
    ? "https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(picked.id)+"/export?mimeType=text%2Fcsv"
    : "https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(picked.id)+"?alt=media";
  const response=await fetch(url,{headers:{Authorization:"Bearer "+token}});
  if(!response.ok) throw new Error("Không đọc được tệp từ Drive ("+response.status+"). Hãy kiểm tra quyền truy cập và định dạng CSV/Google Sheets.");
  return {name:picked.name,csv:await response.text()};
}

const extras: Field[] = [
  { key: "photo", label: "Ảnh cưới / ảnh album (URL)", placeholder: "https://..." },
  { key: "thumbnail", label: "Ảnh đại diện khi chia sẻ (URL)", placeholder: "https://..." },
  { key: "video", label: "Video giới thiệu (URL)", placeholder: "https://..." },
  { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
  { key: "contact", label: "Thông tin liên hệ / RSVP", placeholder: "Số điện thoại, email..." },
  { key: "guestList", label: "Danh sách khách / nhóm nhận thiệp (nếu cần)", placeholder: "Tên khách hoặc nhóm khách..." },
  { key: "coverCaption", label: "Dòng chữ nhỏ trên bìa", placeholder: "At this moment" },
  { key: "coverSubtitle", label: "Thông điệp dưới tiêu đề", placeholder: "love and being loved happen at the same time" },
  { key: "giftUrl", label: "Liên kết quà mừng", placeholder: "https://..." },
];


type ParticleLevel = "off" | "light" | "medium" | "high";
const particlePresets: Record<string, { symbols: string[]; direction: "fall" | "rise" | "drift" }> = {
  graduation: { symbols: ["🎓", "📜", "✨", "🎉"], direction: "fall" },
  birthday: { symbols: ["🎈", "🕯️", "⭐", "🎊"], direction: "rise" },
  event: { symbols: ["✦", "✧", "❖", "✨"], direction: "drift" },
  anniversary: { symbols: ["♥", "♡", "🌹", "✧"], direction: "rise" },
  greeting: { symbols: ["🌸", "🌼", "🍃", "✿"], direction: "fall" },
  wedding: { symbols: ["🤍", "🌸", "✧", "🫧"], direction: "fall" },
};

function ParticleOverlay({ category, level, trigger }: { category: string; level: ParticleLevel; trigger: number }) {
  const [particles, setParticles] = useState<Array<{ id: number; symbol: string; left: number; delay: number; duration: number; size: number; drift: number }>>([]);
  const serial = useRef(0);
  const preset = particlePresets[category] || particlePresets.event;
  const amount = level === "high" ? 20 : level === "medium" ? 12 : level === "light" ? 6 : 0;
  useEffect(() => {
    if (!amount) { setParticles([]); return; }
    const make = (count: number) => Array.from({ length: count }, () => ({
      id: ++serial.current,
      symbol: preset.symbols[Math.floor(Math.random() * preset.symbols.length)],
      left: Math.random() * 94 + 3,
      delay: Math.random() * 1.8,
      duration: 5 + Math.random() * 5,
      size: 12 + Math.random() * 13,
      drift: (Math.random() - 0.5) * 100,
    }));
    setParticles(make(Math.min(amount, 20)));
    const timer = window.setInterval(() => setParticles(old => [...old.slice(-Math.max(0, amount - 1)), ...make(1)]), 950);
    return () => window.clearInterval(timer);
  }, [category, level, amount, preset]);
  useEffect(() => {
    if (!amount || !trigger) return;
    const burst = Array.from({ length: Math.min(amount + 8, 24) }, (_, index) => ({
      id: ++serial.current,
      symbol: preset.symbols[index % preset.symbols.length],
      left: 8 + Math.random() * 84,
      delay: Math.random() * 0.35,
      duration: 3.5 + Math.random() * 2.5,
      size: 14 + Math.random() * 14,
      drift: (Math.random() - 0.5) * 150,
    }));
    setParticles(old => [...old.slice(-8), ...burst]);
  }, [trigger, amount, preset]);
  if (!amount) return null;
  return <div className={"particle-overlay particle-" + preset.direction} aria-hidden="true">
    {particles.map(p => <span key={p.id} style={{ left: p.left + "%", animationDelay: p.delay + "s", animationDuration: p.duration + "s", fontSize: p.size + "px", "--particle-drift": p.drift + "px" } as CSSProperties}>{p.symbol}</span>)}
  </div>;
}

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
  const [packageFilter, setPackageFilter] = useState<"all" | "premium">("all");
  const [serviceBannerVisible, setServiceBannerVisible] = useState(true);
  const [ledLayout, setLedLayout] = useState<"triple" | "wide" | "single">("triple");
  const [previewOpened, setPreviewOpened] = useState(false);
  const [particleLevel, setParticleLevel] = useState<ParticleLevel>("medium");
  const [particleTrigger, setParticleTrigger] = useState(0);
  const [textAlign, setTextAlign] = useState<"center" | "left" | "right">("center");
  const [layoutMode, setLayoutMode] = useState<"classic" | "editorial" | "compact" | "save-date">("save-date");
  const [weddingMode, setWeddingMode] = useState<WeddingMode>("vertical");
  const [autoScroll, setAutoScroll] = useState(false);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const [fontScale, setFontScale] = useState(1);
  const [activeTool, setActiveTool] = useState("text");
  const [settingsTab, setSettingsTab] = useState("general");
  const [zoom, setZoom] = useState(100);
  const [designName, setDesignName] = useState("");
  const [visibility, setVisibility] = useState("draft");
  const [rsvpEnabled, setRsvpEnabled] = useState(true);
  const [rsvpEmail, setRsvpEmail] = useState("");
  const [rsvpDeadline, setRsvpDeadline] = useState("");
  const [rsvpReply, setRsvpReply] = useState("");
  const [rsvpGuestName, setRsvpGuestName] = useState("");
  const [rsvpGuestMessage, setRsvpGuestMessage] = useState("");
  const [birthdayMusicPlaying, setBirthdayMusicPlaying] = useState(false);
  const [showGreetingAlbum, setShowGreetingAlbum] = useState(false);
  const [birthdayLikes, setBirthdayLikes] = useState(0);
  const [birthdayWish, setBirthdayWish] = useState("");
  const [birthdayWishes, setBirthdayWishes] = useState<string[]>([]);
  const [weddingWishName, setWeddingWishName] = useState("");
  const [weddingWishText, setWeddingWishText] = useState("");
  const [weddingWishes, setWeddingWishes] = useState<Array<{name:string;text:string;createdAt:string}>>([]);
  const [showWeddingGift, setShowWeddingGift] = useState(false);
  const [weddingGalleryIndex, setWeddingGalleryIndex] = useState(0);
  const [countdownNow, setCountdownNow] = useState(Date.now());
  const birthdayAudioRef = useRef<HTMLAudioElement>(null);
  const [guestRows, setGuestRows] = useState<GuestRecord[]>([]);
  const [greetingTemplate, setGreetingTemplate] = useState("Trân trọng kính mời {guestName} đến chung vui cùng chúng tôi.");
  const [previewGuestId, setPreviewGuestId] = useState("");
  const [guestImportSource, setGuestImportSource] = useState("");
  const [guestImportError, setGuestImportError] = useState("");
  const [guestImporting, setGuestImporting] = useState(false);

  const visibleTemplates = useMemo(() => {
    const filtered = templates.filter((template) => {
      const categoryMatch = activeCategory === "all" || template.category === activeCategory;
      const textMatch = (template.name + " " + template.description + " " + template.id).toLowerCase().includes(search.trim().toLowerCase());
      const featuredMatch = !featuredOnly || template.featured;
      const packageMatch = packageFilter === "all" || packageFilter === "premium";
      return categoryMatch && textMatch && featuredMatch && packageMatch;
    });
    return filtered.sort((a, b) => {
      if (sortMode === "name") return a.name.localeCompare(b.name);
      if (sortMode === "code") return a.id.localeCompare(b.id);
      return Number(b.featured) - Number(a.featured) || a.style - b.style;
    });
  }, [activeCategory, search, sortMode, featuredOnly, packageFilter]);

  const selectedCategory = selected ? categories.find((item) => item.id === selected.category)! : null;
  const previewGuestName = guestRows.find((guest) => guest.id === previewGuestId)?.name || guestRows[0]?.name || "Quý khách";
  const personalizedGreeting = (guestName: string) => greetingTemplate.replace(/\{guestName\}/gi, guestName.trim() || "Quý khách");
  const greetingGallery = (values.gallery || "").split(",").map((url) => url.trim()).filter((url) => /^https?:\/\//i.test(url));
  const weddingCalendarUrl = values.date ? (() => {
    const [year, month, day] = values.date.split("-").map(Number);
    const [startHour, startMinute] = (values.ceremonyTime || values.time || "11:00").split(":").map(Number);
    const start = new Date(Date.UTC(year, month - 1, day, startHour || 0, startMinute || 0));
    let end = new Date(start.getTime() + 60 * 60 * 1000);
    if (values.receptionTime) {
      const [endHour, endMinute] = values.receptionTime.split(":").map(Number);
      const proposedEnd = new Date(Date.UTC(year, month - 1, day, endHour || 0, endMinute || 0));
      if (proposedEnd.getTime() > start.getTime()) end = proposedEnd;
    }
    const format = (date: Date) => [date.getUTCFullYear(),String(date.getUTCMonth()+1).padStart(2,"0"),String(date.getUTCDate()).padStart(2,"0")].join("") + "T" + [String(date.getUTCHours()).padStart(2,"0"),String(date.getUTCMinutes()).padStart(2,"0"),"00"].join("");
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("Đám cưới " + (values.bride || "") + " & " + (values.groom || "")) + "&dates=" + format(start) + "/" + format(end) + "&ctz=" + encodeURIComponent(values.eventTimezone || "Asia/Ho_Chi_Minh") + "&details=" + encodeURIComponent(values.weddingMessage || "Trân trọng kính mời bạn đến chung vui.") + "&location=" + encodeURIComponent(values.venue || "");
  })() : "";
  const weddingCalendarCells = values.date ? (() => {
    const [year, month, day] = values.date.split("-").map(Number);
    const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month, 0).getDate();
    return [...Array(firstWeekday).fill(0), ...Array.from({length:daysInMonth},(_,index)=>index+1)];
  })() : [];

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("cart-particle-level");
      if (saved === "off" || saved === "light" || saved === "medium" || saved === "high") setParticleLevel(saved);
    } catch { /* local storage may be unavailable */ }
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem("cart-particle-level", particleLevel); } catch { /* ignore storage errors */ }
  }, [particleLevel]);

  useEffect(() => {
    if (!selected) return;
    setGuestRows((old) => old.map((guest) => guest.templateId === selected.id ? guest : { ...guest, templateId: selected.id }));
  }, [selected?.id]);

  useEffect(() => {
    if (!selected || selected.category !== "birthday") return;
    const timer = window.setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [selected?.id]);

  useEffect(() => {
    setBirthdayMusicPlaying(false);
    setBirthdayLikes(0);
    setBirthdayWish("");
    setBirthdayWishes([]);
    setShowGreetingAlbum(false);
    setWeddingGalleryIndex(0);
    setWeddingWishName("");
    setWeddingWishText("");
    setShowWeddingGift(false);
    if (selected?.category === "wedding") {
      try {
        const saved = window.localStorage.getItem("cart-wedding-wishes-" + selected.id);
        setWeddingWishes(saved ? JSON.parse(saved) : []);
      } catch { setWeddingWishes([]); }
    } else setWeddingWishes([]);
  }, [selected?.id]);

  useEffect(() => {
    if (!selected || selected.category !== "wedding") return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowWeddingGift(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selected?.id]);

  useEffect(() => {
    if (!birthdayAudioRef.current) return;
    if (birthdayMusicPlaying) void birthdayAudioRef.current.play().catch(() => setBirthdayMusicPlaying(false));
    else birthdayAudioRef.current.pause();
  }, [birthdayMusicPlaying, values.audio]);

  useEffect(() => {
    if (!selected || selected.category !== "wedding" || weddingMode !== "vertical" || !autoScroll) return;
    const timer = window.setInterval(() => {
      const el = previewScrollRef.current;
      if (!el) return;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) el.scrollTo({ top: 0, behavior: "smooth" });
      else el.scrollBy({ top: 1, behavior: "smooth" });
    }, 45);
    return () => window.clearInterval(timer);
  }, [selected, weddingMode, autoScroll]);
  const setField = (key: string, value: string) => setValues((old) => ({ ...old, [key]: value }));

  function openEditor(template: Template) {
    const category = categories.find((item) => item.id === template.category)!;
    const initial: Record<string, string> = { title: category.defaultTitle, host: category.defaultHost };
    category.fields.forEach((field) => { initial[field.key] = ""; });
    if (template.category === "greeting") {
      initial.occasion = template.name.startsWith("20/10") ? "Ngày Phụ nữ Việt Nam 20/10" : template.name.startsWith("8/3") ? "Ngày Quốc tế Phụ nữ 8/3" : template.name.startsWith("20/11") ? "Ngày Nhà giáo Việt Nam 20/11" : template.name;
      initial.title = template.name.startsWith("20/10") ? "Chúc mừng Ngày Phụ nữ Việt Nam" : template.name;
    }
    extras.forEach((field) => { initial[field.key] = ""; });
    setValues(initial);
    setPasswordEnabled(false);
    setPassword("");
    setHint("");
    setShowExtra(false);
    setPreviewOpened(false);
    setLayoutMode(template.category === "wedding" ? "save-date" : "classic");
    setWeddingMode(template.weddingMode ?? "vertical");
    setAutoScroll(false);
    setTextAlign("center");
    setFontScale(1);
    setActiveTool("text"); setSettingsTab("general"); setZoom(100);
    setDesignName(template.name + " · " + template.id.toUpperCase()); setVisibility("draft");
    setRsvpEnabled(true); setRsvpEmail(""); setRsvpDeadline(""); setRsvpReply(""); setRsvpGuestName(""); setRsvpGuestMessage("");
    setSelected(template);
  }

  function addImportedGuests(rows: Array<{name:string;email:string;phone:string;group:string;template:string}>, source:string) {
    const imported: GuestRecord[] = rows.map((guest,index)=>{
      return {id:"guest-"+Date.now()+"-"+index,name:guest.name,email:guest.email,phone:guest.phone,group:guest.group,templateId:selected?.id||templates[0].id,inviteCode:"CART-"+Math.random().toString(36).slice(2,8).toUpperCase(),sentStatus:"Chưa gửi",openedStatus:"Chưa mở",rsvpStatus:"Chưa phản hồi"};
    });
    setGuestRows(old=>[...old,...imported]);
    setGuestImportSource(source+" · "+imported.length+" khách");
    setGuestImportError("");
  }

  async function importGuestsFromDrive() {
    setGuestImporting(true);setGuestImportError("");
    try { const file=await chooseGoogleDriveGuestFile();addImportedGuests(parseGuestCsv(file.csv),file.name); }
    catch(error) { setGuestImportError(error instanceof Error?error.message:"Không thể nhập danh sách từ Google Drive."); }
    finally { setGuestImporting(false); }
  }

  async function importGuestsFromCsv(file:File) {
    try { addImportedGuests(parseGuestCsv(await file.text()),file.name); }
    catch(error) { setGuestImportError(error instanceof Error?error.message:"Không thể đọc tệp CSV."); }
  }

  function exportGuestAssignments() {
    const header=["Tên khách","Email","Điện thoại","Nhóm khách","Mã khách","Mẫu thiệp dùng chung","Lời chào cá nhân hóa","Đường dẫn thiệp","Đã gửi","Đã mở","Xác nhận tham dự"];
    const sharedTemplate=selected?.name||templates.find(x=>x.id===guestRows[0]?.templateId)?.name||"";
    const lines=[header,...guestRows.map(g=>[g.name,g.email,g.phone,g.group,g.inviteCode,sharedTemplate,personalizedGreeting(g.name),"Chưa có link xuất bản",g.sentStatus,g.openedStatus,g.rsvpStatus])];
    const csv="\uFEFF"+lines.map(line=>line.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="CART_guest_invitation_mapping.csv";a.click();URL.revokeObjectURL(url);
  }

  function closeEditor() { setSelected(null); }

  return (
    <main>
      <header className="navbar">
        <a className="logo" href="#">CART<span>✦</span></a>
        <nav aria-label="Main navigation"><a href="#templates">Mẫu thiệp</a><a href="#led">Màn hình LED</a><a href="#features">Tính năng</a></nav>
        <div className="navbar-actions"><a className="login" href="#templates">Đăng nhập</a><a className="menu-trigger" href="#about" aria-label="Mở menu">☰</a></div>
      </header>

      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow"><span className="eyebrow-dot"></span> DIGITAL INVITATION STUDIO</span>
          <h1>Khoảnh khắc đẹp,<br />xứng đáng với một <i>lời mời đẹp.</i></h1>
          <p>Thiết kế thiệp mời trực tuyến mang dấu ấn riêng. Chọn phong cách, thêm câu chuyện của bạn và gửi lời mời chỉ trong vài phút.</p>
          <div className="hero-actions"><a href="#templates" className="primary">Khám phá mẫu thiệp <span>↗</span></a><a href="#features" className="hero-secondary">Khám phá cách hoạt động <span>↓</span></a></div>
          <div className="hero-stats"><span><b>90<span>+</span></b> mẫu thiệp chọn lọc</span><span><b>10</b> dịp đặc biệt</span><span><b>3</b> bước để hoàn thành</span></div>
        </div>
        <div className="hero-art">
          <div className="hero-art-note">A LITTLE MOMENT<br/>A LIFETIME MEMORY</div>
          <div className="hero-card hero-card-back"><span>EST. 2027</span><b>THE<br/>CELEBRATION</b></div>
          <div className="invitation-card"><span className="hero-card-kicker">YOU ARE CORDIALLY INVITED</span><div className="hero-flower">✳</div><h2>A Beautiful<br /><i>Beginning</i></h2><div className="hero-card-rule"></div><p>LOVE · JOY · TOGETHERNESS</p><small>SAVE THE DATE · 2027</small></div>
          <div className="hero-floating-tag"><span>✦</span><div><b>Your story, your style</b><small>Personalized invitations</small></div></div>
        </div>
      </section>
      <section className="trust-strip" aria-label="Điểm nổi bật">
        <div><span>01</span><b>Thiết kế tinh tế</b><small>Mẫu thiệp cho từng dịp</small></div>
        <div><span>02</span><b>Cá nhân hóa dễ dàng</b><small>Nội dung theo câu chuyện của bạn</small></div>
        <div><span>03</span><b>Xem trước tức thì</b><small>Chỉnh sửa và kiểm tra trực tiếp</small></div>
      </section>

      <section className="templates" id="templates">
        <div className="section-heading"><div><span className="eyebrow">THE INVITATION COLLECTION</span><h2>Tìm thiết kế dành riêng cho dịp của bạn</h2><p className="section-subtitle">Từ những buổi tiệc thân mật đến ngày trọng đại — bắt đầu với một mẫu bạn yêu thích.</p></div><div className="catalog-total"><b>{visibleTemplates.length.toString().padStart(2,"0")}</b><span> / 235<br/>MẪU PREMIUM</span></div></div>
        <div className="category-pills catalog-tabs">
          <button className={activeCategory === "all" ? "active" : ""} onClick={() => setActiveCategory("all")}>Tất cả <small>235</small></button>
          {categories.map((category) => <button key={category.id} className={activeCategory === category.id ? "active" : ""} onClick={() => setActiveCategory(category.id)}>{category.name}<small>{category.count}</small></button>)}
        </div>
        <div className="template-tools">
          <div className="search-wrap"><span aria-hidden="true">⌕</span><input aria-label="Tìm mẫu thiệp" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo tên, dịp hoặc mã mẫu..." />{search && <button type="button" onClick={() => setSearch("")} aria-label="Xóa tìm kiếm">×</button>}</div>
          <div className="catalog-result-note">{search || featuredOnly || activeCategory !== "all" ? `Đang hiển thị ${visibleTemplates.length} mẫu phù hợp` : "Khám phá thiết kế theo từng dịp đặc biệt"}</div><div className="template-filter-controls">
            <label className="featured-filter"><input type="checkbox" checked={featuredOnly} onChange={(event) => setFeaturedOnly(event.target.checked)} /> Đề xuất</label>
            <label className="sort-filter">Gói
              <select value={packageFilter} onChange={(event) => setPackageFilter(event.target.value as typeof packageFilter)}><option value="all">Tất cả gói</option><option value="premium">Premium</option></select>
            </label>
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
              <span className={"template-tier " + (item.style % 5 === 0 ? "premium" : "basic")}>{"♛ PREMIUM"}</span>
              <button className={"template-art design design-" + (item.style % 17) + " category-" + item.category + " variant-" + (item.style % 4) + (item.category === "wedding" ? " wedding-catalog-w" + String(item.style + 1).padStart(2,"0") : item.category === "graduation" ? " graduation-catalog-g" + String(item.style + 1).padStart(2,"0") : item.category === "birthday" ? " birthday-catalog-b" + String(item.style + 1).padStart(2,"0") : item.category === "greeting" ? " greeting-catalog-g" + String(item.style + 1).padStart(2,"0") : item.category === "event" ? " event-catalog-e" + String(item.style + 1).padStart(2,"0") : item.category === "anniversary" ? " anniversary-catalog-a" + String(item.style + 1).padStart(2,"0") : "")} style={{ "--paper": item.palette, "--ink": palettes[item.style % palettes.length][1] } as CSSVars} onClick={() => openEditor(item)} aria-label={"Chọn mẫu " + item.name}>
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

      {serviceBannerVisible && <aside className="service-banner"><div><b>Bận rộn? Để CART làm giúp</b><p>Dịch vụ thiết kế thiệp mời chỉn chu theo yêu cầu của bạn.</p><a href="#about">Xem dịch vụ →</a></div><button onClick={() => setServiceBannerVisible(false)} aria-label="Đóng thông báo">×</button></aside>}
      <a className="support-fab" href="#about" aria-label="Liên hệ hỗ trợ">☏</a>

      <section className="led-landing" id="led">
        <div className="led-inner">
          <div className="led-copy"><a className="led-breadcrumb" href="#">Trang chủ</a><span className="led-kicker">PHÔNG NỀN SÂN KHẤU TIỆC CƯỚI</span><h2>Màn hình LED đám cưới <i>có tên hai bạn</i></h2><p>Biến sân khấu ngày trọng đại thành khoảnh khắc đáng nhớ với hiệu ứng ngân hà, sao băng và dải lụa chuyển động. Cá nhân hóa tên cô dâu chú rể cùng thông tin gia đình.</p><div className="led-actions"><a href="#templates" className="led-primary">Tạo màn hình miễn phí →</a><a href="#led-preview" className="led-secondary">Xem mẫu</a></div></div>
          <div className={"led-stage led-layout-" + ledLayout} id="led-preview"><div className="led-stars"></div><div className="led-side-screen"><small>HAPPY</small><b>♡</b><small>WEDDING</small></div><div className="led-main-screen"><small>THE WEDDING CELEBRATION</small><h3>MINH <i>&</i> ANH</h3><p>FOREVER STARTS HERE</p><span>✦　✧　✦</span></div><div className="led-side-screen"><small>MINH</small><b>✧</b><small>ANH</small></div></div>
          <div className="led-layout-picker"><button className={ledLayout==="triple"?"active":""} onClick={()=>setLedLayout("triple")}>▥ <small>3 màn hình</small></button><button className={ledLayout==="wide"?"active":""} onClick={()=>setLedLayout("wide")}>▭ <small>Màn hình rộng</small></button><button className={ledLayout==="single"?"active":""} onClick={()=>setLedLayout("single")}>▯ <small>Màn hình đơn</small></button></div>
          <div className="led-library-title"><span>CURATED SCENES</span><b>THƯ VIỆN MẪU</b></div>
        </div>
      </section>

      <section className="features" id="features">
        <div className="features-intro"><span className="eyebrow">A THOUGHTFUL WAY TO INVITE</span><h2>Một trải nghiệm tạo thiệp<br/><i>đơn giản mà đáng nhớ.</i></h2><p>Không cần kỹ năng thiết kế. Chỉ cần chọn mẫu, kể câu chuyện của bạn và hoàn thiện lời mời.</p></div>
        <div className="feature-grid">
          <div className="feature-card"><span className="feature-number">01 / CHOOSE</span><div className="feature-symbol">✳</div><h3>Chọn phong cách</h3><p>Khám phá bộ sưu tập được phân loại theo từng dịp, từ thanh lịch tối giản đến nổi bật và hiện đại.</p></div>
          <div className="feature-card"><span className="feature-number">02 / PERSONALIZE</span><div className="feature-symbol">✎</div><h3>Thêm dấu ấn riêng</h3><p>Điền thông tin, thay đổi bố cục, căn chữ và xem nội dung cập nhật ngay trên thiệp.</p></div>
          <div className="feature-card"><span className="feature-number">03 / PREVIEW</span><div className="feature-symbol">♡</div><h3>Kiểm tra trước khi gửi</h3><p>Xem hiệu ứng mở thiệp và rà soát từng chi tiết để lời mời được chỉn chu nhất.</p></div>
        </div>
      </section>
      <section className="closing-cta"><span className="eyebrow">YOUR MOMENT STARTS HERE</span><h2>Hãy bắt đầu bằng<br/><i>một lời mời thật đẹp.</i></h2><a className="primary" href="#templates">Chọn mẫu thiệp ngay ↗</a></section>
      <footer id="about"><a className="logo" href="#">INVITATION<span>.</span></a><p>Gửi lời mời. Lưu giữ khoảnh khắc.</p><small>© 2026 Online Invitation Studio</small></footer>

      {selected && selectedCategory && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor(); }}>
        <section className="editor editor-workspace" role="dialog" aria-modal="true" aria-labelledby="editor-title">
          <div className="studio-topbar"><a className="studio-brand" href="#" onClick={(e) => {e.preventDefault();closeEditor();}}>CART<span>✦</span></a><div className="studio-document"><b>{designName || selected.name}</b><small>Bản nháp · {selectedCategory.subtitle}</small></div><div className="studio-top-actions"><button className="studio-icon-button" disabled>↶ Hoàn tác</button><button className="studio-icon-button" disabled>↷ Làm lại</button><button className="studio-save" onClick={() => {window.localStorage.setItem("cart-draft-"+selected.id,JSON.stringify({designName,values,passwordEnabled,password,hint,layoutMode,weddingMode,textAlign,fontScale,visibility,rsvpEnabled,rsvpEmail,rsvpDeadline,guestRows,greetingTemplate}));alert("Đã lưu bản nháp trên trình duyệt này.");}}>☁ Lưu</button><button className="studio-icon-button" onClick={() => setSettingsTab(settingsTab==="general"?"display":"general")}>⚙</button><button className="studio-icon-button" onClick={() => setPreviewOpened(v=>!v)}>◉</button><button className="studio-publish" disabled title="Cần backend để xuất bản đường link">Xuất bản ↗</button><button className="close studio-close" onClick={closeEditor} aria-label="Đóng">×</button></div></div>
          <div className="studio-toolrail">{[["text","T","Chữ"],["image","▧","Ảnh"],["graphics","✿","Đồ họa"],["shape","◇","Hình"],["background","▤","Nền"],["music","♫","Nhạc"],["widgets","⊞","Tiện ích"],["blocks","▦","Khối"],["templates","▧","Mẫu"],["effects","✧","Hiệu ứng"],["layers","☷","Lớp"]].map(([id,icon,label])=><button key={id} className={activeTool===id?"active":""} onClick={()=>setActiveTool(id)} title={label}><span>{icon}</span><small>{label}</small></button>)}</div>
          <div className="editor-body">
            <div className="editor-form"><div className="studio-tool-title"><span>THIẾT KẾ</span><b>{({text:"Nội dung chữ",image:"Thư viện ảnh",graphics:"Đồ họa trang trí",shape:"Hình & khung",background:"Nền thiệp",music:"Nhạc nền",widgets:"Tiện ích",blocks:"Khối nội dung",templates:"Mẫu thiệp",effects:"Hiệu ứng",layers:"Quản lý lớp"} as Record<string,string>)[activeTool]}</b></div>
              <label htmlFor="inv-title">Tiêu đề thiệp</label><input id="inv-title" value={values.title ?? ""} onChange={(e) => setField("title", e.target.value)} />
              <label htmlFor="inv-host">Người gửi / Chủ tiệc / Đơn vị</label><input id="inv-host" value={values.host ?? ""} onChange={(e) => setField("host", e.target.value)} />
              {selectedCategory.fields.map((field) => <div className="field" key={field.key}><label htmlFor={"field-" + field.key}>{field.label}</label><input id={"field-" + field.key} type={field.type ?? "text"} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)} /></div>)}
              <button className="secondary-action" onClick={() => setShowExtra((old) => !old)}>{showExtra ? "Ẩn" : "＋ Thêm"} thông tin bổ sung</button>
              {showExtra && extras.map((field) => <div className="field" key={field.key}><label htmlFor={"field-" + field.key}>{field.label}</label><input id={"field-" + field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)} /></div>)}
              <section className="guest-manager">
                <div className="guest-manager-head"><div><span>GUEST MANAGEMENT</span><h3>Danh sách khách mời</h3><p>Nhập danh sách khách. Toàn bộ khách trong sự kiện này sẽ dùng chung mẫu thiệp và mật mã.</p></div><b>{guestRows.length} khách</b></div>
                <div className="guest-import-actions"><button type="button" className="guest-drive-button" onClick={importGuestsFromDrive} disabled={guestImporting}>{guestImporting?"Đang kết nối...":"↗ Nhập từ Google Drive"}</button><label className="guest-csv-button">Tải CSV<input type="file" accept=".csv,text/csv" onChange={e=>{const file=e.target.files?.[0];if(file) void importGuestsFromCsv(file);e.currentTarget.value="";}} /></label></div>
                <p className="guest-format-note">Google Sheets hoặc CSV · Cột bắt buộc: Tên khách / Name. Cột tùy chọn: Email, Điện thoại, Nhóm. Mẫu thiệp được lấy từ mẫu đang mở trong trình thiết kế.</p>
                {guestImportSource&&<p className="guest-import-success">Đã nhập: {guestImportSource}</p>}
                {guestImportError&&<p className="guest-import-error">{guestImportError}</p>}
                 <div className="guest-greeting-settings">
                   <label htmlFor="guest-greeting-template">Lời chào dùng chung cho mọi khách</label>
                   <input id="guest-greeting-template" value={greetingTemplate} onChange={e=>setGreetingTemplate(e.target.value)} placeholder="Trân trọng kính mời {guestName}..." />
                   <small>Dùng biến <code>{"{guestName}"}</code> tại vị trí muốn thay bằng tên từng khách. Nội dung còn lại giống hệt nhau.</small>
                   {guestRows.length>0&&<><label htmlFor="guest-greeting-preview">Xem thử lời chào theo tên khách</label><select id="guest-greeting-preview" value={previewGuestId || guestRows[0].id} onChange={e=>setPreviewGuestId(e.target.value)}>{guestRows.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select><p className="guest-greeting-preview">{personalizedGreeting(previewGuestName)}</p></>}
                 </div>
                {guestRows.length>0&&<>
                  <div className="guest-table-toolbar"><b>BẢNG PHÁT THIỆP & THEO DÕI KHÁCH MỜI</b><button type="button" onClick={exportGuestAssignments}>↓ Xuất báo cáo CSV</button></div>
                   <div className="guest-tracking-summary"><span><b>{guestRows.filter(g=>g.sentStatus==="Đã gửi").length}</b> Đã gửi</span><span><b>{guestRows.filter(g=>g.openedStatus==="Đã mở").length}</b> Đã mở</span><span><b>{guestRows.filter(g=>g.rsvpStatus==="Tham dự").length}</b> Tham dự</span><span><b>{guestRows.filter(g=>g.rsvpStatus==="Không tham dự").length}</b> Không tham dự</span></div>
                  <div className="guest-table-wrap"><table className="guest-table"><thead><tr><th>Khách mời</th><th>Liên hệ</th><th>Nhóm</th><th>Mẫu thiệp dùng chung</th><th>Lời chào cá nhân hóa</th><th>Đường dẫn mở thiệp</th><th>Đã gửi</th><th>Đã mở</th><th>Xác nhận tham dự</th><th></th></tr></thead><tbody>
                    {guestRows.map(guest=><tr key={guest.id}><td><b>{guest.name}</b></td><td>{guest.email||"—"}<small>{guest.phone}</small></td><td>{guest.group||"—"}</td><td><span className="guest-shared-template">{selected?.name || templates.find(t=>t.id===guest.templateId)?.name || guest.templateId}</span><small>Đồng bộ toàn bộ khách</small></td><td className="guest-greeting-cell">{personalizedGreeting(guest.name)}</td><td><span className="guest-link-pending">Chờ xuất bản</span><small>Mã: {guest.inviteCode}</small></td><td><select aria-label={"Trạng thái gửi "+guest.name} value={guest.sentStatus} onChange={e=>setGuestRows(old=>old.map(item=>item.id===guest.id?{...item,sentStatus:e.target.value as GuestRecord["sentStatus"]}:item))}><option>Chưa gửi</option><option>Đã gửi</option></select></td><td><select aria-label={"Trạng thái mở "+guest.name} value={guest.openedStatus} onChange={e=>setGuestRows(old=>old.map(item=>item.id===guest.id?{...item,openedStatus:e.target.value as GuestRecord["openedStatus"]}:item))}><option>Chưa mở</option><option>Đã mở</option></select></td><td><select aria-label={"Xác nhận tham dự "+guest.name} value={guest.rsvpStatus} onChange={e=>setGuestRows(old=>old.map(item=>item.id===guest.id?{...item,rsvpStatus:e.target.value as GuestRecord["rsvpStatus"]}:item))}><option>Chưa phản hồi</option><option>Tham dự</option><option>Không tham dự</option></select></td><td><button type="button" className="guest-remove" aria-label={"Xóa "+guest.name} onClick={()=>setGuestRows(old=>old.filter(item=>item.id!==guest.id))}>×</button></td></tr>)}
                  </tbody></table></div>
                  <p className="guest-privacy-note">Mẫu thiệp được đồng bộ cho toàn bộ khách; mật mã cấu hình bên dưới cũng dùng chung. Các trạng thái gửi/mở/RSVP hiện có thể cập nhật thủ công và xuất báo cáo. Đường dẫn riêng hiển thị sau khi có chức năng xuất bản. Theo dõi tự động lượt mở và nhận RSVP từ điện thoại khách cần backend, cơ sở dữ liệu và trang thiệp công khai.</p>
                </>}
              </section>
              <div className="security-toggle"><div><b>Bảo vệ thiệp bằng mật mã</b><p>Khách cần nhập mật mã mới xem được thiệp.</p></div><input aria-label="Bật bảo vệ mật mã" type="checkbox" checked={passwordEnabled} onChange={(e) => setPasswordEnabled(e.target.checked)} /></div>
              {passwordEnabled && <><label htmlFor="inv-password">Mật mã (số hoặc chữ/ký tự)</label><input id="inv-password" type="password" autoComplete="new-password" placeholder="Nhập mật mã" value={password} onChange={(e) => setPassword(e.target.value)} /><label htmlFor="inv-hint">Gợi ý mật mã (không bắt buộc)</label><input id="inv-hint" placeholder="Ví dụ: ngày kỷ niệm của chúng tôi" value={hint} onChange={(e) => setHint(e.target.value)} /><p className="security-note">Mật mã và gợi ý này là cấu hình chung của sự kiện, áp dụng giống nhau cho toàn bộ khách trong bảng. Lưu ý: hiện mới lưu cấu hình ở bản nháp trên trình duyệt; cần backend để xác thực mật mã khi khách mở thiệp trên thiết bị khác.</p></>}
              <button className="primary full" onClick={() => window.print()}>In / Lưu bản xem trước</button>
              <p className="security-note">Bản hiện tại là trình tạo và xem trước phía trình duyệt; chức năng xuất bản đường dẫn, lưu dữ liệu và xác thực mật mã cần kết nối backend.</p>
            </div>
            <div className="preview-column"><div className="studio-settings-box"><div className="studio-settings-head"><span>CẤU HÌNH XUẤT BẢN</span><b>Cài đặt thiệp</b></div><div className="studio-settings-tabs"><button className={settingsTab==="general"?"active":""} onClick={()=>setSettingsTab("general")}>Chung</button><button className={settingsTab==="display"?"active":""} onClick={()=>setSettingsTab("display")}>Hiển thị</button><button className={settingsTab==="interaction"?"active":""} onClick={()=>setSettingsTab("interaction")}>Tương tác</button><button className={settingsTab==="other"?"active":""} onClick={()=>setSettingsTab("other")}>Khác</button></div>{settingsTab==="general"&&<div className="studio-settings-fields"><label>Tên thiết kế</label><input value={designName} onChange={e=>setDesignName(e.target.value)}/><label>Danh mục</label><p>{selectedCategory.subtitle}</p><label>Trạng thái</label><select value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="draft">Bản nháp</option><option value="private">Riêng tư</option><option value="public">Công khai (khi có xuất bản)</option></select><div className="studio-check-card"><b>Kiểm tra thiệp</b><span>3 mục cần rà soát</span><small>Ảnh bìa · Thông tin sự kiện · RSVP</small></div></div>}{settingsTab==="display"&&<div className="studio-settings-fields">{selected.category === "wedding" && <><label>Kiểu trình bày thiệp</label><select value={weddingMode} onChange={e=>{setWeddingMode(e.target.value as WeddingMode);setAutoScroll(false);}}><option value="vertical">Vertical Wedding · Cuộn dọc</option><option value="flip">Flip Wedding · Lật trang 3D</option></select></>}<label>Bố cục</label><select value={layoutMode} onChange={e=>setLayoutMode(e.target.value as typeof layoutMode)}><option value="classic">Cổ điển</option><option value="editorial">Tạp chí</option><option value="save-date">Save the Date · Champagne</option><option value="compact">Tối giản</option></select><label>Căn chữ</label><select value={textAlign} onChange={e=>setTextAlign(e.target.value as typeof textAlign)}><option value="center">Ở giữa</option><option value="left">Bên trái</option><option value="right">Bên phải</option></select></div>}{settingsTab==="interaction"&&<div className="studio-settings-fields"><b>Bảo vệ thiệp bằng mật mã</b><label><input type="checkbox" checked={passwordEnabled} onChange={e=>setPasswordEnabled(e.target.checked)}/> Bật mật mã</label>{passwordEnabled&&<><label>Mật mã</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Nhập mật mã"/><label>Gợi ý mật mã</label><input value={hint} onChange={e=>setHint(e.target.value)} placeholder="Gợi ý (không bắt buộc)"/></>}<div className="studio-rsvp-settings"><label><input type="checkbox" checked={rsvpEnabled} onChange={e=>setRsvpEnabled(e.target.checked)}/> Bật xác nhận tham dự (RSVP)</label>{rsvpEnabled&&<><label>Email nhận phản hồi</label><input type="email" value={rsvpEmail} onChange={e=>setRsvpEmail(e.target.value)} placeholder="you@example.com"/><label>Hạn xác nhận</label><input type="date" value={rsvpDeadline} onChange={e=>setRsvpDeadline(e.target.value)}/></>}</div><p className="security-note">Cấu hình RSVP được lưu trong bản nháp. Gửi và tổng hợp phản hồi trực tuyến cần backend.</p></div>}{settingsTab==="other"&&<div className="studio-settings-fields"><label>Liên hệ / RSVP</label><input value={values.contact??""} onChange={e=>setField("contact",e.target.value)} placeholder="Số điện thoại, email..."/><label>Nhóm khách mời</label><input value={values.guestList??""} onChange={e=>setField("guestList",e.target.value)} placeholder="Gia đình, bạn bè..."/></div>}</div>
              <div className="canvas-toolbar"><span>● Trang thiết kế · {selectedCategory.subtitle}</span><div><button onClick={()=>setZoom(z=>Math.max(60,z-10))}>−</button><b>{zoom}%</b><button onClick={()=>setZoom(z=>Math.min(130,z+10))}>＋</button><button onClick={()=>setZoom(100)}>100%</button></div></div><div className="layout-controls">
                {selected.category === "wedding" && <><div className="layout-control"><label htmlFor="wedding-mode">Kiểu thiệp</label><select id="wedding-mode" value={weddingMode} onChange={e=>{setWeddingMode(e.target.value as WeddingMode);setAutoScroll(false);}}><option value="vertical">Cuộn dọc</option><option value="flip">Lật trang 3D</option></select></div><div className="layout-control"><label>Tự động cuộn</label><button type="button" className={"auto-scroll-toggle "+(autoScroll?"active":"")} disabled={weddingMode!=="vertical"} onClick={()=>setAutoScroll(v=>!v)}>{autoScroll?"Ⅱ Tạm dừng":"▶ Bắt đầu"}</button></div></>}
                <div className="layout-control"><label htmlFor="layout-mode">Bố cục</label><select id="layout-mode" value={layoutMode} onChange={(e) => setLayoutMode(e.target.value as typeof layoutMode)}><option value="classic">Cổ điển</option><option value="editorial">Tạp chí</option><option value="compact">Tối giản</option></select></div>
                <div className="layout-control"><label htmlFor="text-align">Căn chữ</label><select id="text-align" value={textAlign} onChange={(e) => setTextAlign(e.target.value as typeof textAlign)}><option value="center">Ở giữa</option><option value="left">Bên trái</option><option value="right">Bên phải</option></select></div>
                <div className="layout-control scale-control"><label htmlFor="font-scale">Cỡ chữ <b>{Math.round(fontScale * 100)}%</b></label><input id="font-scale" type="range" min="0.8" max="1.3" step="0.05" value={fontScale} onChange={(e) => setFontScale(Number(e.target.value))} /></div>
              </div>
              <div ref={previewScrollRef} className={"preview-stage " + (weddingMode === "vertical" && selected.category === "wedding" ? "wedding-scroll-stage" : "") + (previewOpened ? " is-opened" : "")} style={{transform:"scale("+zoom/100+")",transformOrigin:"top center"}}>
                <ParticleOverlay category={selected.category} level={particleLevel} trigger={particleTrigger} />
                <div className={"preview-card design design-" + (selected.style % 17) + " layout-" + layoutMode + " category-preview-" + selected.category + (selected.category === "wedding" ? " wedding-" + weddingMode + " wedding-skin-w" + String(selected.style + 1).padStart(2,"0") : selected.category === "graduation" ? " graduation-skin-g" + String(selected.style + 1).padStart(2,"0") : selected.category === "birthday" ? " birthday-skin-b" + String(selected.style + 1).padStart(2,"0") : selected.category === "greeting" ? " greeting-skin-g" + String(selected.style + 1).padStart(2,"0") : selected.category === "event" ? " event-skin-e" + String(selected.style + 1).padStart(2,"0") : selected.category === "anniversary" ? " anniversary-skin-a" + String(selected.style + 1).padStart(2,"0") : "") + (previewOpened ? " is-opened" : "")} style={{ "--paper": selected.palette, "--ink": palettes[selected.style % palettes.length][1], "--category-accent": palettes[selected.style % palettes.length][1], "--font-scale": fontScale, textAlign } as CSSVars}>
                  <div className={"cover-face " + (selected.category === "wedding" ? "wedding-cover" : "")}>
                    {selected.category === "greeting" ? <>
                      <div className="greeting-petals" aria-hidden="true"><i>✿</i><i>❀</i><i>✾</i><i>❁</i><i>✿</i><i>❀</i><i>✾</i><i>❁</i></div>
                      <span className="greeting-kicker">✦ {values.occasion || "A SPECIAL GREETING"} ✦</span>
                      <div className="greeting-cover-flower" aria-hidden="true">💐</div>
                      <span className="greeting-dedication">{values.dedication || "Một món quà nhỏ, gửi trọn yêu thương"}</span>
                      <h2>{values.title || selected.name}</h2>
                      <h3>{values.recipient || "Người nhận yêu thương"}</h3>
                      <p>{values.sender ? "Thân gửi từ " + values.sender : "Với tất cả sự trân trọng và yêu thương"}</p>
                      <button type="button" className="greeting-open-button" onClick={() => setPreviewOpened(true)}>Mở thiệp & nhận hoa <span>✿</span></button>
                    </> : {selected.category === "birthday" ? <>
                      <span className="birthday-kicker">✦ YOU ARE INVITED ✦</span>
                      <div className="birthday-cover-art">{values.photo ? <img src={values.photo} alt="Ảnh nhân vật chính" /> : <span>🎂</span>}</div>
                      <span className="birthday-age">{values.age || "A SPECIAL DAY"}</span>
                      <h2>{values.title || "Happy Birthday"}</h2>
                      <h3>{values.celebrant || values.host || "Tên nhân vật chính"}</h3>
                      <p>{values.guest || "Hãy đến chung vui và tạo nên những kỷ niệm thật đẹp cùng chúng mình!"}</p>
                      <span className="birthday-cover-date">{values.date || "Ngày tổ chức"} {values.time ? " · " + values.time : ""}</span>
                      <span className="birthday-open-hint">SCROLL TO CELEBRATE ↓</span>
                    </> : selected.category === "wedding" ? layoutMode === "save-date" ? <>
                       <div className="save-date-top"><span className="save-date-play">▶</span><span className="save-date-mark">⌁</span></div>
                       <div className="save-date-heading"><span className="save-date-script">Save</span><span className="save-date-the">THE</span><span className="save-date-script save-date-date">Date</span></div>
                       <p className="save-date-tagline">{values.coverCaption || "At this moment"}<br/><span>{values.coverSubtitle || "love and being loved happen at the same time"}</span></p>
                       {values.photo ? <img className="save-date-photo" src={values.photo} alt="Ảnh cưới của cô dâu và chú rể" /> : <div className="save-date-photo-placeholder">YOUR WEDDING PHOTO</div>}
                       <div className="save-date-greeting"><b>{values.bride || "Tên cô dâu"} & {values.groom || "Tên chú rể"}</b><p>Hi!!</p><p>{values.guest || "Khi bạn nhận được thiệp mời này, thời gian đếm ngược đến ngày cưới của chúng tôi đã bắt đầu rồi!"}</p>{values.date && <small>WE ARE GETTING MARRIED · {values.date}</small>}</div>
                       <div className="save-date-side-tools"><span className="save-date-comment">▢<small>0</small></span><span>♧<small>{values.giftUrl ? <a href={values.giftUrl} target="_blank" rel="noreferrer">Quà mừng</a> : "Quà mừng"}</small></span><span>↥<small>Chia sẻ</small></span><span>▦<small>Mã QR</small></span></div>
                       <small className="save-date-credit">MADE WITH CART</small>
                     </> : <>
                      <span className="design-top">{selectedCategory.name.toUpperCase()}</span><span className="design-ornament">{["✿", "❀", "✧", "❋", "❦", "✺", "❈", "◇", "✴"][selected.style % 9]}</span><h2>{values.title || selected.name}</h2><h3>{values.host}</h3><span className="design-line"></span><small>TOUCH TO OPEN</small>
                    </> : <>
                      <span className="category-cover-kicker">{({birthday:"LET'S CELEBRATE", "grand-opening":"YOU'RE CORDIALLY INVITED", "first-birthday":"A LITTLE MIRACLE", graduation:"THE NEXT CHAPTER", anniversary:"A MOMENT TO REMEMBER", engagement:"A PROMISE OF FOREVER", event:"SAVE YOUR SEAT", longevity:"PHÚC THỌ AN KHANG", housewarming:"WELCOME TO OUR NEW HOME"} as Record<string,string>)[selected.category]}</span>
                      <span className="category-cover-symbol">{({birthday:"✺", "grand-opening":"✦", "first-birthday":"☁", graduation:"✧", anniversary:"❦", engagement:"◇", event:"◈", longevity:"松", housewarming:"⌂"} as Record<string,string>)[selected.category]}</span>
                      <h2>{values.title || selected.name}</h2>
                      <h3>{values.host || selectedCategory.defaultHost}</h3>
                      {values.date && <span className="category-cover-date">{values.date}{values.time ? " · " + values.time : ""}</span>}
                      <span className="design-line"></span><small>{({birthday:"GOOD TIMES · GREAT FRIENDS", "grand-opening":"A NEW BEGINNING STARTS HERE", "first-birthday":"ONE YEAR OF LOVE & JOY", graduation:"DREAM BIG · GO FAR", anniversary:"CHEERS TO THE JOURNEY", engagement:"TWO FAMILIES · ONE PROMISE", event:"IDEAS · PEOPLE · INSPIRATION", longevity:"KÍNH CHÚC TRƯỜNG THỌ", housewarming:"A NEW HOME · A NEW STORY"} as Record<string,string>)[selected.category]}</small>
                    </>}
                  </div>
                  <div className={"inside-face " + (selected.category === "wedding" ? "wedding-inside" : "")}>
                    {selected.category === "greeting" ? <>
                      <div className="greeting-petals greeting-petals-inside" aria-hidden="true"><i>✿</i><i>❀</i><i>✾</i><i>❁</i><i>✿</i></div>
                      <section className="greeting-intro-section">
                        <span className="greeting-eyebrow">{values.occasion || "A MOMENT TO CELEBRATE"}</span>
                        <h2>Gửi {values.recipient || "bạn"} thân mến</h2>
                        {values.photo ? <img className="greeting-portrait" src={values.photo} alt="Ảnh người nhận hoặc chủ đề lời chúc"/> : <div className="greeting-portrait-placeholder">🌷</div>}
                        <p>{values.dedication || "Hôm nay là dịp đặc biệt để gửi đến bạn những điều tốt đẹp nhất."}</p>
                      </section>
                      <section className="greeting-message-section">
                        <span className="greeting-eyebrow">A LETTER FROM THE HEART</span>
                        <h2>{values.title || "Lời chúc gửi trao"}</h2>
                        <p>{values.message || "Chúc bạn luôn mạnh khỏe, hạnh phúc, tự tin và tỏa sáng theo cách riêng của mình."}</p>
                        <div className="greeting-signature">With love,<br/><b>{values.sender || values.host || "Người gửi"}</b></div>
                      </section>
                      {values.highlight && <section className="greeting-highlight"><span>✿</span><p>{values.highlight}</p><span>✿</span></section>}
                      {greetingGallery.length > 0 && <section className="greeting-gallery-section">
                        <span className="greeting-eyebrow">A GALLERY OF MOMENTS</span><h2>{values.galleryCaption || "Những khoảnh khắc đáng nhớ"}</h2>
                        <div className="greeting-gallery-grid">
                          {greetingGallery.slice(0,greetingGallery.length > 4 ? 3 : 4).map((url,index)=><img key={url+index} src={url} alt={"Khoảnh khắc "+(index+1)}/>)}
                          {greetingGallery.length > 4 && <button type="button" className="greeting-gallery-more" onClick={()=>setShowGreetingAlbum(true)}>+{greetingGallery.length-4}<small>Xem tất cả ảnh</small></button>}
                        </div>
                        {greetingGallery.length > 4 && <button type="button" className="greeting-view-album" onClick={()=>setShowGreetingAlbum(true)}>Xem toàn bộ album ↗</button>}
                      </section>}
                      <section className="greeting-closing"><span>WITH WARMEST WISHES</span><p>{values.closing || "Mong rằng mỗi ngày của bạn đều ngập tràn niềm vui và những điều dịu dàng."}</p><b>{values.sender || values.host || "Người gửi"}</b><small>MADE WITH CART ✦</small></section>
                      {showGreetingAlbum && <div className="greeting-album-modal" role="dialog" aria-modal="true" aria-label="Album ảnh">
                        <div className="greeting-album-panel"><button type="button" className="greeting-album-close" onClick={()=>setShowGreetingAlbum(false)} aria-label="Đóng album">×</button><span className="greeting-eyebrow">THE FULL GALLERY</span><h2>{values.galleryCaption || "Album kỷ niệm"}</h2><div className="greeting-album-grid">{greetingGallery.map((url,index)=><img key={url+index} src={url} alt={"Ảnh album "+(index+1)}/>)}</div></div>
                      </div>}
                    </> : {selected.category === "birthday" ? <>
                      <section className="birthday-section birthday-countdown">
                        <span className="birthday-eyebrow">THE PARTY BEGINS IN</span><h2>Đếm ngược đến ngày vui</h2>
                        {(() => {
                          const target = values.date ? new Date(values.date + "T" + (values.time || "00:00") + ":00").getTime() : 0;
                          const total = Math.max(0, Math.floor((target - countdownNow) / 1000));
                          const parts = [{label:"Ngày",value:Math.floor(total/86400)},{label:"Giờ",value:Math.floor(total%86400/3600)},{label:"Phút",value:Math.floor(total%3600/60)},{label:"Giây",value:total%60}];
                          return <div className="birthday-countdown-grid">{parts.map(part=><div key={part.label}><b>{String(part.value).padStart(2,"0")}</b><small>{part.label}</small></div>)}</div>;
                        })()}
                        {!values.date && <small>Hãy nhập ngày tổ chức để kích hoạt đồng hồ.</small>}
                      </section>
                      <section className="birthday-section birthday-calendar"><span className="birthday-eyebrow">SAVE THE DATE</span><h2>Ngày đặc biệt</h2>
                        <div className="birthday-calendar-card"><b>{values.date ? new Date(values.date + "T12:00:00").toLocaleDateString("vi-VN",{month:"long",year:"numeric"}) : "Lịch sinh nhật"}</b><strong>♡ {values.date ? new Date(values.date + "T12:00:00").getDate() : "♡"}</strong><span>{values.time || "Thời gian sẽ cập nhật"}</span></div>
                      </section>
                      <section className="birthday-section"><span className="birthday-eyebrow">MEMORIES & MOMENTS</span><h2>Album kỷ niệm</h2>
                        {values.story && <p className="birthday-story">{values.story}</p>}
                        <div className="birthday-gallery">{(values.gallery || "").split(",").map(url=>url.trim()).filter(Boolean).slice(0,8).map((url,index)=><img key={url+index} src={url} alt={"Ảnh kỷ niệm "+(index+1)}/>)}</div>
                      </section>
                      <section className="birthday-section birthday-location"><span className="birthday-eyebrow">PARTY ADDRESS</span><h2>{values.venueName || "Địa điểm tổ chức"}</h2><p>{values.venue || "Địa chỉ sẽ được cập nhật"}</p>
                        {(values.mapUrl || values.venue) && <a className="birthday-action-link" href={values.mapUrl || "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(values.venue)} target="_blank" rel="noreferrer">⌖ Mở bản đồ / Chỉ đường</a>}
                      </section>
                      {(values.contactPhone || values.contactName) && <section className="birthday-section birthday-contact"><span className="birthday-eyebrow">NEED HELP?</span><h2>Thông tin liên hệ</h2><p>{values.contactName}</p>{values.contactPhone && <a href={"tel:"+values.contactPhone.replace(/[^+\d]/g,"")}>☎ {values.contactPhone} · Gọi ngay</a>}</section>}
                      <section className="birthday-section birthday-interactions"><span className="birthday-eyebrow">SEND SOME LOVE</span><h2>Gửi lời chúc sinh nhật</h2>
                        <button type="button" className="birthday-heart-button" onClick={()=>setBirthdayLikes(v=>v+1)}>♥ Thả tim · {birthdayLikes}</button>
                        {birthdayLikes > 0 && <span key={birthdayLikes} className="birthday-heart-pop" aria-hidden="true">♥</span>}
                        <form onSubmit={e=>{e.preventDefault();const message=birthdayWish.trim();if(!message)return;setBirthdayWishes(old=>[message,...old].slice(0,20));setBirthdayWish("");}}>
                          <textarea aria-label="Lời chúc sinh nhật" value={birthdayWish} onChange={e=>setBirthdayWish(e.target.value)} placeholder="Viết lời chúc của bạn..."/><button type="submit">Gửi lời chúc ✨</button>
                        </form>
                        <div className="birthday-wish-list">{birthdayWishes.map((wish,index)=><p key={index}>💌 {wish}</p>)}</div>
                      </section>
                    </> : selected.category === "wedding" ? <>
                      <div className="magazine-inside-head"><span>OUR LOVE BEGINS</span><span>THE WEDDING JOURNAL · 2027</span></div>
                      <h2 className="inside-couple">{values.bride || "Tên cô dâu"} <i>&</i> {values.groom || "Tên chú rể"}</h2>
                      <p className="magazine-intro">{personalizedGreeting(previewGuestName)}</p>
                      <div className="magazine-event-grid">
                        <div><small>THE DATE</small><b>{values.date || "Ngày cưới"}</b></div>
                        <div><small>THE TIME</small><b>{values.time || "Thời gian"}</b></div>
                        <div className="magazine-venue"><small>THE PLACE</small><b>{values.venue || "Địa điểm tổ chức"}</b></div>
                      </div>
                      <div className="magazine-columns">
                        <section><span>01 / OUR STORY</span><h3>Our story</h3><p>{values.story || values.ceremony || "Một hành trình yêu thương, một lời hẹn ước và một ngày chúng tôi muốn sẻ chia cùng bạn."}</p>{values.anniversaryDate && <small className="story-anniversary">OUR JOURNEY BEGAN · {values.anniversaryDate}</small>}</section>
                        <section><span>02 / GALLERY</span><h3>Moments</h3>{values.photo ? <img src={values.photo} alt="Khoảnh khắc của đôi uyên ương" /> : <div className="gallery-placeholder">A COLLECTION OF MEMORIES</div>}</section>
                      </div>
                      <div className="magazine-extra-details"><div className="magazine-calendar"><span>THE WEDDING DAY</span><b>{values.date || "Ngày tổ chức"}</b><small>{values.time || "Thời gian sẽ được cập nhật"}</small>{values.date && <em>{Math.max(0,Math.ceil((new Date(values.date+"T"+(values.time||"00:00")).getTime()-Date.now())/86400000))} ngày nữa</em>}</div><div className="magazine-map"><span>FIND US</span><b>{values.venueName || "Địa điểm tổ chức"}</b><small>{values.venue || "Địa chỉ sẽ được cập nhật"}</small>{(values.mapUrl || values.venue) && <a href={values.mapUrl || "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(values.venue)} target="_blank" rel="noreferrer">Mở Google Maps ↗</a>}</div></div>
                      <div className="wedding-quick-actions"><a href="#wedding-rsvp">✓ Xác nhận tham dự</a>{(values.mapUrl||values.venue)&&<a href={values.mapUrl||"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(values.venue)} target="_blank" rel="noreferrer">⌖ Chỉ đường</a>}</div>
                      <section className="wedding-family-grid">
                        <article><span>NHÀ GÁI</span><h3>{values.brideParents || "Gia đình nhà gái"}</h3><p>{values.brideAddress || "Địa chỉ gia đình"}</p></article>
                        <article><span>NHÀ TRAI</span><h3>{values.groomParents || "Gia đình nhà trai"}</h3><p>{values.groomAddress || "Địa chỉ gia đình"}</p></article>
                      </section>
                      <section className="wedding-date-panel">
                        <span> SAVE OUR DATE </span><h3>{values.date || "Ngày trọng đại"}</h3>
                        <p>{values.lunarDate || "Ngày âm lịch sẽ được cập nhật"}</p>
                        <div><b>Làm lễ: {values.ceremonyTime || values.time || "--:--"}</b><b>Khai tiệc: {values.receptionTime || values.time || "--:--"}</b></div>
                        {values.date && <div className="wedding-mini-calendar" aria-label="Lịch tháng cưới"><div className="wedding-calendar-week">{["T2","T3","T4","T5","T6","T7","CN"].map(day=><span key={day}>{day}</span>)}</div><div className="wedding-calendar-days">{weddingCalendarCells.map((day,index)=>day===0?<i key={"blank-"+index}/>:<b key={day} className={day===Number(values.date.split("-")[2])?"wedding-day-selected":""}>{day}</b>)}</div></div>}
                        {values.date && <a className="wedding-action-button" target="_blank" rel="noreferrer" href={weddingCalendarUrl}>＋ Thêm vào Google Calendar</a>}
                      </section>
                      {values.dressCode && <section className="wedding-dresscode"><span>DRESS CODE</span><h3>Trang phục dự tiệc</h3><p>{values.dressCode}</p><div>{(values.dressColors||"#dce8df,#f3e8d7,#9bb8ad").split(",").map((color,index)=><i key={index} style={{background:color.trim()}} title={color.trim()}/>)}</div></section>}
                      {values.timeline && <section className="wedding-timeline"><span>THE WEDDING DAY</span><h3>Lịch trình ngày cưới</h3><ol>{values.timeline.split(/\r?\n/).filter(Boolean).map((line,index)=>{const parts=line.split("|");return <li key={index}><b>{parts[0]?.trim()}</b><span>{parts.slice(1).join("|").trim()}</span></li>;})}</ol></section>}
                      {(values.gallery||values.photo) && <section className="wedding-gallery"><span>OUR MOMENTS</span><h3>Album ảnh cưới</h3><div className="wedding-gallery-stage">{(values.gallery||values.photo||"").split(",").map(v=>v.trim()).filter(Boolean).map((url,index)=><img key={url+index} src={url} alt={"Ảnh cưới "+(index+1)} className={index===weddingGalleryIndex?"active":""}/>)}</div><div className="wedding-gallery-controls"><button type="button" onClick={()=>setWeddingGalleryIndex(v=>Math.max(0,v-1))} disabled={weddingGalleryIndex===0}>←</button><span>{weddingGalleryIndex+1} / {(values.gallery||values.photo||"").split(",").map(v=>v.trim()).filter(Boolean).length}</span><button type="button" onClick={()=>setWeddingGalleryIndex(v=>Math.min((values.gallery||values.photo||"").split(",").map(x=>x.trim()).filter(Boolean).length-1,v+1))} disabled={weddingGalleryIndex >= (values.gallery||values.photo||"").split(",").map(x=>x.trim()).filter(Boolean).length-1}>→</button></div></section>}
                      {values.weddingMessage && <section className="wedding-thankyou"><p>{values.weddingMessage}</p></section>}
                      <section className="wedding-wishes"><span>WISHES FOR THE COUPLE</span><h3>Gửi lời chúc đến cô dâu chú rể</h3><form onSubmit={e=>{e.preventDefault();if(!weddingWishName.trim()||!weddingWishText.trim())return;setWeddingWishes(old=>{const next=[{name:weddingWishName.trim(),text:weddingWishText.trim(),createdAt:new Date().toLocaleString("vi-VN")},...old].slice(0,30);try{window.localStorage.setItem("cart-wedding-wishes-"+selected.id,JSON.stringify(next));}catch{alert("Không thể lưu lời chúc trên trình duyệt này.");}return next;});setWeddingWishName("");setWeddingWishText("");}}><input required placeholder="Tên của bạn" value={weddingWishName} onChange={e=>setWeddingWishName(e.target.value)}/><textarea required placeholder="Lời chúc..." value={weddingWishText} onChange={e=>setWeddingWishText(e.target.value)}/><button type="submit">Gửi lời chúc ✨</button></form><div>{weddingWishes.map((wish,index)=><article key={index}><b>{wish.name}</b><small>{wish.createdAt}</small><p>{wish.text}</p></article>)}</div></section>
                      <section className="wedding-gift-teaser"><span>WEDDING GIFT</span><h3>Mừng cưới online</h3><p>Một lời chúc chân thành đã là món quà quý giá.</p><button type="button" onClick={()=>setShowWeddingGift(true)}>🎁 Mở hộp quà mừng</button></section>
                      {showWeddingGift && <div className="wedding-gift-overlay" role="dialog" aria-modal="true" aria-label="Hộp quà mừng" onClick={()=>setShowWeddingGift(false)}><div className="wedding-gift-modal" onClick={e=>e.stopPropagation()}><button type="button" className="wedding-gift-close" onClick={()=>setShowWeddingGift(false)}>×</button><span>WITH GRATITUDE</span><h3>Gửi quà mừng hạnh phúc</h3><div className="wedding-gift-accounts">{(["bride","groom"] as const).map(person=>{const isBride=person==="bride";const qr=isBride?values.brideQr:values.groomQr;const bank=isBride?values.brideBank:values.groomBank;const account=isBride?values.brideAccount:values.groomAccount;const owner=isBride?values.brideAccountName:values.groomAccountName;return <article key={person}><b>{isBride?"Cô dâu":"Chú rể"}</b><p>{bank||"Ngân hàng"}</p><strong>{account||"Số tài khoản"}</strong><small>{owner||"Chủ tài khoản"}</small>{qr&&<><img src={qr} alt={"Mã QR "+person}/><a href={qr} download>↓ Lưu ảnh QR</a></>}</article>;})}</div><p className="wedding-gift-thanks">Chân thành cảm ơn tình cảm và lời chúc phúc của bạn!</p></div></div>}{rsvpEnabled && <form id="wedding-rsvp" className="magazine-rsvp-form" onSubmit={(e)=>{e.preventDefault();const entry={name:rsvpGuestName,reply:rsvpReply,message:rsvpGuestMessage,createdAt:new Date().toISOString()};const key="cart-rsvp-"+selected.id;const old=JSON.parse(window.localStorage.getItem(key)||"[]");window.localStorage.setItem(key,JSON.stringify([...old,entry]));alert("Đã ghi nhận phản hồi trên trình duyệt này. Để chủ thiệp nhận phản hồi từ khách ở thiết bị khác cần backend.");setRsvpGuestName("");setRsvpGuestMessage("");}}><b>PLEASE RSVP</b><p>Vui lòng xác nhận tham dự</p><input required placeholder="Tên khách mời" value={rsvpGuestName} onChange={e=>setRsvpGuestName(e.target.value)}/><select required value={rsvpReply} onChange={e=>setRsvpReply(e.target.value)}><option value="">Bạn sẽ tham dự?</option><option value="yes">Có, tôi sẽ tham dự</option><option value="no">Rất tiếc, tôi không thể tham dự</option></select><textarea placeholder="Lời nhắn gửi đến cô dâu chú rể (không bắt buộc)" value={rsvpGuestMessage} onChange={e=>setRsvpGuestMessage(e.target.value)}/><button type="submit">Gửi xác nhận</button></form><div className="magazine-rsvp">WITH LOVE · WE CAN'T WAIT TO SEE YOU</div>
                    </> : <>
                      <div className="category-inside-heading"><span>YOU ARE INVITED</span><h2>{values.title || selected.name}</h2><p>{personalizedGreeting(previewGuestName)}</p></div>
                      <div className="category-detail-grid">
                        {selectedCategory.fields.filter((field) => values[field.key] && !["guest","message","agenda","story"].includes(field.key)).map((field) => <div className="category-detail" key={field.key}><small>{field.label.toUpperCase()}</small><b>{values[field.key]}</b></div>)}
                      </div>
                      {(values.agenda || values.story || values.message) && <div className="category-message"><small> A NOTE FOR YOU </small><p>{values.agenda || values.story || values.message}</p></div>}
                      {selected.category === "anniversary" && <>
                        {values.intro && <section className="anniversary-letter"><span> A LETTER FROM THE HOST </span><p>{values.intro}</p></section>}
                        {(values.guestRole || values.tableNumber || values.dressCode) && <section className="anniversary-guest-card"><span>YOUR PERSONAL INVITATION</span><b>{previewGuestName || "Quý khách"}</b><div>{values.guestRole}</div><div>{values.tableNumber && "Khu vực / bàn: " + values.tableNumber}</div><div>{values.dressCode && "Dress code: " + values.dressCode}</div></section>}
                        {values.timeline && <section className="anniversary-timeline"><span>THE CELEBRATION</span><h3>Chương trình buổi tiệc</h3><ol>{values.timeline.split(/\r?\n/).filter(Boolean).map((line,index)=>{const parts=line.split("|");return <li key={index}><b>{(parts[0]||"").trim()}</b><span>{(parts.slice(1).join("|")||parts[0]).trim()}</span></li>;})}</ol></section>}
                        {(values.photo || values.photo2 || values.photo3) && <section className="anniversary-gallery"><span>OUR MEMORIES</span><h3>Album kỷ niệm</h3><div className="anniversary-gallery-stack">{[values.photo,values.photo2,values.photo3].filter(Boolean).map((src,index)=><img key={index} src={src} alt={"Ảnh kỷ niệm "+(index+1)} />)}</div></section>}
                        {values.mapUrl && <a className="anniversary-map-button" href={values.mapUrl} target="_blank" rel="noreferrer">↗ Mở bản đồ & chỉ đường</a>}
                        <form className="anniversary-rsvp" onSubmit={(e)=>{e.preventDefault();const entry={name:rsvpGuestName,message:rsvpGuestMessage,reply:rsvpReply,createdAt:new Date().toISOString()};const key="cart-anniversary-rsvp-"+selected.id;const old=JSON.parse(window.localStorage.getItem(key)||"[]");window.localStorage.setItem(key,JSON.stringify([...old,entry]));alert("Đã lưu phản hồi trên trình duyệt này. Đồng bộ về chủ thiệp cần backend.");setRsvpGuestName("");setRsvpGuestMessage("");setRsvpReply("");}}>
                          <span>PLEASE REPLY</span><h3>Xác nhận tham dự & gửi lời chúc</h3>
                          <input required placeholder="Họ và tên khách mời" value={rsvpGuestName} onChange={e=>setRsvpGuestName(e.target.value)}/>
                          <select required value={rsvpReply} onChange={e=>setRsvpReply(e.target.value)}><option value="">Bạn sẽ tham dự?</option><option value="yes">Tôi sẽ tham dự</option><option value="no">Rất tiếc, tôi không thể tham dự</option></select>
                          <textarea placeholder="Lời chúc / lời nhắn gửi đến chủ tiệc (không bắt buộc)" value={rsvpGuestMessage} onChange={e=>setRsvpGuestMessage(e.target.value)}/>
                          <button type="submit">Gửi xác nhận & lời chúc</button>
                        </form>
                        {values.message && <section className="anniversary-thanks"><span>WITH GRATITUDE</span><p>{values.message}</p><b>{values.host || selectedCategory.defaultHost}</b></section>}
                      </>}
                      {values.photo && selected.category !== "anniversary" && <img className="category-inside-photo" src={values.photo} alt="Ảnh minh họa thiệp mời" />}
                      {selected.category !== "anniversary" && <div className="category-inside-footer"><span>WITH JOY & GRATITUDE</span><b>{values.host || selectedCategory.defaultHost}</b><small>MADE WITH CART ✦</small></div>}
                    </>}
                  </div>
                </div>
              </div>
              <div className="particle-settings" aria-label="Cài đặt hiệu ứng hạt">
                <span>✦ Hiệu ứng chuyển động</span>
                <div className="particle-level-controls">
                  {([{value:"off",label:"Tắt"},{value:"light",label:"Nhẹ"},{value:"medium",label:"Vừa"},{value:"high",label:"Nhiều"}] as const).map(option=><button key={option.value} type="button" className={particleLevel===option.value?"active":""} aria-pressed={particleLevel===option.value} onClick={()=>setParticleLevel(option.value)}>{option.label}</button>)}
                  <button type="button" className="particle-trigger-button" onClick={()=>setParticleTrigger(value=>value+1)} disabled={particleLevel==="off"}>✧ Thử hiệu ứng</button>
                </div>
                <small>{particleLevel==="off"?"Hiệu ứng đang tắt để tiết kiệm pin.":"Preset "+(particlePresets[selected.category]?.symbols.join(" ")||"✦")+" · Có thể đổi mức bất cứ lúc nào."}</small>
              </div>
              <div className="preview-actions">{(selected.category === "birthday" || selected.category === "greeting") && <><audio ref={birthdayAudioRef} src={values.audio || undefined} loop preload="none"/><button type="button" className={selected.category === "greeting" ? "greeting-music-toggle" : "birthday-music-toggle"} disabled={!values.audio} onClick={()=>setBirthdayMusicPlaying(v=>!v)}>{birthdayMusicPlaying ? "Ⅱ Tắt nhạc nền" : "♫ Bật nhạc nền"}</button><small>{values.audio ? "Nhạc nền thiệp chúc mừng" : "Thêm URL nhạc nền trong phần thông tin bổ sung để bật nhạc."}</small></>}{selected.category === "wedding" && <p className="wedding-mode-caption">{weddingMode === "vertical" ? "VERTICAL WEDDING · CUỘN DỌC" : "FLIP WEDDING · LẬT TRANG 3D"}</p>}{values.audio && <div className="anniversary-audio-control"><span>♫ Nhạc nền</span><audio controls loop preload="none" src={values.audio} className="preview-audio"/></div>}<button className="secondary-action" onClick={() => { setPreviewOpened((old) => !old); setParticleTrigger(value => value + 1); }}>{previewOpened ? "↶ Đóng thiệp" : "✧ Xem hiệu ứng mở thiệp"}</button><p className="preview-label">XEM TRƯỚC · {selectedCategory.name.toUpperCase()}</p></div>
            </div>
          </div>
        </section>
      </div>}
    </main>
  );
}
