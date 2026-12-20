// Shared catalogs and data models used by the invitation editor panels.
export type InvitationBlockCategory = "Ảnh"|"Thông tin"|"Lịch trình"|"Lời mời"|"Khác";
export type InvitationBlockTemplate = {id:string;name:string;category:InvitationBlockCategory;description:string;icon:string;premium:boolean;variant:string};
export const INVITATION_BLOCK_TEMPLATES:InvitationBlockTemplate[] = [
{id:"photo-hero",name:"Khung ảnh lớn",category:"Ảnh",description:"Ảnh chân dung toàn khung",icon:"▧",premium:false,variant:"photo"},
{id:"photo-couple",name:"Ảnh đôi",category:"Ảnh",description:"Bố cục ảnh cô dâu và chú rể",icon:"♡",premium:false,variant:"couple"},
{id:"photo-bride-groom",name:"Cô dâu & Chú rể",category:"Ảnh",description:"Hai khung ảnh song song",icon:"♧",premium:false,variant:"pair"},
{id:"photo-grid",name:"Lưới ảnh kỷ niệm",category:"Ảnh",description:"Bộ sưu tập nhiều khoảnh khắc",icon:"▦",premium:true,variant:"grid"},
{id:"photo-calendar",name:"Lịch đính kèm ảnh",category:"Ảnh",description:"Lịch ngày cưới kết hợp ảnh",icon:"▦",premium:false,variant:"calendar"},
{id:"photo-film",name:"Dải ảnh điện ảnh",category:"Ảnh",description:"Ảnh phong cách film strip",icon:"▤",premium:true,variant:"film"},
{id:"photo-polaroid",name:"Ảnh Polaroid",category:"Ảnh",description:"Khung ảnh kiểu ảnh lấy liền",icon:"▣",premium:true,variant:"polaroid"},
{id:"info-event",name:"Thông tin buổi lễ",category:"Thông tin",description:"Ngày, giờ và địa điểm",icon:"◷",premium:false,variant:"info"},
{id:"info-family",name:"Hai bên gia đình",category:"Thông tin",description:"Nhà trai và nhà gái",icon:"⌂",premium:false,variant:"family"},
{id:"info-venue",name:"Địa điểm tổ chức",category:"Thông tin",description:"Địa chỉ và chỉ dẫn",icon:"⌖",premium:false,variant:"venue"},
{id:"info-calendar",name:"Lịch âm – dương",category:"Thông tin",description:"Ngày dương lịch và ngày âm",icon:"▦",premium:true,variant:"lunar"},
{id:"info-couple",name:"Thông tin cặp đôi",category:"Thông tin",description:"Tên và lời giới thiệu",icon:"♡",premium:true,variant:"couple-info"},
{id:"schedule-timeline",name:"Timeline sự kiện",category:"Lịch trình",description:"Các mốc giờ trong ngày vui",icon:"◉",premium:false,variant:"timeline"},
{id:"schedule-dresscode",name:"Bảng Dresscode",category:"Lịch trình",description:"Bảng màu trang phục gợi ý",icon:"●",premium:false,variant:"dresscode"},
{id:"invite-classic",name:"Lời mời truyền thống",category:"Lời mời",description:"Cách diễn đạt trang trọng",icon:"❧",premium:false,variant:"classic"},
{id:"invite-modern",name:"Lời mời hiện đại",category:"Lời mời",description:"Bố cục tối giản, thanh lịch",icon:"✦",premium:false,variant:"modern"},
{id:"invite-script",name:"Groom & Bride",category:"Lời mời",description:"Chữ script mềm mại",icon:"𝒢",premium:true,variant:"script"},
{id:"invite-red-gold",name:"Thiệp đỏ – vàng",category:"Lời mời",description:"Phong cách lễ nghi truyền thống",icon:"✺",premium:true,variant:"redgold"},
{id:"invite-minimal",name:"Lời mời tối giản",category:"Lời mời",description:"Typography tinh gọn",icon:"—",premium:false,variant:"minimal"},
{id:"invite-ornate",name:"Lời mời hoa văn",category:"Lời mời",description:"Viền trang trí cổ điển",icon:"❀",premium:true,variant:"ornate"},
{id:"other-quote",name:"Trích dẫn & lời cảm ơn",category:"Khác",description:"Một điểm nhấn cảm xúc",icon:"❝",premium:false,variant:"quote"}
];
export type InsertedInvitationBlock = {instanceId:string;templateId:string};
export type InvitationWidgetCategory = "Thông tin sự kiện"|"Khách mời"|"Ảnh & video"|"Hiệu ứng";
export type InvitationWidget = {id:string;name:string;category:InvitationWidgetCategory;description:string;icon:string};
export const INVITATION_WIDGETS:InvitationWidget[] = [
{id:"calendar",name:"Lịch",category:"Thông tin sự kiện",description:"Lịch tháng, đánh dấu ngày cưới",icon:"▦"},
{id:"countdown",name:"Đếm ngược",category:"Thông tin sự kiện",description:"Ngày, giờ, phút, giây đến ngày cưới",icon:"◷"},
{id:"map",name:"Bản đồ",category:"Thông tin sự kiện",description:"Địa điểm và liên kết mở Maps",icon:"⌖"},
{id:"reminder",name:"Lời nhắc lịch",category:"Thông tin sự kiện",description:"Thêm sự kiện vào Google Calendar",icon:"♧"},
{id:"timeline",name:"Dòng thời gian",category:"Thông tin sự kiện",description:"Các mốc giờ trong ngày vui",icon:"◉"},
{id:"call",name:"Nút gọi",category:"Thông tin sự kiện",description:"Gọi nhanh người liên hệ",icon:"☎"},
{id:"rsvp",name:"Form xác nhận tham dự",category:"Khách mời",description:"Khách xác nhận có hoặc không",icon:"♥"},
{id:"custom-form",name:"Form tùy chỉnh",category:"Khách mời",description:"Thu thập câu trả lời riêng",icon:"☷"},
{id:"guest-name",name:"Tên khách mời tự động",category:"Khách mời",description:"Cá nhân hóa lời chào theo URL",icon:"✉"},
{id:"gift-qr",name:"QR nhận quà",category:"Khách mời",description:"Mã QR và thông tin chuyển khoản",icon:"▦"},
{id:"guestbook",name:"Sổ lưu bút",category:"Khách mời",description:"Khách gửi lời chúc",icon:"❝"},
{id:"album",name:"Album ảnh",category:"Ảnh & video",description:"Bộ sưu tập ảnh cưới",icon:"▧"},
{id:"slideshow",name:"Trình chiếu ảnh",category:"Ảnh & video",description:"Trình bày ảnh dạng slideshow",icon:"▷"},
{id:"youtube",name:"Video YouTube",category:"Ảnh & video",description:"Nhúng video kỷ niệm",icon:"▶"},
{id:"envelope",name:"Hiệu ứng phong bì thư",category:"Hiệu ứng",description:"Mở thiệp bằng phong bì",icon:"✉"},
{id:"particles",name:"Hiệu ứng hạt",category:"Hiệu ứng",description:"Hoa rơi, trái tim, ánh sáng",icon:"✧"}
];
export type InsertedInvitationWidget = {instanceId:string;widgetId:string};
export type GraphicCategory = "Yếu tố đám cưới"|"Nhân vật"|"Hoa cưới"|"Chữ hỷ"|"Trái tim"|"Văn hóa Việt"|"Kết hợp chữ"|"Số và chữ cái"|"Trang trí không gian"|"Chúc mừng sinh nhật"|"Mặt trời"|"Lễ hội nổi bật"|"Ngôi sao"|"Mẹ và bé"|"Biểu tượng lưu đồ"|"Bản đồ"|"Hình dạng"|"Khung viền"|"Đường phân cách";
export type GraphicSticker = {id:string;category:GraphicCategory;name:string;glyph:string;color:string;style:"emoji"|"symbol"|"seal"};
export type InsertedGraphic = {id:string;stickerId:string};
export const GRAPHIC_CATEGORIES:("Tất cả"|GraphicCategory)[]=["Tất cả","Yếu tố đám cưới","Nhân vật","Hoa cưới","Chữ hỷ","Trái tim","Văn hóa Việt","Kết hợp chữ","Số và chữ cái","Trang trí không gian","Chúc mừng sinh nhật","Mặt trời","Lễ hội nổi bật","Ngôi sao","Mẹ và bé","Biểu tượng lưu đồ","Bản đồ","Hình dạng","Khung viền","Đường phân cách"];
export const GRAPHIC_STICKERS:GraphicSticker[]=[
{id:"wedding-rings",category:"Yếu tố đám cưới",name:"Nhẫn cưới",glyph:"💍",color:"#c49a57",style:"emoji"},{id:"wedding-bells",category:"Yếu tố đám cưới",name:"Chuông cưới",glyph:"🔔",color:"#c49a57",style:"emoji"},{id:"wedding-doves",category:"Yếu tố đám cưới",name:"Đôi chim bồ câu",glyph:"🕊️",color:"#b8a99a",style:"emoji"},{id:"wedding-cake",category:"Yếu tố đám cưới",name:"Bánh cưới",glyph:"🎂",color:"#d8a6a4",style:"emoji"},
{id:"character-bride",category:"Nhân vật",name:"Cô dâu",glyph:"👰🏻",color:"#d9b9ae",style:"emoji"},{id:"character-groom",category:"Nhân vật",name:"Chú rể",glyph:"🤵🏻",color:"#9d8580",style:"emoji"},{id:"character-couple",category:"Nhân vật",name:"Cặp đôi",glyph:"👩🏻‍❤️‍👨🏻",color:"#d58b91",style:"emoji"},
{id:"flower-bouquet",category:"Hoa cưới",name:"Bó hoa pastel",glyph:"💐",color:"#d5a6a5",style:"emoji"},{id:"flower-rose",category:"Hoa cưới",name:"Hoa hồng",glyph:"🌹",color:"#bd6872",style:"emoji"},{id:"flower-cherry",category:"Hoa cưới",name:"Hoa anh đào",glyph:"🌸",color:"#e5aebc",style:"emoji"},{id:"flower-tulip",category:"Hoa cưới",name:"Tulip",glyph:"🌷",color:"#d98e9b",style:"emoji"},{id:"flower-sprig",category:"Hoa cưới",name:"Cành hoa",glyph:"❀",color:"#b88e80",style:"symbol"},
{id:"double-happiness",category:"Chữ hỷ",name:"Song hỷ truyền thống",glyph:"囍",color:"#c62828",style:"seal"},{id:"double-happiness-round",category:"Chữ hỷ",name:"Song hỷ viền tròn",glyph:"囍",color:"#b9232c",style:"seal"},{id:"double-happiness-cut",category:"Chữ hỷ",name:"Song hỷ cắt giấy",glyph:"囍",color:"#d32f2f",style:"symbol"},{id:"double-happiness-script",category:"Chữ hỷ",name:"Song hỷ thư pháp",glyph:"囍",color:"#a91e26",style:"symbol"},
{id:"heart-red",category:"Trái tim",name:"Trái tim đỏ",glyph:"♥",color:"#c94f5b",style:"symbol"},{id:"heart-pink",category:"Trái tim",name:"Trái tim pastel",glyph:"♡",color:"#d98e9c",style:"symbol"},{id:"heart-ribbon",category:"Trái tim",name:"Tim dải lụa",glyph:"💝",color:"#d77f8b",style:"emoji"},{id:"heart-sparkle",category:"Trái tim",name:"Tim lấp lánh",glyph:"💖",color:"#d77f9a",style:"emoji"},{id:"heart-love",category:"Trái tim",name:"I ♥ U",glyph:"I ♥ U",color:"#bd5c67",style:"seal"},
{id:"vietnam-lantern",category:"Văn hóa Việt",name:"Đèn lồng",glyph:"🏮",color:"#c94b36",style:"emoji"},{id:"vietnam-conical",category:"Văn hóa Việt",name:"Nón lá",glyph:"👒",color:"#a98a62",style:"emoji"},{id:"vietnam-lotus",category:"Văn hóa Việt",name:"Hoa sen",glyph:"🪷",color:"#d58d9c",style:"emoji"},{id:"vietnam-fan",category:"Văn hóa Việt",name:"Quạt giấy",glyph:"扇",color:"#b84a46",style:"symbol"},{id:"vietnam-cloud",category:"Văn hóa Việt",name:"Mây cổ truyền",glyph:"☁",color:"#c79b73",style:"symbol"},
{id:"text-love",category:"Kết hợp chữ",name:"With Love",glyph:"With Love",color:"#a66c6d",style:"seal"},{id:"text-forever",category:"Kết hợp chữ",name:"Forever",glyph:"Forever",color:"#a66c6d",style:"seal"},{id:"text-together",category:"Kết hợp chữ",name:"Together",glyph:"Together",color:"#a66c6d",style:"seal"},
{id:"number-01",category:"Số và chữ cái",name:"Số 01",glyph:"01",color:"#a87963",style:"symbol"},{id:"number-2026",category:"Số và chữ cái",name:"2026",glyph:"2026",color:"#a87963",style:"symbol"},{id:"letter-a",category:"Số và chữ cái",name:"Chữ A",glyph:"A",color:"#a87963",style:"symbol"},
{id:"space-candle",category:"Trang trí không gian",name:"Nến trang trí",glyph:"🕯️",color:"#c89d70",style:"emoji"},{id:"space-vase",category:"Trang trí không gian",name:"Bình hoa",glyph:"🏺",color:"#b77f74",style:"emoji"},{id:"space-candlelight",category:"Trang trí không gian",name:"Đèn ánh vàng",glyph:"🪔",color:"#c89d70",style:"emoji"},
{id:"birthday-balloon",category:"Chúc mừng sinh nhật",name:"Bóng bay",glyph:"🎈",color:"#d78b91",style:"emoji"},{id:"birthday-gift",category:"Chúc mừng sinh nhật",name:"Hộp quà",glyph:"🎁",color:"#c66e73",style:"emoji"},{id:"birthday-confetti",category:"Chúc mừng sinh nhật",name:"Pháo giấy",glyph:"🎉",color:"#d5a04f",style:"emoji"},
{id:"sun-sunrise",category:"Mặt trời",name:"Bình minh",glyph:"🌅",color:"#d99a70",style:"emoji"},{id:"sun-sun",category:"Mặt trời",name:"Mặt trời",glyph:"☀",color:"#d9a34f",style:"symbol"},{id:"sun-rays",category:"Mặt trời",name:"Tia nắng",glyph:"✺",color:"#d9a34f",style:"symbol"},
{id:"festival-fireworks",category:"Lễ hội nổi bật",name:"Pháo hoa",glyph:"🎆",color:"#c78b8b",style:"emoji"},{id:"festival-firecracker",category:"Lễ hội nổi bật",name:"Pháo đỏ",glyph:"🧨",color:"#c94b36",style:"emoji"},{id:"festival-moon",category:"Lễ hội nổi bật",name:"Trăng rằm",glyph:"🌕",color:"#d6b36d",style:"emoji"},
{id:"star-gold",category:"Ngôi sao",name:"Sao vàng",glyph:"★",color:"#c79a4d",style:"symbol"},{id:"star-sparkle",category:"Ngôi sao",name:"Ánh sao",glyph:"✦",color:"#c79a4d",style:"symbol"},{id:"star-four",category:"Ngôi sao",name:"Sao bốn cánh",glyph:"✧",color:"#c79a4d",style:"symbol"},
{id:"mother-baby",category:"Mẹ và bé",name:"Mẹ và bé",glyph:"🤱",color:"#d6a1a4",style:"emoji"},{id:"mother-baby-feet",category:"Mẹ và bé",name:"Dấu chân bé",glyph:"👣",color:"#c79b8d",style:"emoji"},{id:"mother-baby-bottle",category:"Mẹ và bé",name:"Bình sữa",glyph:"🍼",color:"#c79b8d",style:"emoji"},
{id:"flow-start",category:"Biểu tượng lưu đồ",name:"Bắt đầu",glyph:"▶",color:"#9b9b85",style:"symbol"},{id:"flow-heart",category:"Biểu tượng lưu đồ",name:"Điểm kết nối",glyph:"◇",color:"#9b9b85",style:"symbol"},{id:"flow-end",category:"Biểu tượng lưu đồ",name:"Kết thúc",glyph:"■",color:"#9b9b85",style:"symbol"},
{id:"map-pin",category:"Bản đồ",name:"Ghim địa điểm",glyph:"📍",color:"#bd756b",style:"emoji"},{id:"map-globe",category:"Bản đồ",name:"Địa cầu",glyph:"🌐",color:"#8d9eaa",style:"emoji"},{id:"map-compass",category:"Bản đồ",name:"La bàn",glyph:"🧭",color:"#a98a62",style:"emoji"},
{id:"shape-diamond",category:"Hình dạng",name:"Kim cương",glyph:"◆",color:"#b99078",style:"symbol"},{id:"shape-circle",category:"Hình dạng",name:"Hình tròn",glyph:"●",color:"#b99078",style:"symbol"},{id:"shape-flower",category:"Hình dạng",name:"Hoa hình học",glyph:"❋",color:"#b99078",style:"symbol"},
{id:"frame-classic",category:"Khung viền",name:"Khung cổ điển",glyph:"❦",color:"#a87963",style:"seal"},{id:"frame-corner",category:"Khung viền",name:"Góc hoa văn",glyph:"❧",color:"#a87963",style:"symbol"},{id:"frame-ornate",category:"Khung viền",name:"Khung đối xứng",glyph:"۞",color:"#a87963",style:"symbol"},
{id:"divider-floral",category:"Đường phân cách",name:"Đường hoa",glyph:"❀  ───  ❀",color:"#b78d7e",style:"symbol"},{id:"divider-gold",category:"Đường phân cách",name:"Đường vàng",glyph:"✦ ───── ✦",color:"#b99056",style:"symbol"},{id:"divider-heart",category:"Đường phân cách",name:"Đường trái tim",glyph:"♡ ─── ♡",color:"#c47c83",style:"symbol"}
];
export type CanvasShapeType = "line"|"rectangle"|"square"|"circle"|"triangle"|"star"|"heart"|"diamond"|"hexagon"|"pentagon"|"arrow";
export type CanvasShape = {id:string;type:CanvasShapeType;color:string;width:number;height:number};

