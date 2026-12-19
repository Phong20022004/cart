"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type FormEvent, type FocusEvent, type PointerEvent } from "react";
import WeddingInvitationPages from "./wedding-invitation-pages";
import InvitationContentPages from "./invitation-content-pages";

type CategoryId =
  | "wedding" | "birthday" | "grand-opening" | "first-birthday"
  | "graduation" | "anniversary" | "engagement" | "event"
  | "longevity" | "housewarming" | "congratulations";

type Field = { key: string; label: string; placeholder: string; type?: string };
type CSSVars = CSSProperties & { "--paper": string; "--ink": string; "--category-accent"?: string; "--font-scale": number; [key: `--text-${string}`]: string | number };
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
type WeddingMode = "vertical";
type WeddingTextGroup = "couple" | "family" | "event" | "message" | "other";
type WeddingTextStyle = { fontFamily: string; color: string; fontSize: number };
type WeddingTextStyles = Record<WeddingTextGroup, WeddingTextStyle>;
type InvitationTextGroup = "general" | "personOne" | "personTwo" | "family" | "time" | "venue" | "invitation" | "timeline" | "gallery" | "rsvp" | "gift" | "closing";
type InvitationTextStyle = { fontFamily: string; color: string; fontSize: number; fontWeight: string; textAlign: "left" | "center" | "right" };
type InvitationTextStyles = Record<InvitationTextGroup, InvitationTextStyle>;
const DEFAULT_INVITATION_TEXT_STYLES: InvitationTextStyles = {
  general:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#514b49",fontSize:18,fontWeight:"500",textAlign:"center"},
  personOne:{fontFamily:"Cormorant Garamond, serif",color:"#79545b",fontSize:22,fontWeight:"600",textAlign:"center"},
  personTwo:{fontFamily:"Cormorant Garamond, serif",color:"#79545b",fontSize:22,fontWeight:"600",textAlign:"center"},
  family:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#765d55",fontSize:15,fontWeight:"400",textAlign:"center"},
  time:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#68544d",fontSize:16,fontWeight:"500",textAlign:"center"},
  venue:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#68544d",fontSize:15,fontWeight:"400",textAlign:"center"},
  invitation:{fontFamily:"Lora, serif",color:"#8a6269",fontSize:17,fontWeight:"400",textAlign:"center"},
  timeline:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#68544d",fontSize:14,fontWeight:"400",textAlign:"left"},
  gallery:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#514b49",fontSize:14,fontWeight:"400",textAlign:"center"},
  rsvp:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#514b49",fontSize:15,fontWeight:"400",textAlign:"left"},
  gift:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#765d55",fontSize:15,fontWeight:"500",textAlign:"center"},
  closing:{fontFamily:"Lora, serif",color:"#8a6269",fontSize:17,fontWeight:"400",textAlign:"center"}
};
const INVITATION_TEXT_GROUPS: {label:string;groups:{key:InvitationTextGroup;label:string}[]}[] = [
  {label:"1. Tên cô dâu, chú rể & thông tin cá nhân",groups:[{key:"personOne",label:"Cô dâu"},{key:"personTwo",label:"Chú rể"},{key:"general",label:"Thông tin chung của cặp đôi"}]},
  {label:"2. Thông tin hai bên gia đình",groups:[{key:"family",label:"Gia đình hai bên"}]},
  {label:"3. Thời gian & địa điểm",groups:[{key:"time",label:"Thời gian"},{key:"venue",label:"Địa điểm"}]},
  {label:"4. Nội dung lời mời, lời cảm ơn & hẹn gặp",groups:[{key:"invitation",label:"Lời mời"},{key:"closing",label:"Lời cảm ơn & hẹn gặp"}]},
  {label:"5. Hành trình yêu thương & lịch trình",groups:[{key:"timeline",label:"Hành trình và lịch trình"},{key:"gallery",label:"Chú thích hình ảnh / kỷ niệm"}]},
  {label:"6. Lời chúc, xác nhận tham dự & lời kết",groups:[{key:"rsvp",label:"Xác nhận tham dự"},{key:"closing",label:"Lời kết"}]},
  {label:"7. Hộp quà mừng",groups:[{key:"gift",label:"Thông tin hộp quà"}]}
];

