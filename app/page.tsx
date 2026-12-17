"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import WeddingEnhancements from "./wedding-enhancements";

type CategoryId =
  | "wedding" | "birthday" | "grand-opening" | "first-birthday"
  | "graduation" | "anniversary" | "engagement" | "event"
  | "longevity" | "housewarming" | "congratulations";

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
  { id: "wedding", name: "Wedding", subtitle: "Thiệp cưới", count: 109, defaultTitle: "Together Forever", defaultHost: "Minh & Anh",
    fields: [
      { key: "bride", label: "Tên cô dâu", placeholder: "Nguyễn ..." },
      { key: "groom", label: "Tên chú rể", placeholder: "Trần ..." },
      { key: "brideParents", label: "Đại diện / bố mẹ nhà gái", placeholder: "Ông bà ..." },
      { key: "groomParents", label: "Đại diện / bố mẹ nhà trai", placeholder: "Ông bà ..." },
      { key: "brideAddress", label: "Địa chỉ gia đình nhà gái", placeholder: "Địa chỉ nhà gái..." },
      { key: "groomAddress", label: "Địa chỉ gia đình nhà trai", placeholder: "Địa chỉ nhà trai..." },
      { key: "family", label: "Đại diện gia đình", placeholder: "Gia đình hai bên" },
      { key: "ceremony", label: "Lễ cưới / Tiệc cưới", placeholder: "Lễ thành hôn" },
      { key: "date", label: "Ngày tổ chức (dương lịch)", placeholder: "", type: "date" },
      { key: "lunarDate", label: "Ngày âm lịch", placeholder: "Ví dụ: 15 tháng 8 năm Bính Ngọ" },
      { key: "time", label: "Giờ tổ chức / khai tiệc", placeholder: "11:00", type: "time" },
      { key: "anniversaryDate", label: "Ngày kỷ niệm / ngày bắt đầu yêu", placeholder: "", type: "date" },
      { key: "story", label: "Câu chuyện tình yêu", placeholder: "Chia sẻ hành trình của hai bạn..." },
      { key: "photo", label: "Ảnh bìa / ảnh cưới chính (URL)", placeholder: "https://..." },
      { key: "gallery", label: "Album ảnh cưới (URL, phân cách bằng dấu phẩy)", placeholder: "https://anh-1.jpg, https://anh-2.jpg" },
      { key: "venueName", label: "Tên địa điểm / nhà hàng", placeholder: "Tên nhà hàng, sảnh tiệc..." },
      { key: "venue", label: "Địa chỉ đầy đủ", placeholder: "Số nhà, đường, phường, thành phố..." },
      { key: "mapUrl", label: "Liên kết Google Maps", placeholder: "https://maps.google.com/..." },
      { key: "dressCode", label: "Dress code / màu trang phục", placeholder: "Xanh navy, trắng kem..." },
      { key: "timeline", label: "Lịch trình (mỗi dòng: giờ | hoạt động)", placeholder: "09:00 | Đón khách\\n10:00 | Làm lễ\\n11:00 | Khai tiệc" },
      { key: "guest", label: "Lời ngỏ / Lời mời", placeholder: "Trân trọng kính mời..." },
      { key: "brideBank", label: "Ngân hàng cô dâu", placeholder: "Tên ngân hàng" },
      { key: "brideAccount", label: "Số tài khoản cô dâu", placeholder: "Số tài khoản" },
      { key: "brideAccountName", label: "Chủ tài khoản cô dâu", placeholder: "NGUYEN VAN A" },
      { key: "brideQr", label: "Ảnh QR cô dâu (URL)", placeholder: "https://..." },
      { key: "groomBank", label: "Ngân hàng chú rể", placeholder: "Tên ngân hàng" },
      { key: "groomAccount", label: "Số tài khoản chú rể", placeholder: "Số tài khoản" },
      { key: "groomAccountName", label: "Chủ tài khoản chú rể", placeholder: "TRAN VAN B" },
      { key: "groomQr", label: "Ảnh QR chú rể (URL)", placeholder: "https://..." },
    ] },
  { id: "birthday", name: "Birthday", subtitle: "Sinh nhật", count: 107, defaultTitle: "A Birthday Celebration", defaultHost: "Linh",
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
  { id: "graduation", name: "Graduation", subtitle: "Tốt nghiệp", count: 48, defaultTitle: "The Next Chapter", defaultHost: "Tên tân cử nhân",
    fields: [
      { key: "graduate", label: "Tên người tốt nghiệp", placeholder: "Họ và tên" },
      { key: "school", label: "Trường / Chuyên ngành", placeholder: "Tên trường, ngành học" },
      { key: "degree", label: "Bậc học / Khóa", placeholder: "Class of 2027" },
      { key: "slogan", label: "Slogan / câu truyền cảm hứng", placeholder: "The best is yet to come..." },
      { key: "date", label: "Ngày buổi lễ / tiệc", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "17:00" },
      { key: "venue", label: "Địa điểm", placeholder: "Địa chỉ" },
      { key: "mapUrl", label: "Liên kết bản đồ", placeholder: "https://maps.google.com/..." },
      { key: "intro", label: "Thư mời / lời dẫn", placeholder: "Trân trọng kính mời bạn đến chung vui..." },
      { key: "timeline", label: "Lịch trình (mỗi dòng: giờ | hoạt động)", placeholder: "08:00 | Check-in\\n08:30 | Khai mạc\\n09:00 | Trao bằng\\n10:00 | Chụp ảnh lưu niệm" },
      { key: "photo", label: "Ảnh chân dung / ảnh bìa (URL)", placeholder: "https://..." },
      { key: "photo2", label: "Ảnh kỷ niệm 2 (URL)", placeholder: "https://..." },
      { key: "photo3", label: "Ảnh kỷ niệm 3 (URL)", placeholder: "https://..." },
      { key: "gratitude", label: "Lời tri ân", placeholder: "Cảm ơn gia đình, thầy cô và bạn bè..." },
      { key: "futureMessage", label: "Lời nhắn cho tương lai", placeholder: "A new chapter begins..." },
      { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
    ] },
  { id: "anniversary", name: "Anniversary", subtitle: "Kỷ niệm", count: 12, defaultTitle: "Celebrating Us", defaultHost: "Tên người kỷ niệm",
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
  { id: "event", name: "Special Events", subtitle: "Sự kiện / Hội nghị / Gala", count: 102, defaultTitle: "An Event to Remember", defaultHost: "Ban tổ chức",
    fields: [
      { key: "eventName", label: "Tên sự kiện / chương trình", placeholder: "Tên chương trình" },
      { key: "organizer", label: "Đơn vị / ban tổ chức", placeholder: "Tên công ty, câu lạc bộ..." },
      { key: "eventType", label: "Loại sự kiện", placeholder: "Hội nghị, workshop, gala, festival..." },
      { key: "date", label: "Ngày diễn ra", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian bắt đầu", placeholder: "08:30", type: "time" },
      { key: "endTime", label: "Thời gian kết thúc", placeholder: "17:00", type: "time" },
      { key: "venueName", label: "Tên địa điểm / hội trường", placeholder: "Trung tâm hội nghị..." },
      { key: "venue", label: "Địa chỉ chi tiết", placeholder: "Địa chỉ tổ chức" },
      { key: "mapUrl", label: "Liên kết bản đồ", placeholder: "https://maps.google.com/..." },
      { key: "speaker", label: "Diễn giả / khách mời đặc biệt", placeholder: "Tên và chức danh" },
      { key: "dressCode", label: "Dress code / chủ đề", placeholder: "Business casual, black tie..." },
      { key: "agenda", label: "Chương trình / agenda", placeholder: "08:30 | Check-in\\n09:00 | Khai mạc\\n10:00 | Nội dung chính" },
      { key: "registrationUrl", label: "Liên kết đăng ký", placeholder: "https://..." },
      { key: "contact", label: "Thông tin liên hệ", placeholder: "Email / số điện thoại" },
      { key: "guest", label: "Lời mời / thông điệp", placeholder: "Trân trọng kính mời quý khách..." },
      { key: "photo", label: "Ảnh bìa / poster (URL)", placeholder: "https://..." },
      { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
      { key: "ticketType", label: "Loại vé / quyền tham dự", placeholder: "Free, Standard, VIP, VVIP..." },
      { key: "capacity", label: "Số lượng khách / giới hạn chỗ", placeholder: "200 khách" },
      { key: "rsvpDeadline", label: "Hạn xác nhận tham dự", placeholder: "", type: "date" },
      { key: "socialLink", label: "Trang sự kiện / mạng xã hội", placeholder: "https://..." },
    ] },
  { id: "congratulations", name: "Congratulations", subtitle: "Thiệp chúc mừng", count: 84, defaultTitle: "Congratulations!", defaultHost: "Thân gửi",
    fields: [
      { key: "recipient", label: "Tên người được chúc mừng", placeholder: "Họ và tên / tên tập thể" },
      { key: "achievement", label: "Thành tựu / dịp chúc mừng", placeholder: "Thăng chức, thành lập, đạt giải..." },
      { key: "recipientRole", label: "Danh xưng / chức danh", placeholder: "Tân giám đốc, quán quân, người đạt giải..." },
      { key: "headline", label: "Tiêu đề lời chúc", placeholder: "Bạn đã làm được rồi!" },
      { key: "milestone", label: "Cột mốc / danh hiệu", placeholder: "Top 1, 10 năm, xuất sắc..." },
      { key: "sender", label: "Người gửi lời chúc", placeholder: "Tên cá nhân / tập thể" },
      { key: "date", label: "Ngày diễn ra", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "18:00", type: "time" },
      { key: "venue", label: "Địa điểm / thông tin buổi lễ", placeholder: "Địa chỉ hoặc nền tảng trực tuyến" },
      { key: "photo", label: "Ảnh bìa / ảnh người được chúc mừng (URL)", placeholder: "https://..." },
      { key: "gallery", label: "Album ảnh kỷ niệm (URL, phân cách bằng dấu phẩy)", placeholder: "https://anh-1.jpg, https://anh-2.jpg" },
      { key: "message", label: "Lời chúc / thông điệp", placeholder: "Viết lời chúc chân thành...", type: "textarea" },
      { key: "achievementStory", label: "Câu chuyện / hành trình", placeholder: "Chia sẻ nỗ lực và khoảnh khắc đáng nhớ...", type: "textarea" },
      { key: "quote", label: "Trích dẫn truyền cảm hứng", placeholder: "The best is yet to come..." },
      { key: "hashtag", label: "Hashtag sự kiện", placeholder: "#ProudOfYou" },
      { key: "contact", label: "Thông tin liên hệ / RSVP", placeholder: "Email hoặc số điện thoại..." },
      { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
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
];

const palettes = [
  ["#f3e9dc", "#a17b55"], ["#f5e5e8", "#a45d70"], ["#e6edf0", "#5e7887"],
  ["#f3edcf", "#9b8745"], ["#e6eee3", "#63816a"], ["#eee6f4", "#80628e"],
  ["#f4e3d1", "#ad7046"], ["#e2e8f6", "#6277a7"], ["#f1e4e0", "#986d62"],
  ["#e7e2d7", "#77715f"], ["#e8edf0", "#647d88"], ["#f7e9d8", "#b1844d"],
  ["#e8e3dc", "#92785d"], ["#f1e7ed", "#9c7186"], ["#e3eee9", "#5f8978"],
  ["#eee9d9", "#a18a55"], ["#e7e3f0", "#7b719d"],
  ["#e9e1d5", "#74634f"], ["#f4e8dc", "#a36f52"], ["#e5e9ef", "#52657d"],
  ["#e9eee6", "#617a64"], ["#f2e4e7", "#a05f70"],
];

const names: Record<CategoryId, string[]> = {
  wedding: ["Romantic Beige · W01", "Floral Wedding · W02", "Luxury Gold · W03", "Classic Wedding Book · W04", "Modern Wedding Album · W05", "Elegant Rose · W06", "Royal Burgundy", "Coastal Blue", "Vintage Letter", "Luxe Black Tie", "Sage Green", "Blush Petals", "The Royal Seal", "Ethereal Sky", "Terracotta Love", "Pearl White", "Midnight Romance", "Moonlit Vows", "Olive Garden", "Sculpted Ivory", "Sakura Promise", "Cinematic Love", "Amalfi Vows", "French Château", "Pearl Garden", "Velvet Burgundy", "Cloud Nine Wedding", "Botanical Heirloom", "Modern Monogram", "Champagne Atelier", "Japanese Sakura", "Ocean Serenade", "Art Deco Promise", "Golden Hour Vows", "Rosewater Vows", "Tuscan Olive", "Celestial Ballroom", "Midnight Pearl", "Sakura Moon", "The Heirloom", "Gardenia White", "Emerald Palace", "Royal Thai Silk", "Korean Hanbok", "Vietnamese Đông Dương", "Blue Hydrangea", "Lavender Provence", "Cottagecore Romance", "Crystal Ballroom", "Minimal Line Art", "Vintage Postcard", "Red Velvet Mandarin", "White Orchid", "Desert Sunset", "Winter Wonderland", "Forest Wedding", "Pearl Champagne", "Watercolor Peony", "Modern Glasshouse", "The Grand Opera", "Monaco Riviera", "English Garden", "Silk & Calligraphy", "Contemporary Glasshouse", "Royal Porcelain", "Wildflower Romance", "Noir Champagne", "The Wedding Gazette", "Rose Quartz Editorial", "Imperial Red Silk", "Pearl Lace Atelier", "Moon Garden", "Sapphire Palace", "Peach Blossom", "Eucalyptus Vows", "Golden Pavilion", "Ivory Cathedral", "Cherry Blossom Night", "Mediterranean Blue", "Vintage Film Romance", "Emerald Velvet", "White Magnolia", "Sunset Terracotta", "Crystal Swan", "Modern Minimalist Luxe", "Imperial Jade Pavilion", "Swan Lake Elegance", "Renaissance Fresco", "Gilded Garden", "White Peony Atelier", "Ruby Silk Dynasty", "Seaside Whisper", "Parisian Love Letter", "Monsoon Magnolia", "Cobalt Porcelain", "Lunar New Year Vows", "Cherry Blossom Garden", "Modern Archway", "Velvet Rose Theatre", "Eternal Marble", "Citrus Grove Wedding", "Wild Rose Meadow", "Starlit Observatory", "Nordic Snowfall", "Moroccan Mosaic", "Art Nouveau Bloom", "Heavenly Cloudscape", "Golden Crane Ceremony", "The Signature Suite"],
  birthday: ["Pastel Party", "Confetti Pop", "Little Star", "Neon Night", "Garden Picnic", "Candy Dream", "Golden Hour", "Blue Celebration", "Retro Disco", "Floral Birthday", "Minimal Chic", "Rainbow Joy", "Luxury Dinner", "Poolside Party", "Cute Doodles", "Midnight Sparkle", "Sweet Memories", "Chrome Birthday", "Buttercream Bloom", "Y2K Birthday", "Citrus Celebration", "Velvet Birthday", "Rose Gold Soirée", "Parisian Patisserie", "Moonlight Masquerade", "Disco Fever", "Cherry Blossom Party", "Ocean Breeze", "Midnight Garden", "Champagne Toast", "Polaroid Memories", "Sweet Peony", "Tropical Paradise", "Starlight Wishes", "Lavender Dream", "Black Tie Birthday", "Retro Arcade", "Sunset Rooftop", "Pearl Celebration", "Citrus Garden", "Kawaii Cloud Party", "Coquette Bow", "Pixel Arcade", "Cherry Soda Pop", "Watercolor Peonies", "Garden Brunch", "Aurora Balloons", "Sapphire Night", "Butterfly Wishes", "Rainbow Confetti", "Hollywood Red Carpet", "Yacht Club Soirée", "Enchanted Forest", "Vintage Cake Atelier", "Celestial Zodiac", "Art Deco Gatsby", "Mediterranean Lemon", "Sakura Moonlight", "Royal Blue Velvet", "Modern Monochrome", "Botanical Brunch", "Pastel Dreamscape", "Disco Ball Deluxe", "Pink Champagne", "Coastal Cake Party", "Retro Postcard", "Midnight Constellation", "Garden Tea Soirée", "Modern Art Birthday", "Pearl & Petals", "Tropical Sunset", "The Birthday Chronicle", "Rose Gold Birthday", "Velvet Cake Soirée", "Celestial Disco", "Botanical Brunch", "Yacht Club Birthday", "Neon Tokyo Night", "Pearl Bow Celebration", "Strawberry Milk Party", "Golden Hour Picnic", "Midnight Sapphire", "Art Deco Birthday", "Pastel Carousel", "Tropical Sunset", "Silver Stardust", "French Macaron Party", "Black & Gold Gala", "Dreamy Butterfly Garden", "Rosewater Macaron", "Cosmic Carnival", "Garden Tea Party", "Emerald Birthday Gala", "Peach Fizz", "Winter Wonderland", "Music Festival", "Swan Lake Elegance", "Manga Pop Party", "Golden Butterfly", "Vintage Vinyl Night", "Blueberry Cheesecake", "Coral Reef Celebration", "Fairy Tale Castle", "Modern Editorial", "Firework Spectacular", "Misty Provence", "Ruby Star Soirée"],
  "grand-opening": ["Luxury Gold", "Modern Business", "Red Celebration", "Minimal Black", "Botanical Store", "Elegant Marble", "Bright Launch", "Architectural Grid", "Emerald Signature", "Cobalt Launch", "Champagne Opening", "Studio Monogram"],
  "first-birthday": ["Little Bear", "Cloud Nine", "Tiny Prince", "Tiny Princess", "Safari Baby", "Pastel Rainbow", "Woodland Friends", "Bunny Meadow", "Little Astronaut", "Storybook Garden", "Peachy Clouds", "Mini Safari Club"],
  graduation: ["New Chapter", "Classic Diploma", "Golden Future", "Modern Graduate", "Navy Honor", "Floral Congrats", "The Big Moment", "Editorial Class", "Ivy League", "Modern Blueprint", "Champagne Graduate", "Future in Motion", "Midnight Scholar", "Ivory Laureate", "Campus Memories", "Minimal Degree", "Royal Academia", "Sunrise Horizon", "Botanical Graduate", "The Last Bell", "Black Tie Graduate", "Crimson Legacy", "Blue Hour", "Lavender Dreams", "Architecture of Success", "Polaroid Memories", "The Honors Edition", "Emerald Scholar", "Sunset Journey", "Minimal Monogram", "Starlight Future", "Vintage Yearbook", "Pearl & Laurel", "Digital Future", "Garden of Dreams", "The Final Chapter", "Celestial Graduate", "Modernist Portfolio", "Sage Ceremony", "Rosewood Diploma", "Arctic Silver", "Sunset Commencement", "Museum Edition", "Terracotta Scholar", "Digital Nomad", "Laurel Society", "Coastal Graduate", "Aurora Class"],
  anniversary: ["Golden Years", "Our Story", "Timeless Love", "Silver Memories", "Modern Milestone", "Rose Romance", "Forever Us", "Champagne Notes", "Modern Heirloom", "Olive & Ivory", "The Memory Edit", "Candlelight Years"],
  engagement: ["Promise Ring", "Ivory Vows", "Floral Promise", "Classic Red", "Modern Pair", "Golden Knot", "Garden Pledge", "Champagne Promise", "Modern Heirloom Ring", "Olive Vows", "Satin Ceremony", "The Engagement Edit"],
  event: ["Conference","Gala Night","Creative Meetup","Tech Summit","Workshop","Festival","Formal Reception","Monochrome Forum","Electric Culture","Editorial Summit","Soft Geometry","After Hours","Product Launch","Networking Night","Award Ceremony","Business Forum","Startup Demo Day","Music Showcase","Art Exhibition","Charity Fundraiser","Food & Wine Festival","Corporate Anniversary","Leadership Summit","University Open Day","Hackathon Arena","Panel Discussion","Fashion Runway","Movie Premiere","Sports Banquet","Cultural Night","Community Meetup","Science Symposium","Press Conference","VIP Reception","Outdoor Cinema","Annual Town Hall","Black Tie Summit","Aurora Awards","Neon Networking","The Grand Ballroom","Minimalist Expo","Garden Reception","Future Forward","Midnight Masquerade","Coastal Conference","Artisan Market","Golden Invitation","The Innovation Forum","Jazz & Champagne","Summer Soirée","Celestial Gathering","Urban Culture Night","Botanical Symposium","Pearl Prestige","Retro Rendezvous","Crimson Celebration","Modern Architecture","The Founder’s Table","Starlight Festival","Ivory & Gold Reception","Crystal Ballroom","Rooftop Sunset Gala","Sakura Spring Festival","Nordic Design Forum","Golden Phoenix Awards","Desert Rose Reception","Oceanfront Conference","The Velvet Lounge","Cobalt Innovation Night","White Canvas Exhibition","Lantern Light Festival","The Executive Circle","Moonlight Charity Ball","Wildflower Garden Party","Digital Future Expo","Heritage Hall Ceremony","Copper & Sage Summit","The Grand Opening Night","Starlit Awards","Modernist Assembly","The Winter Gala","Sunrise Leadership Forum","Mosaic Culture Festival","The Signature Reception","Aurora Lights Gala","Executive Roundtable","Creative Industry Mixer","Open-Air Cinema Night","Innovation Showcase","Luxury Garden Dinner","Global Culture Festival","Theatre Opening Night","Digital Creators Meetup","Sustainable Future Forum","Champagne Reception","Summer Rooftop Party","Founders & Investors Night","Museum After Dark","International Student Festival","Ocean Blue Conference","Golden Hour Celebration","The Grand Finale"],
  longevity: ["Crane & Pine", "Longevity Peach", "Golden Blessing", "Elegant Red", "Jade Harmony", "Classic Calligraphy", "Family Celebration", "Jade Pavilion", "Pine & Cloud", "Golden Peony", "Red Seal Blessing", "Evergreen Blessing"],
  housewarming: ["New Beginnings", "Warm Home", "Modern Keys", "Olive Branch", "Sunday Brunch", "Minimal Nest", "Golden Door", "Sunday Atelier", "Terracotta Home", "Japandi Welcome", "The New Address", "Olive Housewarming"],
  congratulations: ["Golden Achievement", "You Did It!", "Proud of You", "Champagne Success", "Bright Future", "A Star Is Born", "Royal Laurel", "Confetti Celebration", "Emerald Milestone", "Blue Horizon", "Elegant Congratulations", "Modern Success", "New Heights", "Bloom & Shine", "The Big Win", "Silver Prestige", "Sunrise of Success", "Bold & Brilliant", "Pearl Excellence", "Trophy Moment", "Career Milestone", "Grand Applause", "Forever Inspiring", "The Celebration Edit", "Botanical Congratulations", "Champagne Cheers", "Modern Confetti", "Proud Moment", "Blue Horizon", "Floral Applause", "Golden Script", "Minimal Joy", "Retro Celebration", "Starlight Congrats", "Pearl Achievement", "The Good News Gazette", "Sunflower Wishes", "Royal Blue Toast", "Coral Confetti", "Ivory Elegance", "The Congrats Postcard", "Lavender Laurel", "Golden Hour Cheers", "Modern Ribbon", "Sapphire Celebration", "Blush & Bloom", "Midnight Toast", "A New Chapter", "Crystal Achievement", "Royal Blue Honors", "Blush & Gold Wishes", "Laurel Garden", "Modern Champagne", "Midnight Victory", "Sunrise Milestone", "Pearl Congratulations", "Confetti Atelier Luxe", "Emerald Laurel", "Sakura Success", "Silver Star Award", "Terracotta Cheers", "Celestial Celebration", "Classic Ivory Toast", "Violet Applause", "Golden Hour Congrats", "Marble Prestige", "Rose Gold Triumph", "Midnight Achievement", "Iris Celebration", "Modern Trophy", "Sunlit Success", "Opal Congratulations", "The Victory Issue", "Garden of Glory", "Electric Applause", "Royal Blue Honors", "Soft Pink Wishes", "Golden Confetti Luxe", "Satin Success", "Crown & Glory", "The Big Cheers", "Peach Champagne", "Violet Victory", "Diamond Milestone"],
};

const templates: Template[] = categories.flatMap((category) =>
  names[category.id].map((name, index) => ({
    id: category.id === "wedding" && index < 6 ? "W0" + (index + 1) : category.id + "-" + (index + 1),
    category: category.id,
    name,
    description: category.subtitle + " · " + name,
    style: index,
    palette: palettes[index % palettes.length][0],
    featured: index === 0 || index === 3 || index === 6 || (category.id === "birthday" && [9, 12, 15, 18, 22, 24, 26, 28, 30, 32, 35, 38, 40, 42, 44, 46, 48].includes(index)) || (category.id === "congratulations" && [1, 5, 8, 10, 13, 16, 18, 20, 24, 27, 29, 33, 36, 39, 42, 45, 48].includes(index)),
    weddingMode: category.id === "wedding" ? (index < 3 ? "vertical" : "flip") : undefined,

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
  const [packageFilter, setPackageFilter] = useState<"all" | "basic" | "premium">("all");
  const [serviceBannerVisible, setServiceBannerVisible] = useState(true);
  const [ledLayout, setLedLayout] = useState<"triple" | "wide" | "single">("triple");
  const [previewOpened, setPreviewOpened] = useState(false);
  const [textAlign, setTextAlign] = useState<"center" | "left" | "right">("center");
  const [layoutMode, setLayoutMode] = useState<"classic" | "editorial" | "compact" | "save-date">("save-date");
  const [weddingMode, setWeddingMode] = useState<WeddingMode>("vertical");
  const [graduationLayout, setGraduationLayout] = useState<"classic" | "yearbook" | "ticket" | "cinematic" | "editorial">("classic");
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
  const [congratulationsLikes, setCongratulationsLikes] = useState(0);
  const [congratulationsWish, setCongratulationsWish] = useState("");
  const [congratulationsWishes, setCongratulationsWishes] = useState<string[]>([]);
  const [congratulationsEffect, setCongratulationsEffect] = useState<"confetti" | "sparkles" | "petals" | "none">("confetti");
  const [birthdayLikes, setBirthdayLikes] = useState(0);
  const [birthdayWish, setBirthdayWish] = useState("");
  const [birthdayWishes, setBirthdayWishes] = useState<string[]>([]);
  const [countdownNow, setCountdownNow] = useState(Date.now());
  const birthdayAudioRef = useRef<HTMLAudioElement>(null);
  const [guestRows, setGuestRows] = useState<GuestRecord[]>([]);
  const [greetingTemplate, setGreetingTemplate] = useState("Trân trọng kính mời {guestName} đến chung vui cùng chúng tôi.");
  const [previewGuestId, setPreviewGuestId] = useState("");
  const [guestImportSource, setGuestImportSource] = useState("");
  const [guestImportError, setGuestImportError] = useState("");
  const [guestImporting, setGuestImporting] = useState(false);

  useEffect(() => {
    setCongratulationsLikes(0);
    setCongratulationsWish("");
    setCongratulationsWishes([]);
    setCongratulationsEffect("confetti");
  }, [selected?.id]);

  const visibleTemplates = useMemo(() => {
    const filtered = templates.filter((template) => {
      const categoryMatch = activeCategory === "all" || template.category === activeCategory;
      const textMatch = (template.name + " " + template.description + " " + template.id).toLowerCase().includes(search.trim().toLowerCase());
      const featuredMatch = !featuredOnly || template.featured;
      const packageMatch = packageFilter === "all" || (packageFilter === "premium" ? template.style % 5 === 0 : template.style % 5 !== 0);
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
          <div className="hero-stats"><span><b>{templates.length}</b> mẫu thiệp chọn lọc</span><span><b>{categories.length}</b> dịp đặc biệt</span><span><b>3</b> bước để hoàn thành</span></div>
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
        <div className="section-heading"><div><span className="eyebrow">THE INVITATION COLLECTION</span><h2>Tìm thiết kế dành riêng cho dịp của bạn</h2><p className="section-subtitle">Từ những buổi tiệc thân mật đến ngày trọng đại — bắt đầu với một mẫu bạn yêu thích.</p></div><div className="catalog-total"><b>{visibleTemplates.length.toString().padStart(2,"0")}</b><span> / {templates.length}<br/>MẪU HIỂN THỊ</span></div></div>
        <div className="category-pills catalog-tabs">
          <button className={activeCategory === "all" ? "active" : ""} onClick={() => setActiveCategory("all")}>Tất cả <small>{templates.length}</small></button>
          {categories.map((category) => <button key={category.id} className={activeCategory === category.id ? "active" : ""} onClick={() => setActiveCategory(category.id)}>{category.name}<small>{category.count}</small></button>)}
        </div>
        <div className="template-tools">
          <div className="search-wrap"><span aria-hidden="true">⌕</span><input aria-label="Tìm mẫu thiệp" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo tên, dịp hoặc mã mẫu..." />{search && <button type="button" onClick={() => setSearch("")} aria-label="Xóa tìm kiếm">×</button>}</div>
          <div className="catalog-result-note">{search || featuredOnly || activeCategory !== "all" ? `Đang hiển thị ${visibleTemplates.length} mẫu phù hợp` : "Khám phá thiết kế theo từng dịp đặc biệt"}</div><div className="template-filter-controls">
            <label className="featured-filter"><input type="checkbox" checked={featuredOnly} onChange={(event) => setFeaturedOnly(event.target.checked)} /> Đề xuất</label>
            <label className="sort-filter">Gói
              <select value={packageFilter} onChange={(event) => setPackageFilter(event.target.value as typeof packageFilter)}><option value="all">Tất cả gói</option><option value="basic">Basic</option><option value="premium">Premium</option></select>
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
              <span className={"template-tier " + (item.style % 5 === 0 ? "premium" : "basic")}>{item.style % 5 === 0 ? "♛ PREMIUM" : "BASIC"}</span>
              <button className={"template-art design design-" + (item.category === "event" ? item.style % 60 : item.style % 36) + " category-" + item.category + (item.category === "graduation" ? " graduation-style-" + (item.style % 48) : "") + (item.category === "wedding" ? " wedding-skin-w" + String(item.style + 1).padStart(2,"0") : "") + (item.category === "birthday" ? " birthday-skin-b" + String(item.style + 1).padStart(2,"0") : "") + (item.category === "congratulations" ? " congratulations-skin-c" + String(item.style + (item.style >= 24 ? 13 : 1)).padStart(2,"0") : "") + " variant-" + (item.style % 4)} style={{ "--paper": item.palette, "--ink": palettes[item.style % palettes.length][1] } as CSSVars} onClick={() => openEditor(item)} aria-label={"Chọn mẫu " + item.name}>
                {cat.id === "graduation" ? <div className={"graduation-mini graduation-mini-" + (item.style % 8)}><span className="graduation-mini-kicker">CLASS OF 2027 · COMMENCEMENT</span><span className="graduation-mini-symbol">{["✦","❧","✧","▦","✺","❋","◈","✳"][item.style%8]}</span><b>{item.name}</b><i>THE NEXT CHAPTER BEGINS</i><span className="graduation-mini-rule"></span><small>YOU ARE INVITED</small></div> : <><span className="design-top">{cat.name.toUpperCase()}</span><span className="design-ornament">{["✿", "❀", "✧", "❋", "❦", "✺", "❈", "◇", "✴"][item.style % 9]}</span><span className="design-title">{item.name}</span><span className="design-script">{cat.id === "wedding" || cat.id === "engagement" ? "Together with love" : cat.id === "birthday" || cat.id === "first-birthday" ? "A day to remember" : cat.id === "congratulations" ? "Wishing you every success" : "You are invited"}</span><span className="design-line"></span><span className="design-bottom">SAVE THE DATE · 2027</span></>}<span className="template-number">{String(item.style + 1).padStart(2, "0")}</span>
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
              {selectedCategory.fields.map((field) => <div className="field" key={field.key}><label htmlFor={"field-" + field.key}>{field.label}</label>{field.type === "textarea" ? <textarea id={"field-" + field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)} /> : <input id={"field-" + field.key} type={field.type ?? "text"} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={(e) => setField(field.key, e.target.value)} />}</div>)}
              {selected.category === "congratulations" && <div className="field congratulations-effect-setting"><label htmlFor="congratulations-effect">Hiệu ứng khi mở thiệp</label><select id="congratulations-effect" value={congratulationsEffect} onChange={e=>setCongratulationsEffect(e.target.value as typeof congratulationsEffect)}><option value="confetti">Pháo giấy</option><option value="sparkles">Ánh sáng lấp lánh</option><option value="petals">Cánh hoa bay</option><option value="none">Không hiệu ứng</option></select><small>Chọn phong cách chuyển động cho lời chúc.</small></div>}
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
                {selected.category === "graduation" && <div className="layout-control graduation-layout-picker"><label htmlFor="graduation-layout">Kiểu trình bày tốt nghiệp</label><select id="graduation-layout" value={graduationLayout} onChange={e=>setGraduationLayout(e.target.value as typeof graduationLayout)}><option value="classic">Thiệp trang trọng</option><option value="yearbook">Kỷ yếu ảnh</option><option value="ticket">Vé tham dự lễ</option><option value="cinematic">Điện ảnh</option><option value="editorial">Tạp chí tốt nghiệp</option></select></div>}
                <div className="layout-control"><label htmlFor="text-align">Căn chữ</label><select id="text-align" value={textAlign} onChange={(e) => setTextAlign(e.target.value as typeof textAlign)}><option value="center">Ở giữa</option><option value="left">Bên trái</option><option value="right">Bên phải</option></select></div>
                <div className="layout-control scale-control"><label htmlFor="font-scale">Cỡ chữ <b>{Math.round(fontScale * 100)}%</b></label><input id="font-scale" type="range" min="0.8" max="1.3" step="0.05" value={fontScale} onChange={(e) => setFontScale(Number(e.target.value))} /></div>
              </div>
              <div ref={previewScrollRef} className={"preview-stage " + (weddingMode === "vertical" && selected.category === "wedding" ? "wedding-scroll-stage" : "") + (previewOpened ? " is-opened" : "")} style={{transform:"scale("+zoom/100+")",transformOrigin:"top center"}}>
                <div className={"preview-card design design-" + (selected.category === "event" ? selected.style % 60 : selected.style % 36) + " layout-" + layoutMode + " category-preview-" + selected.category + (selected.category === "graduation" ? " graduation-style-" + (selected.style % 48) + " graduation-layout-" + graduationLayout : "") + (selected.category === "wedding" ? " wedding-" + weddingMode + " wedding-skin-w" + String(selected.style + 1).padStart(2,"0") : "") + (selected.category === "birthday" ? " birthday-skin-b" + String(selected.style + 1).padStart(2,"0") : "") + (selected.category === "event" ? " event-skin-e" + String(selected.style + 1).padStart(2,"0") : "") + (selected.category === "congratulations" ? " congratulations-skin-c" + String(selected.style + (selected.style >= 24 ? 13 : 1)).padStart(2,"0") + " congratulations-effect-" + congratulationsEffect : "") + (selected.category === "graduation" ? " graduation-skin-" + (selected.style % 8) : "") + (previewOpened ? " is-opened" : "")} style={{ "--paper": selected.palette, "--ink": palettes[selected.style % palettes.length][1], "--category-accent": palettes[selected.style % palettes.length][1], "--font-scale": fontScale, textAlign } as CSSVars}>
                  <div className={"cover-face " + (selected.category === "wedding" ? "wedding-cover" : "")}>
                    {selected.category === "congratulations" ? <>
                      <div className="congrats-cover-overline">A MOMENT WORTH CELEBRATING</div>
                      <div className="congrats-cover-symbol">{["✦","✺","❋","★","✧","❀"][selected.style % 6]}</div>
                      {values.photo ? <img className="congrats-cover-photo" src={values.photo} alt="Ảnh người được chúc mừng"/> : <div className="congrats-cover-photo congrats-photo-placeholder"><span>🏆</span><small>YOUR MOMENT · YOUR STORY</small></div>}
                      <span className="congrats-cover-kicker">{values.achievement || "A SPECIAL ACHIEVEMENT"}</span>
                      <h2>{values.recipient || values.host || "Tên người được chúc mừng"}</h2>
                      <h3>{values.recipientRole || values.milestone || "A NEW MILESTONE"}</h3>
                      <div className="congrats-cover-rule"></div>
                      <strong>{values.headline || values.title || "Congratulations!"}</strong>
                      <span className="congrats-cover-date">{values.date || "TODAY WE CELEBRATE YOU"}</span>
                      <small className="congrats-cover-hint">OPEN YOUR CELEBRATION ↓</small>
                    </> : selected.category === "graduation" ? <>
                      <div className="graduation-cover-top"><span>COMMENCEMENT</span><b>✦</b><span>CLASS OF {values.degree || "2027"}</span></div>
                      <div className="graduation-cover-emblem">{["✦","❧","✧","▦","✺","❋","◈","✳"][selected.style % 8]}</div>
                      {values.photo ? <img className="graduation-cover-photo" src={values.photo} alt="Ảnh chân dung tân cử nhân"/> : <div className="graduation-cover-photo graduation-cover-placeholder"><span>🎓</span><small>YOUR GRADUATION PORTRAIT</small></div>}
                      <span className="graduation-cover-kicker">THE NEXT CHAPTER BEGINS</span>
                      <h2>{values.graduate || values.host || "Tên tân cử nhân"}</h2>
                      <p>{values.school || "Tên trường · Chuyên ngành"}</p>
                      <div className="graduation-cover-rule"></div>
                      <strong>{values.slogan || "Dream big. Go beyond."}</strong>
                      <span className="graduation-cover-date">{values.date || "COMMENCEMENT DAY"}{values.time ? " · " + values.time : ""}</span>
                      <small className="graduation-cover-hint">OPEN TO CELEBRATE ↓</small>
                    </> : selected.category === "birthday" ? <>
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
                      <span className="design-top">{selectedCategory.name.toUpperCase()}</span><span className="design-ornament">{["✿", "❀", "✧", "❋", "❦", "✺", "❈", "◇", "✴"][selected.style % 9]}</span>{values.photo && <img className="wedding-cover-photo" src={values.photo} alt="Ảnh cưới cô dâu chú rể" />}<h2>{values.title || selected.name}</h2><h3>{values.bride || "Cô dâu"} & {values.groom || "Chú rể"}</h3><span className="design-line"></span><small>TOUCH TO OPEN</small><div className="wedding-cover-actions"><button type="button" onClick={()=>setPreviewOpened(true)}>✧ Mở thiệp</button><a href="#wedding-rsvp">♡ Xác nhận tham dự</a></div>
                    </> : <>
                      <span className="category-cover-kicker">{({birthday:"LET'S CELEBRATE", "grand-opening":"YOU'RE CORDIALLY INVITED", "first-birthday":"A LITTLE MIRACLE", graduation:"THE NEXT CHAPTER", anniversary:"A MOMENT TO REMEMBER", engagement:"A PROMISE OF FOREVER", event:"SAVE YOUR SEAT", longevity:"PHÚC THỌ AN KHANG", housewarming:"WELCOME TO OUR NEW HOME", congratulations:"CELEBRATE YOUR SUCCESS"} as Record<string,string>)[selected.category]}</span>
                      <span className="category-cover-symbol">{({birthday:"✺", congratulations:"✦", "grand-opening":"✦", "first-birthday":"☁", graduation:"✧", anniversary:"❦", engagement:"◇", event:"◈", longevity:"松", housewarming:"⌂"} as Record<string,string>)[selected.category]}</span>
                      <h2>{values.title || selected.name}</h2>
                      <h3>{values.host || selectedCategory.defaultHost}</h3>
                      {values.date && <span className="category-cover-date">{values.date}{values.time ? " · " + values.time : ""}</span>}
                      <span className="design-line"></span><small>{({birthday:"GOOD TIMES · GREAT FRIENDS", congratulations:"DREAM BIG · SHINE BRIGHT", "grand-opening":"A NEW BEGINNING STARTS HERE", "first-birthday":"ONE YEAR OF LOVE & JOY", graduation:"DREAM BIG · GO FAR", anniversary:"CHEERS TO THE JOURNEY", engagement:"TWO FAMILIES · ONE PROMISE", event:"IDEAS · PEOPLE · INSPIRATION", longevity:"KÍNH CHÚC TRƯỜNG THỌ", housewarming:"A NEW HOME · A NEW STORY"} as Record<string,string>)[selected.category]}</small>
                    </>}
                  </div>
                  <div className={"inside-face " + (selected.category === "wedding" ? "wedding-inside" : "")}>
                    {selected.category === "congratulations" ? <>
                      <section className="congrats-hero"><span>✦ {values.achievement || "A SPECIAL ACHIEVEMENT"} ✦</span><h2>{values.recipient || values.host || "Tên người được chúc mừng"}</h2><p>{values.recipientRole || values.milestone || "Một cột mốc đáng tự hào"}</p><strong>{values.headline || "Congratulations!"}</strong></section>
                      {values.message && <section className="congrats-letter"><span>WITH PRIDE & JOY</span><p>{values.message}</p><small>{values.sender || values.host || selectedCategory.defaultHost}</small></section>}
                      {values.achievementStory && <section className="congrats-story"><span>THE JOURNEY BEHIND THE MOMENT</span><p>{values.achievementStory}</p></section>}
                      {values.quote && <blockquote className="congrats-quote">“{values.quote}”</blockquote>}
                      {(values.date || values.time || values.venue) && <section className="congrats-event-details"><span>THE CELEBRATION</span><b>{values.date || ""} {values.time || ""}</b><p>{values.venue || ""}</p></section>}
                      {(values.gallery || values.photo) && <section className="congrats-gallery-section"><span>MOMENTS TO REMEMBER</span><h3>Album chúc mừng</h3><div className="congrats-gallery">{[values.photo,...(values.gallery || "").split(",")].map(url=>url?.trim()).filter(Boolean).slice(0,8).map((url,index)=><img key={url+index} src={url} alt={"Khoảnh khắc đáng nhớ "+(index+1)}/>)}</div></section>}
                      <section className="congrats-interactions"><span>SEND YOUR CHEERS</span><h3>Cùng gửi lời chúc</h3><button type="button" className="congrats-cheer-button" onClick={()=>setCongratulationsLikes(v=>v+1)}>✦ Chúc mừng · {congratulationsLikes}</button><form onSubmit={e=>{e.preventDefault();const message=congratulationsWish.trim();if(!message)return;setCongratulationsWishes(old=>[message,...old].slice(0,30));setCongratulationsWish("");}}><textarea aria-label="Lời chúc mừng" value={congratulationsWish} onChange={e=>setCongratulationsWish(e.target.value)} placeholder="Gửi một lời chúc thật đẹp..."/><button type="submit">Gửi lời chúc ✨</button></form><div className="congrats-wish-list">{congratulationsWishes.map((wish,index)=><p key={index}>💌 {wish}</p>)}</div></section>
                      {values.hashtag && <div className="congrats-hashtag">{values.hashtag}</div>}
                    </> : selected.category === "birthday" ? <>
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
                      <div className="magazine-extra-details"><div className="magazine-calendar"><span>THE WEDDING DAY</span><b>{values.date || "Ngày tổ chức"}</b><small>{values.time || "Thời gian sẽ được cập nhật"}</small>{values.date && <em>{Math.max(0,Math.ceil((new Date(values.date+"T"+(values.time||"00:00")).getTime()-Date.now())/86400000))} ngày nữa</em>}</div><div className="magazine-map"><span>FIND US</span><b>{values.venueName || "Địa điểm tổ chức"}</b><small>{values.venue || "Địa chỉ sẽ được cập nhật"}</small>{values.mapUrl && <a href={values.mapUrl} target="_blank" rel="noreferrer">Mở Google Maps ↗</a>}</div></div>{rsvpEnabled && <form className="magazine-rsvp-form" onSubmit={(e)=>{e.preventDefault();const entry={name:rsvpGuestName,reply:rsvpReply,message:rsvpGuestMessage,createdAt:new Date().toISOString()};const key="cart-rsvp-"+selected.id;const old=JSON.parse(window.localStorage.getItem(key)||"[]");window.localStorage.setItem(key,JSON.stringify([...old,entry]));alert("Đã ghi nhận phản hồi trên trình duyệt này. Để chủ thiệp nhận phản hồi từ khách ở thiết bị khác cần backend.");setRsvpGuestName("");setRsvpGuestMessage("");}}><b>PLEASE RSVP</b><p>Vui lòng xác nhận tham dự</p><input required placeholder="Tên khách mời" value={rsvpGuestName} onChange={e=>setRsvpGuestName(e.target.value)}/><select required value={rsvpReply} onChange={e=>setRsvpReply(e.target.value)}><option value="">Bạn sẽ tham dự?</option><option value="yes">Có, tôi sẽ tham dự</option><option value="no">Rất tiếc, tôi không thể tham dự</option></select><textarea placeholder="Lời nhắn gửi đến cô dâu chú rể (không bắt buộc)" value={rsvpGuestMessage} onChange={e=>setRsvpGuestMessage(e.target.value)}/><button type="submit">Gửi xác nhận</button></form><div id="wedding-rsvp" className="magazine-rsvp">WITH LOVE · WE CAN'T WAIT TO SEE YOU</div>
                      <WeddingEnhancements values={values} templateId={selected.id} />
                    </> : <>
                      <div className="category-inside-heading"><span>YOU ARE INVITED</span><h2>{values.title || selected.name}</h2><p>{personalizedGreeting(previewGuestName)}</p></div>
                      <div className="category-detail-grid">
                        {selectedCategory.fields.filter((field) => values[field.key] && !["guest","message","agenda","story"].includes(field.key)).map((field) => <div className="category-detail" key={field.key}><small>{field.label.toUpperCase()}</small><b>{values[field.key]}</b></div>)}
                      </div>
                      {(values.agenda || values.story || values.message) && <div className="category-message"><small> A NOTE FOR YOU </small><p>{values.agenda || values.story || values.message}</p></div>}
                      {selected.category === "graduation" && <>
                        <section className={"graduation-hero graduation-hero-skin graduation-hero-skin-" + (selected.style % 8)}>
                          <span className="graduation-eyebrow">✦ THE CLASS OF {values.degree || "2027"} · COMMENCEMENT ✦</span>
                          <h2>{values.graduate || values.host || "Tên tân cử nhân"}</h2>
                          <p>{values.school || "Tên trường · Chuyên ngành"}</p>
                          <strong>{values.slogan || "The best is yet to come."}</strong>
                        </section>
                        {values.intro && <section className="graduation-letter"><span>A PERSONAL INVITATION</span><p>{values.intro}</p></section>}
                        {values.timeline && <section className="graduation-timeline"><span>CELEBRATION SCHEDULE</span><h3>Lịch trình buổi lễ</h3><ol>{values.timeline.split(/\r?\n/).filter(Boolean).map((line,index)=>{const parts=line.split("|");return <li key={index}><b>{(parts[0]||"").trim()}</b><span>{(parts.slice(1).join("|")||"Hoạt động").trim()}</span></li>;})}</ol></section>}
                        {(values.photo || values.photo2 || values.photo3) && <section className="graduation-gallery"><span>THE JOURNEY SO FAR</span><h3>Những khoảnh khắc đáng nhớ</h3><div>{[values.photo,values.photo2,values.photo3].filter(Boolean).map((url,index)=><img key={url} src={url} alt={"Kỷ niệm tốt nghiệp "+(index+1)}/>)}</div></section>}
                        {(values.venue || values.mapUrl) && <section className="graduation-location"><span>MEET ME THERE</span><h3>{values.venue || "Địa điểm tổ chức"}</h3>{values.mapUrl && <a href={values.mapUrl} target="_blank" rel="noreferrer">Mở bản đồ chỉ đường ↗</a>}</section>}
                        {(values.gratitude || values.futureMessage) && <section className="graduation-gratitude"><span>WITH GRATITUDE & HOPE</span>{values.gratitude && <p>{values.gratitude}</p>}{values.futureMessage && <em>{values.futureMessage}</em>}</section>}
                        {rsvpEnabled && <form className="graduation-rsvp" onSubmit={(e)=>{e.preventDefault();const entry={name:rsvpGuestName,reply:rsvpReply,message:rsvpGuestMessage,createdAt:new Date().toISOString()};const key="cart-rsvp-"+selected.id;const old=JSON.parse(window.localStorage.getItem(key)||"[]");window.localStorage.setItem(key,JSON.stringify([...old,entry]));alert("Đã lưu xác nhận trên trình duyệt này. Muốn đồng bộ phản hồi của khách trên nhiều thiết bị, CART cần backend.");setRsvpGuestName("");setRsvpGuestMessage("");setRsvpReply("");}}>
                          <span>PLEASE RSVP</span><h3>Bạn sẽ tham dự chứ?</h3>
                          <input required placeholder="Họ tên khách mời" value={rsvpGuestName} onChange={e=>setRsvpGuestName(e.target.value)}/>
                          <select required value={rsvpReply} onChange={e=>setRsvpReply(e.target.value)}><option value="">Chọn xác nhận</option><option value="yes">Có, tôi sẽ tham dự</option><option value="no">Rất tiếc, tôi không thể tham dự</option></select>
                          <textarea placeholder="Gửi lời chúc (không bắt buộc)" value={rsvpGuestMessage} onChange={e=>setRsvpGuestMessage(e.target.value)}/>
                          <button type="submit">Gửi xác nhận & lời chúc</button>
                        </form>}
                        <section className="graduation-guestbook">
                          <div className="graduation-reaction"><div><span>CELEBRATE THIS MOMENT</span><b>{birthdayLikes} lời chúc mừng</b></div><button type="button" onClick={()=>setBirthdayLikes(count=>count+1)}>👏 Chúc mừng</button></div>
                          <form onSubmit={(e)=>{e.preventDefault();const data=new FormData(e.currentTarget);const name=String(data.get("wishName")||"Khách mời").trim();const message=String(data.get("wishMessage")||"").trim();if(!message)return;const entry=name+": "+message;const next=[...birthdayWishes,entry].slice(-30);setBirthdayWishes(next);window.localStorage.setItem("cart-graduation-wishes-"+selected.id,JSON.stringify(next));e.currentTarget.reset();}}>
                            <label>Gửi lời chúc đến tân cử nhân</label><input name="wishName" placeholder="Tên của bạn" required/><textarea name="wishMessage" placeholder="Chúc mừng bạn trên hành trình mới..." required/><button type="submit">Gửi lời chúc ✦</button>
                          </form>
                          {birthdayWishes.length>0 && <div className="graduation-wish-list">{birthdayWishes.slice(-3).reverse().map((wish,index)=><p key={index}>“{wish}”</p>)}</div>}
                        </section>
                        <div className="graduation-signoff">CONGRATULATIONS · MADE WITH CART</div>
                      </>}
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
              <div className="preview-actions">{selected.category === "birthday" && <><audio ref={birthdayAudioRef} src={values.audio || undefined} loop preload="none"/><button type="button" className="birthday-music-toggle" disabled={!values.audio} onClick={()=>setBirthdayMusicPlaying(v=>!v)}>{birthdayMusicPlaying ? "Ⅱ Tắt nhạc nền" : "♫ Bật nhạc nền"}</button><small>{values.audio ? "Nhạc nền sinh nhật" : "Thêm URL nhạc ở phần thông tin bổ sung để bật nhạc."}</small></>}{selected.category === "wedding" && <p className="wedding-mode-caption">{weddingMode === "vertical" ? "VERTICAL WEDDING · CUỘN DỌC" : "FLIP WEDDING · LẬT TRANG 3D"}</p>}{values.audio && <div className="anniversary-audio-control"><span>♫ Nhạc nền</span><audio controls loop preload="none" src={values.audio} className="preview-audio"/></div>}<button className="secondary-action" onClick={() => setPreviewOpened((old) => !old)}>{previewOpened ? "↶ Đóng thiệp" : "✧ Xem hiệu ứng mở thiệp"}</button><p className="preview-label">XEM TRƯỚC · {selectedCategory.name.toUpperCase()}</p></div>
            </div>
          </div>
        </section>
      </div>}
    </main>
  );
}