export type MusicTrack = {id:string;title:string;artist:string;duration:string;category:"V-POP"|"Nhạc ngoại"|"Không lời"|"Nhạc Hoa"|"Nhạc Hàn"|"Sinh nhật"|"Thánh lễ"};
export const MUSIC_LIBRARY:MusicTrack[]=[
{id:"may-man",title:"May Mắn / 有幸",artist:"Nhậm Nhiên",duration:"01:30",category:"Nhạc Hoa"},
{id:"ngay-nay",title:"NGÀY NÀY, NGƯỜI CON GÁI NÀY",artist:"Nhạc Việt",duration:"04:12",category:"V-POP"},
{id:"thousand-years",title:"A Thousand Years",artist:"Christina Perri",duration:"04:45",category:"Nhạc ngoại"},
{id:"canon-in-d",title:"Canon In D",artist:"Pachelbel · Piano",duration:"04:48",category:"Không lời"},
{id:"cuoi-hong",title:"Cưới Hông Chốt Nha",artist:"Nhạc Việt",duration:"03:29",category:"V-POP"},
{id:"em-dong-y",title:"Em Đồng Ý (I Do)",artist:"Đức Phúc",duration:"04:02",category:"V-POP"},
{id:"birthday-korean",title:"Chúc Mừng Sinh Nhật Tiếng Hàn Dễ Thương",artist:"Birthday Song",duration:"01:12",category:"Sinh nhật"},
{id:"perfect",title:"Perfect",artist:"Ed Sheeran",duration:"04:23",category:"Nhạc ngoại"},
{id:"beautiful-in-white",title:"Beautiful In White",artist:"Shane Filan",duration:"03:54",category:"Nhạc ngoại"},
{id:"river-flows",title:"River Flows In You",artist:"Yiruma · Piano",duration:"03:08",category:"Không lời"},
{id:"love-story",title:"Love Story",artist:"Taylor Swift",duration:"03:55",category:"Nhạc ngoại"},
{id:"thanh-le",title:"Nhạc thánh lễ",artist:"Hòa tấu",duration:"64:17",category:"Thánh lễ"}
];
export type TemplateShelfCategory = "Tất cả"|"Thiệp cưới"|"Thiệp sinh nhật"|"Thiệp tốt nghiệp"|"Sự kiện"|"Kỷ niệm"|"Lời chúc"|"Khác"|"Yêu thích";
export const TEMPLATE_SHELF_CATEGORIES:TemplateShelfCategory[]=["Tất cả","Thiệp cưới","Thiệp sinh nhật","Thiệp tốt nghiệp","Sự kiện","Kỷ niệm","Lời chúc","Khác","Yêu thích"];