type InvitationBlockCategory = "Ảnh"|"Thông tin"|"Lịch trình"|"Lời mời"|"Khác";
type InvitationBlockTemplate = {id:string;name:string;category:InvitationBlockCategory;description:string;icon:string;premium:boolean;variant:string};
const INVITATION_BLOCK_TEMPLATES:InvitationBlockTemplate[] = [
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
type InsertedInvitationBlock = {instanceId:string;templateId:string};
type InvitationWidgetCategory = "Thông tin sự kiện"|"Khách mời"|"Ảnh & video"|"Hiệu ứng";
type InvitationWidget = {id:string;name:string;category:InvitationWidgetCategory;description:string;icon:string};
const INVITATION_WIDGETS:InvitationWidget[] = [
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
type InsertedInvitationWidget = {instanceId:string;widgetId:string};
type GraphicCategory = "Yếu tố đám cưới"|"Nhân vật"|"Hoa cưới"|"Chữ hỷ"|"Trái tim"|"Văn hóa Việt"|"Kết hợp chữ"|"Số và chữ cái"|"Trang trí không gian"|"Chúc mừng sinh nhật"|"Mặt trời"|"Lễ hội nổi bật"|"Ngôi sao"|"Mẹ và bé"|"Biểu tượng lưu đồ"|"Bản đồ"|"Hình dạng"|"Khung viền"|"Đường phân cách";
type GraphicSticker = {id:string;category:GraphicCategory;name:string;glyph:string;color:string;style:"emoji"|"symbol"|"seal"};
type InsertedGraphic = {id:string;stickerId:string};
const GRAPHIC_CATEGORIES:("Tất cả"|GraphicCategory)[]=["Tất cả","Yếu tố đám cưới","Nhân vật","Hoa cưới","Chữ hỷ","Trái tim","Văn hóa Việt","Kết hợp chữ","Số và chữ cái","Trang trí không gian","Chúc mừng sinh nhật","Mặt trời","Lễ hội nổi bật","Ngôi sao","Mẹ và bé","Biểu tượng lưu đồ","Bản đồ","Hình dạng","Khung viền","Đường phân cách"];
const GRAPHIC_STICKERS:GraphicSticker[]=[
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
type CanvasShapeType = "line"|"rectangle"|"square"|"circle"|"triangle";
type CanvasShape = {id:string;type:CanvasShapeType;color:string;width:number;height:number};

type MusicTrack = {id:string;title:string;artist:string;duration:string;category:"V-POP"|"Nhạc ngoại"|"Không lời"|"Nhạc Hoa"|"Nhạc Hàn"|"Sinh nhật"|"Thánh lễ"};
const MUSIC_LIBRARY:MusicTrack[]=[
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
type TemplateShelfCategory = "Tất cả"|"Thiệp cưới"|"Thiệp sinh nhật"|"Thiệp tốt nghiệp"|"Sự kiện"|"Kỷ niệm"|"Lời chúc"|"Khác"|"Yêu thích";
const TEMPLATE_SHELF_CATEGORIES:TemplateShelfCategory[]=["Tất cả","Thiệp cưới","Thiệp sinh nhật","Thiệp tốt nghiệp","Sự kiện","Kỷ niệm","Lời chúc","Khác","Yêu thích"];
\ntype Template = {
  id: string; category: CategoryId; name: string; description: string;
  style: number; palette: string; featured: boolean; premium: boolean; weddingMode?: WeddingMode;
};

const GROOM_NAME_SUGGESTIONS = [
  "Hoài Nam", "Đức Anh", "Quốc Bảo", "Thanh Tùng", "Bảo Huy",
  "Văn Dũng", "Minh Quân", "Gia Hưng", "Tuấn Kiệt", "Nhật Minh",
] as const;

const BRIDE_NAME_SUGGESTIONS = [
  "Đặng Phương Thảo", "Nguyễn Ngọc Anh", "Trần Khánh Linh", "Lê Thùy Dương",
  "Phạm Minh Châu", "Võ Thanh Mai", "Nguyễn Hà My", "Bùi Quỳnh Anh",
  "Hoàng Yến Nhi", "Đỗ Bảo Ngọc",
] as const;

const categories = [
  { id: "wedding", name: "Wedding", subtitle: "Thiệp cưới", count: 50, defaultTitle: "Together Forever", defaultHost: "Phong & Thảo",
    fields: [
      { key: "bride", label: "Tên cô dâu", placeholder: "Nguyễn ..." },
      { key: "groom", label: "Tên chú rể", placeholder: "Trần ..." },
      { key: "brideBirthYear", label: "Năm sinh cô dâu", placeholder: "2000" },
      { key: "brideAge", label: "Tuổi cô dâu", placeholder: "25" },
      { key: "groomBirthYear", label: "Năm sinh chú rể", placeholder: "1998" },
      { key: "groomAge", label: "Tuổi chú rể", placeholder: "27" },
      { key: "brideZodiac", label: "Cung hoàng đạo cô dâu", placeholder: "Song Ngư..." },
      { key: "groomZodiac", label: "Cung hoàng đạo chú rể", placeholder: "Bạch Dương..." },
      { key: "brideHometown", label: "Quê quán cô dâu", placeholder: "Tỉnh / thành phố..." },
      { key: "groomHometown", label: "Quê quán chú rể", placeholder: "Tỉnh / thành phố..." },
      { key: "thankYou", label: "Lời cảm ơn", placeholder: "Cảm ơn gia đình và bạn bè..." },
      { key: "brideFather", label: "Bố cô dâu", placeholder: "Họ và tên bố cô dâu" },
      { key: "brideMother", label: "Mẹ cô dâu", placeholder: "Họ và tên mẹ cô dâu" },
      { key: "groomFather", label: "Bố chú rể", placeholder: "Họ và tên bố chú rể" },
      { key: "groomMother", label: "Mẹ chú rể", placeholder: "Họ và tên mẹ chú rể" },
      { key: "brideAddress", label: "Địa chỉ gia đình nhà gái", placeholder: "Địa chỉ nhà gái..." },
      { key: "groomAddress", label: "Địa chỉ gia đình nhà trai", placeholder: "Địa chỉ nhà trai..." },
      { key: "family", label: "Đại diện gia đình", placeholder: "Gia đình hai bên" },
      { key: "ceremony", label: "Lễ cưới / Tiệc cưới", placeholder: "Lễ thành hôn" },
      { key: "date", label: "Ngày tổ chức (dương lịch)", placeholder: "", type: "date" },
      { key: "lunarDate", label: "Ngày âm lịch (có thể nhập tay)", placeholder: "Ví dụ: 15 tháng 8 năm Bính Ngọ" },
      { key: "time", label: "Giờ tổ chức / khai tiệc", placeholder: "11:00", type: "time" },
      { key: "anniversaryDate", label: "Ngày kỷ niệm / ngày bắt đầu yêu", placeholder: "", type: "date" },
      { key: "story", label: "Câu chuyện tình yêu", placeholder: "Chia sẻ hành trình của hai bạn..." },
      { key: "photo", label: "Ảnh bìa / ảnh cưới chính (URL)", placeholder: "https://..." },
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
{ id: "birthday", name: "Birthday", subtitle: "Sinh nhật", count: 37, defaultTitle: "A Day to Celebrate", defaultHost: "Thảo",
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
{ id: "graduation", name: "Graduation", subtitle: "Tốt nghiệp", count: 37, defaultTitle: "The Next Chapter Begins", defaultHost: "Lê Thanh Phong",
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
      { key: "gratitude", label: "Lời tri ân", placeholder: "Cảm ơn gia đình, thầy cô và bạn bè..." },
      { key: "futureMessage", label: "Lời nhắn cho tương lai", placeholder: "A new chapter begins..." },
      { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
    ] },
{ id: "anniversary", name: "Anniversary", subtitle: "Kỷ niệm", count: 37, defaultTitle: "Our Story, Our Years", defaultHost: "Phong & Thảo",
    fields: [
      { key: "couple", label: "Tên cá nhân / cặp đôi / đơn vị", placeholder: "Tên hai người hoặc tổ chức" },
      { key: "milestone", label: "Dịp kỷ niệm / số năm", placeholder: "10 năm yêu nhau, 20 năm thành lập..." },
      { key: "storyHighlight", label: "Dấu mốc đáng nhớ", placeholder: "Ngày gặp nhau, thành tựu, chuyến đi đáng nhớ..." },
      { key: "yearsTogether", label: "Số năm / cột mốc", placeholder: "5 năm, 10 năm, 25 năm, 50 năm..." },
      { key: "celebrationType", label: "Loại kỷ niệm", placeholder: "Ngày cưới, ngày yêu, thành lập công ty, hội khóa..." },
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
      { key: "gallery", label: "Album ảnh kỷ niệm (các URL, phân cách bằng dấu phẩy)", placeholder: "https://anh-1.jpg, https://anh-2.jpg" },
      { key: "video", label: "Video hành trình / lời chúc (URL)", placeholder: "https://..." },
      { key: "memoryHighlights", label: "Các cột mốc đáng nhớ (mỗi dòng một cột mốc)", placeholder: "2016 | Ngày đầu gặp nhau\\n2020 | Chuyến đi đầu tiên\\n2026 | Hôm nay" },
      { key: "quote", label: "Câu trích dẫn / lời hứa / thông điệp", placeholder: "Together is our favorite place to be..." },
      { key: "message", label: "Thông điệp / lời cảm ơn", placeholder: "Cùng nhìn lại hành trình và gửi lời tri ân..." },
      { key: "contact", label: "Thông tin liên hệ / RSVP", placeholder: "Email hoặc số điện thoại xác nhận tham dự..." },
      { key: "rsvpDeadline", label: "Hạn xác nhận tham dự", placeholder: "", type: "date" },
      { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
    ] },
{ id: "event", name: "Special Events", subtitle: "Sự kiện / Hội nghị / Gala", count: 37, defaultTitle: "You Are Invited", defaultHost: "CART Community",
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
{ id: "congratulations", name: "Congratulations", subtitle: "Thiệp chúc mừng", count: 37, defaultTitle: "A Moment Worth Celebrating", defaultHost: "Gia đình & bạn bè",
    fields: [
      { key: "recipient", label: "Tên người được chúc mừng", placeholder: "Họ và tên / tên tập thể" },
      { key: "achievement", label: "Thành tựu / dịp chúc mừng", placeholder: "Thăng chức, thành lập, đạt giải..." },
      { key: "milestone", label: "Cột mốc / danh hiệu", placeholder: "Top 1, 10 năm, xuất sắc..." },
      { key: "sender", label: "Người gửi lời chúc", placeholder: "Tên cá nhân / tập thể" },
      { key: "date", label: "Ngày diễn ra", placeholder: "", type: "date" },
      { key: "time", label: "Thời gian", placeholder: "18:00", type: "time" },
      { key: "venue", label: "Địa điểm / thông tin buổi lễ", placeholder: "Địa chỉ hoặc nền tảng trực tuyến" },
      { key: "photo", label: "Ảnh bìa / ảnh người được chúc mừng (URL)", placeholder: "https://..." },
      { key: "gallery", label: "Album ảnh kỷ niệm (URL, phân cách bằng dấu phẩy)", placeholder: "https://anh-1.jpg, https://anh-2.jpg" },
      { key: "message", label: "Lời chúc / thông điệp", placeholder: "Viết lời chúc chân thành..." },
      { key: "contact", label: "Thông tin liên hệ / RSVP", placeholder: "Email hoặc số điện thoại..." },
      { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
    ] },
].filter((category) => ["wedding", "birthday", "graduation", "anniversary", "event", "congratulations"].includes(category.id));

const SUPPLEMENTAL_DEMO_IMAGES = [
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1523438885200-e635ba2c371e?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1465495976277-4387d4b0e4a6?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=85",
] as const;

const categoryHeroImages: Partial<Record<CategoryId, string>> = {
  wedding: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=85",
  birthday: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=85",
  graduation: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=85",
  anniversary: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=900&q=85",
  event: "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=900&q=85",
  congratulations: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=85",
};

const demoByCategory: Partial<Record<CategoryId, Record<string, string>>> = {
  wedding: {
    title: "Lễ thành hôn · Phong & Thảo",
    host: "Phong & Thảo",
    bride: "Đặng Phương Thảo", groom: "Lê Thanh Phong",
    brideFather: "Ông Nguyễn Văn Minh", brideMother: "Bà Trần Thị Hoa",
    groomFather: "Ông Lê Văn Thành", groomMother: "Bà Phạm Thị Lan",
    brideAddress: "Gia đình nhà gái · TP. Hồ Chí Minh",
    groomAddress: "Gia đình nhà trai · TP. Hồ Chí Minh",
    family: "Hai gia đình trân trọng kính mời quý khách đến chung vui.",
    ceremony: "Lễ thành hôn",
    date: "2027-06-19", lunarDate: "Ngày âm lịch (vui lòng cập nhật theo lịch gia đình)",
    time: "10:30", anniversaryDate: "2022-06-19",
    story: "Từ một lần gặp gỡ tình cờ, Phong và Thảo đã cùng nhau vun đắp một tình yêu chân thành. Hôm nay, hai bạn mong được chia sẻ khoảnh khắc đáng nhớ này cùng gia đình và bạn bè.",
    photo: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=85",
    gallery: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=700&q=80, https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=700&q=80",
    venueName: "Trung tâm tiệc cưới · Thiệp mẫu",
    venue: "TP. Hồ Chí Minh · Địa chỉ sẽ được cập nhật",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=trung+t%C3%A2m+ti%E1%BB%87c+c%C6%B0%E1%BB%9Bi+TP+H%E1%BB%93+Ch%C3%AD+Minh",
    dressCode: "Trang phục thanh lịch · Ưu tiên màu pastel",
    timeline: "09:30 | Đón khách và chụp ảnh\n10:30 | Cử hành lễ thành hôn\n11:30 | Khai tiệc\n13:00 | Giao lưu và chụp ảnh lưu niệm",
    guest: "Sự hiện diện của quý khách là niềm vui và vinh dự của hai gia đình.",
    // Không điền sẵn tài khoản giả; chủ thiệp tự nhập thông tin nhận mừng.
    brideBank: "",
    brideAccount: "",
    brideAccountName: "",
    brideQr: "",
    groomBank: "",
    groomAccount: "",
    groomAccountName: "",
    groomQr: ""
  },
  birthday: {
    title: "A Day to Celebrate", host: "Thảo",
    celebrant: "Thảo", age: "23 tuổi",
    date: "2027-08-12", time: "18:00",
    venueName: "The Garden Café · Thiệp mẫu",
    venue: "Không gian tổ chức tại TP. Hồ Chí Minh",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=cafe+TP+Ho+Chi+Minh",
    theme: "Pastel Garden Party · Trang phục sáng màu",
    photo: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1000&q=85",
    gallery: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=700&q=80",
    story: "Thêm một tuổi mới, thêm những trải nghiệm mới. Thảo mong được đón ngày đặc biệt này bên những người thân yêu.",
    contactName: "Người tổ chức",
    contactPhone: "",
    guest: "Mời bạn đến chung vui, cùng thổi nến, thưởng thức bánh và lưu lại những khoảnh khắc thật đẹp!"
  },
  graduation: {
    title: "The Next Chapter Begins", host: "Lê Thanh Phong",
    graduate: "Lê Thanh Phong",
    school: "Soongsil University · Computer Science",
    degree: "Class of 2027",
    slogan: "The best is yet to come.",
    date: "2027-02-20", time: "14:00",
    venue: "Soongsil University, Seoul, South Korea",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Soongsil+University+Seoul",
    intro: "Trân trọng kính mời bạn đến chung vui trong ngày đánh dấu hành trình học tập, nỗ lực và trưởng thành.",
    timeline: "13:30 | Đón khách và check-in\n14:00 | Bắt đầu buổi lễ\n15:00 | Chụp ảnh cùng gia đình, thầy cô và bạn bè\n16:00 | Tiệc chúc mừng",
    photo: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=85",
    photo2: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=700&q=80",
    photo3: "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?auto=format&fit=crop&w=700&q=80",
    gratitude: "Xin cảm ơn gia đình, thầy cô và bạn bè đã luôn động viên, hỗ trợ và đồng hành trên chặng đường vừa qua.",
    futureMessage: "Một cánh cửa khép lại, một hành trình mới mở ra. Mong rằng chúng ta sẽ luôn giữ vững sự tò mò, lòng can đảm và khát vọng học hỏi.",
    audio: ""
  },
  anniversary: {
    title: "Our Story, Our Years", host: "Phong & Thảo",
    couple: "Phong & Thảo",
    milestone: "5 năm bên nhau",
    storyHighlight: "Từ lần đầu gặp gỡ đến những chuyến đi, những thử thách và niềm vui cùng chia sẻ.",
    yearsTogether: "5 năm",
    celebrationType: "Kỷ niệm ngày yêu",
    anniversaryDate: "2022-06-19",
    date: "2027-06-19", time: "18:30",
    venueName: "The Moon Garden · Thiệp mẫu",
    venue: "TP. Hồ Chí Minh · Địa chỉ sẽ được cập nhật",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=nh%C3%A0+h%C3%A0ng+TP+H%E1%BB%93+Ch%C3%AD+Minh",
    guestRole: "Gia đình và những người bạn thân thiết",
    tableNumber: "Khu vực thân mật",
    dressCode: "Elegant · Pastel",
    intro: "Thân mời những người thân yêu cùng chúng tôi nhìn lại hành trình 5 năm với thật nhiều kỷ niệm.",
    timeline: "18:00 | Đón khách\n18:30 | Nhìn lại hành trình 5 năm\n19:00 | Dùng tiệc và nâng ly\n20:00 | Chụp ảnh lưu niệm",
    photo: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1000&q=85",
    photo2: "https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=700&q=80",
    photo3: "https://images.unsplash.com/photo-1511988617509-a57c8a288659?auto=format&fit=crop&w=700&q=80",
    gallery: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=700&q=80",
    memoryHighlights: "2022 | Ngày đầu gặp nhau\n2024 | Chuyến đi đáng nhớ\n2027 | Cùng nhìn lại chặng đường 5 năm",
    quote: "Together is our favorite place to be.",
    message: "Cảm ơn vì đã cùng nhau tạo nên những ký ức đáng trân trọng. Mong chặng đường phía trước vẫn luôn đầy ắp tiếng cười.",
    contact: "Vui lòng xác nhận tham dự với người tổ chức.",
    rsvpDeadline: "2027-06-01", audio: ""
  },
  event: {
    title: "You Are Invited", host: "CART Community",
    eventName: "CART Creative Connect 2027",
    organizer: "CART Community",
    eventType: "Ngày hội công nghệ, thiết kế và sáng tạo",
    date: "2027-09-18", time: "08:30", endTime: "17:00",
    venueName: "Innovation Hall · Thiệp mẫu",
    venue: "Seoul, South Korea · Địa chỉ chi tiết sẽ được cập nhật",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=convention+center+Seoul",
    speaker: "Khách mời và diễn giả sẽ được ban tổ chức công bố",
    dressCode: "Smart casual",
    agenda: "08:30 | Check-in và networking\n09:30 | Khai mạc\n10:00 | Chia sẻ chủ đề chính\n13:30 | Workshop thực hành\n15:30 | Kết nối cộng đồng\n16:30 | Tổng kết",
    registrationUrl: "",
    contact: "Liên hệ ban tổ chức CART Community để được hỗ trợ.",
    guest: "Trân trọng kính mời bạn tham gia ngày hội kết nối, học hỏi và chia sẻ ý tưởng.",
    photo: "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1000&q=85",
    audio: "",
    ticketType: "Vé tham dự tiêu chuẩn · Thông tin mẫu",
    capacity: "Giới hạn chỗ theo sức chứa địa điểm",
    rsvpDeadline: "2027-09-10",
    socialLink: ""
  },
  congratulations: {
    title: "A Moment Worth Celebrating", host: "Gia đình & bạn bè",
    recipient: "Lê Thanh Phong",
    achievement: "Chúc mừng cột mốc mới trong học tập và sự nghiệp",
    milestone: "A New Achievement",
    sender: "Gia đình và bạn bè",
    date: "2027-06-19", time: "18:00",
    venue: "Buổi gặp mặt thân mật · Địa điểm sẽ được cập nhật",
    photo: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1000&q=85",
    gallery: "https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=700&q=80",
    message: "Chúc mừng bạn với thành quả xứng đáng! Mong bạn luôn giữ vững đam mê, tự tin đón nhận thử thách mới và tiếp tục tỏa sáng trên hành trình phía trước.",
    contact: "Gửi lời chúc đến nhân vật chính qua gia đình hoặc người tổ chức.",
    audio: ""
  }
};

const palettes = [
  ["#f3e9dc", "#a17b55"], ["#f5e5e8", "#a45d70"], ["#e6edf0", "#5e7887"],
  ["#f3edcf", "#9b8745"], ["#e6eee3", "#63816a"], ["#eee6f4", "#80628e"],
  ["#f4e3d1", "#ad7046"], ["#e2e8f6", "#6277a7"], ["#f1e4e0", "#986d62"],
  ["#e7e2d7", "#77715f"], ["#e8edf0", "#647d88"], ["#f7e9d8", "#b1844d"],
  ["#e8e3dc", "#92785d"], ["#f1e7ed", "#9c7186"], ["#e3eee9", "#5f8978"],
  ["#eee9d9", "#a18a55"], ["#e7e3f0", "#7b719d"],
  ["#e9e1d5", "#74634f"], ["#f4e8dc", "#a36f52"], ["#e5e9ef", "#52657d"],
  ["#e9eee6", "#617a64"], ["#f2e4e7", "#a05f70"],
] satisfies CategoryInfo[];

const names: Record<CategoryId, string[]> = {
  wedding: ["Romantic Beige · W01", "Floral Wedding · W02", "Luxury Gold · W03", "Classic Wedding Book · W04", "Modern Wedding Album · W05", "Elegant Rose · W06", "Royal Burgundy", "Coastal Blue", "Vintage Letter", "Luxe Black Tie", "Sage Green", "Blush Petals", "The Royal Seal", "Ethereal Sky", "Terracotta Love", "Pearl White", "Midnight Romance", "Moonlit Vows", "Olive Garden", "Sculpted Ivory", "Sakura Promise", "Cinematic Love", "Amalfi Vows", "French Château", "Pearl Garden", "Velvet Burgundy", "Cloud Nine Wedding", "Botanical Heirloom", "Modern Monogram", "Champagne Atelier", "Japanese Sakura", "Ocean Serenade", "Art Deco Promise", "Golden Hour Vows", "Rosewater Vows", "Tuscan Olive", "Celestial Ballroom", "Midnight Pearl", "Sakura Moon", "The Heirloom", "Gardenia White", "Emerald Palace", "Royal Thai Silk", "Korean Hanbok", "Vietnamese Đông Dương", "Blue Hydrangea", "Lavender Provence", "Cottagecore Romance", "Crystal Ballroom", "Minimal Line Art"],
  birthday: ["Pastel Party", "Confetti Pop", "Little Star", "Neon Night", "Garden Picnic", "Candy Dream", "Golden Hour", "Blue Celebration", "Retro Disco", "Floral Birthday", "Minimal Chic", "Rainbow Joy", "Luxury Dinner", "Poolside Party", "Cute Doodles", "Midnight Sparkle", "Sweet Memories", "Chrome Birthday", "Buttercream Bloom", "Y2K Birthday", "Citrus Celebration", "Velvet Birthday", "Rose Gold Soirée", "Parisian Patisserie", "Moonlight Masquerade", "Disco Fever", "Cherry Blossom Party", "Ocean Breeze", "Midnight Garden", "Champagne Toast", "Polaroid Memories", "Sweet Peony", "Tropical Paradise", "Starlight Wishes", "Lavender Dream", "Black Tie Birthday", "Retro Arcade"],
  graduation: ["New Chapter", "Classic Diploma", "Golden Future", "Modern Graduate", "Navy Honor", "Floral Congrats", "The Big Moment", "Editorial Class", "Ivy League", "Modern Blueprint", "Champagne Graduate", "Future in Motion", "Midnight Scholar", "Ivory Laureate", "Campus Memories", "Minimal Degree", "Royal Academia", "Sunrise Horizon", "Botanical Graduate", "The Last Bell", "Black Tie Graduate", "Crimson Legacy", "Blue Hour", "Lavender Dreams", "Architecture of Success", "Polaroid Memories", "The Honors Edition", "Emerald Scholar", "Sunset Journey", "Minimal Monogram", "Starlight Future", "Vintage Yearbook", "Pearl & Laurel", "Digital Future", "Garden of Dreams", "The Final Chapter", "Celestial Graduate"],
  anniversary: ["Golden Years", "Our Story", "Timeless Love", "Silver Memories", "Modern Milestone", "Rose Romance", "Forever Us", "Champagne Notes", "Modern Heirloom", "Olive & Ivory", "The Memory Edit", "Candlelight Years", "Pearl Anniversary", "Sakura Memories", "Velvet Evening", "Golden Timeline", "The Love Archive", "Silver Jubilee", "Ruby Romance", "Midnight Promise", "Blush Keepsake", "Evergreen Vows", "Crystal Milestone", "Vintage Postcard", "Sunset Together", "Marble Memories", "Garden of Us", "Starlit Years", "Heritage Celebration", "Champagne Anniversary", "Blue Hour Memories", "Forever Begins Again", "The Signature Years", "Rosewood Chronicle", "Celestial Together", "Timeless Chapter", "Diamond Jubilee"],
  event: ["Conference", "Gala Night", "Creative Meetup", "Tech Summit", "Workshop", "Festival", "Formal Reception", "Monochrome Forum", "Electric Culture", "Editorial Summit", "Soft Geometry", "After Hours", "Product Launch", "Networking Night", "Award Ceremony", "Business Forum", "Startup Demo Day", "Music Showcase", "Art Exhibition", "Charity Fundraiser", "Food & Wine Festival", "Corporate Anniversary", "Leadership Summit", "University Open Day", "Hackathon Arena", "Panel Discussion", "Fashion Runway", "Movie Premiere", "Sports Banquet", "Cultural Night", "Community Meetup", "Science Symposium", "Press Conference", "VIP Reception", "Outdoor Cinema", "Annual Town Hall", "Black Tie Summit"],
  congratulations: ["Golden Achievement", "You Did It!", "Proud of You", "Champagne Success", "Bright Future", "A Star Is Born", "Royal Laurel", "Confetti Celebration", "Emerald Milestone", "Blue Horizon", "Elegant Congratulations", "Modern Success", "New Heights", "Bloom & Shine", "The Big Win", "Silver Prestige", "Sunrise of Success", "Bold & Brilliant", "Pearl Excellence", "Trophy Moment", "Career Milestone", "Grand Applause", "Forever Inspiring", "The Celebration Edit", "Botanical Congratulations", "Champagne Cheers", "Modern Confetti", "Proud Moment", "Floral Applause", "Golden Script", "Minimal Joy", "Retro Celebration", "Starlight Congrats", "Pearl Achievement", "The Good News Gazette", "Sunflower Wishes", "Royal Blue Toast"],
};

const templates: Template[] = categories.flatMap((category) =>
  names[category.id].slice(0, category.id === "wedding" ? 50 : 37).map((name, index) => ({
    id: category.id === "wedding" && index < 6 ? "W0" + (index + 1) : category.id + "-" + (index + 1),
    category: category.id,
    name,
    description: category.subtitle + " · " + name,
    style: index,
    palette: palettes[index % palettes.length][0],
    premium: true,
    featured: index === 0 || index === 3 || index === 6 || (category.id === "birthday" && [9, 12, 15, 18, 22, 24, 26, 28, 30, 32, 35, 38, 40, 42, 44, 46, 48].includes(index)) || (category.id === "congratulations" && [1, 5, 8, 10, 13, 16, 18, 20, 24, 27, 29, 33, 36, 39, 42, 45, 48].includes(index)) || (category.id === "anniversary" && [2, 7, 10, 12, 16, 18, 22, 25, 28, 31, 34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97, 100, 103, 106, 109, 112, 115, 118].includes(index)),
    weddingMode: category.id === "wedding" ? "vertical" : undefined,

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

const EDITOR_PAGES = [
  {number:1,label:"Cô dâu, chú rể"},
  {number:2,label:"Hai bên gia đình"},
  {number:3,label:"Thời gian & địa điểm"},
  {number:4,label:"Lời mời & cảm ơn"},
  {number:5,label:"Hành trình & lịch trình"},
  {number:6,label:"Lời chúc & xác nhận"},
  {number:7,label:"Hộp quà mừng"}
] as const;
function getEditorPageForField(key:string, category:string):number {
  const k=key.toLowerCase();
  if(category==="wedding"){
    if(/^(bride|groom|bridebirth|groombirth|brideage|groomage|bridebio|groombio|couple|host)$/.test(k) || /bride(name|nickname|job|hometown)|groom(name|nickname|job|hometown)/.test(k)) return 1;
    if(/father|mother|family|parent|bridefamily|groomfamily|brideaddress|groomaddress/.test(k)) return 2;
    if(/date|time|lunar|venue|map|ceremony|address|location|endtime|dresscode/.test(k)) return 3;
    if(/invitation|invite|thankyou|thank_you|thanks|greeting|welcome|guestmessage|meetagain/.test(k)) return 4;
    if(/story|journey|love|memory|timeline|agenda|schedule|program|milestone|relationship|howwemet/.test(k)) return 5;
    if(/wish|blessing|rsvp|attendance|reply|guestbook|guest|closing|futuremessage|gratitude|contact|phone|email/.test(k)) return 6;
    if(/gift|bank|account|qr|donation|congratulation/.test(k)) return 7;
    if(["title","coverphoto","photo","coversubtitle","covercaption"].includes(k)) return 1;
    if(/^extraPhoto[0-9]+$/i.test(key)) return 5;
    return 1;
  }
  if(["title","host","coverphoto","coversubtitle","covercaption","audio","eventname","eventtype"].includes(k)) return 1;
  if(/bride|groom|father|mother|family|recipient|sender|achievement|milestone|organizer|person|name|age|birth|zodiac|hometown|school|university|degree|major|student|graduate|class|course|company|speaker|performer/.test(k)) return 2;
  if(/date|time|lunar|venue|map|ceremony|dresscode|address|location|endtime/.test(k)) return 3;
  if(/story|intro|quote|message|memory|gratitude|thankyou|future|caption|highlight|description|bio/.test(k)) return 4;
  if(/timeline|agenda|schedule|program|speaker|activity|session/.test(k)) return 5;
  if(/photo|portrait|gallery|video|album|image|extra/.test(k)) return 5;
  if(/rsvp|guestlist|contact|phone|email|qr|bank|account|gift|registration|ticket|capacity|social/.test(k)) return 7;
  return 4;
}

const extras: Field[] = [
  { key: "coverPhoto", label: "Ảnh bìa", placeholder: "Chọn ảnh bìa từ thư viện" },
  { key: "photo", label: "Ảnh chính bên trong thiệp", placeholder: "Chọn ảnh chính từ thư viện" },
  ...Array.from({ length: 10 }, (_, index) => ({ key: "extraPhoto" + (index + 1), label: "Ảnh phụ " + (index + 1), placeholder: "Chọn ảnh từ thư viện" })),
  { key: "video", label: "Video giới thiệu (1 video)", placeholder: "Chọn video từ thư viện" },
  { key: "audio", label: "Nhạc nền (URL audio)", placeholder: "https://..." },
  { key: "contact", label: "Thông tin liên hệ / RSVP", placeholder: "Số điện thoại, email..." },
  { key: "guestList", label: "Danh sách khách / nhóm nhận thiệp (nếu cần)", placeholder: "Tên khách hoặc nhóm khách..." },
  { key: "coverCaption", label: "Dòng chữ nhỏ trên bìa", placeholder: "At this moment" },
  { key: "coverSubtitle", label: "Thông điệp dưới tiêu đề", placeholder: "love and being loved happen at the same time" },
  { key: "giftUrl", label: "Liên kết quà mừng", placeholder: "https://..." },
];

const EDITOR_COPY: Record<string, { title: string; host: string; intro: string }> = {
 wedding:{title:"Tên thiệp / tiêu đề ngày cưới",host:"Tên cô dâu & chú rể",intro:"Thông tin hai gia đình, nghi lễ, địa điểm, câu chuyện tình yêu và xác nhận tham dự."},
 birthday:{title:"Tiêu đề buổi sinh nhật",host:"Tên chủ tiệc / người tổ chức",intro:"Thông tin người mừng sinh nhật, thời gian, địa điểm, chủ đề và lời nhắn."},
 graduation:{title:"Tiêu đề lễ tốt nghiệp",host:"Tên tân cử nhân / người mời",intro:"Thông tin trường lớp, thành tựu, lịch trình, album và lời tri ân."},
 anniversary:{title:"Tiêu đề dịp kỷ niệm",host:"Tên cá nhân / cặp đôi / tổ chức",intro:"Cột mốc, hành trình, khách mời, chương trình và lời cảm ơn."},
 event:{title:"Tên sự kiện / tiêu đề thư mời",host:"Đơn vị / ban tổ chức",intro:"Thông tin chương trình, diễn giả, agenda, đăng ký, vé và địa điểm."},
 congratulations:{title:"Tiêu đề lời chúc mừng",host:"Người gửi lời chúc",intro:"Người nhận, thành tựu, dấu mốc, lời chúc và thông tin buổi lễ."},
};
const MULTILINE_FIELDS = new Set(["story","timeline","guest","intro","gratitude","futureMessage","agenda","message","quote","memoryHighlights","storyHighlight"]);
const FIELD_HELP: Record<string,string> = {date:"Chọn ngày diễn ra sự kiện.",time:"Nhập giờ địa phương, ví dụ 18:30.",lunarDate:"Có thể ghi thêm ngày âm lịch.",photo:"Ảnh chính làm điểm nhấn của thiệp.",gallery:"Album ảnh: JPG, PNG hoặc WebP.",timeline:"Mỗi dòng theo định dạng: Giờ | Hoạt động.",agenda:"Mỗi dòng theo định dạng: Giờ | Nội dung chương trình.",mapUrl:"Dán liên kết Chia sẻ từ Google Maps.",brideQr:"Mã QR nhận mừng cưới của cô dâu.",groomQr:"Mã QR nhận mừng cưới của chú rể.",audio:"Có thể tải nhạc nền từ thiết bị."};
function fieldSection(category:string,key:string):string {
 const groups:Record<string,Array<[string,string[]]>>={
 wedding:[["Cô dâu, chú rể & gia đình",["bride","groom","brideFather","brideMother","groomFather","groomMother","family"]],["Nghi lễ & thời gian",["ceremony","date","lunarDate","time","anniversaryDate"]],["Câu chuyện & lời mời",["story","guest"]],["Địa điểm & chương trình",["venueName","venue","mapUrl","dressCode","timeline"]],["Ảnh & kỷ vật",["photo","gallery"]],["Quà mừng & liên hệ",["brideBank","brideAccount","brideAccountName","brideQr","groomBank","groomAccount","groomAccountName","groomQr"]]],
 birthday:[["Nhân vật chính",["celebrant","age","theme","photo"]],["Thời gian & địa điểm",["date","time","venueName","venue","mapUrl"]],["Album & lời nhắn",["gallery","story","guest"]],["Liên hệ",["contactName","contactPhone"]]],
 graduation:[["Tân cử nhân & thành tựu",["graduate","school","degree","slogan"]],["Thời gian & địa điểm",["date","time","venue","mapUrl"]],["Chương trình buổi lễ",["intro","timeline"]],["Ảnh hành trình",["photo","photo2","photo3"]],["Tri ân & lời nhắn",["gratitude","futureMessage"]]],
 anniversary:[["Dịp kỷ niệm & nhân vật",["couple","milestone","yearsTogether","celebrationType","anniversaryDate"]],["Dấu mốc & câu chuyện",["storyHighlight","memoryHighlights","quote","message"]],["Thời gian & địa điểm",["date","time","venueName","venue","mapUrl"]],["Khách mời & chương trình",["guestRole","tableNumber","dressCode","intro","timeline"]],["Album & liên hệ",["photo","photo2","photo3","gallery","video","contact","rsvpDeadline","audio"]]],
 event:[["Sự kiện & ban tổ chức",["eventName","organizer","eventType","speaker"]],["Thời gian & địa điểm",["date","time","endTime","venueName","venue","mapUrl"]],["Nội dung chương trình",["agenda","dressCode","guest"]],["Đăng ký & vé",["registrationUrl","ticketType","capacity","rsvpDeadline"]],["Truyền thông & liên hệ",["photo","audio","contact","socialLink"]]],
 congratulations:[["Người nhận & thành tựu",["recipient","achievement","milestone"]],["Người gửi & thời gian",["sender","date","time"]],["Địa điểm & kỷ niệm",["venue","photo","gallery"]],["Lời chúc & liên hệ",["message","contact","audio"]]]
 };
 return groups[category]?.find(([,keys])=>keys.includes(key))?.[0]||"Thông tin bổ sung";
}
const INVITATION_EFFECTS = [{"id":"petals","name":"Cánh hoa rơi","glyph":"🌸","kind":"fall"},{"id":"rose","name":"Hoa hồng nở","glyph":"🌹","kind":"fall"},{"id":"leaves","name":"Lá mùa thu","glyph":"🍂","kind":"fall"},{"id":"butterfly","name":"Bướm bay","glyph":"🦋","kind":"glide"},{"id":"birds","name":"Chim én bay","glyph":"🐦","kind":"glide"},{"id":"doves","name":"Chim bồ câu","glyph":"🕊️","kind":"glide"},{"id":"hearts","name":"Trái tim bay","glyph":"♡","kind":"rise"},{"id":"kiss","name":"Dấu son môi","glyph":"💋","kind":"sparkle"},{"id":"rings","name":"Nhẫn cưới","glyph":"💍","kind":"sparkle"},{"id":"gold-dust","name":"Bụi vàng","glyph":"✨","kind":"sparkle"},{"id":"ribbons","name":"Ruy-băng","glyph":"🎀","kind":"fall"},{"id":"envelope","name":"Phong thư","glyph":"💌","kind":"glide"},{"id":"coins","name":"Đồng xu","glyph":"🪙","kind":"fall"},{"id":"ingots","name":"Thỏi vàng","glyph":"金","kind":"rise"},{"id":"lanterns","name":"Đèn lồng","glyph":"🏮","kind":"glide"},{"id":"red-envelopes","name":"Bao lì xì","glyph":"🧧","kind":"fall"},{"id":"peach","name":"Hoa đào","glyph":"🌸","kind":"fall"},{"id":"apricot","name":"Hoa mai","glyph":"🌼","kind":"fall"},{"id":"firecrackers","name":"Pháo Tết","glyph":"🧨","kind":"burst"},{"id":"zodiac","name":"Linh vật con giáp","glyph":"🐉","kind":"glide"},{"id":"confetti","name":"Pháo giấy","glyph":"🎊","kind":"burst"},{"id":"balloons","name":"Bóng bay","glyph":"🎈","kind":"rise"},{"id":"party","name":"Kèn tiệc","glyph":"🥳","kind":"burst"},{"id":"cake","name":"Bánh sinh nhật","glyph":"🎂","kind":"rise"},{"id":"candles","name":"Nến lung linh","glyph":"🕯️","kind":"sparkle"},{"id":"teddy","name":"Gấu bông","glyph":"🧸","kind":"glide"},{"id":"bubbles","name":"Bong bóng","glyph":"🫧","kind":"rise"},{"id":"plane","name":"Máy bay giấy","glyph":"🛩️","kind":"glide"},{"id":"cap","name":"Mũ tốt nghiệp","glyph":"🎓","kind":"rise"},{"id":"diploma","name":"Bằng tốt nghiệp","glyph":"📜","kind":"fall"},{"id":"books","name":"Trang sách","glyph":"📖","kind":"glide"},{"id":"champagne","name":"Champagne","glyph":"🥂","kind":"glide"},{"id":"keys","name":"Chùm chìa khóa","glyph":"🔑","kind":"rise"},{"id":"snow","name":"Bông tuyết","glyph":"❄️","kind":"fall"},{"id":"reindeer","name":"Tuần lộc","glyph":"🦌","kind":"glide"},{"id":"bats","name":"Dơi Halloween","glyph":"🦇","kind":"glide"},{"id":"pumpkin","name":"Bí ngô","glyph":"🎃","kind":"sparkle"},{"id":"stars","name":"Sao lấp lánh","glyph":"⭐","kind":"sparkle"},{"id":"fireflies","name":"Đom đóm phát sáng","glyph":"✨","kind":"glide"},{"id":"feathers","name":"Lông vũ bay","glyph":"🪶","kind":"fall"},{"id":"rainbow","name":"Cầu vồng","glyph":"🌈","kind":"rise"},{"id":"snowman","name":"Người tuyết","glyph":"⛄","kind":"fall"},{"id":"christmas-tree","name":"Cây thông Noel","glyph":"🎄","kind":"sparkle"},{"id":"gift-box","name":"Hộp quà","glyph":"🎁","kind":"rise"},{"id":"music-notes","name":"Nốt nhạc","glyph":"🎵","kind":"glide"},{"id":"sparkler","name":"Que pháo sáng","glyph":"🎇","kind":"burst"},{"id":"medals","name":"Huy chương","glyph":"🏅","kind":"rise"},{"id":"trophy","name":"Cúp chiến thắng","glyph":"🏆","kind":"sparkle"},{"id":"clover","name":"Cỏ bốn lá","glyph":"🍀","kind":"fall"},{"id":"seashells","name":"Vỏ sò biển","glyph":"🐚","kind":"glide"}] as const;

async function compressImageToDataUrl(file: File): Promise<string> {
  if (file.size > 8 * 1024 * 1024) throw new Error("Ảnh gốc vượt quá 8 MB.");
  if (typeof createImageBitmap !== "function") {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Không đọc được ảnh."));
      reader.onerror = () => reject(new Error("Không đọc được ảnh."));
      reader.readAsDataURL(file);
    });
  }
  const bitmap = await createImageBitmap(file);
  try {
    const maxEdge = 1280;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Không thể xử lý ảnh.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Không thể nén ảnh.")), "image/webp", 0.72));
    if (blob.size > 700 * 1024) {
      blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Không thể nén ảnh.")), "image/webp", 0.56));
    }
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Không thể đọc ảnh sau khi nén."));
      reader.onerror = () => reject(new Error("Không thể đọc ảnh sau khi nén."));
      reader.readAsDataURL(blob);
    });
  } finally {
    bitmap.close();
  }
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
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [packageFilter, setPackageFilter] = useState<"all" | "basic" | "premium">("all");
  const [serviceBannerVisible, setServiceBannerVisible] = useState(true);
  const [ledLayout, setLedLayout] = useState<"triple" | "wide" | "single">("triple");
  const [previewOpened, setPreviewOpened] = useState(false);
  const [openingEffect, setOpeningEffect] = useState<"cover"|"voice"|"envelope"|"love-letter"|"intro"|"curtain"|"sliding-door"|"animated-photo"|"photobooth"|"none">("cover");
  const [imageFrameStyle, setImageFrameStyle] = useState<"none" | "white" | "polaroid" | "gold">("white");
  const [imageTilt, setImageTilt] = useState<"none" | "left" | "right" | "alternating">("alternating");
  const [imageOffsetX, setImageOffsetX] = useState(0);
  const [imageOffsetY, setImageOffsetY] = useState(0);
  const [imageArrangement, setImageArrangement] = useState<"normal" | "stack">("stack");
  const [particleEffectsEnabled, setParticleEffectsEnabled] = useState(true);
  const [particleIntensity, setParticleIntensity] = useState<"low" | "medium" | "high">("medium");
  const [particleMotion, setParticleMotion] = useState<"auto" | "fall" | "rise" | "burst" | "glide" | "sparkle">("auto");
  const [particleTrigger, setParticleTrigger] = useState<"always" | "open">("always");
  const [particleSpeed, setParticleSpeed] = useState(1);
  const [particleTheme, setParticleTheme] = useState<"auto" | "petals" | "love" | "gold" | "celebration" | "snow" | "tet" | "nature" | "ocean" | "halloween">("auto");
  const [tapBurst, setTapBurst] = useState<{ x: number; y: number; id: number } | null>(null);
  const [selectedEffects, setSelectedEffects] = useState<string[]>([]);
  const [textAlign, setTextAlign] = useState<"center" | "left" | "right">("center");
  const [layoutMode, setLayoutMode] = useState<"classic" | "editorial" | "compact" | "save-date">("save-date");
  const [weddingMode, setWeddingMode] = useState<WeddingMode>("vertical");
  const [graduationLayout, setGraduationLayout] = useState<"classic" | "yearbook" | "ticket" | "cinematic" | "editorial">("classic");
  const [autoScroll, setAutoScroll] = useState(false);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const [fontScale, setFontScale] = useState(1);
  const [activeTool, setActiveTool] = useState("text");
  const [musicTab,setMusicTab]=useState<"library"|"mine">("library");
  const [musicFilter,setMusicFilter]=useState<"Tất cả"|"Nhạc ngoại"|"V-POP">("Tất cả");
  const [musicSearch,setMusicSearch]=useState("");
  const [musicTrackName,setMusicTrackName]=useState("May Mắn / 有幸 - Nhậm Nhiên");
  const [musicPreviewPlaying,setMusicPreviewPlaying]=useState(false);
  const [musicLoopEnabled,setMusicLoopEnabled]=useState(false);
  const [musicShuffleEnabled,setMusicShuffleEnabled]=useState(false);
  const musicPreviewRef=useRef<HTMLAudioElement>(null);
\n  const [templateShelfCategory,setTemplateShelfCategory]=useState<TemplateShelfCategory>("Tất cả");\n  const [favoriteTemplateIds,setFavoriteTemplateIds]=useState<string[]>([]);\n  const [templateShelfNotice,setTemplateShelfNotice]=useState("");
  const [blockCategory,setBlockCategory] = useState<"Tất cả"|InvitationBlockCategory>("Tất cả");
  const [insertedBlocks,setInsertedBlocks] = useState<InsertedInvitationBlock[]>([]);
  const [blockNotice,setBlockNotice] = useState("");
  const [widgetCategory,setWidgetCategory] = useState<"Tất cả"|InvitationWidgetCategory>("Tất cả");
  const [insertedWidgets,setInsertedWidgets] = useState<InsertedInvitationWidget[]>([]);
  const [widgetNotice,setWidgetNotice] = useState("");
  const [customWidgetAnswer,setCustomWidgetAnswer] = useState("");
  const [guestbookEntries,setGuestbookEntries] = useState<string[]>([]);
  const [guestbookDraft,setGuestbookDraft] = useState("");
  const [widgetSlideIndex,setWidgetSlideIndex] = useState<Record<string,number>>({});
  const insertInvitationWidget = (widgetId:string) => {
    const widget=INVITATION_WIDGETS.find(item=>item.id===widgetId);
    if(!widget)return;
    if(insertedWidgets.some(item=>item.widgetId===widgetId)){
      setWidgetNotice("Gói Miễn phí chỉ cho phép thêm tiện ích “"+widget.name+"” một lần trong mỗi thiệp.");
      return;
    }
    setInsertedWidgets(current=>[...current,{instanceId:"widget-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),widgetId}]);
    setWidgetNotice("Đã thêm tiện ích “"+widget.name+"” vào thiệp.");
  };
  const [selectedCanvasItem, setSelectedCanvasItem] = useState<{key:string;kind:"text"|"image"|"shape"|"graphic";label:string}|null>(null);
  const [graphicCategory,setGraphicCategory]=useState<"Tất cả"|GraphicCategory>("Tất cả");
  const [expandedGraphicCategories,setExpandedGraphicCategories]=useState<GraphicCategory[]>([]);
  const [insertedGraphics,setInsertedGraphics]=useState<InsertedGraphic[]>([]);
  const [graphicNotice,setGraphicNotice]=useState("");
  const insertGraphic=(stickerId:string,dropPoint?:{x:number;y:number})=>{const sticker=GRAPHIC_STICKERS.find(item=>item.id===stickerId);if(!sticker)return;const id="graphic-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);pushCanvasHistory();setInsertedGraphics(old=>[...old,{id,stickerId}]);if(dropPoint){const card=previewScrollRef.current?.querySelector(".preview-card");const rect=card?.getBoundingClientRect();if(rect)setCanvasPositions(old=>({...old,[id]:{x:dropPoint.x-rect.left-rect.width/2,y:dropPoint.y-rect.top-rect.height*.18}}));}setSelectedCanvasItem({key:id,kind:"graphic",label:sticker.name});setActiveTool("graphics");setGraphicNotice("Đã thêm "+sticker.name+" vào thiệp. Kéo sticker đến vị trí phù hợp trên canvas.");};
  const [canvasShapes,setCanvasShapes] = useState<CanvasShape[]>([]);
  const [shapeColor,setShapeColor] = useState("#c58b68");
  const [shapeWidth,setShapeWidth] = useState(180);
  const [shapeHeight,setShapeHeight] = useState(90);
  const [shapeNotice,setShapeNotice] = useState("");
  const insertCanvasShape=(type:CanvasShapeType)=>{const id="shape-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);const shape:CanvasShape={id,type,color:shapeColor,width:type==="line"?220:shapeWidth,height:type==="line"?3:type==="square"||type==="circle"?Math.min(shapeWidth,shapeHeight):shapeHeight};pushCanvasHistory();setCanvasShapes(current=>[...current,shape]);setSelectedCanvasItem({key:id,kind:"shape",label:({line:"Đường kẻ",rectangle:"Hình chữ nhật",square:"Hình vuông",circle:"Hình tròn",triangle:"Tam giác"} as Record<CanvasShapeType,string>)[type]});setActiveTool("shapes");setShapeNotice("Đã thêm hình dạng vào thiệp. Kéo trực tiếp trên canvas để di chuyển.");};
  const insertInvitationBlock = (templateId:string) => {
    const template=INVITATION_BLOCK_TEMPLATES.find(item=>item.id===templateId);
    if(!template)return;
    if(template.premium){setBlockNotice("Khối này thuộc thư viện trả phí. Hiện CART chưa tích hợp thanh toán/mở khóa Premium.");return;}
    setInsertedBlocks(current=>[...current,{instanceId:"block-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),templateId}]);
    setBlockNotice("Đã thêm “"+template.name+"” vào cuối nội dung thiệp.");
  };

  useEffect(()=>{try{const saved=window.localStorage.getItem("cart-favorite-templates");if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))setFavoriteTemplateIds(parsed.filter((id):id is string=>typeof id==="string"));}}catch{}},[]);
  useEffect(()=>{try{window.localStorage.setItem("cart-favorite-templates",JSON.stringify(favoriteTemplateIds));}catch{}},[favoriteTemplateIds]);
  const toggleFavoriteTemplate=(id:string)=>setFavoriteTemplateIds(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id]);
  const templateShelfItems=templates.filter(item=>{
    if(templateShelfCategory==="Yêu thích")return favoriteTemplateIds.includes(item.id);
    if(templateShelfCategory==="Tất cả")return true;
    if(templateShelfCategory==="Thiệp cưới")return item.category==="wedding"||item.category==="engagement";
    if(templateShelfCategory==="Thiệp sinh nhật")return item.category==="birthday"||item.category==="first-birthday";
    if(templateShelfCategory==="Thiệp tốt nghiệp")return item.category==="graduation";
    if(templateShelfCategory==="Sự kiện")return item.category==="event"||item.category==="grand-opening";
    if(templateShelfCategory==="Kỷ niệm")return item.category==="anniversary";
    if(templateShelfCategory==="Lời chúc")return item.category==="congratulations"||item.category==="longevity";
    return item.category==="housewarming";
  });
  const applyTemplateToCurrent=(template:Template)=>{
    if(!selected)return;
    if(template.premium){setTemplateShelfNotice("Mẫu này thuộc gói Trả phí. Hiện CART chưa tích hợp thanh toán/mở khóa Premium.");return;}
    setSelected(template);
    setLayoutMode(template.category==="wedding"?"save-date":template.category==="graduation"?"editorial":"classic");
    setGraduationLayout("editorial");
    setEditorBackground(template.palette);
    setInvitationTextStyles(DEFAULT_INVITATION_TEXT_STYLES);
    setWeddingTextStyles(DEFAULT_WEDDING_TEXT_STYLES);
    setCanvasPositions({});setCanvasRotations({});setCanvasLayers({});setCanvasShapes([]);setInsertedGraphics([]);
    setInsertedBlocks([]);setInsertedWidgets([]);
    setSelectedCanvasItem(null);
    setDesignName(template.name+" · "+template.id.toUpperCase());
    setTemplateShelfNotice("Đã áp dụng mẫu mới. Tên, ngày cưới, địa điểm và nội dung sự kiện được giữ nguyên; bố cục, phong cách và các khối chèn thêm đã được làm mới.");
  };
  const selectedCanvasElementRef = useRef<HTMLElement|null>(null);
  const canvasDragRef = useRef<{key:string;startX:number;startY:number;originX:number;originY:number;x:number;y:number;element:HTMLElement}|null>(null);
  const [canvasPositions, setCanvasPositions] = useState<Record<string,{x:number;y:number}>>({});
  const [canvasItemWidth, setCanvasItemWidth] = useState(240);
  const [canvasRotations, setCanvasRotations] = useState<Record<string,number>>({});
  const [canvasLayers, setCanvasLayers] = useState<Record<string,number>>({});
  const [canvasHidden, setCanvasHidden] = useState<Record<string,boolean>>({});
  const [canvasLocked, setCanvasLocked] = useState<Record<string,boolean>>({});
  const [canvasLayerItems,setCanvasLayerItems] = useState<Array<{key:string;kind:"text"|"image"|"shape";label:string}>>([]);
  type CanvasHistorySnapshot = {values:Record<string,string>;positions:Record<string,{x:number;y:number}>;rotations:Record<string,number>;layers:Record<string,number>;hidden:Record<string,boolean>;locked:Record<string,boolean>;shapes:CanvasShape[];graphics:InsertedGraphic[]};
  const canvasHistoryRef = useRef<{past:CanvasHistorySnapshot[];future:CanvasHistorySnapshot[]}>({past:[],future:[]});
  const [historyRevision,setHistoryRevision] = useState(0);
  const captureCanvasSnapshot = ():CanvasHistorySnapshot => ({values:{...values},positions:{...canvasPositions},rotations:{...canvasRotations},layers:{...canvasLayers},hidden:{...canvasHidden},locked:{...canvasLocked},shapes:[...canvasShapes],graphics:[...insertedGraphics]});
  const pushCanvasHistory = () => {const history=canvasHistoryRef.current;history.past=[...history.past.slice(-49),captureCanvasSnapshot()];history.future=[];setHistoryRevision(v=>v+1);};
  const undoCanvas = () => {const history=canvasHistoryRef.current;if(!history.past.length)return;const current=captureCanvasSnapshot();const previous=history.past[history.past.length-1];history.past=history.past.slice(0,-1);history.future=[current,...history.future];setValues(previous.values);setCanvasPositions(previous.positions);setCanvasRotations(previous.rotations);setCanvasLayers(previous.layers);setCanvasHidden(previous.hidden);setCanvasLocked(previous.locked);setCanvasShapes(previous.shapes);setInsertedGraphics(previous.graphics);setHistoryRevision(v=>v+1);};
  const redoCanvas = () => {const history=canvasHistoryRef.current;if(!history.future.length)return;const current=captureCanvasSnapshot();const next=history.future[0];history.future=history.future.slice(1);history.past=[...history.past,current];setValues(next.values);setCanvasPositions(next.positions);setCanvasRotations(next.rotations);setCanvasLayers(next.layers);setCanvasHidden(next.hidden);setCanvasLocked(next.locked);setCanvasShapes(next.shapes);setInsertedGraphics(next.graphics);setHistoryRevision(v=>v+1);};
  useEffect(()=>{
    const onKeyDown=(event:KeyboardEvent)=>{
      if(!(event.metaKey||event.ctrlKey)||event.key.toLowerCase()!=="z")return;
      if((event.target as HTMLElement|null)?.closest("input,textarea,[contenteditable=true]"))return;
      event.preventDefault();
      if(event.shiftKey)redoCanvas();else undoCanvas();
    };
    window.addEventListener("keydown",onKeyDown);
    return ()=>window.removeEventListener("keydown",onKeyDown);
  },[historyRevision,selected]);

  const [editorPage, setEditorPage] = useState(1);
  const [editorFontSize, setEditorFontSize] = useState(18);
  const [editorTextColor, setEditorTextColor] = useState("#354b5e");
  const [editorFontFamily, setEditorFontFamily] = useState("inherit");
  const [editorDisplayFont, setEditorDisplayFont] = useState("Georgia, serif");
  const [weddingTextStyles, setWeddingTextStyles] = useState<WeddingTextStyles>({couple:{fontFamily:"Cormorant Garamond, serif",color:"#79545b",fontSize:1},family:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#765d55",fontSize:1},event:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#68544d",fontSize:1},message:{fontFamily:"Lora, serif",color:"#8a6269",fontSize:1},other:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#514b49",fontSize:1}});
  const [editorFontWeight, setEditorFontWeight] = useState("400");
  const [editorLineHeight,setEditorLineHeight]=useState(1.5);
  const [editorLetterSpacing,setEditorLetterSpacing]=useState(0);
  const [editorItalic,setEditorItalic]=useState(false);
  const [editorUnderline,setEditorUnderline]=useState(false);
  const [editorBackground, setEditorBackground] = useState("#fffaf3");
  const [backgroundMode,setBackgroundMode]=useState<"solid"|"gradient">("solid");
  const [backgroundTab,setBackgroundTab]=useState<"color"|"image">("color");
  const [backgroundColorA,setBackgroundColorA]=useState("#f6d8c9");
  const [backgroundColorB,setBackgroundColorB]=useState("#f7e8ed");
  const [backgroundGradientDirection,setBackgroundGradientDirection]=useState("135deg");
  const [backgroundImage,setBackgroundImage]=useState("");
  const [backgroundNotice,setBackgroundNotice]=useState("");
  const solidBackgroundPresets=["#ffffff","#F8F8F7","#f5f0e8","#171717","#6b6b6b","#b9b9b9","#f3d6d4","#e8a5a8","#d94b58","#8f2543","#e9d8f5","#a77bc8","#d9e8f4","#7fa9d1","#dcebdc","#7da887","#fff0bd","#e6b94e","#f7dfcf","#ed9a64"];
  const gradientBackgroundPresets=["linear-gradient(135deg,#f6d8c9,#f7e8ed)","linear-gradient(135deg,#c8e6ef,#d9c9f2)","linear-gradient(135deg,#d9c9f2,#f5d7e8)","linear-gradient(135deg,#f8cda9,#f6e7b9)","linear-gradient(135deg,#f5f0e8,#e8d9c8)","linear-gradient(135deg,#d7e8df,#c8dbe9)"];

  const [invitationTextStyles, setInvitationTextStyles] = useState<InvitationTextStyles>(DEFAULT_INVITATION_TEXT_STYLES);
  const [editorDecoration, setEditorDecoration] = useState("✦");
  const [editorShape, setEditorShape] = useState("rounded");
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
  const [giftDetailsOpen, setGiftDetailsOpen] = useState(false);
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

  const visibleTemplates = useMemo(() => {
    const filtered = templates.filter((template) => {
      const categoryMatch = activeCategory === "all" || template.category === activeCategory;
      const textMatch = (template.name + " " + template.description + " " + template.id).toLowerCase().includes(search.trim().toLowerCase());
      const featuredMatch = !featuredOnly || template.featured;
      const packageMatch = packageFilter === "all" || (packageFilter === "premium" && template.premium);
      return categoryMatch && textMatch && featuredMatch && packageMatch;
    });
    return filtered.sort((a, b) => {
      if (sortMode === "name") return a.name.localeCompare(b.name);
      if (sortMode === "code") return a.id.localeCompare(b.id);
      return Number(b.featured) - Number(a.featured) || a.style - b.style;
    });
  }, [activeCategory, search, sortMode, featuredOnly, packageFilter]);

  const displayedTemplates = showAllTemplates ? visibleTemplates : visibleTemplates.slice(0, 10);

  const selectedCategory = selected ? categories.find((item) => item.id === selected.category)! : null;
  const previewGuestName = guestRows.find((guest) => guest.id === previewGuestId)?.name || guestRows[0]?.name || "Quý khách";
  const personalizedGreeting = (guestName: string) => greetingTemplate.replace(/\{guestName\}/gi, guestName.trim() || "Quý khách");

  useEffect(() => {
    if (!selected) return;
    setGuestRows((old) => old.map((guest) => guest.templateId === selected.id ? guest : { ...guest, templateId: selected.id }));
  }, [selected?.id]);
  useEffect(() => {
    selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");
    selectedCanvasElementRef.current=null;
    setSelectedCanvasItem(null);
    setCanvasPositions({});
  }, [selected?.id]);

  useEffect(() => {
    if (!selected || !values.date) return;
    const timer = window.setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [selected?.id, values.date]);

  useEffect(() => {
    setBirthdayMusicPlaying(false);
    setBirthdayLikes(0);
    setBirthdayWish("");
    setBirthdayWishes([]);
  }, [selected?.id]);

  useEffect(() => {
    if (!selected) return;
    const stage = previewScrollRef.current;
    if (!stage) return;
    if (previewOpened && weddingMode === "vertical") {
      const inside = stage.querySelector<HTMLElement>(".inside-face");
      if (inside) stage.scrollTo({ top: inside.offsetTop, behavior: "smooth" });
    } else if (!previewOpened) {
      stage.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [previewOpened, weddingMode, selected?.id]);

  useEffect(() => {
    const player = birthdayAudioRef.current;
    if (!player) return;
    if (previewOpened && values.audio) void player.play().catch(() => {});
    else player.pause();
  }, [previewOpened, values.audio, selected?.id]);

  useEffect(() => {
    if (!selected || weddingMode !== "vertical" || !autoScroll) return;
    const timer = window.setInterval(() => {
      const el = previewScrollRef.current;
      if (!el) return;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) { setAutoScroll(false); return; }
      el.scrollBy({ top: 1.5, behavior: "auto" });
    }, 30);
    return () => window.clearInterval(timer);
  }, [selected, weddingMode, autoScroll]);
  useEffect(() => {
    if (!selected) return;
    const stage = previewScrollRef.current;
    const card = stage?.querySelector(".preview-card");
    if (!stage || !card) return;
    const targets = Array.from(card.querySelectorAll(".cover-face > *, .inside-face > *, .preview-card section > h1, .preview-card section > h2, .preview-card section > h3, .preview-card section > p, .preview-card section > small, .preview-card section > li, .preview-card section > figure, .preview-card section > blockquote, .preview-card section > article, .preview-card .wedding-extra-panel, .preview-card .extra-album-preview > figure, .preview-card img"));
    targets.forEach((el, index) => {
      el.classList.add("scroll-reveal-item");
      if (el.matches("img, figure img")) el.classList.add("reveal-image");
      else if (el.matches("h1, h2, h3, .cover-face h2, .inside-face h2")) el.classList.add("reveal-heading");
      else if (el.matches("figure, article, blockquote, .wedding-extra-panel, .extra-album-preview")) el.classList.add("reveal-feature");
      else if (el.matches("p, li, small")) el.classList.add("reveal-copy");
      else el.classList.add(index % 2 ? "reveal-detail-right" : "reveal-detail-left");
      el.style.setProperty("--reveal-order", String(Math.min(index % 8, 7)));
    });
    if (!("IntersectionObserver" in window)) { targets.forEach((el) => el.classList.add("scroll-revealed")); return; }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("scroll-revealed");
          observer.unobserve(entry.target);
        }
      });
    }, { root: stage, threshold: 0.12, rootMargin: "0px 0px -5% 0px" });
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [selected, previewOpened, weddingMode, layoutMode, graduationLayout]);

  const setField = (key: string, value: string) => { if(values[key]!==value)pushCanvasHistory(); setValues((old) => ({ ...old, [key]: value })); };
  function selectCanvasElement(element:HTMLElement,key:string,kind:"text"|"image"|"shape"|"graphic") {
    selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");
    element.classList.add("canvas-item-selected");
    element.dataset.canvasEditKey=key;
    selectedCanvasElementRef.current=element;
    setSelectedCanvasItem({key,kind,label:kind==="image"?"Ảnh · "+key:key});
    setActiveTool(kind==="image"?"image":kind==="graphic"?"graphics":kind==="shape"?"shapes":"text");
    if(kind==="image") setCanvasItemWidth(Math.round(element.offsetWidth||element.getBoundingClientRect().width));
    else if(kind==="shape"){const shape=canvasShapes.find(item=>item.id===key);if(shape){setShapeWidth(shape.width);setShapeHeight(shape.height);setShapeColor(shape.color);}}
    else if(kind==="graphic"){return;}
    else {
      const style=window.getComputedStyle(element);
      const channels=style.color.match(/\d+/g);
      if(channels?.length>=3) setEditorTextColor("#"+channels.slice(0,3).map(value=>Number(value).toString(16).padStart(2,"0")).join(""));
      setEditorFontSize(Math.max(10,Math.min(72,Math.round(parseFloat(style.fontSize)||18))));
      setEditorFontFamily(style.fontFamily||"inherit");
      setEditorFontWeight(style.fontWeight||"400");
      setTextAlign((["left","center","right"].includes(style.textAlign)?style.textAlign:"center") as "left"|"center"|"right");
      setEditorLineHeight(Math.max(1,Math.min(2.5,parseFloat(style.lineHeight)/Math.max(1,parseFloat(style.fontSize)||18)||1.5)));
      setEditorLetterSpacing(Math.max(-2,Math.min(12,parseFloat(style.letterSpacing)||0)));
      setEditorItalic(style.fontStyle==="italic");
      setEditorUnderline(style.textDecorationLine.includes("underline"));
    }
  }

  useEffect(()=>{
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    const found:Array<{key:string;kind:"text"|"image"|"shape"|"graphic";label:string}>=[];
    const textNodes=Array.from(card.querySelectorAll("h1,h2,h3,h4,p,span,b,strong,small,em,figcaption,li,blockquote")) as HTMLElement[];
    textNodes.forEach(node=>{
      const text=node.innerText?.trim();if(!text)return;
      const match=Object.entries(values).find(([,value])=>typeof value==="string"&&value.trim()&&value.trim()===text);
      if(match){node.dataset.canvasEditKey=match[0];found.push({key:match[0],kind:"text",label:text.slice(0,42)});}
    });
    const images=Array.from(card.querySelectorAll("img")) as HTMLImageElement[];
    images.forEach(node=>{
      const src=node.getAttribute("src")||node.src;
      const match=Object.entries(values).find(([,value])=>typeof value==="string"&&value.length>0&&(value===src||value===node.src));
      if(match){node.dataset.canvasEditKey=match[0];found.push({key:match[0],kind:"image",label:"Ảnh · "+match[0]});}
    });
    insertedGraphics.forEach(entry=>{const sticker=GRAPHIC_STICKERS.find(item=>item.id===entry.stickerId);if(sticker)found.push({key:entry.id,kind:"graphic",label:sticker.name});});
    canvasShapes.forEach(shape=>found.push({key:shape.id,kind:"shape",label:({line:"Đường kẻ",rectangle:"Hình chữ nhật",square:"Hình vuông",circle:"Hình tròn",triangle:"Tam giác"} as Record<CanvasShapeType,string>)[shape.type]}));
    const unique=new Map<string,{key:string;kind:"text"|"image"|"shape"|"graphic";label:string}>();
    found.forEach(item=>{if(!unique.has(item.key))unique.set(item.key,item);});
    setCanvasLayerItems(Array.from(unique.values()));
  },[selected,values,previewOpened,layoutMode,weddingMode,canvasShapes,insertedGraphics]);
  function handleCanvasClick(event:MouseEvent<HTMLDivElement>) {
    const target=event.target as HTMLElement;
    if(target.closest("button,a,input,textarea,select,video,iframe,[contenteditable=true]")) return;
    const graphicElement=target.closest("[data-canvas-graphic]") as HTMLElement|null;if(graphicElement){const key=graphicElement.dataset.canvasEditKey||"";selectCanvasElement(graphicElement,key,"graphic");return;}
    const shapeElement=target.closest("[data-canvas-shape]") as HTMLElement|null;if(shapeElement){const key=shapeElement.dataset.canvasEditKey||"";selectCanvasElement(shapeElement,key,"shape");return;}
    const image=target.closest("img") as HTMLImageElement|null;
    if(image){
      const src=image.getAttribute("src")||image.src;
      const match=Object.entries(values).find(([,value])=>typeof value==="string" && value.length>0 && (value===src || value===image.src));
      if(match) selectCanvasElement(image,match[0],"image");
      return;
    }
    const textElement=target.closest("h1,h2,h3,h4,p,span,b,strong,small,em,figcaption,li,blockquote") as HTMLElement|null;
    if(!textElement || !textElement.textContent?.trim()) return;
    const content=textElement.innerText.trim();
    const match=Object.entries(values).find(([,value])=>typeof value==="string" && value.trim().length>0 && value.trim()===content);
    const fallbackKeys:Record<string,string>={[selected.name]:"title","Cô dâu":"bride","Chú rể":"groom","Tên cô dâu":"bride","Tên chú rể":"groom","Tên tân cử nhân":"graduate","Happy Birthday":"title","Tên nhân vật chính":"celebrant"};
    if(match) selectCanvasElement(textElement,match[0],"text");
    else if(fallbackKeys[content]) selectCanvasElement(textElement,fallbackKeys[content],"text");
  }
  function handleCanvasDoubleClick(event:React.MouseEvent<HTMLDivElement>) {
    const target=event.target as HTMLElement;
    const editable=target.closest("[data-canvas-edit-key]") as HTMLElement|null;
    if(!editable || editable.tagName==="IMG" || !selectedCanvasItem || editable.dataset.canvasEditKey!==selectedCanvasItem.key) return;
    editable.contentEditable="true";
    editable.focus();
    const selection=window.getSelection();
    if(selection){const range=document.createRange();range.selectNodeContents(editable);range.collapse(false);selection.removeAllRanges();selection.addRange(range);}
  }
  function handleCanvasInput(event:FormEvent<HTMLDivElement>) {
    const target=event.target as HTMLElement;
    const key=target.dataset.canvasEditKey;
    if(key && target.isContentEditable) target.dataset.canvasPendingValue=target.innerText;
  }
  function handleCanvasBlur(event:FocusEvent<HTMLDivElement>) {
    const target=event.target as HTMLElement;
    const key=target.dataset.canvasEditKey;
    if(key && target.isContentEditable){setField(key,target.innerText);target.contentEditable="false";}
  }
  function handleCanvasPointerDown(event:PointerEvent<HTMLDivElement>) {
    const target=event.target as HTMLElement;
    const element=target.closest("[data-canvas-edit-key]") as HTMLElement|null;
    if(!element || !selectedCanvasItem || element.dataset.canvasEditKey!==selectedCanvasItem.key || canvasLocked[selectedCanvasItem.key] || canvasHidden[selectedCanvasItem.key] || element.isContentEditable || target.closest("button,a")) return;
    const position=canvasPositions[selectedCanvasItem.key]||{x:0,y:0};
    canvasDragRef.current={key:selectedCanvasItem.key,startX:event.clientX,startY:event.clientY,originX:position.x,originY:position.y,x:position.x,y:position.y,element};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function handleCanvasPointerMove(event:React.PointerEvent<HTMLDivElement>) {
    const drag=canvasDragRef.current;if(!drag)return;
    const card=event.currentTarget.querySelector(".preview-card") as HTMLElement|null;
    const rect=drag.element.getBoundingClientRect();
    const canvasRect=card?.getBoundingClientRect();
    let x=drag.originX+event.clientX-drag.startX,y=drag.originY+event.clientY-drag.startY;
    if(canvasRect){const centerX=rect.left+rect.width/2,centerY=rect.top+rect.height/2;const canvasCenterX=canvasRect.left+canvasRect.width/2,canvasCenterY=canvasRect.top+canvasRect.height/2;const dx=canvasCenterX-centerX,dy=canvasCenterY-centerY;if(Math.abs(dx)<7)x+=dx;if(Math.abs(dy)<7)y+=dy;}
    drag.x=x;drag.y=y;drag.element.style.translate=x+"px "+y+"px";
  }
  function handleCanvasPointerUp() {
    const drag=canvasDragRef.current;if(!drag)return;
    if(drag.x!==drag.originX || drag.y!==drag.originY)pushCanvasHistory();
    setCanvasPositions(old=>({...old,[drag.key]:{x:drag.x,y:drag.y}}));
    canvasDragRef.current=null;
  }
  useEffect(()=>{
    const element=selectedCanvasElementRef.current;
    if(!element || !selectedCanvasItem) return;
    if(selectedCanvasItem.kind==="graphic"){element.style.width="";element.style.height="";element.style.maxWidth="";}
    else if(selectedCanvasItem.kind==="shape"){const shape=canvasShapes.find(item=>item.id===selectedCanvasItem.key);if(shape){element.style.width=shape.width+"px";element.style.height=shape.height+"px";element.style.background=shape.color;}}
    else if(selectedCanvasItem.kind==="text"){
      if(editorFontSize) element.style.fontSize=editorFontSize+"px";
      if(editorTextColor) element.style.color=editorTextColor;
      if(editorFontFamily!=="inherit") element.style.fontFamily=editorFontFamily;
      element.style.fontWeight=editorFontWeight;
      element.style.textAlign=textAlign;
      element.style.lineHeight=String(editorLineHeight);
      element.style.letterSpacing=editorLetterSpacing+"px";
      element.style.fontStyle=editorItalic?"italic":"normal";
      element.style.textDecoration=editorUnderline?"underline":"none";
    } else {
      element.style.width=canvasItemWidth+"px";
      element.style.maxWidth="none";
      element.style.height="auto";
    }
  },[selectedCanvasItem,editorFontSize,editorTextColor,editorFontFamily,editorFontWeight,textAlign,editorLineHeight,editorLetterSpacing,editorItalic,editorUnderline,canvasItemWidth,canvasShapes]);
  useEffect(()=>{
    if(!selectedCanvasItem)return;
    const position=canvasPositions[selectedCanvasItem.key];
    const element=selectedCanvasElementRef.current;
    if(element && position) element.style.translate=position.x+"px "+position.y+"px";
  },[canvasPositions,selectedCanvasItem]);

  useEffect(()=>{
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]").forEach(node=>{
      const key=node.dataset.canvasEditKey||"";
      node.style.visibility=canvasHidden[key]?"hidden":"";
      node.dataset.canvasLocked=canvasLocked[key]?"true":"false";
      if(canvasLocked[key]) node.contentEditable="false";
    });
  },[canvasHidden,canvasLocked,canvasLayerItems,selected,values,previewOpened]);
  useEffect(()=>{
    const element=selectedCanvasElementRef.current;
    if(!element || !selectedCanvasItem)return;
    element.style.rotate=(canvasRotations[selectedCanvasItem.key]||0)+"deg";
    element.style.position="relative";
    element.style.zIndex=String(canvasLayers[selectedCanvasItem.key]||1);
  },[canvasRotations,canvasLayers,selectedCanvasItem]);
  const supplementalPhotos = Array.from({ length: 10 }, (_, index) => values["extraPhoto" + (index + 1)] || "");
  async function handleImageSelection(key: string, fileList: FileList | null, multiple = false) {
    if (!fileList?.length) return;
    const files = Array.from(fileList).filter((file) => file.type.startsWith("image/"));
    if (!files.length) { alert("Vui lòng chọn tệp hình ảnh."); return; }
    const existing = multiple ? (values[key] || "").split(/\r?\n/).filter(Boolean) : [];
    const remaining = multiple ? Math.max(0, 10 - existing.length) : 1;
    if (multiple && remaining === 0) { alert("Mỗi thiệp chỉ được tối đa 10 ảnh bổ sung."); return; }
    const limited = files.slice(0, multiple ? remaining : 1);
    const tooLarge = limited.find((file) => file.size > 8 * 1024 * 1024);
    if (tooLarge) { alert("Mỗi ảnh tối đa 8 MB. Vui lòng chọn ảnh nhẹ hơn."); return; }
    try {
      const dataUrls = await Promise.all(limited.map(compressImageToDataUrl));
      setField(key, multiple ? [...existing, ...dataUrls].slice(0, 10).join("\n") : dataUrls[0]);
    } catch {
      alert("Không thể tải ảnh này. Hãy thử lại với định dạng JPG, PNG hoặc WebP.");
    }
  }

  const imageLibraryItems=imageLibrary.map((src,index)=>({key:"library-"+index,src,index}));
  const [imageTargetKey,setImageTargetKey]=useState("photo");
  const [imageLibrary,setImageLibrary]=useState<string[]>([]);
  useEffect(()=>{
    if(!selected?.id)return;
    try{
      const raw=window.localStorage.getItem("cart-draft-"+selected.id);
      if(!raw){setImageLibrary([]);return;}
      const draft=JSON.parse(raw) as {imageLibrary?:unknown};
      setImageLibrary(Array.isArray(draft.imageLibrary)?draft.imageLibrary.filter((item):item is string=>typeof item==="string").slice(0,10):[]);
    }catch{setImageLibrary([]);}
  },[selected?.id]);
  async function handleImageLibraryUpload(fileList:FileList|null){
    const files=Array.from(fileList||[]).filter(file=>["image/jpeg","image/png","image/webp"].includes(file.type));
    if(!files.length){alert("Vui lòng chọn ảnh JPG, PNG hoặc WebP.");return;}
    const available=10-imageLibrary.length;
    if(available<=0){alert("Thư viện đã đủ 10 ảnh. Hãy xóa ảnh cũ trước khi tải thêm.");return;}
    if(files.length>available){alert("Thư viện chỉ còn "+available+" vị trí. Vui lòng chọn ít ảnh hơn.");return;}
    if(files.some(file=>file.size>8*1024*1024)){alert("Mỗi ảnh gốc tối đa 8 MB.");return;}
    try{
      const dataUrls=await Promise.all(files.map(compressImageToDataUrl));
      setImageLibrary(current=>[...current,...dataUrls].slice(0,10));
    }catch(error){alert(error instanceof Error?error.message:"Không thể tải hoặc nén ảnh. Hãy thử định dạng JPG, PNG hoặc WebP.");}
  }

  async function handleAudioSelection(key: string, fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    if (!(file.type.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name))) {
      alert("Vui lòng chọn tệp nhạc MP3, M4A, WAV, OGG, AAC hoặc FLAC."); return;
    }
    if (file.size > 15 * 1024 * 1024) {
      alert("Tệp nhạc tối đa 15 MB. Hãy chọn tệp nhẹ hơn."); return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Không đọc được nhạc."));
        reader.onerror = () => reject(new Error("Không đọc được nhạc."));
        reader.readAsDataURL(file);
      });
      setField(key, dataUrl);
      if(key==="audio"){setMusicTrackName(file.name.replace(/\.[^.]+$/,""));setMusicTab("mine");setMusicPreviewPlaying(false);}
    } catch {
      alert("Không thể đọc tệp nhạc này. Vui lòng thử lại.");
    }
  }

  async function handleVideoSelection(key: string, fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    if (!(file.type.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(file.name))) { alert("Vui lòng chọn video MP4, WebM, MOV hoặc M4V."); return; }
    if (file.size > 40 * 1024 * 1024) { alert("Video tối đa 40 MB."); return; }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Không đọc được video."));
        reader.onerror = () => reject(new Error("Không đọc được video."));
        reader.readAsDataURL(file);
      });
      setField(key, dataUrl);
    } catch { alert("Không thể đọc video này. Vui lòng thử lại."); }
  }

  function openGoogleMapsSearch() {
    const query = [values.venueName, values.venue].filter(Boolean).join(" ").trim();
    const url = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query || "nhà hàng địa điểm tổ chức");
    window.open(url, "_blank", "noopener,noreferrer");
  }


  function openEditor(template: Template) {
    const category = categories.find((item) => item.id === template.category)!;
    const initial: Record<string, string> = { title: category.defaultTitle, host: category.defaultHost };
    category.fields.forEach((field) => { initial[field.key] = ""; });
    extras.forEach((field) => { initial[field.key] = ""; });
    Object.assign(initial, demoByCategory[template.category] || {});
    // Nạp sẵn đủ 10 ảnh demo vào đúng 10 vị trí; tải ảnh mới ở ô nào sẽ thay đúng ảnh ô đó.
    SUPPLEMENTAL_DEMO_IMAGES.forEach((src, index) => { initial["extraPhoto" + (index + 1)] = initial["extraPhoto" + (index + 1)] || src; });
    // Ảnh demo được nạp sẵn vào từng ô; khi người dùng chọn ảnh mới, ô tương ứng sẽ được thay thế.
    initial.coverPhoto = initial.coverPhoto || initial.photo || categoryHeroImages[template.category] || "";
    setValues(initial);
    setPasswordEnabled(false);
    setPassword("");
    setHint("");
    setShowExtra(false);
    setGiftDetailsOpen(false);
    setPreviewOpened(false);
    setParticleEffectsEnabled(true);
    setParticleIntensity("medium");
    setLayoutMode(template.category === "wedding" ? "save-date" : "classic");
    setWeddingMode("vertical");
    setAutoScroll(false);
    setTextAlign("center");
    setFontScale(1);
    setEditorBackground("#fffaf3");
    setInvitationTextStyles(DEFAULT_INVITATION_TEXT_STYLES);
    setActiveTool("text"); setEditorPage(1); setSettingsTab("general"); setZoom(100);
    setDesignName(template.name + " · " + template.id.toUpperCase()); setVisibility("draft");
    setRsvpEnabled(true); setRsvpEmail(""); setRsvpDeadline(""); setRsvpReply(""); setRsvpGuestName(""); setRsvpGuestMessage("");
    setSelected(template);
  }

  function updateInvitationTextStyle(group:InvitationTextGroup, patch:Partial<InvitationTextStyle>) {
    setInvitationTextStyles(old=>({...old,[group]:{...old[group],...patch}}));
    const legacyGroup:WeddingTextGroup = group==="personOne"||group==="personTwo" ? "couple" : group==="family" ? "family" : group==="time"||group==="venue"||group==="timeline" ? "event" : group==="invitation"||group==="gallery"||group==="closing" ? "message" : "other";
    setWeddingTextStyles(old=>({...old,[legacyGroup]:{
      ...old[legacyGroup],
      fontFamily:patch.fontFamily??old[legacyGroup].fontFamily,
      color:patch.color??old[legacyGroup].color,
      fontSize:patch.fontSize!==undefined?patch.fontSize/18:old[legacyGroup].fontSize
    }}));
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
        <div className="section-heading"><div><span className="eyebrow">THE INVITATION COLLECTION</span><h2>Tìm thiết kế dành riêng cho dịp của bạn</h2><p className="section-subtitle">Từ những buổi tiệc thân mật đến ngày trọng đại — bắt đầu với một mẫu bạn yêu thích.</p></div><div className="catalog-total"><b>{displayedTemplates.length.toString().padStart(2,"0")}</b><span> / {visibleTemplates.length}<br/>MẪU ĐANG HIỆN</span></div></div>
        <div className="category-pills catalog-tabs">
          <button className={activeCategory === "all" ? "active" : ""} onClick={() => setActiveCategory("all")}>Tất cả <small>{templates.length}</small></button>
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
          {displayedTemplates.map((item) => {
            const cat = categories.find((entry) => entry.id === item.category)!;
            return <article className="template" key={item.id}>
              <span className={"template-tier " + (item.premium ? "premium" : "basic")}>{item.premium ? "♛ PREMIUM" : "BASIC"}</span>
              <button className={"template-art design design-" + (item.category === "event" ? item.style % 60 : item.category === "anniversary" ? item.style % 132 : item.style % 36) + " category-" + item.category + (item.category === "graduation" ? " graduation-style-" + (item.style % 48) : "") + (item.category === "wedding" ? " wedding-skin-w" + String(item.style + 1).padStart(2,"0") : "") + (item.category === "birthday" ? " birthday-skin-b" + String(item.style + 1).padStart(2,"0") : "") + (item.category === "anniversary" ? " anniversary-skin-a" + String(item.style + 1).padStart(2,"0") : "") + (item.category === "congratulations" ? " congratulations-skin-c" + String(item.style + (item.style > 24 ? 13 : 1)).padStart(2,"0") : "") + " variant-" + (item.style % 4) + " template-atmosphere-" + (item.style % 10)} style={{ "--paper": item.palette, "--ink": palettes[item.style % palettes.length][1] } as CSSVars} onClick={() => openEditor(item)} aria-label={"Chọn mẫu " + item.name}>
                {cat.id === "graduation" ? <div className={"graduation-mini graduation-mini-" + (item.style % 8)}><span className="graduation-mini-kicker">CLASS OF 2027 · COMMENCEMENT</span><span className="graduation-mini-symbol">{["✦","❧","✧","▦","✺","❋","◈","✳"][item.style%8]}</span><b>{item.name}</b><i>THE NEXT CHAPTER BEGINS</i><span className="graduation-mini-rule"></span><small>YOU ARE INVITED</small></div> : <><span className="design-top">{cat.name.toUpperCase()}</span><span className="design-ornament">{["✿", "❀", "✧", "❋", "❦", "✺", "❈", "◇", "✴"][item.style % 9]}</span><span className="design-title">{item.name}</span><span className="design-script">{cat.id === "wedding" || cat.id === "engagement" ? "Together with love" : cat.id === "birthday" || cat.id === "first-birthday" ? "A day to remember" : cat.id === "congratulations" ? "Wishing you every success" : cat.id === "anniversary" ? "Celebrating every moment" : "You are invited"}</span><span className="design-line"></span><span className="design-bottom">SAVE THE DATE · 2027</span></>}<span className="template-number">{String(item.style + 1).padStart(2, "0")}</span>
              </button>
              <div className="template-info"><div><div className="template-title-row"><h3>{item.name}</h3>{item.featured && <span className="template-featured">ĐỀ XUẤT</span>}</div><p>{cat.name} · Mã {item.id.toUpperCase()}</p></div><button onClick={() => openEditor(item)}>Xem & tùy chỉnh ↗</button></div>
            </article>;
          })}
          {visibleTemplates.length === 0 && <div className="empty-state">Không tìm thấy mẫu phù hợp. Thử từ khóa khác nhé.</div>}
        </div>
        {visibleTemplates.length > 10 && <div className="catalog-more-wrap"><button type="button" className="catalog-more-button" onClick={() => setShowAllTemplates((current) => !current)}>{showAllTemplates ? "Thu gọn còn 10 thiệp ↑" : `Xem thêm tất cả ${visibleTemplates.length} thiệp ↓`}</button></div>}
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
          <div className="studio-topbar"><a className="studio-brand" href="#" onClick={(e) => {e.preventDefault();closeEditor();}}>CART<span>✦</span></a><div className="studio-document"><b>{designName || selected.name}</b><small>Bản nháp · {selectedCategory.subtitle}</small></div><div className="studio-top-actions"><button className="studio-icon-button" onClick={undoCanvas} disabled={!canvasHistoryRef.current.past.length} title="Hoàn tác (Ctrl/Cmd+Z)">↶ Hoàn tác</button><button className="studio-icon-button" onClick={redoCanvas} disabled={!canvasHistoryRef.current.future.length} title="Làm lại (Ctrl/Cmd+Shift+Z)">↷ Làm lại</button><button className="studio-save" onClick={() => {try{window.localStorage.setItem("cart-draft-"+selected.id,JSON.stringify({designName,values,passwordEnabled,password,hint,layoutMode,weddingMode,textAlign,fontScale,editorFontFamily,editorDisplayFont,editorFontWeight,editorLineHeight,editorLetterSpacing,editorItalic,editorUnderline,editorBackground,backgroundMode,backgroundTab,backgroundColorA,backgroundColorB,backgroundGradientDirection,backgroundImage,invitationTextStyles,particleEffectsEnabled,particleIntensity,particleMotion,particleTrigger,particleSpeed,particleTheme,imageFrameStyle,imageTilt,imageArrangement,imageOffsetX,imageOffsetY,visibility,rsvpEnabled,rsvpEmail,rsvpDeadline,guestRows,greetingTemplate,weddingTextStyles,canvasPositions,canvasRotations,canvasLayers,canvasShapes,insertedGraphics,openingEffect,insertedBlocks,insertedWidgets,imageLibrary,musicTrackName,musicLoopEnabled,musicShuffleEnabled}));alert("Đã lưu bản nháp trên trình duyệt này.");}catch{alert("Không đủ dung lượng trình duyệt để lưu bản nháp. Hãy giảm dung lượng ảnh/âm thanh rồi thử lại.");}}}>💾 Lưu nháp</button><button className="studio-icon-button" onClick={() => setPreviewOpened(v=>!v)}>◉</button><button className="studio-publish" disabled title="Cần backend để xuất bản đường link">Xuất bản ↗</button><button className="close studio-close" onClick={closeEditor} aria-label="Đóng">×</button></div></div>
          <div className="studio-toolrail">{[["templates","▧","Mẫu"],["text","T","Chữ"],["image","▧","Hình ảnh"],["shapes","◇","Hình"],["layers","▤","Lớp"],["blocks","▦","Khối mẫu"],["graphics","✿","Đồ họa"],["effects","✧","Hiệu ứng"],["music","♫","Âm thanh"],["widgets","⊞","Tiện ích"]].map(([id,icon,label])=><button key={id} className={activeTool===id?"active":""} onClick={()=>setActiveTool(id)} title={label}><span>{icon}</span><small>{label}</small></button>)}</div>
          <div className="editor-body">
            <div className="editor-form"><div className="studio-tool-title"><span>THIẾT KẾ</span><b>{({templates:"Thư viện mẫu thiệp",text:"Nội dung chữ",image:"Thư viện hình ảnh",graphics:"Đồ họa & nền",shapes:"Hình dạng",music:"Âm thanh và nhạc nền",widgets:"Tiện ích thiệp",effects:"Hiệu ứng",layers:"Quản lý lớp",blocks:"Thư viện khối mẫu"} as Record<string,string>)[activeTool]}</b></div>
              {activeTool === "templates" && <section className="editor-template-shelf">
                <header className="template-shelf-header"><span>DESIGN COLLECTION</span><h3>Chọn mẫu thiệp</h3><p>Áp dụng phong cách mới cho toàn bộ thiệp, vẫn giữ thông tin sự kiện đã nhập.</p><b>{templateShelfItems.length} mẫu</b></header>
                <nav className="template-shelf-filters">{TEMPLATE_SHELF_CATEGORIES.map(category=><button type="button" key={category} onClick={()=>{setTemplateShelfCategory(category);setTemplateShelfNotice("");}} className={templateShelfCategory===category?"active":""}>{category}{category==="Yêu thích"?" ♥":""}</button>)}</nav>
                <div className="editor-template-grid">{templateShelfItems.map(item=>{const cat=categories.find(c=>c.id===item.category)!;const favorite=favoriteTemplateIds.includes(item.id);return <article className="editor-template-card" key={item.id}>
                  <div className={"editor-template-art editor-template-art-"+item.category+" editor-template-art-"+(item.style%8)} style={{"--template-paper":item.palette,"--template-accent":palettes[item.style%palettes.length][1]} as CSSProperties}>
                    <button type="button" className={"template-favorite-heart "+(favorite?"is-favorite":"")} onClick={()=>toggleFavoriteTemplate(item.id)} aria-label={favorite?"Bỏ yêu thích":"Thêm vào yêu thích"}>{favorite?"♥":"♡"}</button>
                    <span className="editor-template-art-kicker">{cat.subtitle}</span><span className="editor-template-art-flower">{["❀","✦","❧","✿","◇","❋","♡","✧"][item.style%8]}</span><strong>{item.name}</strong><i>{item.category==="wedding"?"Save the Date":item.category==="birthday"?"A day to remember":item.category==="graduation"?"The next chapter":item.category==="anniversary"?"Forever & always":"You are invited"}</i><small>{item.category==="wedding"?"2026 · WITH LOVE":"A SPECIAL MOMENT"}</small>
                    {item.premium&&<span className="template-premium-ribbon">TRẢ PHÍ</span>}
                  </div>
                  <div className="editor-template-card-info"><b title={item.name}>{item.name}</b><small>{cat.subtitle} · {item.id.toUpperCase()}</small><button type="button" disabled={item.premium} onClick={()=>applyTemplateToCurrent(item)}>{item.premium?"Mẫu trả phí":"Áp dụng mẫu"}</button></div>
                </article>;})}</div>
                {templateShelfItems.length===0&&<div className="template-shelf-empty">Chưa có mẫu yêu thích. Nhấn ♡ trên mẫu để lưu vào đây.</div>}
                {templateShelfNotice&&<p className="template-shelf-notice">{templateShelfNotice}</p>}
              </section>}
              {activeTool === "text" && <>
                {selectedCanvasItem?.kind==="text" && <div className="canvas-selection-inspector"><b>ĐANG CHỌN CHỮ TRÊN THIỆP</b><span>{selectedCanvasItem.label}</span><label>Nội dung · nhấp đúp vào chữ trên thiệp để sửa tại chỗ</label>{MULTILINE_FIELDS.has(selectedCanvasItem.key)?<textarea rows={3} value={values[selectedCanvasItem.key]??""} onChange={e=>setField(selectedCanvasItem.key,e.target.value)}/>:<input value={values[selectedCanvasItem.key]??""} onChange={e=>setField(selectedCanvasItem.key,e.target.value)}/>}<button type="button" className="secondary-action" onClick={()=>{selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");selectedCanvasElementRef.current=null;setSelectedCanvasItem(null);}}>Bỏ chọn</button><div className="canvas-transform-controls"><label>Góc xoay · {canvasRotations[selectedCanvasItem.key]||0}°</label><input aria-label="Xoay đối tượng đã chọn" type="range" min="-180" max="180" step="1" value={canvasRotations[selectedCanvasItem.key]||0} onPointerDown={pushCanvasHistory} onChange={e=>setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/><div className="canvas-layer-actions"><button type="button" onClick={()=>{pushCanvasHistory();setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)}));}}>Đưa lên trước ↑</button><button type="button" onClick={()=>{pushCanvasHistory();setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)}));}}>Đưa ra sau ↓</button><button type="button" onClick={()=>{pushCanvasHistory();setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:0}));setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:0,y:0}}));setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:1}));if(selectedCanvasElementRef.current)selectedCanvasElementRef.current.style.translate="0px 0px";}}>Đặt lại vị trí</button></div></div></div>}<nav className="editor-page-tabs" aria-label="Chọn trang thiệp">{EDITOR_PAGES.map(page=><button type="button" key={page.number} className={editorPage===page.number?"active":""} onClick={()=>setEditorPage(page.number)}><span>0{page.number}</span><small>{page.label}</small></button>)}</nav><div className="editor-page-heading"><b>MỤC {editorPage} · {EDITOR_PAGES[editorPage-1].label.toUpperCase()}</b><small>Chỉ hiển thị nội dung thuộc nhóm này.</small></div><section className="editor-category-intro"><span>THÔNG TIN CHÍNH CỦA THIỆP</span><p>{EDITOR_COPY[selected.category]?.intro}</p></section>
                {editorPage===1 && <><label htmlFor="inv-title">{EDITOR_COPY[selected.category]?.title}</label><input id="inv-title" value={values.title ?? ""} onChange={(e) => setField("title", e.target.value)} placeholder={selectedCategory.defaultTitle} />
                <label htmlFor="inv-host">{EDITOR_COPY[selected.category]?.host}</label><input id="inv-host" value={values.host ?? ""} onChange={(e) => setField("host", e.target.value)} placeholder={selectedCategory.defaultHost} /></>}
                <section className="editor-fields-group"><h3>NỘI DUNG & THÔNG TIN THEO MẪU</h3><p>Toàn bộ nội dung chữ của mẫu được nhập tại đây. Các trường gia đình, bố mẹ cô dâu/chú rể và nghi lễ vẫn được giữ nguyên.</p>
                  {selectedCategory.fields.filter(field => getEditorPageForField(field.key,selected.category)===editorPage && !(field.key === "coverPhoto" || field.key === "photo" || field.key === "photo2" || field.key === "photo3" || field.key === "bridePortrait" || field.key === "groomPortrait" || field.key.startsWith("extraPhoto") || field.key === "thumbnail" || /Qr|video|audio|gallery/i.test(field.key))).map(field => <div className="field" key={field.key}><label htmlFor={"field-"+field.key}>{field.label}</label>{MULTILINE_FIELDS.has(field.key) ? <textarea id={"field-"+field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={e=>setField(field.key,e.target.value)} rows={3}/> : <input id={"field-"+field.key} type={field.type || "text"} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={e=>setField(field.key,e.target.value)}/>} {FIELD_HELP[field.key] && <small>{FIELD_HELP[field.key]}</small>}</div>)}
                </section>
                <section className="editor-fields-group extra-information-group"><button type="button" className="secondary-action" onClick={() => setShowExtra(old=>!old)}>{showExtra ? "Ẩn" : "＋ Mở"} THÔNG TIN BỔ SUNG</button>
                  {showExtra && <><p>Các trường tùy chọn, không bắt buộc. Phần này được tách riêng khỏi nội dung chính.</p>{extras.filter(field=>getEditorPageForField(field.key,selected.category)===editorPage && !(selected.category === "wedding" && /^extraPhoto(?:2|3|9|10)$/.test(field.key)) && !(field.key === "coverPhoto" || field.key === "photo" || field.key.startsWith("extraPhoto") || field.key === "thumbnail" || /Qr|video|audio/i.test(field.key))).map(field=><div className="field" key={field.key}><label htmlFor={"field-"+field.key}>{field.label}</label><input id={"field-"+field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={e=>setField(field.key,e.target.value)}/></div>)}</>}
                </section>
              </>}
              {activeTool === "image" && <>
                <section className="image-design-controls">{selectedCanvasItem?.kind==="image" && <div className="canvas-selection-inspector"><b>ĐANG CHỌN ẢNH TRÊN THIỆP</b><span>{selectedCanvasItem.label}</span><label className="image-upload-button" htmlFor="replace-selected-canvas-image">▧ Thay ảnh đã chọn</label><input className="image-upload-input" id="replace-selected-canvas-image" type="file" accept="image/*" onChange={e=>{void handleImageSelection(selectedCanvasItem.key,e.currentTarget.files);e.currentTarget.value="";}}/><label>Chiều rộng ảnh · {canvasItemWidth}px</label><input type="range" min="60" max="700" value={canvasItemWidth} onPointerDown={pushCanvasHistory} onChange={e=>setCanvasItemWidth(Number(e.target.value))}/><div className="canvas-transform-controls"><label>Góc xoay · {canvasRotations[selectedCanvasItem.key]||0}°</label><input aria-label="Xoay đối tượng đã chọn" type="range" min="-180" max="180" step="1" value={canvasRotations[selectedCanvasItem.key]||0} onChange={e=>setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/><div className="canvas-layer-actions"><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)}))}>Đưa lên trước ↑</button><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)}))}>Đưa ra sau ↓</button><button type="button" onClick={()=>{setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:0}));setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:0,y:0}}));setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:1}));if(selectedCanvasElementRef.current)selectedCanvasElementRef.current.style.translate="0px 0px";}}>Đặt lại vị trí</button></div></div><button type="button" className="secondary-action" onClick={()=>{selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");selectedCanvasElementRef.current=null;setSelectedCanvasItem(null);}}>Bỏ chọn</button></div>}<nav className="editor-page-tabs" aria-label="Chọn trang thiệp">{EDITOR_PAGES.map(page=><button type="button" key={page.number} className={editorPage===page.number?"active":""} onClick={()=>setEditorPage(page.number)}><span>0{page.number}</span><small>{page.label}</small></button>)}</nav><div className="editor-page-heading"><b>TRANG {editorPage} · {EDITOR_PAGES[editorPage-1].label.toUpperCase()}</b><small>Chỉ hiển thị thông tin và ảnh thuộc trang này.</small></div><div className="image-design-heading"><b>THƯ VIỆN ẢNH</b><small>{imageLibraryItems.length} / 10 ảnh · {(imageLibraryItems.reduce((sum,item)=>sum+(item.src.length*0.75),0)/1024/1024).toFixed(2)} MB ước tính</small></div>
                  <section className="image-library-manager">
                    <label className="image-library-upload"><span>＋</span><b>Tải ảnh lên</b><small>JPG, PNG, WebP · tối đa 8 MB/ảnh · tối đa 10 ảnh</small><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{void handleImageLibraryUpload(e.currentTarget.files);e.currentTarget.value="";}}/></label>
                    <label className="image-library-target">Chọn vị trí muốn sử dụng ảnh<select value={imageTargetKey} onChange={e=>setImageTargetKey(e.target.value)}>{[{key:"coverPhoto",label:"Ảnh bìa"},{key:"photo",label:"Ảnh chính bên trong thiệp"}].map(item=><option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
                    {imageLibraryItems.length===0?<div className="image-library-empty"><span>▧</span><b>Chưa có ảnh nào</b><small>Tải ảnh lên để tạo thư viện riêng cho thiệp.</small></div>:<div className="image-library-grid">{imageLibraryItems.map((item,index)=><article className="image-library-card" key={item.key}><button type="button" className="image-library-use" onClick={()=>{pushCanvasHistory();setField(imageTargetKey,item.src);setGraphicNotice("");}} title="Dùng ảnh tại vị trí đã chọn"><img src={item.src} alt={"Ảnh thư viện "+(index+1)}/><span>Dùng ảnh</span></button><div><b>Ảnh {index+1}</b><button type="button" onClick={()=>setImageLibrary(current=>current.filter((_,i)=>i!==item.index))}>Xóa</button></div></article>)}</div>}
                    <p className="image-library-tip">Chọn ảnh trong thư viện rồi nhấn “Dùng ảnh” để thay ảnh tại vị trí đã chọn. Ảnh gốc của từng vị trí khác vẫn được giữ nguyên.</p>
                  </section>
                  <div className="image-design-heading"><b>VỊ TRÍ ẢNH TRÊN THIỆP</b><small>Thay ảnh cho từng khung độc lập bên dưới.</small></div>
                  {extras.filter(field=>!(selected.category === "wedding" && /^extraPhoto(?:2|3|9|10)$/.test(field.key)) && (field.key === "coverPhoto" || field.key === "photo" || field.key.startsWith("extraPhoto") || field.key === "thumbnail" || /Qr/i.test(field.key)) && getEditorPageForField(field.key,selected.category)===editorPage).map(field=><div className="field image-library-slot" key={field.key}><label htmlFor={"upload-extra-"+field.key}>{selected.category === "wedding" && field.key.startsWith("extraPhoto") ? ({ extraPhoto1: "Ảnh phụ 1 · Trang 3", extraPhoto2: "Ảnh phụ 2 · Trang 4 · Cô dâu", extraPhoto3: "Ảnh phụ 3 · Trang 4 · Chú rể", extraPhoto4: "Ảnh phụ 4 · Trang 5 · Ảnh phía trên", extraPhoto5: "Ảnh phụ 5 · Trang 5 · Ảnh phía dưới", extraPhoto6: "Ảnh phụ 6 · Trang 6", extraPhoto7: "Ảnh phụ 7 · Trang 6", extraPhoto8: "Ảnh phụ 8 · Trang 7 · Ảnh nền", extraPhoto9: "Ảnh phụ 9 · Cận mặt cô dâu · Hộp quà", extraPhoto10: "Ảnh phụ 10 · Cận mặt chú rể · Hộp quà" } as Record<string, string>)[field.key] || field.label : field.label}</label>{field.key.startsWith("extraPhoto") && values[field.key] && <img src={values[field.key]} alt={field.label} className="image-slot-preview" style={{width:"100%",maxHeight:150,objectFit:"cover",borderRadius:12,margin:"8px 0"}}/>}{!field.key.startsWith("extraPhoto") && <input id={"field-"+field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={e=>setField(field.key,e.target.value)}/>}<div className="image-upload-control"><label className="image-upload-button" htmlFor={"upload-extra-"+field.key}>▧ {field.key.startsWith("extraPhoto") ? "Thay ảnh này từ thiết bị" : "Chọn ảnh từ thiết bị"}</label><input className="image-upload-input" id={"upload-extra-"+field.key} type="file" accept="image/*" onChange={e=>{void handleImageSelection(field.key,e.currentTarget.files);e.currentTarget.value="";}}/><small>JPG, PNG, WebP · tối đa 8 MB · ảnh được thay đúng vị trí này</small></div></div>)}
                  {selectedCategory.fields.filter(field=>/^(gallery|brideQr|groomQr)$/i.test(field.key) && getEditorPageForField(field.key,selected.category)===editorPage).map(field=><div className="field image-library-slot" key={field.key}><label htmlFor={"field-"+field.key}>{field.label}</label><input id={"field-"+field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={e=>setField(field.key,e.target.value)}/>{values[field.key]&&!field.key.toLowerCase().includes("gallery")&&<img src={values[field.key]} alt={field.label} className="image-slot-preview" style={{width:"100%",maxHeight:150,objectFit:"cover",borderRadius:12,margin:"8px 0"}}/>}<div className="image-upload-control"><label className="image-upload-button" htmlFor={"upload-extra-"+field.key}>▧ Chọn ảnh từ thiết bị</label><input className="image-upload-input" id={"upload-extra-"+field.key} type="file" accept="image/*" multiple={field.key==="gallery"} onChange={e=>{void handleImageSelection(field.key,e.currentTarget.files,field.key==="gallery");e.currentTarget.value="";}}/><small>JPG, PNG, WebP · tối đa 8 MB mỗi ảnh</small></div></div>)}
                  {editorPage===6 && <div className="field"><label htmlFor="field-video">Video giới thiệu</label><input id="field-video" placeholder="Chọn video từ thiết bị" value={values.video ?? ""} onChange={e=>setField("video",e.target.value)}/><div className="image-upload-control"><label className="image-upload-button" htmlFor="upload-extra-video">▶ Chọn video từ thư viện</label><input className="image-upload-input" id="upload-extra-video" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v" onChange={e=>{void handleVideoSelection("video",e.currentTarget.files);e.currentTarget.value="";}}/><small>MP4, WebM, MOV, M4V · tối đa 40 MB</small>{values.video && <small>✓ Đã chọn video</small>}</div></div>}
                </section>
                <section className="image-design-controls"><b>TRANG TRÍ & BỐ TRÍ ẢNH</b><label htmlFor="image-frame-style">Kiểu viền ảnh</label><select id="image-frame-style" value={imageFrameStyle} onChange={e=>setImageFrameStyle(e.target.value as typeof imageFrameStyle)}><option value="none">Không viền</option><option value="white">Viền trắng</option><option value="polaroid">Khung Polaroid</option><option value="gold">Viền vàng sang trọng</option></select><label htmlFor="image-tilt">Góc nghiêng ảnh</label><select id="image-tilt" value={imageTilt} onChange={e=>setImageTilt(e.target.value as typeof imageTilt)}><option value="none">Thẳng</option><option value="left">Nghiêng trái</option><option value="right">Nghiêng phải</option><option value="alternating">Xen kẽ trái – phải</option></select><label htmlFor="image-offset-x">Vị trí ngang ({imageOffsetX}px)</label><input id="image-offset-x" type="range" min="-30" max="30" value={imageOffsetX} onChange={e=>setImageOffsetX(Number(e.target.value))}/><label htmlFor="image-offset-y">Vị trí dọc ({imageOffsetY}px)</label><input id="image-offset-y" type="range" min="-30" max="30" value={imageOffsetY} onChange={e=>setImageOffsetY(Number(e.target.value))}/><label htmlFor="image-arrangement">Cách sắp xếp</label><select id="image-arrangement" value={imageArrangement} onChange={e=>setImageArrangement(e.target.value as typeof imageArrangement)}><option value="normal">Ngay ngắn</option><option value="stack">Chồng lớp nghệ thuật</option></select></section>
              </>}
              {activeTool === "music" && <section className="music-manager">
                <header className="music-manager-heading"><span>BACKGROUND MUSIC</span><h3>Âm nhạc</h3><p>Chọn nhạc nền phát khi khách mở thiệp. Bạn có thể tải nhạc riêng lên và nghe thử ngay tại đây.</p></header>
                <div className="music-current-card">
                  <div className="music-current-art">♫</div>
                  <div className="music-current-meta"><small>NHẠC ĐANG DÙNG</small><b>{values.audio?musicTrackName:"Chưa chọn nhạc nền"}</b><span>{values.audio?"Âm thanh đã được gắn vào thiệp":"Chọn một bản nhạc hoặc tải file của bạn"}</span></div>
                  <button type="button" className="music-current-play" disabled={!values.audio} onClick={()=>{const player=musicPreviewRef.current;if(!player)return;if(musicPreviewPlaying){player.pause();setMusicPreviewPlaying(false);}else{void player.play().then(()=>setMusicPreviewPlaying(true)).catch(()=>setMusicPreviewPlaying(false));}}}>{musicPreviewPlaying?"Ⅱ":"▶"}</button>
                  <button type="button" className="music-remove" title="Gỡ nhạc nền" disabled={!values.audio} onClick={()=>{setField("audio","");setMusicTrackName("Chưa chọn nhạc");setMusicPreviewPlaying(false);}}>×</button>
                </div>
                <audio ref={musicPreviewRef} src={values.audio||undefined} loop={musicLoopEnabled} onEnded={()=>setMusicPreviewPlaying(false)} onPause={()=>setMusicPreviewPlaying(false)} onPlay={()=>setMusicPreviewPlaying(true)} preload="metadata"/>
                <div className="music-extra-controls"><button type="button" className={musicLoopEnabled?"active":""} onClick={()=>setMusicLoopEnabled(v=>!v)}>⟲ Lặp lại</button><button type="button" className={musicShuffleEnabled?"active":""} onClick={()=>setMusicShuffleEnabled(v=>!v)}>⤨ Phát ngẫu nhiên</button><small>Chế độ phát áp dụng khi phát nhạc xem thử.</small></div>
                <nav className="music-source-tabs"><button type="button" className={musicTab==="library"?"active":""} onClick={()=>setMusicTab("library")}>Thư viện nhạc</button><button type="button" className={musicTab==="mine"?"active":""} onClick={()=>setMusicTab("mine")}>Nhạc của tôi</button></nav>
                {musicTab==="library"?<>
                  <label className="music-search"><span>⌕</span><input value={musicSearch} onChange={e=>setMusicSearch(e.target.value)} placeholder="Tìm tên bài hát hoặc ca sĩ..."/></label>
                  <div className="music-filter-row">{(["Tất cả","Nhạc ngoại","V-POP"] as const).map(filter=><button type="button" key={filter} className={musicFilter===filter?"active":""} onClick={()=>setMusicFilter(filter)}>{filter}</button>)}</div>
                  <div className="music-track-list">{MUSIC_LIBRARY.filter(track=>(musicFilter==="Tất cả"||(musicFilter==="Nhạc ngoại"?track.category==="Nhạc ngoại":track.category==="V-POP"))&&(track.title+" "+track.artist).toLowerCase().includes(musicSearch.toLowerCase().trim())).map(track=><article className="music-track-row" key={track.id}><button type="button" className="music-track-play" disabled aria-label={"Chưa có file nghe thử "+track.title}>▶</button><div className="music-track-info"><b>{track.title}</b><span>{track.artist} · {track.category}</span></div><time>{track.duration}</time><button type="button" className="music-use-button" disabled title="Cần bổ sung file âm thanh có bản quyền cho bài này">Dùng</button></article>)}
                    {MUSIC_LIBRARY.filter(track=>(musicFilter==="Tất cả"||(musicFilter==="Nhạc ngoại"?track.category==="Nhạc ngoại":track.category==="V-POP"))&&(track.title+" "+track.artist).toLowerCase().includes(musicSearch.toLowerCase().trim())).length===0&&<p className="music-empty">Không tìm thấy bài hát phù hợp.</p>}</div>
                  <p className="music-library-note">Danh sách hiện là dữ liệu mẫu để hoàn thiện giao diện. File âm thanh thư viện và quyền sử dụng từng bản nhạc cần được bổ sung trước khi bật nghe thử / Dùng.</p>
                </>:<div className="music-my-library">
                  <label className="music-upload-drop"><span>＋</span><b>Tải nhạc từ thiết bị</b><small>MP3, M4A, WAV, OGG, AAC, FLAC · tối đa 15 MB</small><input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac" onChange={e=>{void handleAudioSelection("audio",e.currentTarget.files);e.currentTarget.value="";}}/></label>
                  {values.audio?<article className="music-track-row music-uploaded-track"><span className="music-uploaded-icon">♫</span><div className="music-track-info"><b>{musicTrackName}</b><span>Nhạc cá nhân · Đã tải lên trong bản nháp này</span></div><button type="button" className="music-use-button is-current" onClick={()=>{setMusicTab("library");setMusicPreviewPlaying(false);}}>Đang dùng</button></article>:<p className="music-empty">Bạn chưa tải lên bài nhạc nào.</p>}
                  <label className="music-url-field">Hoặc dán liên kết audio<input value={values.audio?.startsWith("data:")?"":values.audio||""} onChange={e=>{setField("audio",e.target.value);setMusicTrackName(e.target.value.split("/").pop()?.split("?")[0]||"Nhạc từ liên kết");}} placeholder="https://.../background-music.mp3"/></label>
                </div>}
                <footer className="music-manager-foot">Lưu ý: file nhạc tải lên được lưu trong dữ liệu bản nháp của trình duyệt. Hãy ưu tiên file nhẹ, chất lượng tốt và có quyền sử dụng hợp pháp.</footer>
              </section>}
              {activeTool === "text" && <section className="image-design-controls"><b>ĐỊNH DẠNG CHỮ</b><label>Cỡ chữ ({editorFontSize}px)</label><input type="range" min="10" max="48" value={editorFontSize} onChange={e=>setEditorFontSize(Number(e.target.value))}/><label>Màu chữ</label><input type="color" value={editorTextColor} onChange={e=>setEditorTextColor(e.target.value)}/><label>Kiểu chữ nội dung · dễ đọc, hỗ trợ tiếng Việt</label><select value={editorFontFamily} onChange={e=>setEditorFontFamily(e.target.value)}><option value="inherit">Theo mẫu thiệp</option><optgroup label="Sans-serif · Hiện đại"><option value="Inter, sans-serif">Inter</option><option value="Be Vietnam Pro, sans-serif">Be Vietnam Pro · Tối ưu tiếng Việt</option><option value="Montserrat, sans-serif">Montserrat</option><option value="Poppins, sans-serif">Poppins</option><option value="DM Sans, sans-serif">DM Sans</option><option value="Nunito Sans, sans-serif">Nunito Sans</option><option value="Roboto, sans-serif">Roboto</option><option value="Lato, sans-serif">Lato</option><option value="Arial, sans-serif">Arial</option></optgroup><optgroup label="Serif · Cổ điển, thanh lịch"><option value="Lora, serif">Lora</option><option value="Playfair Display, serif">Playfair Display</option><option value="Cormorant Garamond, serif">Cormorant Garamond</option><option value="Merriweather, serif">Merriweather</option><option value="Noto Serif, serif">Noto Serif</option><option value="Libre Baskerville, serif">Libre Baskerville</option><option value="Bodoni Moda, serif">Bodoni Moda</option><option value="DM Serif Display, serif">DM Serif Display</option><option value="Georgia, serif">Georgia</option><option value="Times New Roman, serif">Times New Roman</option></optgroup><optgroup label="Khác"><option value="Courier New, monospace">Courier New · Máy đánh máy</option></optgroup></select><label>Phông tên cô dâu / chú rể & tiêu đề</label><select value={editorDisplayFont} onChange={e=>setEditorDisplayFont(e.target.value)}><optgroup label="Script · Viết tay, lãng mạn"><option value="Dancing Script, cursive">Dancing Script · Mềm mại</option><option value="Great Vibes, cursive">Great Vibes · Thư pháp</option><option value="Parisienne, cursive">Parisienne · Lãng mạn</option><option value="Satisfy, cursive">Satisfy · Phóng khoáng</option><option value="Sacramento, cursive">Sacramento · Thanh mảnh</option><option value="Tangerine, cursive">Tangerine · Bay bổng</option></optgroup><optgroup label="Serif · Sang trọng"><option value="Playfair Display, serif">Playfair Display</option><option value="Cormorant Garamond, serif">Cormorant Garamond</option><option value="Bodoni Moda, serif">Bodoni Moda</option><option value="Lora, serif">Lora</option><option value="Cinzel, serif">Cinzel · Trang trọng</option><option value="DM Serif Display, serif">DM Serif Display</option><option value="Georgia, serif">Georgia</option></optgroup><optgroup label="Sans-serif · Hiện đại"><option value="Be Vietnam Pro, sans-serif">Be Vietnam Pro</option><option value="Montserrat, sans-serif">Montserrat</option><option value="Inter, sans-serif">Inter</option></optgroup></select><small className="font-vietnamese-note">Gợi ý: hãy thử tên và câu có đủ dấu “Đặng Phương Thảo – Ước mơ, hạnh phúc, yêu thương” để kiểm tra dấu tiếng Việt.</small><label>Độ đậm chữ</label><select value={editorFontWeight} onChange={e=>setEditorFontWeight(e.target.value)}><option value="300">Mỏng (Light)</option><option value="400">Thường (Regular)</option><option value="500">Vừa (Medium)</option><option value="600">Đậm vừa (Semi-bold)</option><option value="700">Đậm (Bold)</option></select><label>Căn chữ</label><select value={textAlign} onChange={e=>setTextAlign(e.target.value as typeof textAlign)}><option value="center">Giữa</option><option value="left">Trái</option><option value="right">Phải</option></select><div className="text-format-toggle-row"><button type="button" className={editorItalic?"is-active":""} onClick={()=>setEditorItalic(v=>!v)} aria-pressed={editorItalic}><i>I</i> Nghiêng</button><button type="button" className={editorUnderline?"is-active":""} onClick={()=>setEditorUnderline(v=>!v)} aria-pressed={editorUnderline}><u>U</u> Gạch chân</button></div><label>Khoảng cách dòng · {editorLineHeight.toFixed(1)}</label><input type="range" min="1" max="2.5" step="0.1" value={editorLineHeight} onChange={e=>setEditorLineHeight(Number(e.target.value))}/><label>Giãn cách ký tự · {editorLetterSpacing.toFixed(1)}px</label><input type="range" min="-1" max="8" step="0.5" value={editorLetterSpacing} onChange={e=>setEditorLetterSpacing(Number(e.target.value))}/><div className="text-readability-note"><b>Gợi ý dễ đọc</b><span>Tiêu đề: 24–36px · Nội dung: 14–18px · Nhãn thời gian: 11–13px. Tránh dùng chữ màu quá nhạt trên nền kem hoặc ảnh sáng.</span></div><label htmlFor="font-scale">Tỷ lệ cỡ chữ toàn thiệp ({Math.round(fontScale*100)}%)</label><input id="font-scale" type="range" min="0.8" max="1.3" step="0.05" value={fontScale} onChange={e=>setFontScale(Number(e.target.value))}/></section>}
              {activeTool === "text" && <section className="image-design-controls invitation-text-style-controls"><b>ĐỊNH DẠNG CHỮ THEO 7 NHÓM NỘI DUNG</b><p>Mỗi nhóm có các mục con để tùy chỉnh riêng phông chữ, màu sắc, cỡ chữ, độ đậm và căn chỉnh. Thay đổi được cập nhật trực tiếp lên bản xem trước.</p>{INVITATION_TEXT_GROUPS.map(group=><section className="invitation-text-style-group" key={group.label}><h3>{group.label}</h3>{group.groups.map(item=>{const style=invitationTextStyles[item.key];return <details className="invitation-text-style-row" key={item.key+"-"+item.label}><summary>{item.label}</summary><label>Phông chữ</label><select value={style.fontFamily} onChange={e=>updateInvitationTextStyle(item.key,{fontFamily:e.target.value})}><optgroup label="Sans-serif · Hiện đại"><option value="Be Vietnam Pro, sans-serif">Be Vietnam Pro</option><option value="Inter, sans-serif">Inter</option><option value="Montserrat, sans-serif">Montserrat</option><option value="Poppins, sans-serif">Poppins</option><option value="Arial, sans-serif">Arial</option></optgroup><optgroup label="Serif · Thanh lịch"><option value="Cormorant Garamond, serif">Cormorant Garamond</option><option value="Playfair Display, serif">Playfair Display</option><option value="Lora, serif">Lora</option><option value="Georgia, serif">Georgia</option><option value="Bodoni Moda, serif">Bodoni Moda</option></optgroup><optgroup label="Viết tay · Lãng mạn"><option value="Dancing Script, cursive">Dancing Script</option><option value="Great Vibes, cursive">Great Vibes</option><option value="Parisienne, cursive">Parisienne</option><option value="Sacramento, cursive">Sacramento</option></optgroup></select><div className="invitation-text-style-inline"><label>Màu chữ<input type="color" value={style.color} onChange={e=>updateInvitationTextStyle(item.key,{color:e.target.value})}/></label><label>Cỡ chữ · {style.fontSize}px<input type="range" min="10" max="42" value={style.fontSize} onChange={e=>updateInvitationTextStyle(item.key,{fontSize:Number(e.target.value)})}/></label></div><div className="invitation-text-style-inline"><label>Độ đậm<select value={style.fontWeight} onChange={e=>updateInvitationTextStyle(item.key,{fontWeight:e.target.value})}><option value="300">Mỏng</option><option value="400">Thường</option><option value="500">Vừa</option><option value="600">Đậm vừa</option><option value="700">Đậm</option></select></label><label>Căn chữ<select value={style.textAlign} onChange={e=>updateInvitationTextStyle(item.key,{textAlign:e.target.value as InvitationTextStyle["textAlign"]})}><option value="left">Trái</option><option value="center">Giữa</option><option value="right">Phải</option></select></label></div></details>})}</section>)}<button type="button" className="secondary-action" onClick={()=>{setInvitationTextStyles(DEFAULT_INVITATION_TEXT_STYLES);setWeddingTextStyles({couple:{fontFamily:"Cormorant Garamond, serif",color:"#79545b",fontSize:1},family:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#765d55",fontSize:1},event:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#68544d",fontSize:1},message:{fontFamily:"Lora, serif",color:"#8a6269",fontSize:1},other:{fontFamily:"Be Vietnam Pro, sans-serif",color:"#514b49",fontSize:1}})}}>↺ Đặt lại toàn bộ định dạng chữ</button></section>}
              {activeTool === "graphics" && <><section className="graphic-library"><header className="graphic-library-heading"><span>STICKER & DECORATION LIBRARY</span><h3>Đồ họa</h3><p>Bấm hoặc kéo vào thiệp để thêm. Chọn sticker trên canvas để di chuyển, xoay và sắp xếp lớp.</p><b>{insertedGraphics.length} sticker đã chèn</b></header><nav className="graphic-category-tabs" aria-label="Danh mục đồ họa">{GRAPHIC_CATEGORIES.map(category=><button type="button" key={category} className={graphicCategory===category?"active":""} onClick={()=>setGraphicCategory(category)}>{category}</button>)}</nav>{(graphicCategory==="Tất cả"?GRAPHIC_CATEGORIES.filter((category):category is GraphicCategory=>category!=="Tất cả"): [graphicCategory]).map(category=>{const items=GRAPHIC_STICKERS.filter(item=>item.category===category);const expanded=expandedGraphicCategories.includes(category)||graphicCategory!=="Tất cả";const visible=expanded?items:items.slice(0,3);return <section className="graphic-category-section" key={category}><header><b>{category}</b><span>{items.length} mẫu</span></header><div className="graphic-sticker-grid">{visible.map(sticker=><button type="button" draggable onDragStart={event=>{event.dataTransfer.setData("application/cart-graphic",sticker.id);event.dataTransfer.effectAllowed="copy";}} onClick={()=>insertGraphic(sticker.id)} key={sticker.id} title={"Thêm "+sticker.name} className={"graphic-sticker-tile graphic-style-"+sticker.style}><span style={{color:sticker.color}}>{sticker.glyph}</span><small>{sticker.name}</small></button>)}</div>{items.length>3&&graphicCategory==="Tất cả"&&<button type="button" className="graphic-see-all" onClick={()=>setExpandedGraphicCategories(old=>old.includes(category)?old.filter(item=>item!==category):[...old,category])}>{expanded?"Thu gọn":"Xem tất cả"} {expanded?"↑":"→"}</button>}</section>})}{graphicNotice&&<p className="graphic-library-notice">{graphicNotice}</p>}{selectedCanvasItem?.kind==="graphic"&&<div className="graphic-selection-tools"><b>STICKER ĐANG CHỌN</b><span>{selectedCanvasItem.label}</span><label>Góc xoay · {canvasRotations[selectedCanvasItem.key]||0}°<input type="range" min="-180" max="180" value={canvasRotations[selectedCanvasItem.key]||0} onPointerDown={pushCanvasHistory} onChange={e=>setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/></label><div className="canvas-layer-actions"><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)}))}>Đưa lên trước ↑</button><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)}))}>Đưa ra sau ↓</button><button type="button" onClick={()=>{pushCanvasHistory();setInsertedGraphics(old=>old.filter(item=>item.id!==selectedCanvasItem.key));setSelectedCanvasItem(null);}}>Xóa sticker</button></div></div>}</section><section className="image-design-controls"><b>HÌNH & KHUNG</b><label>Kiểu khung nội dung</label><select value={editorShape} onChange={e=>setEditorShape(e.target.value)}><option value="rounded">Bo góc</option><option value="circle">Viền tròn</option><option value="double">Viền kép</option><option value="none">Không khung</option></select></section>
                <section className="background-studio">
                  <header><span>CANVAS BACKGROUND</span><h3>Nền thiệp</h3><p>Tùy chỉnh màu sắc, chuyển sắc hoặc hình nền cho toàn bộ trang thiệp.</p></header>
                  <nav className="background-main-tabs"><button type="button" className={backgroundTab==="color"?"active":""} onClick={()=>setBackgroundTab("color")}>Màu nền</button><button type="button" className={backgroundTab==="image"?"active":""} onClick={()=>setBackgroundTab("image")}>Hình nền</button></nav>
                  {backgroundTab==="color"?<>
                    <div className="background-mode-tabs"><button type="button" className={backgroundMode==="solid"?"active":""} onClick={()=>setBackgroundMode("solid")}>Màu trơn</button><button type="button" className={backgroundMode==="gradient"?"active":""} onClick={()=>setBackgroundMode("gradient")}>Gradient</button></div>
                    <div className="background-current"><span className="background-current-swatch" style={{background:editorBackground}}/><span><b>{backgroundMode==="solid"?"Màu trơn":"Gradient"} · Nền đang dùng</b><small>{editorBackground.startsWith("linear-gradient")?"Chuyển sắc tùy chỉnh":editorBackground.toUpperCase()}</small></span></div>
                    {backgroundMode==="solid"?<>
                      <div className="background-preset-grid">{solidBackgroundPresets.map((color,index)=><button type="button" key={color} aria-label={"Chọn màu "+color} title={color} className={editorBackground===color?"selected":""} style={{background:color}} onClick={()=>{setEditorBackground(color);setBackgroundImage("");setBackgroundNotice("");}}>{index===0?"✓":""}</button>)}</div>
                      <label className="background-custom-label">Màu tùy chỉnh <input type="color" value={/^#[0-9a-f]{6}$/i.test(editorBackground)?editorBackground:"#F8F8F7"} onChange={e=>{setEditorBackground(e.target.value.toUpperCase());setBackgroundImage("");}}/></label>
                      <label className="background-hex-label">Mã HEX<input value={/^#[0-9a-f]{6}$/i.test(editorBackground)?editorBackground:"#F8F8F7"} onChange={e=>{const v=e.target.value;if(/^#[0-9a-f]{6}$/i.test(v))setEditorBackground(v.toUpperCase());}} placeholder="#F8F8F7"/></label>
                    </>:<>
                      <div className="background-gradient-grid">{gradientBackgroundPresets.map((gradient,index)=><button type="button" key={gradient} style={{background:gradient}} aria-label={"Gradient mẫu "+(index+1)} className={editorBackground===gradient?"selected":""} onClick={()=>{setEditorBackground(gradient);setBackgroundImage("");}}/>)}</div>
                      <div className="background-gradient-custom"><b>Gradient tùy chỉnh</b><label>Màu thứ nhất<input type="color" value={backgroundColorA} onChange={e=>{setBackgroundColorA(e.target.value);setEditorBackground(`linear-gradient(${backgroundGradientDirection},${e.target.value},${backgroundColorB})`);}}/></label><label>Màu thứ hai<input type="color" value={backgroundColorB} onChange={e=>{setBackgroundColorB(e.target.value);setEditorBackground(`linear-gradient(${backgroundGradientDirection},${backgroundColorA},${e.target.value})`);}}/></label><label>Hướng chuyển sắc<select value={backgroundGradientDirection} onChange={e=>{setBackgroundGradientDirection(e.target.value);setEditorBackground(`linear-gradient(${e.target.value},${backgroundColorA},${backgroundColorB})`);}}><option value="90deg">Ngang</option><option value="135deg">Chéo</option><option value="180deg">Dọc</option><option value="45deg">Chéo ngược</option></select></label></div>
                    </>}
                  </>:<div className="background-image-panel"><label className="background-image-upload"><span>▧</span><b>Tải hình nền lên</b><small>JPG, PNG, WEBP · khuyến nghị ảnh nhẹ, độ phân giải cao</small><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.currentTarget.files?.[0];if(!file)return;if(file.size>8*1024*1024){setBackgroundNotice("Ảnh nền vượt quá 8 MB. Hãy chọn ảnh nhẹ hơn.");return;}const reader=new FileReader();reader.onload=()=>{if(typeof reader.result==="string"){setBackgroundImage(reader.result);setBackgroundNotice("Đã áp dụng hình nền vào canvas.");}};reader.readAsDataURL(file);}}/></label>{backgroundImage&&<div className="background-image-preview"><img src={backgroundImage} alt="Xem trước hình nền"/><button type="button" onClick={()=>setBackgroundImage("")}>Gỡ hình nền</button></div>}<p>Ảnh nền được phủ nhẹ để nội dung chữ dễ đọc hơn. Hãy tránh ảnh quá nhiều chi tiết phía sau đoạn trích dẫn.</p></div>}
                  {backgroundNotice&&<p className="background-notice">{backgroundNotice}</p>}
                  <button type="button" className="secondary-action" onClick={()=>{setEditorBackground("#F8F8F7");setBackgroundImage("");setBackgroundMode("solid");setBackgroundTab("color");setBackgroundNotice("Đã đặt lại nền trắng ngà #F8F8F7.");}}>Đặt lại nền mặc định · #F8F8F7</button>
                </section></>}
              {activeTool === "blocks" && <section className="invitation-block-library" aria-label="Thư viện khối mẫu">
                <div className="block-library-intro"><span>READY-MADE SECTIONS · 21 BLOCKS</span><h3>Khối mẫu</h3><p>Chọn một bố cục để chèn vào cuối thiệp, hoặc kéo thả thẻ mẫu vào bản xem trước.</p><b>{INVITATION_BLOCK_TEMPLATES.length} khối · 5 nhóm</b></div>
                <div className="block-category-tabs">{(["Tất cả","Ảnh","Thông tin","Lịch trình","Lời mời","Khác"] as const).map(category=><button type="button" key={category} className={blockCategory===category?"active":""} onClick={()=>setBlockCategory(category)}>{category}<small>{category==="Tất cả"?INVITATION_BLOCK_TEMPLATES.length:INVITATION_BLOCK_TEMPLATES.filter(item=>item.category===category).length}</small></button>)}</div>
                <div className="invitation-block-grid">{INVITATION_BLOCK_TEMPLATES.filter(item=>blockCategory==="Tất cả"||item.category===blockCategory).map(item=><button type="button" key={item.id} draggable={!item.premium} onDragStart={event=>{event.dataTransfer.setData("application/cart-block",item.id);event.dataTransfer.effectAllowed="copy";}} onClick={()=>insertInvitationBlock(item.id)} className={"invitation-block-card "+(item.premium?"is-premium":"")}><span className={"block-card-preview block-preview-"+item.variant}><i>{item.icon}</i><b>{item.name}</b><small>{item.category}</small><span className="block-preview-lines"/><span className="block-preview-lines short"/></span><b className="block-card-name">{item.name}</b><small>{item.description}</small><span className="block-card-tier">{item.premium?"🔒 TRẢ PHÍ":"MIỄN PHÍ"}</span></button>)}</div>
                {blockNotice&&<p className="block-library-notice">{blockNotice}</p>}
                <div className="block-library-foot"><span>Khối miễn phí có thể chèn trực tiếp. Khối trả phí hiện được hiển thị để xem danh mục.</span><b>{insertedBlocks.length} khối đã chèn</b></div>
              </section>}
              {activeTool === "shapes" && <section className="canvas-shape-library"><header><span>CANVAS ELEMENTS</span><h3>Hình dạng</h3><p>Chạm để thêm vào thiệp. Sau khi chèn, chọn hình để đổi màu, kích thước, xoay và sắp xếp lớp.</p></header><div className="shape-library-list">{([{type:"line",label:"Đường kẻ",icon:"━",hint:"Phân tách nội dung"},{type:"rectangle",label:"Hình chữ nhật",icon:"▭",hint:"Khung nền / banner"},{type:"square",label:"Hình vuông",icon:"□",hint:"Huy hiệu / khung ảnh"},{type:"circle",label:"Hình tròn",icon:"○",hint:"Avatar / dấu mốc"},{type:"triangle",label:"Tam giác",icon:"△",hint:"Mũi tên / điểm nhấn"}] as const).map(item=><button type="button" key={item.type} onClick={()=>insertCanvasShape(item.type)}><span>{item.icon}</span><b>{item.label}</b><small>{item.hint}</small><i>＋</i></button>)}</div>{selectedCanvasItem?.kind==="shape"&&<div className="canvas-shape-inspector"><b>CHỈNH SỬA HÌNH ĐANG CHỌN</b><label>Màu hình <input type="color" value={shapeColor} onChange={e=>{setShapeColor(e.target.value);setCanvasShapes(old=>old.map(item=>item.id===selectedCanvasItem.key?{...item,color:e.target.value}:item));}}/></label><label>Chiều rộng · {shapeWidth}px <input type="range" min="20" max="520" value={shapeWidth} onPointerDown={pushCanvasHistory} onChange={e=>{const value=Number(e.target.value);setShapeWidth(value);setCanvasShapes(old=>old.map(item=>item.id===selectedCanvasItem.key?{...item,width:value,...(item.type==="square"||item.type==="circle"?{height:value}:{})}:item));if(canvasShapes.find(item=>item.id===selectedCanvasItem.key)?.type==="square"||canvasShapes.find(item=>item.id===selectedCanvasItem.key)?.type==="circle")setShapeHeight(value);}}/></label><label>Chiều cao · {shapeHeight}px <input type="range" min="2" max="360" value={shapeHeight} onPointerDown={pushCanvasHistory} onChange={e=>{const value=Number(e.target.value);setShapeHeight(value);setCanvasShapes(old=>old.map(item=>item.id===selectedCanvasItem.key?{...item,height:value,...(item.type==="square"||item.type==="circle"?{width:value}:{})}:item));if(canvasShapes.find(item=>item.id===selectedCanvasItem.key)?.type==="square"||canvasShapes.find(item=>item.id===selectedCanvasItem.key)?.type==="circle")setShapeWidth(value);}}/></label><label>Góc xoay · {canvasRotations[selectedCanvasItem.key]||0}° <input type="range" min="-180" max="180" value={canvasRotations[selectedCanvasItem.key]||0} onChange={e=>setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/></label><div className="canvas-layer-actions"><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)}))}>Đưa lên trước ↑</button><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)}))}>Đưa ra sau ↓</button><button type="button" onClick={()=>{pushCanvasHistory();setCanvasShapes(old=>old.filter(item=>item.id!==selectedCanvasItem.key));setSelectedCanvasItem(null);}}>Xóa hình</button></div></div>}{shapeNotice&&<p className="shape-library-notice">{shapeNotice}</p>}<small className="shape-library-foot">{canvasShapes.length} hình đã thêm · Tông kem, cam đất và nâu nhạt phù hợp thiệp cưới.</small></section>}
              {activeTool === "layers" && <section className="canvas-layers-panel"><b>CÁC LỚP TRÊN THIỆP</b><small>Chọn lớp để chỉnh sửa; có thể ẩn hoặc khóa từng đối tượng.</small>{canvasLayerItems.length===0?<p>Chưa nhận diện được nội dung có thể chỉnh sửa. Hãy chọn chữ hoặc ảnh trên bản xem trước.</p>:canvasLayerItems.map(item=><div className={"canvas-layer-row "+(selectedCanvasItem?.key===item.key?"active":"")} key={item.key}><button type="button" className="canvas-layer-select" onClick={()=>{const card=previewScrollRef.current?.querySelector(".preview-card");const node=Array.from(card?.querySelectorAll("[data-canvas-edit-key]")||[]).find(el=>(el as HTMLElement).dataset.canvasEditKey===item.key) as HTMLElement|undefined;if(node)selectCanvasElement(node,item.key,item.kind);}}><span>{item.kind==="image"?"▧":item.kind==="shape"?"◇":item.kind==="graphic"?"✿":"T"}</span><span>{item.label}</span><small>{canvasLayers[item.key]||1}</small></button><button type="button" title={canvasHidden[item.key]?"Hiện lớp":"Ẩn lớp"} aria-label={canvasHidden[item.key]?"Hiện lớp":"Ẩn lớp"} onClick={()=>{pushCanvasHistory();setCanvasHidden(old=>({...old,[item.key]:!old[item.key]}));}}>{canvasHidden[item.key]?"◉":"◌"}</button><button type="button" title={canvasLocked[item.key]?"Mở khóa lớp":"Khóa lớp"} aria-label={canvasLocked[item.key]?"Mở khóa lớp":"Khóa lớp"} onClick={()=>{pushCanvasHistory();setCanvasLocked(old=>({...old,[item.key]:!old[item.key]}));}}>{canvasLocked[item.key]?"🔒":"🔓"}</button></div>)}</section>}
              {activeTool === "widgets" && <section className="invitation-widgets-library" aria-label="Tiện ích thiệp cưới">
                <div className="widget-library-heading"><span>INTERACTIVE WIDGETS</span><h3>Tiện ích</h3><p>Bấm để chèn hoặc kéo thả vào thiệp. Gói Miễn phí: mỗi tiện ích chỉ thêm một lần.</p><b>{insertedWidgets.length}/{INVITATION_WIDGETS.length} tiện ích đã dùng</b></div>
                <div className="widget-category-tabs">{(["Tất cả","Thông tin sự kiện","Khách mời","Ảnh & video","Hiệu ứng"] as const).map(category=><button type="button" key={category} className={widgetCategory===category?"active":""} onClick={()=>setWidgetCategory(category)}>{category}<small>{category==="Tất cả"?INVITATION_WIDGETS.length:INVITATION_WIDGETS.filter(w=>w.category===category).length}</small></button>)}</div>
                <div className="invitation-widget-grid">{INVITATION_WIDGETS.filter(w=>widgetCategory==="Tất cả"||w.category===widgetCategory).map(widget=>{const added=insertedWidgets.some(item=>item.widgetId===widget.id);return <button type="button" key={widget.id} draggable={!added} onDragStart={event=>{event.dataTransfer.setData("application/cart-widget",widget.id);event.dataTransfer.effectAllowed="copy";}} onClick={()=>insertInvitationWidget(widget.id)} disabled={added} className={"invitation-widget-card "+(added?"is-added":"")}><span className={"widget-icon "+(widget.category==="Khách mời"?"guest":widget.category==="Ảnh & video"?"media":widget.category==="Hiệu ứng"?"effect":"event")}>{widget.icon}</span><b>{widget.name}</b><small>{widget.description}</small><em>{added?"✓ ĐÃ THÊM":"＋ THÊM TIỆN ÍCH"}</em></button>})}</div>
                {widgetNotice&&<p className="widget-library-notice">{widgetNotice}</p>}
                <div className="widget-library-foot">Mỗi loại tiện ích chỉ xuất hiện một lần trong thiệp ở gói Miễn phí.</div>
              </section>}
              {activeTool === "widgets" && <section className="image-design-controls"><b>TỶ LỆ BẢN XEM TRƯỚC</b><div className="canvas-toolbar"><span>{selectedCategory.subtitle}</span><div><button type="button" onClick={()=>setZoom(z=>Math.max(60,z-10))}>−</button><b>{zoom}%</b><button type="button" onClick={()=>setZoom(z=>Math.min(130,z+10))}>＋</button><button type="button" onClick={()=>setZoom(100)}>100%</button></div></div></section>}
              {activeTool === "widgets" && <section className="image-design-controls"><b>BỐ CỤC & CÁCH TRÌNH BÀY</b>
                <div className="layout-control"><label>Chế độ hiển thị</label><div className="layout-mode-static">Cuộn dọc liên tục</div></div><div className="layout-control"><label>Tự động cuộn</label><button type="button" className={"auto-scroll-toggle "+(autoScroll?"active":"")}  onClick={()=>setAutoScroll(v=>!v)}>{autoScroll?"Ⅱ Tạm dừng":"▶ Bắt đầu"}</button></div>
                <div className="layout-control"><label htmlFor="layout-mode">Bố cục</label><select id="layout-mode" value={layoutMode} onChange={e=>setLayoutMode(e.target.value as typeof layoutMode)}><option value="classic">Cổ điển</option><option value="editorial">Tạp chí</option><option value="compact">Tối giản</option><option value="save-date">Save the date</option></select></div>
                {selected.category === "graduation" && <div className="layout-control graduation-layout-picker"><label htmlFor="graduation-layout">Kiểu trình bày tốt nghiệp</label><select id="graduation-layout" value={graduationLayout} onChange={e=>setGraduationLayout(e.target.value as typeof graduationLayout)}><option value="classic">Thiệp trang trọng</option><option value="yearbook">Kỷ yếu ảnh</option><option value="ticket">Vé tham dự lễ</option><option value="cinematic">Điện ảnh</option><option value="editorial">Tạp chí tốt nghiệp</option></select></div>}
                <div className="layout-control"><label htmlFor="auto-scroll-global">Tự động lướt thiệp</label><button id="auto-scroll-global" type="button" className={"auto-scroll-toggle "+(autoScroll?"active":"")} onClick={()=>setAutoScroll(v=>!v)}>{autoScroll?"Ⅱ Tạm dừng":"▶ Phát / tự động lướt"}</button></div>
              </section>}
              {activeTool === "widgets" && <section className="image-design-controls"><b>TIỆN ÍCH THIỆP</b><p>Địa điểm, bản đồ, lịch trình, RSVP, khách mời và mật mã được quản lý ở các khu vực tiện ích phía dưới.</p><div className="security-note">Mỗi thông tin chỉ có một nơi chỉnh sửa để tránh trùng lặp.</div></section>}
              {activeTool === "effects" && <section className="opening-effects-panel" aria-label="Hiệu ứng mở màn">
                <div><span className="particle-eyebrow">INVITATION INTRO · OPENING EXPERIENCE</span><h3>Hiệu ứng mở màn</h3><p>Chọn trải nghiệm xuất hiện trước khi khách đọc nội dung thiệp. Có thể bỏ qua bất cứ lúc nào.</p></div>
                <div className="opening-effect-grid">{([{id:"cover",name:"Ảnh bìa",icon:"▣",desc:"Ảnh cưới & nút xem thiệp"},{id:"voice",name:"Lời mời giọng nói",icon:"☎",desc:"Màn hình cuộc gọi tương tác"},{id:"envelope",name:"Phong bì",icon:"✉",desc:"Phong bì giấy & dấu sáp"},{id:"love-letter",name:"Thư tình",icon:"💌",desc:"Lá thư đỏ đô viền vàng"},{id:"intro",name:"Trang giới thiệu",icon:"⌂",desc:"Lời chào trang trọng"},{id:"curtain",name:"Rèm mở",icon:"▥",desc:"Màn sân khấu kéo rèm"},{id:"sliding-door",name:"Cửa trượt",icon:"▤",desc:"Cánh cửa mở hai bên"},{id:"animated-photo",name:"Ảnh động",icon:"▧",desc:"Ảnh bìa phong cách cinematic"},{id:"photobooth",name:"Photobooth",icon:"▥",desc:"Dải ảnh kỷ niệm"}] as const).map(item=><button type="button" key={item.id} className={openingEffect===item.id?"active":""} onClick={()=>{setOpeningEffect(item.id);setPreviewOpened(false);}}><span>{item.icon}</span><b>{item.name}</b><small>{item.desc}</small></button>)}</div>
                <div className="opening-effect-footer"><button type="button" className="opening-remove" onClick={()=>{setOpeningEffect("none");setPreviewOpened(false);}}>Gỡ hiệu ứng</button><span>{openingEffect==="none"?"Đang hiển thị bìa thiệp mặc định":"Đang chọn: "+({cover:"Ảnh bìa",voice:"Lời mời giọng nói",envelope:"Phong bì","love-letter":"Thư tình",intro:"Trang giới thiệu",curtain:"Rèm mở","sliding-door":"Cửa trượt","animated-photo":"Ảnh động",photobooth:"Photobooth"} as Record<string,string>)[openingEffect]}</span></div>
              </section>}
              {activeTool === "effects" && <section className="particle-studio" aria-label="Bảng điều khiển hiệu ứng chuyển động">
                <div className="particle-studio-head"><div><span className="particle-eyebrow">LIVE ATMOSPHERE · MOTION STUDIO</span><h3>Hiệu ứng chuyển động</h3><p>{({wedding:"Cánh hoa trắng, trái tim và ánh ngọc trai",birthday:"Bóng bay, nến, kẹo và pháo hoa mini",graduation:"Mũ cử nhân, bằng tốt nghiệp và confetti",event:"Bụi vàng, bokeh và pháo hoa sang trọng",anniversary:"Trái tim, hoa hồng và sao băng",congratulations:"Hoa nở, lá nhỏ và ánh sáng pastel"} as Record<string,string>)[selected.category] || "Hiệu ứng trang trí theo chủ đề thiệp"}</p></div><label className="particle-power"><input type="checkbox" checked={particleEffectsEnabled} onChange={e=>setParticleEffectsEnabled(e.target.checked)}/><span className="particle-power-track"></span><b>{particleEffectsEnabled?"Đang bật":"Đã tắt"}</b></label></div>
                <div className="particle-control-grid">
                  <label className="particle-control"><span>Bộ hiệu ứng</span><select value={particleTheme} onChange={e=>setParticleTheme(e.target.value as typeof particleTheme)} disabled={!particleEffectsEnabled}><option value="auto">Tự động theo loại thiệp</option><option value="petals">Hoa & cánh lá</option><option value="love">Tình yêu & trái tim</option><option value="gold">Ánh vàng & bụi sáng</option><option value="celebration">Tiệc & pháo giấy</option><option value="snow">Tuyết & mùa đông</option><option value="tet">Tết & tài lộc</option><option value="nature">Thiên nhiên & động vật</option><option value="ocean">Biển & du lịch</option><option value="halloween">Halloween</option></select></label>
                   <label className="particle-control"><span>Kiểu chuyển động</span><select value={particleMotion} onChange={e=>setParticleMotion(e.target.value as typeof particleMotion)} disabled={!particleEffectsEnabled}><option value="auto">Tự động theo danh mục</option><option value="fall">Rơi nhẹ xuống</option><option value="rise">Bay lên</option><option value="burst">Bung tỏa từ tâm</option><option value="glide">Trôi ngang</option><option value="sparkle">Lấp lánh tại chỗ</option></select></label>
                  <label className="particle-control"><span>Thời điểm kích hoạt</span><select value={particleTrigger} onChange={e=>setParticleTrigger(e.target.value as typeof particleTrigger)} disabled={!particleEffectsEnabled}><option value="always">Khi xem thiệp</option><option value="open">Khi mở thiệp</option></select></label>
                  <label className="particle-control"><span>Mật độ hạt <b>{({low:"Nhẹ",medium:"Vừa",high:"Nhiều"} as Record<string,string>)[particleIntensity]}</b></span><select value={particleIntensity} onChange={e=>setParticleIntensity(e.target.value as typeof particleIntensity)} disabled={!particleEffectsEnabled}><option value="low">Nhẹ · tiết kiệm pin</option><option value="medium">Vừa · cân bằng</option><option value="high">Nhiều · nổi bật</option></select></label>
                  <label className="particle-control particle-speed-control"><span>Tốc độ <b>{particleSpeed.toFixed(1)}×</b></span><input type="range" min="0.5" max="2" step="0.1" value={particleSpeed} onChange={e=>setParticleSpeed(Number(e.target.value))} disabled={!particleEffectsEnabled}/><small>Chậm rãi ← → Nhanh</small></label>
                </div>
                <div className="particle-effects-picker">
                  <div className="particle-picker-heading"><b>Thư viện 50 hiệu ứng</b><span>{selectedEffects.length}/50 đã chọn</span></div>
                  <p>Chọn nhiều hiệu ứng để phối hợp trên cùng một thiệp. Bỏ trống để dùng hiệu ứng tự động.</p>
                  <div className="particle-effects-grid">
                    {INVITATION_EFFECTS.map(effect=><label key={effect.id} className={"particle-effect-option "+(selectedEffects.includes(effect.id)?"is-selected":"")}>
                      <input type="checkbox" checked={selectedEffects.includes(effect.id)} disabled={!particleEffectsEnabled} onChange={e=>setSelectedEffects(current=>e.target.checked?[...current,effect.id]:current.filter(id=>id!==effect.id))}/>
                      <span className="particle-effect-glyph">{effect.glyph}</span><span>{effect.name}</span>
                    </label>)}
                  </div>
                  <button type="button" className="particle-clear-selection" onClick={()=>setSelectedEffects([])}>Xóa lựa chọn riêng</button>
                </div>
                <div className="particle-studio-foot"><span><i></i> Xem trước trực tiếp trên thiệp</span><button type="button" onClick={()=>{setParticleMotion("auto");setParticleTheme("auto");setParticleTrigger("always");setParticleIntensity("medium");setParticleSpeed(1);setParticleEffectsEnabled(true);setSelectedEffects([]);}}>↺ Đặt lại hiệu ứng</button></div>
              </section>}
              {activeTool === "effects" && <section className="image-design-controls"><b>HIỆU ỨNG TỰ ĐỘNG</b><p>Chữ, ảnh và từng khối nội dung tự nhận hiệu ứng xuất hiện phù hợp khi cuộn.</p><label><input type="checkbox" checked={particleEffectsEnabled} onChange={e=>setParticleEffectsEnabled(e.target.checked)}/> Bật hiệu ứng hạt trang trí</label><label>Cường độ hiệu ứng</label><select value={particleIntensity} onChange={e=>setParticleIntensity(e.target.value as typeof particleIntensity)}><option value="low">Nhẹ</option><option value="medium">Vừa</option><option value="high">Nhiều</option></select></section>}
              {activeTool === "widgets" && <>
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
              </>}
              <button className="primary full" onClick={() => window.print()}>In / Lưu bản xem trước</button>
              <p className="security-note">Bản hiện tại là trình tạo và xem trước phía trình duyệt; chức năng xuất bản đường dẫn, lưu dữ liệu và xác thực mật mã cần kết nối backend.</p>
            </div>
            <div className="preview-column">
              <div className="canvas-toolbar"><span>CANVAS · THIẾT KẾ TRỰC TIẾP</span><b>{selectedCanvasItem ? "Đang chọn: "+selectedCanvasItem.label : "Nhấp chữ/ảnh để chọn · nhấp đúp chữ để sửa · kéo để di chuyển"}</b></div>
              <div ref={previewScrollRef} className={"preview-stage " + (weddingMode === "vertical" && selected.category === "wedding" ? "wedding-scroll-stage" : "") + (previewOpened ? " is-opened" : "")} onPointerDown={event=>{if(!particleEffectsEnabled||!event.isPrimary)return;const rect=event.currentTarget.getBoundingClientRect();setTapBurst({x:Math.max(0,Math.min(100,((event.clientX-rect.left)/rect.width)*100)),y:Math.max(0,Math.min(100,((event.clientY-rect.top)/rect.height)*100)),id:Date.now()});}} style={{transform:"scale("+zoom/100+")",transformOrigin:"top center"}}>
                <div className={"invitation-atmosphere " + (particleEffectsEnabled && (particleTrigger === "always" || previewOpened) ? "effects-enabled" : "effects-disabled")} data-category={selected.category} data-theme={particleTheme === "auto" ? selected.category : particleTheme} data-style={selected.style} data-intensity={particleIntensity} data-speed={particleSpeed} aria-hidden="true">
                {(() => {
                  type ParticleItem = { glyph: string; kind: string; color: string };
                  const presets: Record<CategoryId, ParticleItem[]> = {
                    graduation: [
                      {glyph:"🎓",kind:"rise",color:"#d9b45e"},{glyph:"📜",kind:"fall",color:"#e9d9b3"},{glyph:"✦",kind:"sparkle",color:"#f1d47b"},{glyph:"🎊",kind:"burst",color:"#e8a6b8"},{glyph:"🏅",kind:"glide",color:"#d9b45e"},{glyph:"⭐",kind:"sparkle",color:"#f4d982"},{glyph:"🎓",kind:"glide",color:"#d9b45e"},{glyph:"✨",kind:"burst",color:"#f5d88d"},{glyph:"🎖️",kind:"rise",color:"#c9a45b"},{glyph:"📚",kind:"fall",color:"#b9a7c8"},{glyph:"🕊️",kind:"glide",color:"#e8e4d8"},{glyph:"🌟",kind:"sparkle",color:"#f4d982"}
                    ],
                    birthday: [
                      {glyph:"🎈",kind:"rise",color:"#f28da8"},{glyph:"🕯️",kind:"rise",color:"#f4c66c"},{glyph:"⭐",kind:"sparkle",color:"#f6d66f"},{glyph:"🍬",kind:"fall",color:"#ed9fc4"},{glyph:"🎆",kind:"burst",color:"#f3b96d"},{glyph:"🎂",kind:"glide",color:"#f0a5b8"},{glyph:"🎉",kind:"fall",color:"#eebc72"},{glyph:"🫧",kind:"rise",color:"#a9dbe5"},{glyph:"🍭",kind:"glide",color:"#ef9dc0"},{glyph:"🎁",kind:"burst",color:"#e7a2a7"},{glyph:"🧁",kind:"fall",color:"#d8a8ce"},{glyph:"✨",kind:"sparkle",color:"#f4d982"}
                    ],
                    event: [
                      {glyph:"✦",kind:"sparkle",color:"#e8c36d"},{glyph:"✧",kind:"sparkle",color:"#f7e8b1"},{glyph:"🎇",kind:"burst",color:"#e9c16b"},{glyph:"◆",kind:"fall",color:"#d8b56a"},{glyph:"🎟️",kind:"glide",color:"#d8b56a"},{glyph:"🥂",kind:"rise",color:"#e9d5a0"},{glyph:"🎊",kind:"fall",color:"#dca7a7"},{glyph:"✨",kind:"burst",color:"#f4d98a"},{glyph:"🪩",kind:"sparkle",color:"#d9c7a4"},{glyph:"💫",kind:"glide",color:"#f0d38a"},{glyph:"🏵️",kind:"fall",color:"#d8b56a"},{glyph:"🌟",kind:"rise",color:"#f6e4a9"}
                    ],
                    anniversary: [
                      {glyph:"♥",kind:"pulse",color:"#ec829e"},{glyph:"♡",kind:"pulse",color:"#d99ac1"},{glyph:"🌹",kind:"fall",color:"#d77e91"},{glyph:"✧",kind:"sparkle",color:"#e9c77b"},{glyph:"💌",kind:"wiggle",color:"#d8b5c4"},{glyph:"💍",kind:"burst",color:"#e5c77e"},{glyph:"🌷",kind:"fall",color:"#e7a4b4"},{glyph:"✨",kind:"sparkle",color:"#f0d88f"},{glyph:"🦢",kind:"glide",color:"#e9e4dc"},{glyph:"🕯️",kind:"rise",color:"#f1d49b"},{glyph:"💗",kind:"rise",color:"#ee9eb6"},{glyph:"🌙",kind:"sparkle",color:"#d6c3df"}
                    ],
                    congratulations: [
                      {glyph:"🌸",kind:"fall",color:"#efabc2"},{glyph:"❀",kind:"fall",color:"#f4c2d2"},{glyph:"🌿",kind:"fall",color:"#a9c99c"},{glyph:"💐",kind:"burst",color:"#e9a9bd"},{glyph:"✧",kind:"sparkle",color:"#e7c77a"},{glyph:"🏆",kind:"rise",color:"#e3bd69"},{glyph:"🎊",kind:"glide",color:"#e6a6b7"},{glyph:"⭐",kind:"sparkle",color:"#f2d98b"},{glyph:"🌼",kind:"fall",color:"#edcf82"},{glyph:"🎖️",kind:"rise",color:"#d6b66c"},{glyph:"🦋",kind:"glide",color:"#a9c8d9"},{glyph:"✨",kind:"burst",color:"#f1d68c"}
                    ],
                    wedding: [
                      {glyph:"❀",kind:"fall",color:"#f4dce5"},{glyph:"🌸",kind:"fall",color:"#efb7ca"},{glyph:"♡",kind:"pulse",color:"#e8a5b9"},{glyph:"✧",kind:"sparkle",color:"#f2dda0"},{glyph:"◇",kind:"glide",color:"#e8dfc9"},{glyph:"💍",kind:"burst",color:"#e7c77e"},{glyph:"🕊️",kind:"rise",color:"#eee9df"},{glyph:"💌",kind:"wiggle",color:"#e8b6c6"},{glyph:"🦢",kind:"glide",color:"#f0e9e5"},{glyph:"🤍",kind:"rise",color:"#f3e9e2"},{glyph:"🌷",kind:"fall",color:"#e8b4c5"},{glyph:"✨",kind:"sparkle",color:"#f5dfa1"}
                    ],
                    "grand-opening": [{glyph:"🎊",kind:"burst",color:"#e9c16b"},{glyph:"✨",kind:"sparkle",color:"#f3d98b"},{glyph:"🎈",kind:"rise",color:"#d99a72"}],
                    "first-birthday": [{glyph:"🎈",kind:"rise",color:"#f28da8"},{glyph:"🧸",kind:"glide",color:"#d7b18b"},{glyph:"⭐",kind:"sparkle",color:"#f6d66f"}],
                    engagement: [{glyph:"♡",kind:"rise",color:"#e8a5b9"},{glyph:"💍",kind:"burst",color:"#e7c77e"},{glyph:"🌹",kind:"fall",color:"#d77e91"}],
                    longevity: [{glyph:"🌸",kind:"fall",color:"#efabc2"},{glyph:"🪷",kind:"rise",color:"#e8b5a4"},{glyph:"✨",kind:"sparkle",color:"#e7c77a"}],
                    housewarming: [{glyph:"✧",kind:"sparkle",color:"#e7c77a"},{glyph:"🔑",kind:"rise",color:"#d8b56a"},{glyph:"🌿",kind:"fall",color:"#a9c99c"}]
                  };
                  const themePresets: Record<string, ParticleItem[]> = {
                    petals: [{glyph:"🌸",kind:"fall",color:"#efabc2"},{glyph:"🌷",kind:"fall",color:"#e8b4c5"},{glyph:"🌼",kind:"fall",color:"#f0d18b"},{glyph:"🍃",kind:"glide",color:"#a9c99c"},{glyph:"❀",kind:"fall",color:"#f4c2d2"},{glyph:"🌺",kind:"burst",color:"#e89cae"},{glyph:"✿",kind:"fall",color:"#f2d4d8"},{glyph:"✨",kind:"sparkle",color:"#f2d98b"}],
                    love: [{glyph:"♥",kind:"pulse",color:"#ec829e"},{glyph:"♡",kind:"pulse",color:"#d99ac1"},{glyph:"💗",kind:"rise",color:"#ee9eb6"},{glyph:"💌",kind:"wiggle",color:"#d8b5c4"},{glyph:"💍",kind:"burst",color:"#e5c77e"},{glyph:"💕",kind:"rise",color:"#ee9eb6"},{glyph:"🌹",kind:"fall",color:"#d77e91"},{glyph:"✨",kind:"sparkle",color:"#f0d88f"}],
                    gold: [{glyph:"✦",kind:"sparkle",color:"#e8c36d"},{glyph:"✧",kind:"sparkle",color:"#f7e8b1"},{glyph:"◆",kind:"fall",color:"#d8b56a"},{glyph:"💫",kind:"glide",color:"#f0d38a"},{glyph:"🏵️",kind:"fall",color:"#d8b56a"},{glyph:"🌟",kind:"rise",color:"#f6e4a9"},{glyph:"✨",kind:"burst",color:"#f4d98a"},{glyph:"🪙",kind:"fall",color:"#d9b45e"}],
                    celebration: [{glyph:"🎊",kind:"burst",color:"#e8a6b8"},{glyph:"🎉",kind:"fall",color:"#eebc72"},{glyph:"🎈",kind:"rise",color:"#f28da8"},{glyph:"🎆",kind:"burst",color:"#f3b96d"},{glyph:"🎁",kind:"glide",color:"#e7a2a7"},{glyph:"⭐",kind:"sparkle",color:"#f6d66f"},{glyph:"🪩",kind:"sparkle",color:"#d9c7a4"},{glyph:"✨",kind:"sparkle",color:"#f4d982"}],
                    snow: [{glyph:"❄",kind:"fall",color:"#b8d8e8"},{glyph:"❅",kind:"fall",color:"#e2f0f7"},{glyph:"✧",kind:"sparkle",color:"#c9e5f2"},{glyph:"☃",kind:"glide",color:"#dceaf1"},{glyph:"❆",kind:"fall",color:"#a9cfe2"},{glyph:"🧊",kind:"rise",color:"#b8d8e8"},{glyph:"✨",kind:"sparkle",color:"#e5f1f5"}],
                    tet: [{glyph:"🧧",kind:"fall",color:"#d94b4b"},{glyph:"🌸",kind:"fall",color:"#f0a7b9"},{glyph:"🌼",kind:"fall",color:"#f1c85b"},{glyph:"🎆",kind:"burst",color:"#f1bd61"},{glyph:"✨",kind:"sparkle",color:"#f6dc8d"},{glyph:"🏮",kind:"rise",color:"#e88c56"},{glyph:"🌺",kind:"fall",color:"#e77e83"},{glyph:"🪷",kind:"glide",color:"#efb5a5"}],
                    nature: [{glyph:"🦋",kind:"glide",color:"#a9c8d9"},{glyph:"🍃",kind:"fall",color:"#a9c99c"},{glyph:"🌿",kind:"fall",color:"#91b99b"},{glyph:"🐦",kind:"glide",color:"#c2b4a1"},{glyph:"🌼",kind:"fall",color:"#edcf82"},{glyph:"🪶",kind:"fall",color:"#d9d0c4"},{glyph:"✨",kind:"sparkle",color:"#e8d89e"}],
                    ocean: [{glyph:"🫧",kind:"rise",color:"#a9dbe5"},{glyph:"🐚",kind:"rise",color:"#e8cbb5"},{glyph:"⭐",kind:"sparkle",color:"#e8d9a9"},{glyph:"🌊",kind:"glide",color:"#9dcbd5"},{glyph:"🐠",kind:"glide",color:"#e9a77f"},{glyph:"💧",kind:"fall",color:"#9fcfe0"},{glyph:"✨",kind:"sparkle",color:"#d5eaf0"}],
                    halloween: [{glyph:"🦇",kind:"glide",color:"#8876a8"},{glyph:"🎃",kind:"rise",color:"#e99b54"},{glyph:"🕸",kind:"fall",color:"#b9b2c7"},{glyph:"🕯️",kind:"rise",color:"#e7c77e"},{glyph:"🦉",kind:"glide",color:"#9c8a78"},{glyph:"✦",kind:"sparkle",color:"#d9b46c"},{glyph:"🧡",kind:"pulse",color:"#ed9b63"}]
                  };
                  const autoTheme: Record<CategoryId,string> = {wedding:"petals",birthday:"celebration",graduation:"gold",anniversary:"love",event:"gold",congratulations:"petals","grand-opening":"celebration","first-birthday":"celebration",engagement:"love",longevity:"petals",housewarming:"nature"};
                  const lunarNewYear = selected.category === "event" && /(tết|tet|xuân|spring|new year|lunar|tất niên|giao thừa)/i.test(selected.name);
                  const activeTheme = particleTheme === "auto" ? (lunarNewYear ? "tet" : autoTheme[selected.category]) : particleTheme;
                  const preset = themePresets[activeTheme] || presets[selected.category] || presets.wedding;
                  const selectedPreset = selectedEffects.length ? INVITATION_EFFECTS.filter(effect=>selectedEffects.includes(effect.id)).map(effect=>({glyph:effect.glyph,kind:effect.kind,color:"#e8c6a0"})) : preset;
                  const rotation = selected.style % selectedPreset.length;
                  const stride = 1 + (selected.style % Math.max(1,selectedPreset.length - 1));
                  const rotatedPreset = selectedPreset.map((_, index) => selectedPreset[(rotation + index * stride) % selectedPreset.length]);
                  return Array.from({length:24}, (_, index) => {
                    const item = rotatedPreset[index % rotatedPreset.length];
                    const x = (index * 41 + selected.style * 13 + 7) % 94 + 2;
                    const delay = -((index * 1.37 + selected.style * .43) % 16);
                    const duration = 8 + ((index + selected.style) % 9) * 1.55;
                    const particleSize = 13 + ((index * 3 + selected.style) % 5) * 2;
                    return <span key={index} className={"invitation-particle particle-" + (particleMotion === "auto" ? item.kind : particleMotion)} style={{"--x":x+"%","--delay":delay+"s","--duration":(duration / particleSpeed)+"s","--particle-color":item.color,"--particle-size":particleSize+"px"} as unknown as CSSProperties}>{item.glyph}</span>;
                  });
                })()}
              </div>
              <div onClick={handleCanvasClick} onDoubleClick={handleCanvasDoubleClick} onInput={handleCanvasInput} onBlur={handleCanvasBlur} onPointerDown={handleCanvasPointerDown} onPointerMove={handleCanvasPointerMove} onPointerUp={handleCanvasPointerUp} onPointerCancel={handleCanvasPointerUp} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();const widgetId=event.dataTransfer.getData("application/cart-widget");const blockId=event.dataTransfer.getData("application/cart-block");const graphicId=event.dataTransfer.getData("application/cart-graphic");if(widgetId)insertInvitationWidget(widgetId);else if(blockId)insertInvitationBlock(blockId);else if(graphicId)insertGraphic(graphicId,{x:event.clientX,y:event.clientY});}} className={"preview-card design design-" + (selected.category === "event" ? selected.style % 60 : selected.category === "anniversary" ? selected.style % 132 : selected.style % 36) + " layout-" + layoutMode + " category-preview-" + selected.category + (selected.category === "graduation" ? " graduation-style-" + (selected.style % 48) + " graduation-layout-" + graduationLayout : "") + " presentation-" + weddingMode + (selected.category === "wedding" ? " wedding-" + weddingMode + " wedding-skin-w" + String(selected.style + 1).padStart(2,"0") + "" : "") + (selected.category === "birthday" ? " birthday-skin-b" + String(selected.style + 1).padStart(2,"0") : "") + (selected.category === "anniversary" ? " anniversary-skin-a" + String(selected.style + 1).padStart(2,"0") : "") + (selected.category === "event" ? " event-skin-e" + String(selected.style + 1).padStart(2,"0") : "") + (selected.category === "congratulations" ? " congratulations-skin-c" + String(selected.style + (selected.style >= 24 ? 13 : 1)).padStart(2,"0") : "") + (selected.category === "graduation" ? " graduation-skin-" + (selected.style % 8) : "") + (previewOpened ? " is-opened" : "") + " scroll-reveal-auto" + " image-frame-" + imageFrameStyle + " image-tilt-" + imageTilt + " image-arrangement-" + imageArrangement + " shape-" + editorShape} style={{ "--paper": editorBackground, "--paper-image": backgroundImage ? `url("${backgroundImage}")` : "none", "--editor-font-size": editorFontSize + "px", "--editor-text-color": editorTextColor, "--editor-font-family": editorFontFamily, "--editor-display-font": editorDisplayFont, "--editor-font-weight": editorFontWeight, "--editor-background": editorBackground, "--ink": palettes[selected.style % palettes.length][1], "--category-accent": palettes[selected.style % palettes.length][1], "--font-scale": fontScale, "--image-shift-x": imageOffsetX + "px", "--image-shift-y": imageOffsetY + "px", ...Object.fromEntries(Object.entries(invitationTextStyles).flatMap(([key,style])=>[[`--text-${key}-font-family`,style.fontFamily],[`--text-${key}-color`,style.color],[`--text-${key}-size`,style.fontSize+"px"],[`--text-${key}-weight`,style.fontWeight],[`--text-${key}-align`,style.textAlign]])), textAlign } as CSSVars}><div className="editor-decoration-overlay" aria-hidden="true">{editorDecoration}</div><button type="button" className={"preview-autoscroll-control "+(autoScroll?"is-playing":"")} aria-label={autoScroll?"Tạm dừng tự động cuộn":"Bắt đầu tự động cuộn"} onClick={()=>{setWeddingMode("vertical");setAutoScroll(v=>!v);}}>{autoScroll?"Ⅱ":"▶"} <span>{autoScroll?"Tạm dừng":"Tự động lướt"}</span></button>
                  {!previewOpened && openingEffect !== "none" && <div className={"invitation-opening-overlay opening-"+openingEffect} role="dialog" aria-label="Hiệu ứng mở màn thiệp">
                    {openingEffect === "voice" ? <div className="opening-voice-card"><div className="opening-avatar">♡</div><span>CUỘC GỌI ĐẾN</span><h2>{values.bride || values.host || "Cô dâu"} & {values.groom || ""}</h2><p>đang gửi lời mời đến bạn</p><div className="opening-call-actions"><button type="button" onClick={()=>setPreviewOpened(true)}>Nhắc tôi</button><button type="button" onClick={()=>setPreviewOpened(true)}>Tin nhắn</button><button type="button" onClick={()=>setPreviewOpened(true)}>Từ chối</button><button type="button" onClick={()=>setPreviewOpened(true)}>♥ Chấp nhận</button></div></div>
                    : openingEffect === "envelope" ? <div className="opening-envelope-card"><div className="opening-envelope-flap">✦</div><span>WITH LOVE</span><h2>{values.bride || "Cô dâu"} <i>&</i> {values.groom || "Chú rể"}</h2><p>Một lời mời trân trọng dành riêng cho bạn</p><button type="button" onClick={()=>setPreviewOpened(true)}>MỞ PHONG BÌ</button></div>
                    : openingEffect === "love-letter" ? <div className="opening-letter-card"><span>♡ A LETTER FOR YOU ♡</span><h2>Trân trọng kính mời</h2><p>{values.guest || "Hân hạnh được đón tiếp bạn trong ngày vui của chúng mình."}</p><b>{values.bride || values.host || "Cô dâu"} & {values.groom || ""}</b><button type="button" onClick={()=>setPreviewOpened(true)}>ĐỌC THƯ MỜI</button></div>
                    : openingEffect === "curtain" ? <div className="opening-curtain-card"><span>✦ THE CELEBRATION BEGINS ✦</span><h2>{values.bride || values.host || "Trân trọng"} & {values.groom || "Kính mời"}</h2><button type="button" onClick={()=>setPreviewOpened(true)}>MỞ RÈM</button></div>
                    : openingEffect === "sliding-door" ? <div className="opening-door-card"><span>WELCOME</span><h2>{values.title || "A special invitation"}</h2><button type="button" onClick={()=>setPreviewOpened(true)}>MỞ CỬA</button></div>
                    : openingEffect === "animated-photo" ? <div className="opening-photo-card" style={{backgroundImage:"linear-gradient(180deg,rgba(30,12,16,.12),rgba(30,12,16,.78)),url("+(values.coverPhoto||values.photo||"")+")"}}><span>OUR MOMENT · OUR STORY</span><h2>{values.bride || values.host || "Cô dâu"} & {values.groom || "Chú rể"}</h2><button type="button" onClick={()=>setPreviewOpened(true)}>XEM THIỆP</button></div>
                    : openingEffect === "photobooth" ? <div className="opening-photobooth-card"><span>✦ PHOTOBOOTH ✦</span><div className="opening-photo-strip">{[0,1,2].map(n=><div key={n} style={{backgroundImage:"url("+(values["extraPhoto"+(n+1)]||values.coverPhoto||values.photo||"")+")"}}/>)}</div><h2>{values.bride || values.host || "Our"} & {values.groom || "Story"}</h2><button type="button" onClick={()=>setPreviewOpened(true)}>BẮT ĐẦU</button></div>
                    : <div className="opening-cover-card" style={{backgroundImage:"linear-gradient(180deg,rgba(49,8,17,.12),rgba(49,8,17,.86)),url("+(values.coverPhoto||values.photo||"")+")"}}><span>TRÂN TRỌNG KÍNH MỜI</span><h2>{values.bride || values.host || "Cô dâu"} <i>&</i> {values.groom || "Chú rể"}</h2><p>{values.date || "SAVE THE DATE"}{values.time ? " · "+values.time : ""}</p><button type="button" onClick={()=>setPreviewOpened(true)}>XEM THIỆP</button></div>}
                    <button type="button" className="opening-skip" onClick={()=>setPreviewOpened(true)}>Bỏ qua · Xem thiệp ngay</button>
                  </div>}
                  <div className={"cover-face " + (selected.category === "wedding" ? "wedding-cover" : "")}>
                    <div className="universal-cover-backdrop" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.66),rgba(255,255,255,.78)),url("+(values.coverPhoto||values.photo||"")+")"}} aria-hidden="true"/>
                    {selected.category === "graduation" ? <>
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
                       <div className="save-date-top"><span className="save-date-mark">⌁</span></div>
                       <div className="save-date-heading"><span className="save-date-script">Save</span><span className="save-date-the">THE</span><span className="save-date-script save-date-date">Date</span></div>
                       <p className="save-date-tagline">{values.coverCaption || "At this moment"}<br/><span>{values.coverSubtitle || "love and being loved happen at the same time"}</span></p>
                       {values.photo ? <img className="save-date-photo" src={values.photo} alt="Ảnh cưới của cô dâu và chú rể" /> : <div className="save-date-photo-placeholder">YOUR WEDDING PHOTO</div>}
                       <div className="save-date-greeting"><b style={{fontFamily:weddingTextStyles.couple.fontFamily,color:weddingTextStyles.couple.color,fontSize:`${weddingTextStyles.couple.fontSize*100}%`}}>{values.bride || "Tên cô dâu"} & {values.groom || "Tên chú rể"}</b><p>Hi!!</p><p style={{fontFamily:weddingTextStyles.message.fontFamily,color:weddingTextStyles.message.color,fontSize:`${weddingTextStyles.message.fontSize*100}%`}}>{values.guest || "Khi bạn nhận được thiệp mời này, thời gian đếm ngược đến ngày cưới của chúng tôi đã bắt đầu rồi!"}</p>{values.date && <small style={{fontFamily:weddingTextStyles.event.fontFamily,color:weddingTextStyles.event.color}}>WE ARE GETTING MARRIED · {values.date}</small>}</div>
                       <div className="save-date-side-tools"><span className="save-date-comment">▢<small>0</small></span><span>♧<small>{values.giftUrl ? <a href={values.giftUrl} target="_blank" rel="noreferrer">Quà mừng</a> : "Quà mừng"}</small></span><span>↥<small>Chia sẻ</small></span><span>▦<small>Mã QR</small></span></div>
                       <small className="save-date-credit">MADE WITH CART</small>
                     </> : <>
                      <span className="design-top">{selectedCategory.name.toUpperCase()}</span><span className="design-ornament">{["✿", "❀", "✧", "❋", "❦", "✺", "❈", "◇", "✴"][selected.style % 9]}</span>{values.photo && <img className="wedding-cover-photo" src={values.coverPhoto || values.photo} alt="Ảnh bìa thiệp cưới" />}<h2>{values.title || selected.name}</h2><h3 style={{fontFamily:weddingTextStyles.couple.fontFamily,color:weddingTextStyles.couple.color,fontSize:`${22*weddingTextStyles.couple.fontSize}px`}}>{values.bride || "Cô dâu"} & {values.groom || "Chú rể"}</h3><span className="design-line"></span><small>TOUCH TO OPEN</small>
                    </> : <>
                      <span className="category-cover-kicker">{({birthday:"LET'S CELEBRATE", "grand-opening":"YOU'RE CORDIALLY INVITED", "first-birthday":"A LITTLE MIRACLE", graduation:"THE NEXT CHAPTER", anniversary:"A MOMENT TO REMEMBER", engagement:"A PROMISE OF FOREVER", event:"SAVE YOUR SEAT", longevity:"PHÚC THỌ AN KHANG", housewarming:"WELCOME TO OUR NEW HOME", congratulations:"CELEBRATE YOUR SUCCESS"} as Record<string,string>)[selected.category]}</span>
                      <span className="category-cover-symbol">{({birthday:"✺", congratulations:"✦", "grand-opening":"✦", "first-birthday":"☁", graduation:"✧", anniversary:"❦", engagement:"◇", event:"◈", longevity:"松", housewarming:"⌂"} as Record<string,string>)[selected.category]}</span>
                      {values.coverPhoto && <img className="category-cover-photo" src={values.coverPhoto} alt="Ảnh bìa thiệp mời" />}
                      <h2>{values.title || selected.name}</h2>
                      <h3>{values.host || selectedCategory.defaultHost}</h3>
                      {values.date && <span className="category-cover-date">{values.date}{values.time ? " · " + values.time : ""}</span>}
                      <span className="design-line"></span><small>{({birthday:"GOOD TIMES · GREAT FRIENDS", congratulations:"DREAM BIG · SHINE BRIGHT", "grand-opening":"A NEW BEGINNING STARTS HERE", "first-birthday":"ONE YEAR OF LOVE & JOY", graduation:"DREAM BIG · GO FAR", anniversary:"CHEERS TO THE JOURNEY", engagement:"TWO FAMILIES · ONE PROMISE", event:"IDEAS · PEOPLE · INSPIRATION", longevity:"KÍNH CHÚC TRƯỜNG THỌ", housewarming:"A NEW HOME · A NEW STORY"} as Record<string,string>)[selected.category]}</small>
                    </>}
                    <button type="button" className="universal-cover-open" onClick={()=>setPreviewOpened(true)} aria-label="Mở thiệp" title="Mở thiệp">MỞ THIỆP</button>
                  </div>
                  <div className={"inside-face " + (selected.category === "wedding" ? "wedding-inside" : "category-editorial-theme category-editorial-" + selected.category)}>
                    <InvitationContentPages key={selected.id}>
                    {selected.category !== "wedding" && selected.category !== "birthday" && values.date && <section className="event-countdown-card"><span>COUNTDOWN</span><h3>Đếm ngược đến giờ tổ chức</h3>{(() => { const target=new Date(values.date+"T"+(values.time||"00:00")+":00").getTime(); const total=Math.max(0,Math.floor((target-countdownNow)/1000)); return <div className="event-countdown-units">{[{n:Math.floor(total/86400),t:"Ngày"},{n:Math.floor(total%86400/3600),t:"Giờ"},{n:Math.floor(total%3600/60),t:"Phút"},{n:total%60,t:"Giây"}].map(v=><div key={v.t}><b>{String(v.n).padStart(2,"0")}</b><small>{v.t}</small></div>)}</div>; })()}</section>}
                     {selected.category === "congratulations" && <section className="congratulations-message"><span>WITH PRIDE & JOY</span><h2>{values.recipient || "Bạn"}</h2><p>{values.message || "Chúc mừng bạn với thành tựu tuyệt vời này!"}</p><b>{values.sender || values.host || selectedCategory.defaultHost}</b></section>}
                    {selected.category === "birthday" ? <>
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
                      </section>
                      <section className="birthday-section birthday-location"><span className="birthday-eyebrow">PARTY ADDRESS</span><h2>{values.venueName || "Địa điểm tổ chức"}</h2><p>{values.venue || "Địa chỉ sẽ được cập nhật"}</p>
                        {(values.venue || values.venueName) && <iframe className="invitation-map-embed" title="Bản đồ địa điểm sinh nhật" loading="lazy" src={"https://www.google.com/maps?q="+encodeURIComponent([values.venueName,values.venue].filter(Boolean).join(", "))+"&output=embed"}/>}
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
                    </> : selected.category === "wedding" ? <WeddingInvitationPages values={values} guestName={previewGuestName} countdownNow={countdownNow} templateId={selected.id} textStyles={weddingTextStyles} /> : <>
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
                      {selected.category !== "wedding" && selected.category !== "birthday" && (values.venue || values.venueName) && <section className="generic-invitation-map"><span>LOCATION</span><h3>{values.venueName || "Địa điểm tổ chức"}</h3><p>{values.venue}</p><iframe className="invitation-map-embed" title="Bản đồ địa điểm tổ chức" loading="lazy" src={"https://www.google.com/maps?q="+encodeURIComponent([values.venueName,values.venue].filter(Boolean).join(", "))+"&output=embed"}/></section>}
                       {values.photo && selected.category !== "anniversary" && <img className="category-inside-photo" src={values.photo} alt="Ảnh minh họa thiệp mời" />}
                      {supplementalPhotos.length > 0 && <section className="extra-album-preview"><span>ẢNH BỔ SUNG</span><h3>Những khoảnh khắc đáng nhớ</h3><div className="birthday-gallery">{supplementalPhotos.map((src,index)=><figure key={"extra-photo-"+index}><img src={src} alt={"Ảnh "+(index+1)}/><figcaption>Ảnh {index+1}</figcaption></figure>)}</div></section>}
                      {selected.category !== "anniversary" && <div className="category-inside-footer"><span>WITH JOY & GRATITUDE</span><b>{values.host || selectedCategory.defaultHost}</b><small>MADE WITH CART ✦</small></div>}
                    </>}
                    </InvitationContentPages>
                    {insertedWidgets.map((entry,index)=>{const widget=INVITATION_WIDGETS.find(item=>item.id===entry.widgetId);if(!widget)return null;const dateValue=values.date||"";const eventDate=dateValue?new Date(dateValue+"T"+(values.time||"00:00")+":00"):null;const validDate=!!eventDate&&!Number.isNaN(eventDate.getTime());const remaining=validDate?Math.max(0,eventDate!.getTime()-countdownNow):0;const days=Math.floor(remaining/86400000),hours=Math.floor(remaining%86400000/3600000),minutes=Math.floor(remaining%3600000/60000),seconds=Math.floor(remaining%60000/1000);const mapQuery=values.venue||values.venueName||"";const mapHref=values.mapUrl||"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(mapQuery);const youtubeId=(values.videoUrl||"").match(/(?:youtu\\.be\\/|youtube\\.com\\/(?:watch\\?v=|embed\\/|shorts\\/))([A-Za-z0-9_-]{11})/)?.[1];const phone=values.contactPhone||values.phone||"";const photos=(values.gallery||"").split(",").map((v:string)=>v.trim()).filter(Boolean);const slide=widgetSlideIndex[entry.instanceId]||0;const guestParam=typeof window!=="undefined"?new URLSearchParams(window.location.search).get("guest")||new URLSearchParams(window.location.search).get("to"):"";return <section key={entry.instanceId} className={"inserted-invitation-widget widget-"+widget.id}><button type="button" className="inserted-widget-remove" onClick={()=>setInsertedWidgets(current=>current.filter(item=>item.instanceId!==entry.instanceId))} aria-label={"Xóa "+widget.name}>×</button><span className="inserted-widget-kicker">{widget.category} · {String(index+1).padStart(2,"0")}</span><h3>{widget.name}</h3>
                    {widget.id==="calendar"&&<div className="widget-calendar"><b>{validDate?eventDate!.toLocaleDateString("vi-VN",{month:"long",year:"numeric"}):"Lịch ngày cưới"}</b><div className="widget-calendar-days">{["T2","T3","T4","T5","T6","T7","CN"].map(d=><small key={d}>{d}</small>)}{Array.from({length:validDate?(new Date(eventDate!.getFullYear(),eventDate!.getMonth(),1).getDay()+6)%7:0},(_,i)=><i key={"blank"+i}/>)}{Array.from({length:validDate?new Date(eventDate!.getFullYear(),eventDate!.getMonth()+1,0).getDate():31},(_,i)=><span key={i} className={validDate&&i+1===eventDate!.getDate()?"is-wedding-day":""}>{i+1}</span>)}</div></div>}
                    {widget.id==="countdown"&&<div className="widget-countdown">{[["Ngày",days],["Giờ",hours],["Phút",minutes],["Giây",seconds]].map(([label,value])=><div key={String(label)}><b>{String(value).padStart(2,"0")}</b><small>{label}</small></div>)}</div>}
                    {widget.id==="map"&&<><p>{values.venueName||values.venue||"Vui lòng cập nhật địa điểm tổ chức"}</p>{mapQuery&&<iframe className="widget-map-embed" title="Bản đồ địa điểm tổ chức" loading="lazy" src={"https://www.google.com/maps?q="+encodeURIComponent(mapQuery)+"&output=embed"}/>}<a href={mapHref} target="_blank" rel="noreferrer">⌖ Mở trong Maps ↗</a></>}
                    {widget.id==="reminder"&&<><p>Đừng quên chung vui cùng {values.bride||"cô dâu"} & {values.groom||"chú rể"}.</p><a target="_blank" rel="noreferrer" href={"https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent("Đám cưới "+(values.bride||"")+" & "+(values.groom||""))+"&dates="+(validDate?eventDate!.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"")+"/"+new Date(eventDate!.getTime()+2*3600000).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""):"")+"&location="+encodeURIComponent(values.venue||"")}>＋ Lưu vào Google Calendar</a></>}
                    {widget.id==="timeline"&&<ol className="widget-timeline">{(values.timeline||"17:00 | Đón khách\n17:30 | Khai tiệc\n19:00 | Văn nghệ\n21:00 | Tiễn khách").split(/\r?\n/).filter(Boolean).map((line:string,i:number)=>{const parts=line.split("|");return <li key={i}><b>{(parts[0]||"").trim()}</b><span>{(parts.slice(1).join("|")||"Sự kiện").trim()}</span></li>;})}</ol>}
                    {widget.id==="call"&&<><p>{values.contactName||"Liên hệ gia đình"}</p>{phone?<a href={"tel:"+phone}>☎ Gọi ngay {phone}</a>:<span>Thêm số điện thoại liên hệ trong phần thông tin thiệp.</span>}</>}
                    {widget.id==="rsvp"&&<form className="widget-rsvp" onSubmit={event=>{event.preventDefault();setRsvpReply("Cảm ơn bạn! Phản hồi tham dự đã được ghi nhận trên bản xem trước.");}}><input required value={rsvpGuestName} onChange={e=>setRsvpGuestName(e.target.value)} placeholder="Họ và tên khách mời"/><select value={rsvpReply.startsWith("Tham dự")?"yes":rsvpReply.startsWith("Không")?"no":""} onChange={e=>setRsvpReply(e.target.value==="yes"?"Tham dự":"Không tham dự")} required><option value="">Bạn sẽ tham dự chứ?</option><option value="yes">Có, tôi sẽ tham dự</option><option value="no">Rất tiếc, tôi không thể</option></select><button type="submit">Gửi xác nhận</button>{rsvpReply.startsWith("Cảm ơn")&&<small>{rsvpReply}</small>}</form>}
                    {widget.id==="custom-form"&&<form className="widget-rsvp" onSubmit={e=>{e.preventDefault();setWidgetNotice("Đã ghi nhận câu trả lời xem trước: "+customWidgetAnswer);}}><label>Bạn muốn gửi lời nhắn hoặc yêu cầu gì cho cô dâu chú rể?</label><textarea value={customWidgetAnswer} onChange={e=>setCustomWidgetAnswer(e.target.value)} placeholder="Nhập câu trả lời..."/><button type="submit">Gửi câu trả lời</button></form>}
                    {widget.id==="guest-name"&&<p className="widget-guest-greeting">Trân trọng kính mời <b>{guestParam||rsvpGuestName||"Quý khách"}</b> đến chung vui cùng chúng tôi.</p>}
                    {widget.id==="gift-qr"&&<div className="widget-gift-qr">{values.brideQr&&<div>{/* QR ảnh cô dâu */}<img src={values.brideQr} alt="QR cô dâu"/><b>{values.brideAccountName||"Cô dâu"}</b><small>{values.brideBank} · {values.brideAccount}</small></div>}{values.groomQr&&<div><img src={values.groomQr} alt="QR chú rể"/><b>{values.groomAccountName||"Chú rể"}</b><small>{values.groomBank} · {values.groomAccount}</small></div>}{!values.brideQr&&!values.groomQr&&<p>Thêm ảnh QR và thông tin tài khoản trong phần Hộp quà mừng.</p>}</div>}
                    {widget.id==="guestbook"&&<form className="widget-rsvp" onSubmit={e=>{e.preventDefault();if(guestbookDraft.trim()){setGuestbookEntries(old=>[...old,guestbookDraft.trim()]);setGuestbookDraft("");}}}><textarea value={guestbookDraft} onChange={e=>setGuestbookDraft(e.target.value)} placeholder="Viết lời chúc dành cho hai bạn..."/><button type="submit">Gửi lời chúc</button><div className="widget-guestbook-entries">{guestbookEntries.map((wish,i)=><p key={i}>❝ {wish}</p>)}</div></form>}
                    {(widget.id==="album"||widget.id==="slideshow")&&<div className="widget-photo-gallery">{photos.length? <><img src={photos[slide%photos.length]} alt="Ảnh trong album"/><div><button type="button" onClick={()=>setWidgetSlideIndex(old=>({...old,[entry.instanceId]:(slide+photos.length-1)%photos.length}))}>‹</button><small>{slide%photos.length+1}/{photos.length}</small><button type="button" onClick={()=>setWidgetSlideIndex(old=>({...old,[entry.instanceId]:(slide+1)%photos.length}))}>›</button></div></>:<p>Thêm các URL ảnh, phân cách bằng dấu phẩy, trong mục Album ảnh.</p>}</div>}
                    {widget.id==="youtube"&&<div className="widget-youtube">{youtubeId?<iframe title="Video kỷ niệm trên YouTube" src={"https://www.youtube-nocookie.com/embed/"+youtubeId} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>:<p>Thêm liên kết YouTube hợp lệ vào trường videoUrl để nhúng video tại đây.</p>}</div>}
                    {widget.id==="envelope"&&<div className="widget-envelope"><span>✉</span><b>With love,</b><small>Nhấn mở thiệp để bắt đầu hành trình hạnh phúc</small></div>}
                    {widget.id==="particles"&&<div className="widget-particles">✧　♡　✦　❀　✧　♡<small>Hiệu ứng hạt trang trí đang bật trong bản xem trước</small></div>}
                    </section>;})}
                    {insertedGraphics.map((entry,index)=>{const sticker=GRAPHIC_STICKERS.find(item=>item.id===entry.stickerId);if(!sticker)return null;return <div key={entry.id} data-canvas-graphic="true" data-canvas-edit-key={entry.id} className={"canvas-inserted-graphic graphic-style-"+sticker.style+(selectedCanvasItem?.key===entry.id?" canvas-item-selected":"")} style={{position:"absolute",left:"50%",top:`${18+(index%8)*8}%`,transform:"translate(-50%,-50%)",color:sticker.color,zIndex:canvasLayers[entry.id]||3,rotate:(canvasRotations[entry.id]||0)+"deg",translate:(canvasPositions[entry.id]?.x||0)+"px "+(canvasPositions[entry.id]?.y||0)+"px"}}>{sticker.glyph}</div>})}
                    {canvasShapes.map((shape,index)=>{const shapeName=({line:"Đường kẻ",rectangle:"Hình chữ nhật",square:"Hình vuông",circle:"Hình tròn",triangle:"Tam giác"} as Record<CanvasShapeType,string>)[shape.type];return <div key={shape.id} data-canvas-shape="true" data-canvas-edit-key={shape.id} aria-label={shapeName} className={"canvas-inserted-shape shape-type-"+shape.type+(selectedCanvasItem?.key===shape.id?" canvas-item-selected":"")} style={{position:"absolute",left:"50%",top:`${35+index*7}%`,marginLeft:-shape.width/2,width:shape.width,height:shape.height,background:shape.color,borderColor:shape.color,"--shape-color":shape.color,zIndex:canvasLayers[shape.id]||2,rotate:(canvasRotations[shape.id]||0)+"deg",translate:(canvasPositions[shape.id]?.x||0)+"px "+(canvasPositions[shape.id]?.y||0)+"px"}}/>})}
                    {insertedBlocks.map((entry,index)=>{const item=INVITATION_BLOCK_TEMPLATES.find(template=>template.id===entry.templateId);if(!item)return null;const photo=values.coverPhoto||values.photo||"";const title=values.title||"Ngày vui của chúng mình";const couple=(values.bride||"Cô dâu")+" & "+(values.groom||"Chú rể");const date=values.date||"Ngày tổ chức";const venue=values.venue||values.venueName||"Địa điểm sẽ được cập nhật";return <section key={entry.instanceId} className={"inserted-invitation-block block-variant-"+item.variant}><button type="button" className="inserted-block-remove" onClick={()=>setInsertedBlocks(current=>current.filter(block=>block.instanceId!==entry.instanceId))} aria-label={"Xóa khối "+item.name}>×</button><span className="inserted-block-eyebrow">{item.category.toUpperCase()} · {String(index+1).padStart(2,"0")}</span>
                      {item.variant==="photo"||item.variant==="polaroid"||item.variant==="film"?<><h3>{item.name==="Khung ảnh lớn"?"A MOMENT TO REMEMBER":item.name}</h3>{photo?<img src={photo} alt="Ảnh minh họa khối mẫu"/>:<div className="inserted-block-photo-placeholder">＋ Thêm ảnh cưới trong mục Hình ảnh</div>}</>
                      :item.variant==="couple"||item.variant==="pair"||item.variant==="grid"?<><h3>{couple}</h3><div className="inserted-block-photo-grid">{[0,1,2].slice(0,item.variant==="pair"?2:3).map(n=><div key={n}>{photo?<img src={photo} alt={"Ảnh kỷ niệm "+(n+1)}/>:<span>＋ Ảnh {n+1}</span>}</div>)}</div></>
                      :item.variant==="calendar"?<><h3>{title}</h3><div className="inserted-block-calendar"><b>{date}</b><strong>♡</strong><small>{couple}</small></div>{photo&&<img src={photo} alt="Ảnh cưới"/>}</>
                      :item.variant==="info"||item.variant==="family"||item.variant==="venue"||item.variant==="lunar"||item.variant==="couple-info"?<><h3>{item.variant==="family"?"THÔNG TIN HAI BÊN GIA ĐÌNH":item.variant==="venue"?"ĐỊA ĐIỂM TỔ CHỨC":item.variant==="lunar"?"NGÀY LÀNH THÁNG TỐT":item.variant==="couple-info"?couple:"THÔNG TIN BUỔI LỄ"}</h3><div className="inserted-block-info"><p><b>Thời gian</b><span>{date}{values.time?" · "+values.time:""}</span></p><p><b>Địa điểm</b><span>{venue}</span></p><p><b>Nhà trai</b><span>{values.groomFamily||"Thông tin gia đình chú rể"}</span></p><p><b>Nhà gái</b><span>{values.brideFamily||"Thông tin gia đình cô dâu"}</span></p></div></>
                      :item.variant==="timeline"?<><h3>LỊCH TRÌNH NGÀY VUI</h3><ol className="inserted-block-timeline">{(values.timeline||"08:00 | Lễ thành hôn\n10:30 | Đón khách & chụp ảnh\n11:00 | Khai tiệc").split(/\r?\n/).filter(Boolean).map((line,i)=>{const parts=line.split("|");return <li key={i}><b>{(parts[0]||"").trim()}</b><span>{(parts.slice(1).join("|")||"Hoạt động").trim()}</span></li>;})}</ol></>
                      :item.variant==="dresscode"?<><h3>DRESSCODE</h3><p>Gợi ý trang phục cho ngày đặc biệt</p><div className="inserted-block-swatches">{["#ead8c6","#b77b70","#d5bd8e","#6e7770","#f4eee5"].map(color=><i key={color} style={{background:color}}/>)}</div></>
                      :item.category==="Lời mời"?<><span className="inserted-block-ornament">✦</span><h3>{item.variant==="script"?"Groom & Bride":"TRÂN TRỌNG KÍNH MỜI"}</h3><b className="inserted-block-couple">{couple}</b><p>{values.invitation||"Sự hiện diện của bạn là niềm vui và vinh dự của gia đình chúng tôi."}</p></>
                      :<><span className="inserted-block-ornament">❝</span><h3>LỜI CẢM ƠN</h3><p>{values.gratitude||values.message||"Cảm ơn bạn đã cùng chúng mình lưu giữ khoảnh khắc đáng nhớ này."}</p></>}
                    </section>;})}
                  </div>
                  {previewOpened && <button type="button" className="universal-cover-close" onClick={()=>setPreviewOpened(false)} aria-label="Đóng thiệp">ĐÓNG THIỆP</button>}
                </div>
              </div>
              <div className="preview-zoom-control">
                <label htmlFor="preview-zoom-slider"><span>KÍCH THƯỚC XEM TRƯỚC</span><b>{zoom}%</b></label>
                <input id="preview-zoom-slider" type="range" min="60" max="130" step="5" value={zoom} onChange={e=>setZoom(Number(e.target.value))} aria-label="Điều chỉnh kích thước thiệp xem trước"/>
                <div><small>Thu nhỏ</small><small>Phóng to</small></div>
              </div>
              <div className="preview-actions">{values.audio && <audio ref={birthdayAudioRef} loop preload="auto" src={values.audio} style={{display:"none"}}/>}{values.video && <div className="anniversary-audio-control"><span>▶ Video giới thiệu</span><video controls playsInline preload="metadata" src={values.video} style={{width:"100%",maxHeight:420,borderRadius:14}}/></div>}{selected.category === "wedding" && <p className="wedding-mode-caption">"VERTICAL WEDDING · CUỘN DỌC"</p>}<p className="preview-label">XEM TRƯỚC · {selectedCategory.name.toUpperCase()}</p></div>
            </div>
          </div>
        </section>
      </div>}
    </main>
  );
}
