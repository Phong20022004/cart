"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type FormEvent, type FocusEvent, type PointerEvent } from "react";
import WeddingInvitationPages from "./wedding-invitation-pages";
import InvitationContentPages from "./invitation-content-pages";
import EditorImageLibrary from "./components/editor/editor-image-library";
import EditorToolRail from "./components/editor/editor-tool-rail";
import EditorTopbar from "./components/editor/editor-topbar";
import CanvasDecorationLayer from "./components/editor/canvas-decoration-layer";
import CanvasLayerManager from "./components/editor/canvas-layer-manager";
import { compressImageToDataUrl } from "../lib/editor/image-processing";
import { useCanvasHistory } from "../lib/editor/use-canvas-history";
import { draftKey, readDraft, writeDraft, listDraftVersions, saveDraftVersion, restoreDraftVersion, type DraftVersion } from "../lib/editor/draft-storage";
import {
  categories,
  templates,
  palettes,
  type CategoryId,
  type CSSVars,
  type Field,
  type Template,
} from "./editor/template-data";
import {
  GRAPHIC_CATEGORIES,
  GRAPHIC_STICKERS,
  INVITATION_BLOCK_TEMPLATES,
  INVITATION_WIDGETS,
  MUSIC_LIBRARY,
  TEMPLATE_SHELF_CATEGORIES,
  type CanvasShape,
  type CanvasShapeType,
  type GraphicCategory,
  type InsertedGraphic,
  type InsertedInvitationBlock,
  type InsertedInvitationWidget,
  type InvitationBlockCategory,
  type InvitationWidgetCategory,
  type TemplateShelfCategory,
} from "./editor/catalogs";


type GuestInviteHistoryEntry = { id:string; guestId:string; guestName:string; action:"queue-started"|"share-opened"|"sent-confirmed"|"skipped"|"queue-stopped"; detail:string; createdAt:string };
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
const GRAPHIC_COLOR_PALETTES = [
  { name:"Hồng phấn", colors:["#F7DDE3","#E8A9B8","#C9788D","#8D5268","#FFF5F2"] },
  { name:"Champagne", colors:["#F4E8D0","#D9BD91","#B58B61","#80634B","#FFF9EF"] },
  { name:"Xanh sage", colors:["#E5EBDD","#B8C9AE","#829B7B","#526B5A","#F7F8F1"] },
  { name:"Biển dịu", colors:["#DCEBF0","#A8C9D5","#6F9EAD","#426D7B","#F5FAFB"] },
  { name:"Tím lavender", colors:["#EEE6F5","#CBB8E0","#A18AC1","#705B91","#FBF8FF"] },
  { name:"Đất ấm", colors:["#F0DED0","#D3A58A","#A96F55","#754B3B","#FBF3EC"] },
] as const;

const DEFAULT_WEDDING_TEXT_STYLES: WeddingTextStyles = {
  couple: { fontFamily: "Cormorant Garamond, serif", color: "#79545b", fontSize: 1 },
  family: { fontFamily: "Be Vietnam Pro, sans-serif", color: "#765d55", fontSize: 1 },
  event: { fontFamily: "Be Vietnam Pro, sans-serif", color: "#68544d", fontSize: 1 },
  message: { fontFamily: "Lora, serif", color: "#8a6269", fontSize: 1 },
  other: { fontFamily: "Be Vietnam Pro, sans-serif", color: "#514b49", fontSize: 1 },
};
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
  {number:1,label:"Tất cả nội dung"}
] as const;
function getEditorPageForField(_key:string,_category:string):number {
  return 1;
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

  const [templateShelfCategory,setTemplateShelfCategory]=useState<TemplateShelfCategory>("Tất cả");
  const [favoriteTemplateIds,setFavoriteTemplateIds]=useState<string[]>([]);
  const [templateShelfNotice,setTemplateShelfNotice]=useState("");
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
    pushCanvasHistory();
    setInsertedWidgets(current=>[...current,{instanceId:"widget-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),widgetId}]);
    setWidgetNotice("Đã thêm tiện ích “"+widget.name+"” vào thiệp.");
  };
  const [selectedCanvasItem, setSelectedCanvasItem] = useState<{key:string;kind:"text"|"image"|"shape"|"graphic"|"block"|"widget";label:string}|null>(null);
  const [selectedCanvasItems,setSelectedCanvasItems]=useState<Array<{key:string;kind:"text"|"image"|"shape"|"graphic"|"block"|"widget";label:string}>>([]);
  const duplicateCanvasGroup=(groupId:string,keys:string[])=>{
    const groupKeys=keys.filter(key=>canvasGroups[key]===groupId);
    if(groupKeys.length===0||groupKeys.some(key=>canvasLocked[key]))return;
    const sourceKeys=groupKeys;
    const newGroupId="group-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
    const keyMap:Record<string,string>={};
    const customCopies:CustomCanvasObject[]=[];
    const shapeCopies:CanvasShape[]=[];
    const graphicCopies:InsertedGraphic[]=[];
    const blockCopies:InsertedInvitationBlock[]=[];
    const widgetCopies:InsertedInvitationWidget[]=[];
    const newGroupKeys:string[]=[];
    const makeId=(prefix:string)=>prefix+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8);
    sourceKeys.forEach(key=>{
      if(key.startsWith("custom-")){
        const source=customCanvasObjects.find(item=>item.id===key);
        if(!source)return;
        const id=makeId(source.kind==="text"?"custom-text-":source.kind==="video"?"custom-video-":"custom-image-");
        keyMap[key]=id;customCopies.push({...source,id,label:(source.label|| (source.kind==="text"?"Ô văn bản":"Ảnh"))+" - bản sao"});
      }else if(key.startsWith("shape-")){
        const source=canvasShapes.find(item=>item.id===key);if(!source)return;
        const id=makeId("shape-");keyMap[key]=id;shapeCopies.push({...source,id});
      }else if(key.startsWith("graphic-")){
        const source=insertedGraphics.find(item=>item.id===key);if(!source)return;
        const id=makeId("graphic-");keyMap[key]=id;graphicCopies.push({...source,id});
      }else if(key.startsWith("__block:")){
        const oldId=key.slice("__block:".length),source=insertedBlocks.find(item=>item.instanceId===oldId);if(!source)return;
        const id=makeId("block-");keyMap[key]="__block:"+id;blockCopies.push({...source,instanceId:id});
      }else if(key.startsWith("__widget:")){
        const oldId=key.slice("__widget:".length),source=insertedWidgets.find(item=>item.instanceId===oldId);if(!source)return;
        const id=makeId("widget-");keyMap[key]="__widget:"+id;widgetCopies.push({...source,instanceId:id});
      }else if(!key.startsWith("__part:")&&!key.startsWith("__auto:")){
        const kind=canvasLayerItems.find(item=>item.key===key)?.kind;
        if(kind!=="text"&&kind!=="image")return;
        const id=makeId(kind==="text"?"custom-text-":"custom-image-");
        const node=previewScrollRef.current?.querySelector<HTMLElement>('[data-canvas-edit-key="'+CSS.escape(key)+'"]');
        const content=kind==="text"?(values[key]??node?.innerText??""):(values[key]??(node instanceof HTMLImageElement?node.currentSrc:node?.getAttribute("src")??""));
        if(!content)return;
        keyMap[key]=id;customCopies.push({id,kind,content,label:(canvasLayerNames[key]|| (kind==="text"?"Văn bản":"Ảnh"))+" - bản sao"});
      }
    });
    Object.entries({...keyMap}).forEach(([oldKey,newKey])=>{
      if(oldKey.startsWith("__block:")||oldKey.startsWith("__widget:")){
        const oldId=oldKey.slice(oldKey.indexOf(":")+1),newId=newKey.slice(newKey.indexOf(":")+1);
        sourceKeys.filter(key=>key.startsWith("__part:")&&key.includes(":"+oldId+":")).forEach(key=>{keyMap[key]=key.replace(":"+oldId+":",":"+newId+":");});
        Object.keys(canvasTextStyles).filter(key=>key.includes(":"+oldId+":")).forEach(key=>{keyMap[key]=key.replace(":"+oldId+":",":"+newId+":");});
      }
    });
    Object.keys(keyMap).forEach(key=>{if(key.startsWith("__part:")||key.startsWith("__auto:"))return;newGroupKeys.push(keyMap[key]);});
    if(!newGroupKeys.length)return;
    pushCanvasHistory();
    setCustomCanvasObjects(current=>[...current,...customCopies]);
    setCanvasShapes(current=>[...current,...shapeCopies]);
    setInsertedGraphics(current=>[...current,...graphicCopies]);
    setInsertedBlocks(current=>[...current,...blockCopies]);
    setInsertedWidgets(current=>[...current,...widgetCopies]);
    const maxLayer=Math.max(1,...Object.values(canvasLayers));
    setCanvasGroups(current=>({...current,...Object.fromEntries(newGroupKeys.map(key=>[key,newGroupId]))}));
    setCanvasGroupNames(current=>({...current,[newGroupId]:(canvasGroupNames[groupId]||"Nhóm vật thể")+" - bản sao"}));
    setCanvasPositions(current=>({...current,...Object.fromEntries(Object.entries(keyMap).filter(([oldKey])=>!oldKey.startsWith("__part:")&&!oldKey.startsWith("__auto:")).map(([oldKey,newKey])=>[newKey,{x:(current[oldKey]?.x||0)+28,y:(current[oldKey]?.y||0)+28}]))}));
    setCanvasRotations(current=>({...current,...Object.fromEntries(Object.entries(keyMap).filter(([oldKey])=>!oldKey.startsWith("__part:")&&!oldKey.startsWith("__auto:")).map(([oldKey,newKey])=>[newKey,current[oldKey]||0]))}));
    setCanvasLayers(current=>({...current,...Object.fromEntries(newGroupKeys.map((key,index)=>[key,maxLayer+index+1]))}));
    setCanvasHidden(current=>({...current,...Object.fromEntries(newGroupKeys.map(key=>[key,false]))}));
    setCanvasLocked(current=>({...current,...Object.fromEntries(newGroupKeys.map(key=>[key,false]))}));
    setCanvasLayerNames(current=>({...current,...Object.fromEntries(Object.entries(keyMap).filter(([oldKey])=>!oldKey.startsWith("__part:")&&!oldKey.startsWith("__auto:")).map(([oldKey,newKey])=>[newKey,(current[oldKey]||canvasLayerItems.find(item=>item.key===oldKey)?.label||"Vật thể")+" - bản sao"]))}));
    setCanvasGraphicSizes(current=>({...current,...Object.fromEntries(Object.entries(keyMap).filter(([oldKey])=>oldKey.startsWith("graphic-")).map(([oldKey,newKey])=>[newKey,current[oldKey]||44]))}));
    setCanvasGraphicColors(current=>({...current,...Object.fromEntries(Object.entries(keyMap).filter(([oldKey])=>oldKey.startsWith("graphic-")&&current[oldKey]).map(([oldKey,newKey])=>[newKey,current[oldKey]]))}));
    setCanvasElementSizes(current=>({...current,...Object.fromEntries(Object.entries(keyMap).filter(([oldKey])=>!oldKey.startsWith("__")).map(([oldKey,newKey])=>[newKey,{...(current[oldKey]||{width:280,height:80})}]))}));
    setCanvasTextStyles(current=>({...current,...Object.fromEntries(Object.entries(keyMap).filter(([oldKey])=>current[oldKey]).map(([oldKey,newKey])=>[newKey,{...current[oldKey]}]))}));
    setCanvasGroupScales(current=>({...current,[newGroupId]:canvasGroupScales[groupId]||1}));
    setSelectedCanvasItems(newGroupKeys.map(key=>({key,kind:key.startsWith("shape-")?"shape":key.startsWith("graphic-")?"graphic":key.startsWith("__block:")?"block":key.startsWith("__widget:")?"widget":(customCopies.find(item=>item.id===key)?.kind==="image"||customCopies.find(item=>item.id===key)?.kind==="video"?"image":"text"),label:canvasLayerNames[key]||"Bản sao"})));
    setSelectedCanvasItem(null);
    setActiveTool("layers");
    setGraphicNotice("Đã nhân bản nhóm thành một nhóm độc lập. Bản sao được đặt lệch 28px để dễ nhận biết.");
  };
  const groupSelectedCanvasItems=()=>{
    if(selectedCanvasItems.length<2)return;
    const groupId="group-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6);
    pushCanvasHistory();
    setCanvasGroups(current=>({...current,...Object.fromEntries(selectedCanvasItems.map(item=>[item.key,groupId]))}));
    setSelectedCanvasItems([...selectedCanvasItems]);
  };
  const scaleSelectedCanvasGroup=(factor:number)=>{
    if(selectedCanvasItems.length<2||!Number.isFinite(factor)||factor<=0)return;
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    const entries=selectedCanvasItems.map(item=>({item,node:Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(node=>node.dataset.canvasEditKey===item.key)})).filter((entry):entry is {item:typeof selectedCanvasItems[number];node:HTMLElement}=>Boolean(entry.node));
    if(entries.length<2)return;
    const rects=entries.map(entry=>entry.node.getBoundingClientRect());
    const centerX=(Math.min(...rects.map(rect=>rect.left))+Math.max(...rects.map(rect=>rect.right)))/2;
    const centerY=(Math.min(...rects.map(rect=>rect.top))+Math.max(...rects.map(rect=>rect.bottom)))/2;
    pushCanvasHistory();
    setCanvasPositions(current=>{
      const next={...current};
      entries.forEach(({item},index)=>{
        const rect=rects[index],position=current[item.key]||{x:0,y:0};
        const itemCenterX=rect.left+rect.width/2,itemCenterY=rect.top+rect.height/2;
        next[item.key]={x:Math.round(position.x+(itemCenterX-centerX)*(factor-1)),y:Math.round(position.y+(itemCenterY-centerY)*(factor-1))};
      });
      return next;
    });
    setCanvasGroupScales(current=>({...current,...Object.fromEntries(entries.map(({item})=>[item.key,Math.max(.2,Math.min(4,(current[item.key]||1)*factor))]))}));
  };
  const ungroupSelectedCanvasItems=()=>{
    if(!selectedCanvasItems.length)return;
    const groupIds=new Set(selectedCanvasItems.map(item=>canvasGroups[item.key]).filter(Boolean));
    if(!groupIds.size)return;
    pushCanvasHistory();
    setCanvasGroups(current=>Object.fromEntries(Object.entries(current).filter(([,groupId])=>!groupIds.has(groupId))));
    setSelectedCanvasItems(selectedCanvasItem?[selectedCanvasItem]:[]);
  };
  const alignSelectedCanvasItems=(alignment:"left"|"center"|"right"|"top"|"middle"|"bottom")=>{
    if(selectedCanvasItems.length<2)return;
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    const selected=selectedCanvasItems.map(item=>({item,node:Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(node=>node.dataset.canvasEditKey===item.key)})).filter((entry):entry is {item:typeof selectedCanvasItems[number];node:HTMLElement}=>Boolean(entry.node));
    if(selected.length<2)return;
    const rects=selected.map(entry=>entry.node.getBoundingClientRect());
    const left=Math.min(...rects.map(rect=>rect.left)),right=Math.max(...rects.map(rect=>rect.right));
    const top=Math.min(...rects.map(rect=>rect.top)),bottom=Math.max(...rects.map(rect=>rect.bottom));
    const centerX=(left+right)/2,centerY=(top+bottom)/2;
    pushCanvasHistory();
    setCanvasPositions(current=>{
      const next={...current};
      selected.forEach(({item,node},index)=>{
        const rect=rects[index];
        const dx=alignment==="left"?left-rect.left:alignment==="right"?right-rect.right:alignment==="center"?centerX-(rect.left+rect.width/2):0;
        const dy=alignment==="top"?top-rect.top:alignment==="bottom"?bottom-rect.bottom:alignment==="middle"?centerY-(rect.top+rect.height/2):0;
        const position=current[item.key]||{x:0,y:0};
        next[item.key]={x:Math.round(position.x+dx),y:Math.round(position.y+dy)};
        node.style.translate=next[item.key].x+"px "+next[item.key].y+"px";
      });
      return next;
    });
  };
  const distributeSelectedCanvasItems=(axis:"horizontal"|"vertical")=>{
    if(selectedCanvasItems.length<3)return;
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    const entries=selectedCanvasItems.map(item=>({item,node:Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(node=>node.dataset.canvasEditKey===item.key)})).filter((entry):entry is {item:typeof selectedCanvasItems[number];node:HTMLElement}=>Boolean(entry.node));
    if(entries.length<3)return;
    const ordered=[...entries].sort((a,b)=>axis==="horizontal"?a.node.getBoundingClientRect().left-b.node.getBoundingClientRect().left:a.node.getBoundingClientRect().top-b.node.getBoundingClientRect().top);
    const rects=ordered.map(entry=>entry.node.getBoundingClientRect());
    const first=axis==="horizontal"?rects[0].left:rects[0].top;
    const last=axis==="horizontal"?rects[rects.length-1].right:rects[rects.length-1].bottom;
    const totalSize=rects.reduce((sum,rect)=>sum+(axis==="horizontal"?rect.width:rect.height),0);
    const gap=(last-first-totalSize)/(rects.length-1);
    if(!Number.isFinite(gap)||gap<0)return;
    pushCanvasHistory();
    setCanvasPositions(current=>{
      const next={...current};
      let cursor=first;
      ordered.forEach(({item,node},index)=>{
        const rect=rects[index];
        const currentStart=axis==="horizontal"?rect.left:rect.top;
        const delta=cursor-currentStart;
        const position=current[item.key]||{x:0,y:0};
        next[item.key]=axis==="horizontal"?{x:Math.round(position.x+delta),y:position.y}:{x:position.x,y:Math.round(position.y+delta)};
        node.style.translate=next[item.key].x+"px "+next[item.key].y+"px";
        cursor+=(axis==="horizontal"?rect.width:rect.height)+gap;
      });
      return next;
    });
  };
  const moveSelectedCanvasIntoSafeArea=()=>{
    const card=previewScrollRef.current?.querySelector(".preview-card") as HTMLElement|null;
    if(!card)return;
    const selection=selectedCanvasItems.length?selectedCanvasItems:(selectedCanvasItem?[selectedCanvasItem]:[]);
    const entries=selection.filter(item=>!canvasLocked[item.key]).map(item=>({item,node:Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(node=>node.dataset.canvasEditKey===item.key)})).filter((entry):entry is {item:typeof selection[number];node:HTMLElement}=>Boolean(entry.node));
    if(!entries.length)return;
    const cardRect=card.getBoundingClientRect();
    const insetX=cardRect.width*safeAreaMargin/100,insetY=cardRect.height*safeAreaMargin/100;
    const safeLeft=cardRect.left+insetX,safeRight=cardRect.right-insetX,safeTop=cardRect.top+insetY,safeBottom=cardRect.bottom-insetY;
    const changes=entries.map(({item,node})=>{
      const rect=node.getBoundingClientRect();
      let dx=rect.left<safeLeft?safeLeft-rect.left:rect.right>safeRight?safeRight-rect.right:0;
      let dy=rect.top<safeTop?safeTop-rect.top:rect.bottom>safeBottom?safeBottom-rect.bottom:0;
      if(rect.width>safeRight-safeLeft)dx=(safeLeft+safeRight)/2-(rect.left+rect.right)/2;
      if(rect.height>safeBottom-safeTop)dy=(safeTop+safeBottom)/2-(rect.top+rect.bottom)/2;
      const position=canvasPositions[item.key]||{x:0,y:0};
      return {key:item.key,node,x:Math.round(position.x+dx),y:Math.round(position.y+dy),changed:Math.abs(dx)>.5||Math.abs(dy)>.5};
    }).filter(entry=>entry.changed);
    if(!changes.length)return;
    pushCanvasHistory();
    changes.forEach(entry=>{entry.node.style.translate=entry.x+"px "+entry.y+"px";});
    setCanvasPositions(current=>{const next={...current};changes.forEach(entry=>{next[entry.key]={x:entry.x,y:entry.y};});return next;});
  };
  const alignSelectedCanvasToSafeEdge=(edge:"left"|"right"|"top"|"bottom")=>{
    const card=previewScrollRef.current?.querySelector(".preview-card") as HTMLElement|null;
    if(!card)return;
    const selection=selectedCanvasItems.length?selectedCanvasItems:(selectedCanvasItem?[selectedCanvasItem]:[]);
    const entries=selection.filter(item=>!canvasLocked[item.key]).map(item=>({item,node:Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(node=>node.dataset.canvasEditKey===item.key)})).filter((entry):entry is {item:typeof selection[number];node:HTMLElement}=>Boolean(entry.node));
    if(!entries.length)return;
    const bounds=card.getBoundingClientRect();
    const safeLeft=bounds.left+bounds.width*safeAreaMargin/100;
    const safeRight=bounds.right-bounds.width*safeAreaMargin/100;
    const safeTop=bounds.top+bounds.height*safeAreaMargin/100;
    const safeBottom=bounds.bottom-bounds.height*safeAreaMargin/100;
    const changes=entries.map(({item,node})=>{
      const rect=node.getBoundingClientRect();
      const delta=edge==="left"?safeLeft-rect.left:edge==="right"?safeRight-rect.right:edge==="top"?safeTop-rect.top:safeBottom-rect.bottom;
      const position=canvasPositions[item.key]||{x:0,y:0};
      return {key:item.key,node,x:Math.round(position.x+(edge==="left"||edge==="right"?delta:0)),y:Math.round(position.y+(edge==="top"||edge==="bottom"?delta:0)),changed:Math.abs(delta)>.5};
    }).filter(entry=>entry.changed);
    if(!changes.length)return;
    pushCanvasHistory();
    changes.forEach(entry=>{entry.node.style.translate=entry.x+"px "+entry.y+"px";});
    setCanvasPositions(current=>{const next={...current};changes.forEach(entry=>{next[entry.key]={x:entry.x,y:entry.y};});return next;});
  };
  const alignSelectedCanvasToSafeCenter=(axis:"horizontal"|"vertical"|"both")=>{
    const card=previewScrollRef.current?.querySelector(".preview-card") as HTMLElement|null;
    if(!card)return;
    const selection=selectedCanvasItems.length?selectedCanvasItems:(selectedCanvasItem?[selectedCanvasItem]:[]);
    const entries=selection.filter(item=>!canvasLocked[item.key]).map(item=>({item,node:Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(node=>node.dataset.canvasEditKey===item.key)})).filter((entry):entry is {item:typeof selection[number];node:HTMLElement}=>Boolean(entry.node));
    if(!entries.length)return;
    const bounds=card.getBoundingClientRect();
    const safeLeft=bounds.left+bounds.width*safeAreaMargin/100;
    const safeRight=bounds.right-bounds.width*safeAreaMargin/100;
    const safeTop=bounds.top+bounds.height*safeAreaMargin/100;
    const safeBottom=bounds.bottom-bounds.height*safeAreaMargin/100;
    const rects=entries.map(({node})=>node.getBoundingClientRect());
    const groupLeft=Math.min(...rects.map(rect=>rect.left));
    const groupRight=Math.max(...rects.map(rect=>rect.right));
    const groupTop=Math.min(...rects.map(rect=>rect.top));
    const groupBottom=Math.max(...rects.map(rect=>rect.bottom));
    const dx=axis==="vertical"?0:(safeLeft+safeRight)/2-(groupLeft+groupRight)/2;
    const dy=axis==="horizontal"?0:(safeTop+safeBottom)/2-(groupTop+groupBottom)/2;
    const changes=entries.map(({item,node})=>{
      const position=canvasPositions[item.key]||{x:0,y:0};
      return {key:item.key,node,x:Math.round(position.x+dx),y:Math.round(position.y+dy)};
    }).filter(entry=>Math.abs(entry.x-(canvasPositions[entry.key]?.x||0))>0||Math.abs(entry.y-(canvasPositions[entry.key]?.y||0))>0);
    if(!changes.length)return;
    pushCanvasHistory();
    changes.forEach(entry=>{entry.node.style.translate=entry.x+"px "+entry.y+"px";});
    setCanvasPositions(current=>{const next={...current};changes.forEach(entry=>{next[entry.key]={x:entry.x,y:entry.y};});return next;});
  };
  const distributeSelectedCanvasCenters=(axis:"horizontal"|"vertical")=>{
    if(selectedCanvasItems.length<3||selectedCanvasItems.some(item=>canvasLocked[item.key]))return;
    const card=previewScrollRef.current?.querySelector(".preview-card");if(!card)return;
    const entries=selectedCanvasItems.map(item=>({item,node:Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(node=>node.dataset.canvasEditKey===item.key)})).filter((entry):entry is {item:typeof selectedCanvasItems[number];node:HTMLElement}=>Boolean(entry.node));
    if(entries.length<3)return;
    const ordered=[...entries].sort((a,b)=>{const ra=a.node.getBoundingClientRect(),rb=b.node.getBoundingClientRect();return axis==="horizontal"?ra.left+ra.width/2-(rb.left+rb.width/2):ra.top+ra.height/2-(rb.top+rb.height/2);});
    const rects=ordered.map(entry=>entry.node.getBoundingClientRect());
    const first=axis==="horizontal"?rects[0].left+rects[0].width/2:rects[0].top+rects[0].height/2;
    const last=axis==="horizontal"?rects[rects.length-1].left+rects[rects.length-1].width/2:rects[rects.length-1].top+rects[rects.length-1].height/2;
    pushCanvasHistory();
    setCanvasPositions(current=>{const next={...current};ordered.forEach(({item,node},index)=>{const rect=rects[index],desired=first+(last-first)*index/(rects.length-1),actual=axis==="horizontal"?rect.left+rect.width/2:rect.top+rect.height/2,delta=Math.round(desired-actual),position=current[item.key]||{x:0,y:0};next[item.key]=axis==="horizontal"?{x:position.x+delta,y:position.y}:{x:position.x,y:position.y+delta};node.style.translate=next[item.key].x+"px "+next[item.key].y+"px";});return next;});
  };
  const toggleSelectedCanvasLocks=()=>{
    if(selectedCanvasItems.length<2)return;
    const allLocked=selectedCanvasItems.every(item=>canvasLocked[item.key]);
    pushCanvasHistory();
    setCanvasLocked(current=>({...current,...Object.fromEntries(selectedCanvasItems.map(item=>[item.key,!allLocked]))}));
  };
  type CustomCanvasObject = {id:string;kind:"text"|"image"|"video";content:string;label?:string};
  type CanvasTextStyle = {fontSize:number;color:string;fontFamily:string;displayFont:string;fontWeight:string;textAlign:"left"|"center"|"right";verticalAlign:"top"|"middle"|"bottom";lineHeight:number;letterSpacing:number;italic:boolean;underline:boolean;opacity:number};
  const [canvasTextStyles,setCanvasTextStyles]=useState<Record<string,CanvasTextStyle>>({});
  const TYPOGRAPHY_FONTS = [
    {id:"great-vibes",name:"Great Vibes",family:"'Great Vibes', cursive",category:"Viết tay",sample:"Forever Love"},
    {id:"dancing-script",name:"Dancing Script",family:"'Dancing Script', cursive",category:"Viết tay",sample:"Our Wedding"},
    {id:"caveat",name:"Caveat",family:"'Caveat', cursive",category:"Viết tay",sample:"Save the Date"},
    {id:"allura",name:"Allura",family:"'Allura', cursive",category:"Viết tay",sample:"Together"},
    {id:"sacramento",name:"Sacramento",family:"'Sacramento', cursive",category:"Viết tay",sample:"The Wedding"},
    {id:"parisienne",name:"Parisienne",family:"'Parisienne', cursive",category:"Viết tay",sample:"Our Story"},
    {id:"satisfy",name:"Satisfy",family:"'Satisfy', cursive",category:"Viết tay",sample:"With Love"},
    {id:"cormorant",name:"Cormorant Garamond",family:"'Cormorant Garamond', serif",category:"Cổ điển",sample:"The Wedding"},
    {id:"playfair",name:"Playfair Display",family:"'Playfair Display', serif",category:"Cổ điển",sample:"Celebration"},
    {id:"montserrat",name:"Montserrat",family:"'Montserrat', sans-serif",category:"Hiện đại",sample:"SAVE THE DATE"}
  ];
  const TYPOGRAPHY_VARIANTS = [
    {id:"rose",label:"Hồng phấn",color:"#a85f70",size:34,weight:"500",italic:false,spacing:.2},
    {id:"champagne",label:"Champagne",color:"#a17b45",size:32,weight:"600",italic:false,spacing:.8},
    {id:"ink",label:"Mực đậm",color:"#39424e",size:30,weight:"700",italic:false,spacing:.1},
    {id:"romantic",label:"Lãng mạn",color:"#86566d",size:36,weight:"500",italic:true,spacing:.4},
    {id:"soft",label:"Thanh nhẹ",color:"#8b817b",size:28,weight:"400",italic:false,spacing:1.4}
  ];
  const TYPOGRAPHY_PRESETS = TYPOGRAPHY_FONTS.flatMap(font=>TYPOGRAPHY_VARIANTS.map(variant=>({
    id:font.id+"-"+variant.id,
    name:(font.category==="Viết tay"?"Viết tay · ":"")+font.name+" · "+variant.label,
    description:font.category+" • "+variant.label,
    category:font.category,
    sample:font.sample,
    style:{fontSize:font.category==="Hiện đại"?variant.size-8:variant.size,color:variant.color,fontFamily:font.family,displayFont:font.family,fontWeight:variant.weight,textAlign:"center" as const,verticalAlign:"middle" as const,lineHeight:1.3,letterSpacing:variant.spacing,italic:variant.italic,underline:false,opacity:1}
  })));
  type CustomFont = {id:string;name:string;family:string;dataUrl:string;format:string};
  const [customFonts,setCustomFonts]=useState<CustomFont[]>([]);
  const [customFontNotice,setCustomFontNotice]=useState("");
  const [customFontBusy,setCustomFontBusy]=useState(false);
  const customFontInputRef=useRef<HTMLInputElement|null>(null);
  const [favoriteTextStyles,setFavoriteTextStyles]=useState<Record<string,CanvasTextStyle>>({});
  const [favoriteTextStyleName,setFavoriteTextStyleName]=useState("");
  const [selectedFavoriteTextStyle,setSelectedFavoriteTextStyle]=useState("");
  const [typographySearch,setTypographySearch]=useState("");
  const [typographyCategory,setTypographyCategory]=useState("Tất cả");
  useEffect(()=>{
    if(typeof document==="undefined")return;
    let cancelled=false;
    customFonts.forEach(font=>{
      if(document.fonts.check('16px "'+font.family+'"'))return;
      try{
        const face=new FontFace(font.family,'url("'+font.dataUrl+'")');
        void face.load().then(loaded=>{if(!cancelled)document.fonts.add(loaded);}).catch(()=>{if(!cancelled)setCustomFontNotice("Không thể nạp phông "+font.name+". Hãy tải lại tệp phông hợp lệ.");});
      }catch{if(!cancelled)setCustomFontNotice("Tệp phông "+font.name+" không được trình duyệt hỗ trợ.");}
    });
    return()=>{cancelled=true;};
  },[customFonts]);
  const [customCanvasObjects,setCustomCanvasObjects]=useState<CustomCanvasObject[]>([]);
  const [customTextSearch,setCustomTextSearch]=useState("");
  const [graphicCategory,setGraphicCategory]=useState<"Tất cả"|GraphicCategory>("Tất cả");
  const [graphicSearch,setGraphicSearch]=useState("");
  const [graphicFavoritesOnly,setGraphicFavoritesOnly]=useState(false);
  const [favoriteGraphicIds,setFavoriteGraphicIds]=useState<string[]>([]);
  const [expandedGraphicCategories,setExpandedGraphicCategories]=useState<GraphicCategory[]>([]);
  useEffect(()=>{try{const saved=window.localStorage.getItem("cart-favorite-graphics");if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))setFavoriteGraphicIds(parsed.filter((id):id is string=>typeof id==="string"));}}catch{}},[]);
  useEffect(()=>{try{window.localStorage.setItem("cart-favorite-graphics",JSON.stringify(favoriteGraphicIds));}catch{}},[favoriteGraphicIds]);
  const [insertedGraphics,setInsertedGraphics]=useState<InsertedGraphic[]>([]);
  const [graphicNotice,setGraphicNotice]=useState("");
  const insertGraphic=(stickerId:string,dropPoint?:{x:number;y:number})=>{const sticker=GRAPHIC_STICKERS.find(item=>item.id===stickerId);if(!sticker)return;const id="graphic-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);pushCanvasHistory();setInsertedGraphics(old=>[...old,{id,stickerId}]);if(dropPoint){const card=previewScrollRef.current?.querySelector(".preview-card");const rect=card?.getBoundingClientRect();if(rect)setCanvasPositions(old=>({...old,[id]:{x:dropPoint.x-rect.left-rect.width/2,y:dropPoint.y-rect.top-rect.height*.18}}));}setSelectedCanvasItem({key:id,kind:"graphic",label:sticker.name});setActiveTool("graphics");setGraphicNotice("Đã thêm "+sticker.name+" vào thiệp. Kéo sticker đến vị trí phù hợp trên canvas.");};
  const [canvasImageFrames,setCanvasImageFrames]=useState<Record<string,"square"|"rounded"|"circle"|"arch"|"diamond">>({});
  const [canvasShapes,setCanvasShapes] = useState<CanvasShape[]>([]);
  const [shapeColor,setShapeColor] = useState("#c58b68");
  const [shapeWidth,setShapeWidth] = useState(180);
  const [shapeHeight,setShapeHeight] = useState(90);
  const [shapeNotice,setShapeNotice] = useState("");
  const insertCanvasShape=(type:CanvasShapeType)=>{const id="shape-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);const shape:CanvasShape={id,type,color:shapeColor,width:type==="line"?220:shapeWidth,height:type==="line"?3:type==="square"||type==="circle"?Math.min(shapeWidth,shapeHeight):type==="star"||type==="heart"||type==="diamond"||type==="hexagon"||type==="pentagon"?Math.min(shapeWidth,shapeHeight):shapeHeight};pushCanvasHistory();setCanvasShapes(current=>[...current,shape]);setSelectedCanvasItem({key:id,kind:"shape",label:({line:"Đường kẻ",rectangle:"Hình chữ nhật",square:"Hình vuông",circle:"Hình tròn",triangle:"Tam giác",star:"Ngôi sao",heart:"Trái tim",diamond:"Hình thoi",hexagon:"Lục giác",pentagon:"Ngũ giác",arrow:"Mũi tên"} as Record<CanvasShapeType,string>)[type]});setActiveTool("shapes");setShapeNotice("Đã thêm hình dạng vào thiệp. Kéo trực tiếp trên canvas để di chuyển.");};
  const insertInvitationBlock = (templateId:string) => {
    const template=INVITATION_BLOCK_TEMPLATES.find(item=>item.id===templateId);
    if(!template)return;
    if(template.premium){setBlockNotice("Khối này thuộc thư viện trả phí. Hiện CART chưa tích hợp thanh toán/mở khóa Premium.");return;}
    pushCanvasHistory();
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
    setCanvasPositions({});setCanvasTextStyles({});setCanvasGraphicSizes({});setCanvasGraphicColors({});setCanvasElementSizes({});setCanvasRotations({});setCanvasLayers({});setCanvasShapes([]);setInsertedGraphics([]);
    setInsertedBlocks([]);setInsertedWidgets([]);
    setSelectedCanvasItem(null);
    setDesignName(template.name+" · "+template.id.toUpperCase());
    setTemplateShelfNotice("Đã áp dụng mẫu mới. Tên, ngày cưới, địa điểm và nội dung sự kiện được giữ nguyên; bố cục, phong cách và các khối chèn thêm đã được làm mới.");
  };
  const selectedCanvasElementRef = useRef<HTMLElement|null>(null);
  const lastCanvasPointerRef=useRef<{x:number;y:number}|null>(null);
  const canvasDragRef = useRef<{key:string;startX:number;startY:number;originX:number;originY:number;x:number;y:number;element:HTMLElement;groupKeys:string[];groupOrigins:Record<string,{x:number;y:number}>}|null>(null);
  const [canvasPositions, setCanvasPositions] = useState<Record<string,{x:number;y:number}>>({});
  const [canvasAlignmentGuides,setCanvasAlignmentGuides]=useState<{x:number|null;y:number|null}>({x:null,y:null});
  const [safeAreaVisible,setSafeAreaVisible]=useState(false);
  const [safeAreaMargin,setSafeAreaMargin]=useState(8);
  const [canvasGraphicSizes,setCanvasGraphicSizes]=useState<Record<string,number>>({});
  const [canvasGraphicColors,setCanvasGraphicColors]=useState<Record<string,string>>({});
  const [canvasElementSizes,setCanvasElementSizes]=useState<Record<string,{width:number;height:number}>>({});
  const resizeDragRef=useRef<{key:string;handle:string;startX:number;startY:number;width:number;height:number;position:{x:number;y:number};element:HTMLElement;startFontSize?:number;nextFontSize?:number;nextGraphicSize?:number;nextSize?:{width:number;height:number};nextPosition?:{x:number;y:number}}|null>(null);
  const [canvasItemWidth, setCanvasItemWidth] = useState(240);
  const [canvasRotations, setCanvasRotations] = useState<Record<string,number>>({});
  const [canvasLayers, setCanvasLayers] = useState<Record<string,number>>({});
  const [canvasLayerNames, setCanvasLayerNames] = useState<Record<string,string>>({});
  const [canvasHidden, setCanvasHidden] = useState<Record<string,boolean>>({});
  const [canvasLocked, setCanvasLocked] = useState<Record<string,boolean>>({});
  const [canvasGroups,setCanvasGroups]=useState<Record<string,string>>({});
  const [canvasGroupNames,setCanvasGroupNames]=useState<Record<string,string>>({});
  const [canvasGroupScales,setCanvasGroupScales]=useState<Record<string,number>>({});
  const [canvasGroupOpacities,setCanvasGroupOpacities]=useState<Record<string,number>>({});
  const [canvasGroupBorders,setCanvasGroupBorders]=useState<Record<string,{color:string;width:number;style:"solid"|"dashed"|"dotted";radius:number}>>({});
  const [canvasObjectBorders,setCanvasObjectBorders]=useState<Record<string,{color:string;width:number;style:"solid"|"dashed"|"dotted";radius:number}>>({});
  const [canvasObjectShadows,setCanvasObjectShadows]=useState<Record<string,{enabled:boolean;color:string;opacity:number;blur:number;spread:number;offsetX:number;offsetY:number}>>({});
  const [canvasGroupShadows,setCanvasGroupShadows]=useState<Record<string,{enabled:boolean;color:string;opacity:number;blur:number;spread:number;offsetX:number;offsetY:number}>>({});
  const [canvasObjectAnimations,setCanvasObjectAnimations]=useState<Record<string,{type:"none"|"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float";duration:number;delay:number;iterations:number;order:number;stagger:number}>>({});
  const [canvasObjectAnimationExtras,setCanvasObjectAnimationExtras]=useState<Record<string,Array<{id:string;type:"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float";duration:number;delay:number;iterations:number}>>>({});
  const [animationExtraType,setAnimationExtraType]=useState<"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float">("zoom");
  const [timelinePlaying,setTimelinePlaying]=useState(false);
  const [timelineElapsed,setTimelineElapsed]=useState(0);
  const timelineElapsedRef=useRef(0);
  const [timelineRunToken,setTimelineRunToken]=useState(0);
  const [timelineZoom,setTimelineZoom]=useState(1);
  const [selectedTimelineEffects,setSelectedTimelineEffects]=useState<string[]>([]);
  const [selectedTimelineObjects,setSelectedTimelineObjects]=useState<string[]>([]);
  const [selectedTimelineKeyframes,setSelectedTimelineKeyframes]=useState<string[]>([]);
  const [timelineActionHistory,setTimelineActionHistory]=useState<Array<{id:string;label:string;time:number}>>([]);
  const [selectedKeyframeClipboard,setSelectedKeyframeClipboard]=useState<{frames:Array<{sourceKey:string;frame:{id:string;time:number;x:number;y:number;rotation:number;opacity:number;width?:number;height?:number;color?:string;backgroundColor?:string;easing?:"linear"|"ease-in"|"ease-out"|"ease-in-out"|"bezier";bezier?:{x1:number;y1:number;x2:number;y2:number};motionPath?:{x1:number;y1:number;x2:number;y2:number}}}>;originTime:number}|null>(null);
  const [canvasObjectKeyframes,setCanvasObjectKeyframes]=useState<Record<string,Array<{id:string;time:number;x:number;y:number;rotation:number;opacity:number;width?:number;height?:number;color?:string;backgroundColor?:string;easing?:"linear"|"ease-in"|"ease-out"|"ease-in-out"|"bezier";bezier?:{x1:number;y1:number;x2:number;y2:number};motionPath?:{x1:number;y1:number;x2:number;y2:number}}>>>({});
  const keyframeDragRef=useRef<{key:string;frameId:string;pointerId:number;startX:number;startTime:number;trackWidth:number}|null>(null);
  const keyframeGroupDragRef=useRef<{pointerId:number;startX:number;trackWidth:number;frames:Record<string,Array<{id:string;time:number}>>}|null>(null);
  const [animationClipboard,setAnimationClipboard]=useState<{type:"none"|"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float";duration:number;delay:number;iterations:number;order:number;stagger:number}|null>(null);
  const [keyframeClipboard,setKeyframeClipboard]=useState<{frames:Array<{id:string;time:number;x:number;y:number;rotation:number;opacity:number;width?:number;height?:number;color?:string;backgroundColor?:string;easing?:"linear"|"ease-in"|"ease-out"|"ease-in-out"|"bezier";bezier?:{x1:number;y1:number;x2:number;y2:number};motionPath?:{x1:number;y1:number;x2:number;y2:number}}>;animation?:{type:"none"|"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float";duration:number;delay:number;iterations:number;order:number;stagger:number};extras:Array<{id:string;type:"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float";duration:number;delay:number;iterations:number}>}|null>(null);
  const timelineDragRef=useRef<{key:string;effectId?:string;mode:"move"|"start"|"end";pointerId:number;startX:number;start:number;duration:number;trackWidth:number}|null>(null);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (!selectedTimelineKeyframes.length) return;
      const shortcut = event.metaKey || event.ctrlKey;
      const selectedFrames = selectedTimelineObjects.flatMap(sourceKey => (canvasObjectKeyframes[sourceKey] || []).filter(frame => selectedTimelineKeyframes.includes(sourceKey + "::" + frame.id)).map(frame => ({ sourceKey, frame: { ...frame } })));
      if (!selectedFrames.length) return;
      if (shortcut && event.key.toLowerCase() === "c") {
        event.preventDefault();
        setSelectedKeyframeClipboard({ frames: selectedFrames, originTime: Math.min(...selectedFrames.map(entry => entry.frame.time)) });
      } else if (shortcut && event.key.toLowerCase() === "x") {
        event.preventDefault();
        setSelectedKeyframeClipboard({ frames: selectedFrames, originTime: Math.min(...selectedFrames.map(entry => entry.frame.time)) });
        recordTimelineAction("cut-selected-keyframes");
        setCanvasObjectKeyframes(old => {
          const next = { ...old };
          selectedFrames.forEach(({ sourceKey, frame }) => { next[sourceKey] = (next[sourceKey] || []).filter(entry => entry.id !== frame.id); });
          return next;
        });
        setSelectedTimelineKeyframes([]);
      } else if (shortcut && event.key.toLowerCase() === "v" && selectedCanvasItem && !canvasLocked[selectedCanvasItem.key] && selectedKeyframeClipboard) {
        event.preventDefault();
        const targetKey = selectedCanvasItem.key;
        const pasted = selectedKeyframeClipboard.frames.map(({ frame }) => ({ ...frame, id: "kf-" + Date.now() + "-" + Math.random().toString(36).slice(2, 9), time: Math.max(0, timelineElapsed + frame.time - selectedKeyframeClipboard.originTime) }));
        recordTimelineAction("paste-selected-keyframes");
        setCanvasObjectKeyframes(old => ({ ...old, [targetKey]: [...(old[targetKey] || []), ...pasted].sort((a, b) => a.time - b.time) }));
        setSelectedTimelineKeyframes(pasted.map(frame => targetKey + "::" + frame.id));
      } else if (!shortcut && (event.key === "Delete" || event.key === "Backspace")) {
        event.preventDefault();
        recordTimelineAction("delete-selected-keyframes");
        setCanvasObjectKeyframes(old => {
          const next = { ...old };
          selectedFrames.forEach(({ sourceKey, frame }) => { next[sourceKey] = (next[sourceKey] || []).filter(entry => entry.id !== frame.id); });
          return next;
        });
        setSelectedTimelineKeyframes([]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTimelineKeyframes, selectedTimelineObjects, canvasObjectKeyframes, selectedCanvasItem, canvasLocked, selectedKeyframeClipboard, timelineElapsed]);

  const timelineDurationMs=Math.max(1000,...Object.values(canvasObjectAnimations).filter(animation=>animation.type!=="none").map(animation=>Math.max(0,animation.delay)+(Math.max(1,animation.order)-1)*Math.max(0,animation.stagger)+Math.max(100,animation.duration||700)*Math.max(1,Math.min(10,animation.iterations||1))),...Object.values(canvasObjectAnimationExtras).flat().map(effect=>Math.max(0,effect.delay)+Math.max(100,effect.duration)*Math.max(1,Math.min(10,effect.iterations))),...Object.values(canvasObjectKeyframes).flat().map(frame=>frame.time+250));
  const [canvasLayerItems,setCanvasLayerItems] = useState<Array<{key:string;kind:"text"|"image"|"shape"|"graphic"|"block"|"widget";label:string}>>([]);
  const {
    historyRef: canvasHistoryRef,
    revision: historyRevision,
    push: pushCanvasHistory,
    undo: undoCanvas,
    redo: redoCanvas,
    clear: clearCanvasHistory,
  } = useCanvasHistory<CanvasShape, InsertedGraphic, InsertedInvitationBlock, InsertedInvitationWidget, CustomCanvasObject, CanvasTextStyle>(
    () => ({
      values: { ...values },
      positions: { ...canvasPositions },
      graphicSizes: { ...canvasGraphicSizes },
      graphicColors: { ...canvasGraphicColors },
      elementSizes: { ...canvasElementSizes },
      rotations: { ...canvasRotations },
      layers: { ...canvasLayers },
      hidden: { ...canvasHidden },
      locked: { ...canvasLocked },
      groups: {...canvasGroups},
      groupNames: {...canvasGroupNames},
      layerNames: {...canvasLayerNames},
      groupScales: {...canvasGroupScales},
      groupOpacities: {...canvasGroupOpacities},
      groupBorders: {...canvasGroupBorders},
      objectBorders: {...canvasObjectBorders},
      objectShadows: {...canvasObjectShadows},
      groupShadows: {...canvasGroupShadows},
      objectAnimations: {...canvasObjectAnimations},
      objectAnimationExtras: {...canvasObjectAnimationExtras},
      objectKeyframes: {...canvasObjectKeyframes}, 
      shapes: [...canvasShapes],
      graphics: [...insertedGraphics],
      blocks: [...insertedBlocks],
      widgets: [...insertedWidgets],
      customObjects: [...customCanvasObjects],
      textStyles: {...canvasTextStyles},
    }),
    (snapshot) => {
      setValues(snapshot.values);
      setCanvasPositions(snapshot.positions);
      setCanvasGraphicSizes(snapshot.graphicSizes || {});
      setCanvasGraphicColors(snapshot.graphicColors || {});
      setCanvasElementSizes(snapshot.elementSizes || {});
      setCanvasRotations(snapshot.rotations);
      setCanvasLayers(snapshot.layers);
      setCanvasHidden(snapshot.hidden);
      setCanvasLocked(snapshot.locked);
      setCanvasGroups(snapshot.groups||{});
      setCanvasGroupNames(snapshot.groupNames||{});
      setCanvasLayerNames(snapshot.layerNames||{});
      setCanvasGroupScales(snapshot.groupScales||{});
      setCanvasGroupOpacities(snapshot.groupOpacities||{});
      setCanvasGroupBorders(snapshot.groupBorders||{});
      setCanvasObjectBorders(snapshot.objectBorders||{});
      setCanvasObjectShadows(snapshot.objectShadows||{});
      setCanvasGroupShadows(snapshot.groupShadows||{});
      setCanvasObjectAnimations(snapshot.objectAnimations||{});
      setCanvasObjectAnimationExtras(Object.fromEntries(Object.entries(snapshot.objectAnimationExtras||{}).map(([key,effects])=>[key,(effects as Array<unknown>).map((effect,index)=>typeof effect==="string"?{id:"migrated-"+key+"-"+index,type:effect as "fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float",duration:700,delay:0,iterations:1}:effect)])) as Record<string,Array<{id:string;type:"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float";duration:number;delay:number;iterations:number}>>);
      setCanvasObjectKeyframes(snapshot.objectKeyframes||{});
      setCanvasShapes(snapshot.shapes);
      setInsertedGraphics(snapshot.graphics);
      setInsertedBlocks(snapshot.blocks);
      setInsertedWidgets(snapshot.widgets);
      setCustomCanvasObjects(snapshot.customObjects||[]);
      setCanvasTextStyles(snapshot.textStyles||{});
    },
  );
  useEffect(()=>{
    const onKeyDown=(event:KeyboardEvent)=>{
      if(!(event.metaKey||event.ctrlKey)||event.key.toLowerCase()!=="z")return;
      if((event.target as HTMLElement|null)?.closest("input,textarea,[contenteditable=true]"))return;
      event.preventDefault();
      if(event.shiftKey)redoCanvas();else undoCanvas();
    };
    window.addEventListener("keydown",onKeyDown);
    return ()=>window.removeEventListener("keydown",onKeyDown);
  },[historyRevision,selected,undoCanvas,redoCanvas]);

  const recordTimelineAction = (label:string) => {
    pushCanvasHistory(label);
    setTimelineActionHistory(old=>[{id:"timeline-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),label:label.replace(/[-:]/g," ").replace(/\b\w/g,char=>char.toUpperCase()),time:Date.now()},...old].slice(0,30));
  };
  const [editorPage, setEditorPage] = useState(1);
  const [editorFontSize, setEditorFontSize] = useState(18);
  const [editorTextColor, setEditorTextColor] = useState("#354b5e");
  const [editorFontFamily, setEditorFontFamily] = useState("inherit");
  const [editorDisplayFont, setEditorDisplayFont] = useState("Georgia, serif");
  const [weddingTextStyles, setWeddingTextStyles] = useState<WeddingTextStyles>(DEFAULT_WEDDING_TEXT_STYLES);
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
  const [selectedGuestIds, setSelectedGuestIds] = useState<string[]>([]);
  const [guestInviteQueue, setGuestInviteQueue] = useState<string[]>([]);
  const [guestInviteQueueIndex, setGuestInviteQueueIndex] = useState(0);
  const [guestInviteQueueNotice, setGuestInviteQueueNotice] = useState("");
  const [guestInviteHistory, setGuestInviteHistory] = useState<GuestInviteHistoryEntry[]>([]);
  const [rsvpSubmissions, setRsvpSubmissions] = useState<Array<{name:string;reply:string;message?:string;createdAt?:string;source:string}>>([]);
  const [greetingTemplate, setGreetingTemplate] = useState("Trân trọng kính mời {guestName} đến chung vui cùng chúng tôi.");
  const [previewGuestId, setPreviewGuestId] = useState("");
  const [guestImportSource, setGuestImportSource] = useState("");
  const [guestImportError, setGuestImportError] = useState("");
  const [guestImporting, setGuestImporting] = useState(false);

  const loadLocalRsvpSubmissions = () => {
    if (typeof window === "undefined" || !selected?.id) return;
    const keys=[{key:"cart-rsvp-"+selected.id,source:"Thiệp tốt nghiệp"},{key:"cart-anniversary-rsvp-"+selected.id,source:"Thiệp kỷ niệm"},{key:"cart-wedding-rsvp-"+selected.id,source:"Thiệp cưới"}];
    const entries=keys.flatMap(({key,source})=>{try{const parsed=JSON.parse(window.localStorage.getItem(key)||"[]");return Array.isArray(parsed)?parsed.filter(item=>item&&typeof item==="object").map(item=>({name:String(item.name||"Khách không tên"),reply:String(item.reply||""),message:String(item.message||""),createdAt:String(item.createdAt||""),source})):[];}catch{return[];}}).sort((x,y)=>(y.createdAt||"").localeCompare(x.createdAt||""));
    setRsvpSubmissions(entries);return entries;
  };
  const exportLocalRsvpSubmissions=()=>{const selectedId=selected?.id;if(!selectedId){alert("Hãy chọn một mẫu thiệp trước khi xuất RSVP.");return;}const entries=loadLocalRsvpSubmissions()||[];if(!entries.length){alert("Chưa có phản hồi RSVP được lưu trên trình duyệt này.");return;}const q=(v:string)=>'"'+String(v??"").replace(/"/g,'""')+'"';const csv=["Tên khách,Phản hồi,Lời nhắn,Thời gian,Loại thiệp",...entries.map(item=>[item.name,item.reply==="yes"?"Tham dự":item.reply==="no"?"Không tham dự":item.reply,item.message,item.createdAt,item.source].map(q).join(","))].join("\r\n");const blob=new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="cart-rsvp-"+selectedId+".csv";link.click();URL.revokeObjectURL(url);};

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
    const targets = Array.from(card.querySelectorAll<HTMLElement>(".cover-face > *, .inside-face > *, .preview-card section > h1, .preview-card section > h2, .preview-card section > h3, .preview-card section > p, .preview-card section > small, .preview-card section > li, .preview-card section > figure, .preview-card section > blockquote, .preview-card section > article, .preview-card .wedding-extra-panel, .preview-card .extra-album-preview > figure, .preview-card img"));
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

  const setField = (key: string, value: string) => { if(values[key]!==value)pushCanvasHistory("field:"+key); setValues((old) => ({ ...old, [key]: value })); };
  function selectCanvasElement(element:HTMLElement,key:string,kind:"text"|"image"|"shape"|"graphic"|"block"|"widget",preserveMulti=false) {
    selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");
    element.classList.add("canvas-item-selected");
    element.dataset.canvasEditKey=key;
    selectedCanvasElementRef.current=element;
    setSelectedCanvasItem({key,kind,label:kind==="image"?"Ảnh · "+key:key});
    if(!preserveMulti)setSelectedCanvasItems([{key,kind,label:kind==="image"?"Ảnh · "+key:key}]);
    setActiveTool(kind==="image"?"image":kind==="graphic"?"graphics":kind==="shape"?"shapes":"text");
    if(kind==="image") setCanvasItemWidth(Math.round(element.offsetWidth||element.getBoundingClientRect().width));
    else if(kind==="shape"){const shape=canvasShapes.find(item=>item.id===key);if(shape){setShapeWidth(shape.width);setShapeHeight(shape.height);setShapeColor(shape.color);}}
    else if(kind==="graphic"){return;} else if(kind==="block"||kind==="widget"){setActiveTool("layers");return;}
    else {
      const style=window.getComputedStyle(element);
      const channels=style.color.match(/\d+/g);
      const computed:CanvasTextStyle={fontSize:Math.max(10,Math.min(72,Math.round(parseFloat(style.fontSize)||18))),color:channels&&channels.length>=3?"#"+channels.slice(0,3).map(value=>Number(value).toString(16).padStart(2,"0")).join(""):"#354b5e",fontFamily:style.fontFamily||"inherit",displayFont:editorDisplayFont,fontWeight:style.fontWeight||"400",textAlign:(["left","center","right"].includes(style.textAlign)?style.textAlign:"center") as "left"|"center"|"right",verticalAlign:style.justifyContent==="center"?"middle":style.justifyContent==="flex-end"?"bottom":"top",lineHeight:Math.max(1,Math.min(2.5,parseFloat(style.lineHeight)/Math.max(1,parseFloat(style.fontSize)||18)||1.5)),letterSpacing:Math.max(-2,Math.min(12,parseFloat(style.letterSpacing)||0)),italic:style.fontStyle==="italic",underline:style.textDecorationLine.includes("underline"),opacity:Math.max(0,Math.min(1,Number(style.opacity)||1))};
      const saved=canvasTextStyles[key]||computed;
      setEditorTextColor(saved.color);setEditorFontSize(saved.fontSize);setEditorFontFamily(saved.fontFamily);setEditorDisplayFont(saved.displayFont);setEditorFontWeight(saved.fontWeight);setTextAlign(saved.textAlign);setEditorLineHeight(saved.lineHeight);setEditorLetterSpacing(saved.letterSpacing);setEditorItalic(saved.italic);setEditorUnderline(saved.underline);
    }
  }

  useEffect(()=>{
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    const found:Array<{key:string;kind:"text"|"image"|"shape"|"graphic"|"block"|"widget";label:string}>=[];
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
    const visualNodes=Array.from(card.querySelectorAll<HTMLElement>('img,svg,h1,h2,h3,h4,p,span,b,strong,small,em,figcaption,li,blockquote,[class*="ornament"],[class*="decoration"],[class*="emblem"],[class*="seal"],[class*="floral"],[class*="badge"],[class*="art"]'));
    visualNodes.forEach((node,index)=>{
      const owner=node.closest<HTMLElement>("[data-canvas-edit-key]");
      if(node.dataset.canvasEditKey||(owner&&!owner.dataset.canvasEditKey?.startsWith("__part:")))return;
      const hasText=!!node.innerText?.trim();
      if(node.tagName!=="IMG"&&!hasText)return;
      const key="__auto:"+Array.from((node.parentElement?.children||[])).indexOf(node)+":"+index;
      node.dataset.canvasEditKey=key;
      found.push({key,kind:node.tagName==="IMG"?"image":"text",label:(node.tagName==="IMG"?"Ảnh · ":"")+((node.innerText||node.getAttribute("alt")||"Chi tiết").trim().slice(0,38))});
    });
    customCanvasObjects.forEach(object=>found.push({key:object.id,kind:object.kind==="text"?"text":"image",label:object.kind==="text"?"Ô văn bản mới":object.kind==="video"?"Video mới":"Ảnh mới"}));
    insertedGraphics.forEach(entry=>{const sticker=GRAPHIC_STICKERS.find(item=>item.id===entry.stickerId);if(sticker)found.push({key:entry.id,kind:"graphic",label:sticker.name});});
    canvasShapes.forEach(shape=>found.push({key:shape.id,kind:"shape",label:({line:"Đường kẻ",rectangle:"Hình chữ nhật",square:"Hình vuông",circle:"Hình tròn",triangle:"Tam giác",star:"Ngôi sao",heart:"Trái tim",diamond:"Hình thoi",hexagon:"Lục giác",pentagon:"Ngũ giác",arrow:"Mũi tên"} as Record<CanvasShapeType,string>)[shape.type]}));
    insertedBlocks.forEach((entry,index)=>{const item=INVITATION_BLOCK_TEMPLATES.find(template=>template.id===entry.templateId);if(item)found.push({key:"__block:"+entry.instanceId,kind:"block",label:"Khối · "+item.name+" "+(index+1)});});
    Array.from(card.querySelectorAll<HTMLElement>('[data-canvas-edit-key^="__part:"]')).forEach(node=>{const key=node.dataset.canvasEditKey||"";const label=node.innerText?.trim()||node.getAttribute("aria-label")||"Thành phần";if(key)found.push({key,kind:"text",label:label.slice(0,42)});});
    insertedWidgets.forEach((entry,index)=>{const item=INVITATION_WIDGETS.find(widget=>widget.id===entry.widgetId);if(item)found.push({key:"__widget:"+entry.instanceId,kind:"widget",label:"Tiện ích · "+(item.name||item.id)+" "+(index+1)});});
    const unique=new Map<string,{key:string;kind:"text"|"image"|"shape"|"graphic"|"block"|"widget";label:string}>();
    found.forEach(item=>{if(!unique.has(item.key))unique.set(item.key,item);});
    setCanvasLayerItems(Array.from(unique.values()).map(item=>({...item,label:canvasLayerNames[item.key]||item.label})));
  },[selected,values,previewOpened,layoutMode,weddingMode,canvasShapes,insertedGraphics,insertedBlocks,insertedWidgets,customCanvasObjects,canvasLayerNames]);
  useEffect(()=>{
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]").forEach(node=>{
      const key=node.dataset.canvasEditKey||"";
      const saved=values[key];
      if(typeof saved!=="string"||!key.startsWith("__"))return;
      if(node.tagName==="IMG"&&saved.startsWith("data:image/"))(node as HTMLImageElement).src=saved;
      else if(node.tagName!=="IMG"&&saved!==node.textContent)node.textContent=saved;
    });
  },[values,selected,previewOpened,insertedBlocks,insertedWidgets]);
  function handleCanvasClick(event:MouseEvent<HTMLDivElement>) {
    if(!selected)return;
    const target=event.target as HTMLElement;
    if(target.closest("button,a,iframe,[contenteditable=true],input,textarea,select")&&!target.closest("[data-canvas-edit-key]")) return;
     const customMedia=target.closest("video[data-canvas-edit-key],img[data-canvas-edit-key]") as HTMLMediaElement|HTMLImageElement|null;
     if(customMedia){const key=customMedia.dataset.canvasEditKey||"";if(key.startsWith("custom-")){selectCanvasElement(customMedia,key,"image");return;}}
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
    const key=match?.[0]||fallbackKeys[content]||textElement.dataset.canvasEditKey||"__editable:"+Date.now();
    selectCanvasElement(textElement,key,"text");
  }
  function handleCanvasDoubleClick(event:React.MouseEvent<HTMLDivElement>) {
    const target=event.target as HTMLElement;
    const editable=target.closest("[data-canvas-edit-key]") as HTMLElement|null;
    if(!editable || editable.tagName==="IMG")return;
    const key=editable.dataset.canvasEditKey;
    if(!key || canvasLocked[key] || canvasHidden[key])return;
    if(!selectedCanvasItem || selectedCanvasItem.kind!=="text" || key!==selectedCanvasItem.key){
      selectCanvasElement(editable,key,"text");
    }
    editable.contentEditable="true";
    editable.setAttribute("role","textbox");
    editable.setAttribute("aria-multiline","true");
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
    if(key && target.isContentEditable){
      if(key.startsWith("custom-text-")){pushCanvasHistory();setCustomCanvasObjects(items=>items.map(item=>item.id===key?{...item,content:target.innerText}:item));}
      else setField(key,target.innerText);
      target.contentEditable="false";
      target.removeAttribute("role");
      target.removeAttribute("aria-multiline");
      delete target.dataset.canvasPendingValue;
    }
  }
  function handleCanvasPointerDown(event:PointerEvent<HTMLDivElement>) {
    lastCanvasPointerRef.current={x:event.clientX,y:event.clientY};
    const target=event.target as HTMLElement;
    if(target.closest("button,a,[data-canvas-resize-handle]"))return;
    const interactiveTarget=target.closest("input,textarea,select,[contenteditable=true]") as HTMLElement|null;
    if(interactiveTarget&&!interactiveTarget.closest("[data-canvas-edit-key]"))return;
    let element=target.closest("[data-canvas-edit-key]") as HTMLElement|null;
    if(!element){
      const image=target.closest("img") as HTMLImageElement|null;
      if(image){
        const src=image.getAttribute("src")||image.src;
        const match=Object.entries(values).find(([,value])=>typeof value==="string"&&value.length>0&&(value===src||value===image.src));
        if(match){element=image;element.dataset.canvasEditKey=match[0];}
      }else{
        const textElement=target.closest("h1,h2,h3,h4,p,span,b,strong,small,em,figcaption,li,blockquote") as HTMLElement|null;
        const content=textElement?.innerText.trim()||"";
        const match=Object.entries(values).find(([,value])=>typeof value==="string"&&value.trim().length>0&&value.trim()===content);
        const fallbackKeys:Record<string,string>={[selected?.name||""]:"title","Cô dâu":"bride","Chú rể":"groom","Tên cô dâu":"bride","Tên chú rể":"groom","Tên tân cử nhân":"graduate","Happy Birthday":"title","Tên nhân vật chính":"celebrant"};
        const key=match?.[0]||fallbackKeys[content]||textElement?.dataset.canvasEditKey;
        if(textElement&&key){element=textElement;element.dataset.canvasEditKey=key;}
      }
    }
    if(!element){
      selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");
      selectedCanvasElementRef.current=null;
      setSelectedCanvasItem(null);
      setSelectedCanvasItems([]);
      return;
    }
    const key=element.dataset.canvasEditKey||"";
    if(!key||canvasLocked[key]||canvasHidden[key])return;
    const kind=key.startsWith("__block:")?"block":key.startsWith("__widget:")?"widget":element.hasAttribute("data-canvas-graphic")?"graphic":element.hasAttribute("data-canvas-shape")?"shape":element.tagName==="IMG"||element.tagName==="VIDEO"?"image":"text";
    const groupId=canvasGroups[key];
    if(groupId&&!event.shiftKey){
      const groupItems=Object.entries(canvasGroups).filter(([,id])=>id===groupId).map(([groupKey])=>canvasLayerItems.find(item=>item.key===groupKey)).filter((item):item is typeof canvasLayerItems[number]=>Boolean(item));
      if(groupItems.length>1){
        setSelectedCanvasItems(groupItems);
        setSelectedCanvasItem({key,kind,label:"Nhóm · "+groupItems.length+" đối tượng"});
      }
    }
    selectCanvasElement(element,key,kind,event.shiftKey||Boolean(groupId));
    if(groupId&&!event.shiftKey){
      const groupKeys=Object.entries(canvasGroups).filter(([,id])=>id===groupId).map(([groupKey])=>groupKey);
      const groupItems=groupKeys.map(groupKey=>canvasLayerItems.find(item=>item.key===groupKey)).filter((item):item is typeof canvasLayerItems[number]=>Boolean(item));
      if(groupItems.length>1)setSelectedCanvasItems(groupItems);
    }
    if(event.shiftKey){
      setSelectedCanvasItems(current=>current.some(item=>item.key===key)?current:[...current,{key,kind,label:kind==="image"?"Ảnh · "+key:key}]);
      return;
    }
    // Các ô nhập/ô chữ đang được chỉnh sửa vẫn nhận focus và con trỏ gõ;
    // đối tượng có data-canvas-edit-key vẫn được chọn để hiện đủ 8 điểm điều khiển.
    if(element.isContentEditable||interactiveTarget)return;
    event.preventDefault();
    const position=canvasPositions[key]||{x:0,y:0};
    const groupKeys=canvasGroups[key]?Object.entries(canvasGroups).filter(([,id])=>id===canvasGroups[key]).map(([groupKey])=>groupKey):[key];
    const groupOrigins=Object.fromEntries(groupKeys.map(groupKey=>[groupKey,canvasPositions[groupKey]||{x:0,y:0}]));
    canvasDragRef.current={key,startX:event.clientX,startY:event.clientY,originX:position.x,originY:position.y,x:position.x,y:position.y,element,groupKeys,groupOrigins};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function handleCanvasPointerMove(event:React.PointerEvent<HTMLDivElement>) {
    lastCanvasPointerRef.current={x:event.clientX,y:event.clientY};
    const drag=canvasDragRef.current;if(!drag)return;
    const card=event.currentTarget.querySelector(".preview-card") as HTMLElement|null;
    const rect=drag.element.getBoundingClientRect();
    const canvasRect=card?.getBoundingClientRect();
    let x=drag.originX+event.clientX-drag.startX,y=drag.originY+event.clientY-drag.startY;
    let snappedX=false,snappedY=false;
    if(canvasRect){const centerX=rect.left+rect.width/2,centerY=rect.top+rect.height/2;const canvasCenterX=canvasRect.left+canvasRect.width/2,canvasCenterY=canvasRect.top+canvasRect.height/2;const dx=canvasCenterX-centerX,dy=canvasCenterY-centerY;if(Math.abs(dx)<7){x+=dx;snappedX=true;}if(Math.abs(dy)<7){y+=dy;snappedY=true;}}
    // Smart alignment: snap the dragged object's edges and center to nearby objects.
    if(!event.altKey&&card){
      const moving=drag.element.getBoundingClientRect();
      const movingX=[moving.left,moving.left+moving.width/2,moving.right];
      const movingY=[moving.top,moving.top+moving.height/2,moving.bottom];
      let bestX=7,bestY=7,offsetX=0,offsetY=0,guideX:number|null=null,guideY:number|null=null;
      card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]").forEach(peer=>{
        const peerKey=peer.dataset.canvasEditKey||"";
        if(drag.groupKeys.includes(peerKey)||peer===drag.element)return;
        const peerRect=peer.getBoundingClientRect();
        const peerX=[peerRect.left,peerRect.left+peerRect.width/2,peerRect.right];
        const peerY=[peerRect.top,peerRect.top+peerRect.height/2,peerRect.bottom];
        movingX.forEach(a=>peerX.forEach(b=>{const delta=b-a;if(Math.abs(delta)<bestX){bestX=Math.abs(delta);offsetX=delta;guideX=b;}}));
        movingY.forEach(a=>peerY.forEach(b=>{const delta=b-a;if(Math.abs(delta)<bestY){bestY=Math.abs(delta);offsetY=delta;guideY=b;}}));
      });
      if(bestX<7){x+=offsetX;snappedX=true;}
      if(bestY<7){y+=offsetY;snappedY=true;}
      setCanvasAlignmentGuides({x:bestX<7?guideX:null,y:bestY<7?guideY:null});
    }else setCanvasAlignmentGuides({x:null,y:null});
    // Snap to an 8px grid for repeatable placement; hold Alt for free movement.
    if(!event.altKey){if(!snappedX)x=Math.round(x/8)*8;if(!snappedY)y=Math.round(y/8)*8;}
    drag.x=x;drag.y=y;
    const deltaX=x-drag.originX,deltaY=y-drag.originY;
    drag.groupKeys.forEach(groupKey=>{
      const node=Array.from(card?.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")||[]).find(item=>item.dataset.canvasEditKey===groupKey);
      const origin=drag.groupOrigins[groupKey]||{x:0,y:0};
      if(node)node.style.translate=(origin.x+deltaX)+"px "+(origin.y+deltaY)+"px";
    });
    const frame=document.querySelector<HTMLElement>("[data-canvas-selection-frame]");
    if(frame){const moved=drag.element.getBoundingClientRect();frame.style.left=moved.left+"px";frame.style.top=moved.top+"px";frame.style.width=moved.width+"px";frame.style.height=moved.height+"px";}
  }
  function handleCanvasPointerUp() {
    const drag=canvasDragRef.current;if(!drag)return;
    if(drag.x!==drag.originX || drag.y!==drag.originY)pushCanvasHistory();
    const deltaX=drag.x-drag.originX,deltaY=drag.y-drag.originY;
    setCanvasPositions(old=>({...old,...Object.fromEntries(drag.groupKeys.map(groupKey=>{const origin=drag.groupOrigins[groupKey]||{x:0,y:0};return [groupKey,{x:origin.x+deltaX,y:origin.y+deltaY}];}))}));
    canvasDragRef.current=null;
    setCanvasAlignmentGuides({x:null,y:null});
  }
  useEffect(()=>{
    const onCanvasShortcut=(event:KeyboardEvent)=>{
      if(!selected||!selectedCanvasItem)return;
      const target=event.target as HTMLElement|null;
      if(target?.closest("input,textarea,select,[contenteditable=true]"))return;
      if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)){
        event.preventDefault();
        const step=event.shiftKey?10:1;
        const current=canvasPositions[selectedCanvasItem.key]||{x:0,y:0};
        const next={x:current.x+(event.key==="ArrowLeft"?-step:event.key==="ArrowRight"?step:0),y:current.y+(event.key==="ArrowUp"?-step:event.key==="ArrowDown"?step:0)};
        pushCanvasHistory("nudge:"+selectedCanvasItem.key);
        setCanvasPositions(entries=>({...entries,[selectedCanvasItem.key]:next}));
        if(selectedCanvasElementRef.current)selectedCanvasElementRef.current.style.translate=next.x+"px "+next.y+"px";
        return;
      }
      if(event.key==="Escape"){
        selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");
        selectedCanvasElementRef.current=null;
        setSelectedCanvasItem(null);
        setSelectedCanvasItems([]);
        return;
      }
      if((event.key==="Delete"||event.key==="Backspace")&&!event.metaKey&&!event.ctrlKey){
        event.preventDefault();
        deleteSelectedCanvasSelection();
        return;
      }
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="d"){
        const item=selectedCanvasItem;
        if(item.kind!=="graphic"&&item.kind!=="shape")return;
        event.preventDefault();
        const id=(item.kind==="graphic"?"graphic-":"shape-")+Date.now()+"-"+Math.random().toString(36).slice(2,7);
        pushCanvasHistory();
        if(item.kind==="graphic"){
          const source=insertedGraphics.find(entry=>entry.id===item.key);
          if(!source)return;
          setInsertedGraphics(entries=>[...entries,{...source,id}]);
        }else{
          const source=canvasShapes.find(entry=>entry.id===item.key);
          if(!source)return;
          setCanvasShapes(entries=>[...entries,{...source,id}]);
        }
        const position=canvasPositions[item.key]||{x:0,y:0};
        setCanvasPositions(entries=>({...entries,[id]:{x:position.x+24,y:position.y+24}}));
        if(canvasRotations[item.key]!==undefined)setCanvasRotations(entries=>({...entries,[id]:canvasRotations[item.key]}));
        if(canvasLayers[item.key]!==undefined)setCanvasLayers(entries=>({...entries,[id]:canvasLayers[item.key]}));
        setSelectedCanvasItem({...item,key:id,label:item.label+" · bản sao"});
      }
    };
    window.addEventListener("keydown",onCanvasShortcut);
    return ()=>window.removeEventListener("keydown",onCanvasShortcut);
  },[selected,selectedCanvasItem,insertedGraphics,canvasShapes,canvasPositions,canvasRotations,canvasLayers,pushCanvasHistory,setField]);
  useEffect(()=>{
    if(!selectedCanvasItem||selectedCanvasItem.kind!=="text")return;
    const style=canvasTextStyles[selectedCanvasItem.key];
    if(!style)return;
    setEditorFontSize(style.fontSize);
    setEditorTextColor(style.color);
    setEditorFontFamily(style.fontFamily);
    setEditorDisplayFont(style.displayFont);
    setEditorFontWeight(style.fontWeight);
    setTextAlign(style.textAlign);
    setEditorLineHeight(style.lineHeight);
    setEditorLetterSpacing(style.letterSpacing);
    setEditorItalic(style.italic);
    setEditorUnderline(style.underline);
  },[selectedCanvasItem?.key,selectedCanvasItem?.kind,canvasTextStyles]);

  const saveFavoriteTextStyle=()=>{
    const key=selectedCanvasItem?.key;
    if(!key)return;
    const current=canvasTextStyles[key];
    if(!current)return;
    const name=favoriteTextStyleName.trim()||"Kiểu chữ "+(Object.keys(favoriteTextStyles).length+1);
    setFavoriteTextStyles(old=>({...old,[name]:{...current}}));
    setSelectedFavoriteTextStyle(name);
    setFavoriteTextStyleName("");
  };
  const applyFavoriteTextStyle=(name:string)=>{
    const style=favoriteTextStyles[name];
    if(!style)return;
    const targets=selectedCanvasItems.length>1&&selectedCanvasItems.every(item=>item.kind==="text")
      ?selectedCanvasItems.map(item=>item.key)
      :selectedCanvasItem?.kind==="text"?[selectedCanvasItem.key]:[];
    if(!targets.length)return;
    pushCanvasHistory();
    setCanvasTextStyles(old=>({...old,...Object.fromEntries(targets.map(key=>[key,{...style}]))}));
    setSelectedFavoriteTextStyle(name);
  };
  const applyTypographyPreset=(presetId:string)=>{
    const preset=TYPOGRAPHY_PRESETS.find(item=>item.id===presetId);
    if(!preset)return;
    const targets=selectedCanvasItems.length>1&&selectedCanvasItems.every(item=>item.kind==="text")
      ?selectedCanvasItems.map(item=>item.key)
      :selectedCanvasItem?.kind==="text"?[selectedCanvasItem.key]:[];
    if(!targets.length)return;
    pushCanvasHistory();
    setCanvasTextStyles(old=>({...old,...Object.fromEntries(targets.map(key=>[key,{...preset.style}]))}));
    setEditorFontSize(preset.style.fontSize);
    setEditorTextColor(preset.style.color);
    setEditorFontFamily(preset.style.fontFamily);
    setEditorDisplayFont(preset.style.displayFont);
    setEditorFontWeight(preset.style.fontWeight);
    setTextAlign(preset.style.textAlign);
    setEditorLineHeight(preset.style.lineHeight);
    setEditorLetterSpacing(preset.style.letterSpacing);
    setEditorItalic(preset.style.italic);
    setEditorUnderline(preset.style.underline);
    setSelectedFavoriteTextStyle("");
  };
  const handleCustomFontUpload=(file?:File)=>{
    if(!file)return;
    const extension=file.name.split(".").pop()?.toLowerCase()||"";
    const formats:Record<string,string>={ttf:"truetype",otf:"opentype",woff:"woff",woff2:"woff2"};
    if(!formats[extension]){setCustomFontNotice("Định dạng không hợp lệ. Hãy chọn tệp .TTF, .OTF, .WOFF hoặc .WOFF2.");return;}
    if(file.size>5*1024*1024){setCustomFontNotice("Mỗi phông chữ tối đa 5 MB để tránh làm đầy bộ nhớ bản nháp.");return;}
    const name=file.name.replace(/\\.[^.]+$/,"");
    if(customFonts.some(font=>font.name.toLocaleLowerCase()===name.toLocaleLowerCase())){setCustomFontNotice("Phông chữ cùng tên đã tồn tại. Hãy đổi tên tệp trước khi tải lên.");return;}
    setCustomFontBusy(true);setCustomFontNotice("");
    const reader=new FileReader();
    reader.onload=()=>{
      if(typeof reader.result!=="string"){setCustomFontBusy(false);setCustomFontNotice("Không thể đọc tệp phông chữ.");return;}
      const id="font-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
      const family="CARTCustom_"+id.replace(/[^a-zA-Z0-9_]/g,"");
      const entry:CustomFont={id,name,family,dataUrl:reader.result,format:formats[extension]};
      try{
        const face=new FontFace(family,'url("'+reader.result+'")');
        void face.load().then(loaded=>{
          document.fonts.add(loaded);
          setCustomFonts(old=>[...old,entry]);
          setCustomFontNotice("Đã thêm phông "+name+". Phông chữ sẽ được lưu cùng bản nháp trên thiết bị này.");
          setCustomFontBusy(false);
        }).catch(()=>{
          setCustomFontBusy(false);
          setCustomFontNotice("Trình duyệt không đọc được tệp này. Hãy thử một tệp TTF, OTF, WOFF hoặc WOFF2 khác.");
        });
      }catch{
        setCustomFontBusy(false);
        setCustomFontNotice("Tệp phông chữ không hợp lệ hoặc không được hỗ trợ.");
      }
    };
    reader.onerror=()=>{setCustomFontBusy(false);setCustomFontNotice("Đã xảy ra lỗi khi đọc tệp phông chữ.");};
    reader.readAsDataURL(file);
  };
  const applyCustomFont=(font:CustomFont)=>{
    if(!selectedCanvasItem||selectedCanvasItem.kind!=="text")return;
    updateSelectedTextStyle({fontFamily:'"'+font.family+'", cursive',displayFont:'"'+font.family+'", cursive'});
    setCustomFontNotice("Đã áp dụng phông "+font.name+" cho chữ đang chọn.");
  };
  const removeCustomFont=(font:CustomFont)=>{
    const inUse=Object.values(canvasTextStyles).some(style=>style.fontFamily.includes(font.family)||style.displayFont.includes(font.family));
    if(inUse&&!window.confirm("Phông này đang được dùng trong thiệp. Xóa khỏi thư viện sẽ khiến các chữ liên quan chuyển sang phông thay thế. Bạn vẫn muốn xóa?"))return;
    setCustomFonts(old=>old.filter(item=>item.id!==font.id));
    setCustomFontNotice("Đã xóa phông "+font.name+" khỏi thư viện.");
  };
  const deleteFavoriteTextStyle=(name:string)=>{
    setFavoriteTextStyles(old=>{const next={...old};delete next[name];return next;});
    if(selectedFavoriteTextStyle===name)setSelectedFavoriteTextStyle("");
  };
  const updateSelectedTextStyle=(patch:Partial<CanvasTextStyle>)=>{
    if(!selectedCanvasItem||selectedCanvasItem.kind!=="text")return;
    const multiText=selectedCanvasItems.length>1&&selectedCanvasItems.every(item=>item.kind==="text");
    const keys=multiText?selectedCanvasItems.map(item=>item.key):[selectedCanvasItem.key];
    pushCanvasHistory("text-style:"+keys.join("|"));
    setCanvasTextStyles(current=>{
      const next={...current};
      keys.forEach(key=>{
        const baseStyle:CanvasTextStyle={fontSize:editorFontSize,color:editorTextColor,fontFamily:editorFontFamily,displayFont:editorDisplayFont,fontWeight:editorFontWeight,textAlign,verticalAlign:"top",lineHeight:editorLineHeight,letterSpacing:editorLetterSpacing,italic:editorItalic,underline:editorUnderline,opacity:1};
        next[key]={...baseStyle,...current[key],...patch};
      });
      return next;
    });
    if(patch.fontSize!==undefined)setEditorFontSize(patch.fontSize);
    if(patch.color!==undefined)setEditorTextColor(patch.color);
    if(patch.fontFamily!==undefined)setEditorFontFamily(patch.fontFamily);
    if(patch.displayFont!==undefined)setEditorDisplayFont(patch.displayFont);
    if(patch.fontWeight!==undefined)setEditorFontWeight(patch.fontWeight);
    if(patch.textAlign!==undefined)setTextAlign(patch.textAlign);
    if(patch.verticalAlign!==undefined){}
    if(patch.lineHeight!==undefined)setEditorLineHeight(patch.lineHeight);
    if(patch.letterSpacing!==undefined)setEditorLetterSpacing(patch.letterSpacing);
    if(patch.italic!==undefined)setEditorItalic(patch.italic);
    if(patch.underline!==undefined)setEditorUnderline(patch.underline);
  };
  useEffect(()=>{
    if(typeof document==="undefined")return;
    const styleId="cinelove-canvas-object-animations";
    let style=document.getElementById(styleId) as HTMLStyleElement|null;
    if(!style){style=document.createElement("style");style.id=styleId;style.textContent=`
      @keyframes cinelove-fade{from{opacity:0}to{opacity:1}}
      @keyframes cinelove-slide-up{from{opacity:0;translate:0 28px}to{opacity:1;translate:0 0}}
      @keyframes cinelove-slide-left{from{opacity:0;translate:28px 0}to{opacity:1;translate:0 0}}
      @keyframes cinelove-zoom{from{opacity:0;scale:.72}to{opacity:1;scale:1}}
      @keyframes cinelove-bounce{0%{opacity:0;translate:0 24px}65%{opacity:1;translate:0 -8px}100%{translate:0 0}}
      @keyframes cinelove-float{0%,100%{translate:0 0}50%{translate:0 -10px}}
      @media(prefers-reduced-motion:reduce){[data-canvas-edit-key]{animation:none!important}}
    `;document.head.appendChild(style);}
    const nodes=document.querySelectorAll<HTMLElement>("[data-canvas-edit-key]");
    nodes.forEach(node=>{
      const key=node.dataset.canvasEditKey||"";
      const config=canvasObjectAnimations[key];
      node.style.animation="none";
      if(!config||config.type==="none")return;
      const names:Record<string,string>={fade:"cinelove-fade","slide-up":"cinelove-slide-up","slide-left":"cinelove-slide-left",zoom:"cinelove-zoom",bounce:"cinelove-bounce",float:"cinelove-float"};
      const extras=canvasObjectAnimationExtras[key]||[];
      const effects=[{type:config.type,duration:config.duration,delay:config.delay+(Math.max(1,Math.min(100,config.order||1))-1)*Math.max(0,Math.min(5000,config.stagger||0)),iterations:config.iterations},...extras];
      const effectNames=effects.map(effect=>names[effect.type]).filter(Boolean);
      if(!effectNames.length)return;
      node.style.animationName=effectNames.join(",");
      node.style.animationDuration=effects.map(effect=>Math.max(100,Math.min(10000,effect.duration))+"ms").join(",");
      node.style.animationDelay=effects.map(effect=>Math.max(0,Math.min(30000,effect.delay))+"ms").join(",");
      node.style.animationIterationCount=effects.map(effect=>String(Math.max(1,Math.min(10,effect.iterations)))).join(",");
      node.style.animationFillMode=effects.map(()=>"both").join(",");
      node.style.animationTimingFunction=effects.map(effect=>effect.type==="bounce"?"cubic-bezier(.2,.8,.2,1)":"ease").join(",");
    });
  },[canvasObjectAnimations,canvasObjectAnimationExtras,previewOpened,timelineRunToken]);
  useEffect(()=>{timelineElapsedRef.current=timelineElapsed;},[timelineElapsed]);
  useEffect(()=>{
    document.querySelectorAll<HTMLElement>("[data-canvas-edit-key]").forEach(node=>{
      const key=node.dataset.canvasEditKey||"";
      const frames=[...(canvasObjectKeyframes[key]||[])].sort((a,b)=>a.time-b.time);
      if(!frames.length)return;
      let before=frames[0],after=frames[frames.length-1];
      if(timelineElapsed<=frames[0].time){before=after=frames[0];}
      else if(timelineElapsed>=frames[frames.length-1].time){before=after=frames[frames.length-1];}
      else{
        for(let index=0;index<frames.length-1;index++){
          if(timelineElapsed>=frames[index].time&&timelineElapsed<=frames[index+1].time){before=frames[index];after=frames[index+1];break;}
        }
      }
      const span=after.time-before.time;
      const raw=span>0?(timelineElapsed-before.time)/span:0;
      const progress=Math.max(0,Math.min(1,raw));
      const easing=after.easing||"ease-in-out";
      const bezier=after.bezier||{x1:0.25,y1:0.1,x2:0.25,y2:1};
      const cubic=(a:number,b:number,t:number)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
      const eased=easing==="bezier"?(()=>{let low=0,high=1,t=progress;const x1=Math.max(0,Math.min(1,Number.isFinite(bezier.x1)?bezier.x1:0.25));const x2=Math.max(0,Math.min(1,Number.isFinite(bezier.x2)?bezier.x2:0.25));const y1=Math.max(-2,Math.min(2,Number.isFinite(bezier.y1)?bezier.y1:0.1));const y2=Math.max(-2,Math.min(2,Number.isFinite(bezier.y2)?bezier.y2:1));for(let i=0;i<18;i++){t=(low+high)/2;if(cubic(x1,x2,t)<progress)low=t;else high=t;}return cubic(y1,y2,t);})():easing==="linear"?progress:easing==="ease-in"?progress*progress:easing==="ease-out"?1-Math.pow(1-progress,2):progress<.5?4*progress*progress*progress:1-Math.pow(-2*progress+2,3)/2;
      const mix=(a:number,b:number)=>a+(b-a)*eased;
      const motion=after.motionPath;
      const dx=after.x-before.x,dy=after.y-before.y,length=Math.sqrt(dx*dx+dy*dy)||1;
      const bend=length*0.18,normalX=-dy/length,normalY=dx/length;
      const control=motion||{x1:before.x+dx/3+normalX*bend,y1:before.y+dy/3+normalY*bend,x2:before.x+dx*2/3+normalX*bend,y2:before.y+dy*2/3+normalY*bend};
      const cubicPoint=(a:number,b:number,c:number,d:number,t:number)=>Math.pow(1-t,3)*a+3*Math.pow(1-t,2)*t*b+3*(1-t)*t*t*c+t*t*t*d;
      const x=before===after?before.x:cubicPoint(before.x,control.x1,control.x2,after.x,eased);
      const y=before===after?before.y:cubicPoint(before.y,control.y1,control.y2,after.y,eased);
      const rotation=mix(before.rotation,after.rotation);
      const opacity=mix(before.opacity,after.opacity);
      const interpolateColor=(a?:string,b?:string)=>{
        if(!a||!b)return undefined;
        const parse=(value:string)=>{
          const hex=value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
          if(hex){const raw=hex[1].length===3?hex[1].split("").map(char=>char+char).join(""):hex[1];return [parseInt(raw.slice(0,2),16),parseInt(raw.slice(2,4),16),parseInt(raw.slice(4,6),16)];}
          const rgb=value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
          return rgb?[Number(rgb[1]),Number(rgb[2]),Number(rgb[3])]:null;
        };
        const ca=parse(a),cb=parse(b);if(!ca||!cb)return undefined;
        return "rgb("+ca.map((value,index)=>Math.round(mix(value,cb[index]))).join(", ")+")";
      };
      const width=before.width!==undefined&&after.width!==undefined?mix(before.width,after.width):undefined;
      const height=before.height!==undefined&&after.height!==undefined?mix(before.height,after.height):undefined;
      const color=interpolateColor(before.color,after.color);
      const backgroundColor=interpolateColor(before.backgroundColor,after.backgroundColor);
      node.style.translate=x+"px "+y+"px";
      node.style.rotate=rotation+"deg";
      node.style.opacity=String(Math.max(0,Math.min(1,opacity)));
      if(width!==undefined)node.style.width=Math.max(1,width)+"px";
      if(height!==undefined)node.style.height=Math.max(1,height)+"px";
      if(color)node.style.color=color;
      if(backgroundColor)node.style.backgroundColor=backgroundColor;
    });
  },[timelineElapsed,canvasObjectKeyframes,previewOpened]);

  useEffect(()=>{
    if(!timelinePlaying)return;
    const timer=window.setInterval(()=>{
      const next=Math.min(timelineDurationMs,timelineElapsedRef.current+50);
      timelineElapsedRef.current=next;
      setTimelineElapsed(next);
      if(next>=timelineDurationMs)setTimelinePlaying(false);
    },50);
    return ()=>window.clearInterval(timer);
  },[timelinePlaying,timelineDurationMs]);
  useEffect(()=>{
    document.querySelectorAll<HTMLElement>("[data-canvas-edit-key]").forEach(node=>{
      if(!node.style.animationName||node.style.animationName==="none")return;
      node.getAnimations().forEach(animation=>{
        animation.pause();
        animation.currentTime=timelineElapsed;
      });
    });
  },[timelineElapsed,timelineRunToken,canvasObjectAnimations,canvasObjectAnimationExtras,previewOpened]);
  useEffect(()=>{
    const element=selectedCanvasElementRef.current;
    if(!element || !selectedCanvasItem) return;
    if(selectedCanvasItem.kind==="graphic"){element.style.fontSize=(canvasGraphicSizes[selectedCanvasItem.key]||44)+"px";element.style.width="";element.style.height="";element.style.maxWidth="";}
    else if(selectedCanvasItem.kind==="shape"){const shape=canvasShapes.find(item=>item.id===selectedCanvasItem.key);if(shape){element.style.width=shape.width+"px";element.style.height=shape.height+"px";element.style.background=shape.color;}}
    else if(selectedCanvasItem.kind==="text"){
      const savedStyle=canvasTextStyles[selectedCanvasItem.key];
      const fontFamily=savedStyle?.fontFamily??editorFontFamily;
      element.style.setProperty("font-size",(savedStyle?.fontSize??editorFontSize)+"px","important");
      element.style.setProperty("color",savedStyle?.color??editorTextColor,"important");
      if(fontFamily!=="inherit") element.style.setProperty("font-family",fontFamily,"important");
      else element.style.removeProperty("font-family");
      element.style.fontWeight=savedStyle?.fontWeight??editorFontWeight;
      element.style.textAlign=savedStyle?.textAlign??textAlign;
      element.style.lineHeight=String(savedStyle?.lineHeight??editorLineHeight);
      element.style.letterSpacing=(savedStyle?.letterSpacing??editorLetterSpacing)+"px";
      element.style.fontStyle=(savedStyle?.italic??editorItalic)?"italic":"normal";
      element.style.textDecoration=(savedStyle?.underline??editorUnderline)?"underline":"none";
      element.style.opacity=String(savedStyle?.opacity??1);
    } else {
      element.style.width=canvasItemWidth+"px";
      element.style.maxWidth="none";
      element.style.height="auto";
    }
  },[editorFontSize,editorTextColor,editorFontFamily,editorDisplayFont,editorFontWeight,textAlign,editorLineHeight,editorLetterSpacing,editorItalic,editorUnderline,canvasItemWidth,canvasGraphicSizes,canvasShapes,canvasTextStyles,selectedCanvasItem]);
  useEffect(()=>{
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    Object.entries(canvasElementSizes).forEach(([key,size])=>{
      const node=Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(item=>item.dataset.canvasEditKey===key);
      if(node){node.style.width=size.width+"px";node.style.height=size.height+"px";node.style.minWidth="0";node.style.minHeight="0";node.style.maxWidth="none";node.style.maxHeight="none";node.style.flex="0 0 auto";node.style.boxSizing="border-box";if(node.tagName==="IMG")(node as HTMLImageElement).style.objectFit="cover";}
    });
  },[canvasElementSizes,selected,values,previewOpened]);
  useEffect(()=>{
    if(!selectedCanvasItem)return;
    const key=selectedCanvasItem.key;
    const position=canvasPositions[key];
    const card=previewScrollRef.current?.querySelector(".preview-card");
    const element=Array.from(card?.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")||[]).find(node=>node.dataset.canvasEditKey===key)||null;
    if(element){
      if(selectedCanvasElementRef.current&&selectedCanvasElementRef.current!==element)selectedCanvasElementRef.current.classList.remove("canvas-item-selected");
      selectedCanvasElementRef.current=element;
      element.classList.add("canvas-item-selected");
      if(position)element.style.translate=position.x+"px "+position.y+"px";
    }
  },[canvasPositions,selectedCanvasItem,customCanvasObjects,selected,previewOpened]);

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
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    const nodes=Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]"));
    nodes.forEach(node=>node.classList.toggle("canvas-item-multi-selected",selectedCanvasItems.some(item=>item.key===node.dataset.canvasEditKey)));
    return ()=>nodes.forEach(node=>node.classList.remove("canvas-item-multi-selected"));
  },[selectedCanvasItems,selected,previewOpened,values]);
  useEffect(()=>{
    const element=selectedCanvasElementRef.current;
    if(!element||!selectedCanvasItem)return;
    if(selectedCanvasItems.length>1){
      const card=previewScrollRef.current?.querySelector(".preview-card");
      if(!card)return;
      const entries=selectedCanvasItems.map(item=>({item,node:Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(node=>node.dataset.canvasEditKey===item.key)})).filter((entry):entry is {item:typeof selectedCanvasItems[number];node:HTMLElement}=>Boolean(entry.node));
      if(entries.length<2)return;
      const frame=document.createElement("div");
      frame.dataset.canvasSelectionFrame="true";
      frame.className="canvas-selection-frame canvas-group-selection-frame";
      document.body.appendChild(frame);
      const handles:HTMLElement[]=[];
      const corners=["top-left","top","top-right","right","bottom-right","bottom","bottom-left","left"];
      const getBounds=()=>{
        const rects=entries.map(entry=>entry.node.getBoundingClientRect());
        return {left:Math.min(...rects.map(rect=>rect.left)),top:Math.min(...rects.map(rect=>rect.top)),right:Math.max(...rects.map(rect=>rect.right)),bottom:Math.max(...rects.map(rect=>rect.bottom))};
      };
      const place=()=>{
        const bounds=getBounds();
        frame.style.left=bounds.left+"px";frame.style.top=bounds.top+"px";frame.style.width=(bounds.right-bounds.left)+"px";frame.style.height=(bounds.bottom-bounds.top)+"px";
        handles.forEach(handle=>{
          const side=handle.dataset.groupResizeHandle||"";
          const left=side.includes("left")?bounds.left:side.includes("right")?bounds.right:(bounds.left+bounds.right)/2;
          const top=side.includes("top")?bounds.top:side.includes("bottom")?bounds.bottom:(bounds.top+bounds.bottom)/2;
          handle.style.left=left+"px";
          handle.style.top=top+"px";
        });
      };
      const cleanups:Array<()=>void>=[];
      const rotateHandle=document.createElement("button");
      rotateHandle.type="button";
      rotateHandle.className="canvas-group-rotate-handle";
      rotateHandle.title="Kéo để xoay toàn bộ nhóm";
      rotateHandle.setAttribute("aria-label","Xoay toàn bộ nhóm");
      rotateHandle.textContent="↻";
      const placeRotateHandle=()=>{
        const bounds=getBounds();
        rotateHandle.style.left=(bounds.left+bounds.right)/2+"px";
        rotateHandle.style.top=(bounds.top-25)+"px";
      };
      const rotateDown=(event:globalThis.PointerEvent)=>{
        event.preventDefault();event.stopPropagation();
        if(entries.some(({item})=>canvasLocked[item.key]))return;
        const bounds=getBounds(),centerX=(bounds.left+bounds.right)/2,centerY=(bounds.top+bounds.bottom)/2;
        const startAngle=Math.atan2(event.clientY-centerY,event.clientX-centerX);
        const bases=entries.map(({item,node})=>({item,node,rect:node.getBoundingClientRect(),position:canvasPositions[item.key]||{x:0,y:0},rotation:canvasRotations[item.key]||0,centerX:(node.getBoundingClientRect().left+node.getBoundingClientRect().right)/2,centerY:(node.getBoundingClientRect().top+node.getBoundingClientRect().bottom)/2}));
        let appliedAngle=0;
        pushCanvasHistory();
        const move=(moveEvent:globalThis.PointerEvent)=>{
          const angle=Math.atan2(moveEvent.clientY-centerY,moveEvent.clientX-centerX)-startAngle;
          appliedAngle=angle;
          const degrees=angle*180/Math.PI;
          bases.forEach(base=>{
            const dx=base.centerX-centerX,dy=base.centerY-centerY;
            const x=centerX+dx*Math.cos(angle)-dy*Math.sin(angle);
            const y=centerY+dx*Math.sin(angle)+dy*Math.cos(angle);
            base.node.style.rotate=(base.rotation+degrees)+"deg";
            base.node.style.translate=(base.position.x+x-base.centerX)+"px "+(base.position.y+y-base.centerY)+"px";
          });
          place();
          placeRotateHandle();
        };
        const up=()=>{
          window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);
          const degrees=appliedAngle*180/Math.PI;
          setCanvasRotations(current=>({...current,...Object.fromEntries(bases.map(base=>[base.item.key,((base.rotation+degrees)%360+360)%360]))}));
          setCanvasPositions(current=>({...current,...Object.fromEntries(bases.map(base=>{
            const dx=base.centerX-centerX,dy=base.centerY-centerY;
            const x=centerX+dx*Math.cos(appliedAngle)-dy*Math.sin(appliedAngle);
            const y=centerY+dx*Math.sin(appliedAngle)+dy*Math.cos(appliedAngle);
            return [base.item.key,{x:Math.round(base.position.x+x-base.centerX),y:Math.round(base.position.y+y-base.centerY)}];
          }))}));
        };
        window.addEventListener("pointermove",move);window.addEventListener("pointerup",up,{once:true});window.addEventListener("pointercancel",up,{once:true});
      };
      rotateHandle.addEventListener("pointerdown",rotateDown);
      cleanups.push(()=>rotateHandle.removeEventListener("pointerdown",rotateDown));
      frame.appendChild(rotateHandle);
      corners.forEach(corner=>{
        const handle=document.createElement("span");
        handle.dataset.groupResizeHandle=corner;
        handle.className="canvas-group-resize-handle canvas-group-resize-"+corner;
        handle.title="Kéo để thay đổi kích thước cả nhóm";
        const down=(event:globalThis.PointerEvent)=>{
          event.preventDefault();event.stopPropagation();
          if(entries.some(({item})=>canvasLocked[item.key]))return;
          const bounds=getBounds(),width=Math.max(1,bounds.right-bounds.left),height=Math.max(1,bounds.bottom-bounds.top);
          const centerX=(bounds.left+bounds.right)/2,centerY=(bounds.top+bounds.bottom)/2;
          const bases=entries.map(({item,node})=>({item,node,rect:node.getBoundingClientRect(),position:canvasPositions[item.key]||{x:0,y:0},scale:canvasGroupScales[item.key]||1}));
          let appliedFactor=1;
          pushCanvasHistory();
          const move=(moveEvent:globalThis.PointerEvent)=>{
            const dx=moveEvent.clientX-event.clientX,dy=moveEvent.clientY-event.clientY;
            const horizontal=corner==="left"||corner==="right";
            const vertical=corner==="top"||corner==="bottom";
            const sx=corner.includes("left")?-1:1,sy=corner.includes("top")?-1:1;
            const changeX=sx*dx/width,changeY=sy*dy/height;
            const change=horizontal?changeX:vertical?changeY:Math.abs(changeX)>Math.abs(changeY)?changeX:changeY;
            const factor=Math.max(.2,Math.min(4,1+change));
            appliedFactor=factor;
            bases.forEach(base=>{
              const itemCenterX=base.rect.left+base.rect.width/2,itemCenterY=base.rect.top+base.rect.height/2;
              const x=base.position.x+(itemCenterX-centerX)*(factor-1);
              const y=base.position.y+(itemCenterY-centerY)*(factor-1);
              base.node.style.scale=String(base.scale*factor);
              base.node.style.translate=x+"px "+y+"px";
            });
            place();
          };
          const up=()=>{
            window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);
            const factor=appliedFactor;
            setCanvasGroupScales(current=>({...current,...Object.fromEntries(bases.map(base=>[base.item.key,Math.max(.2,Math.min(4,base.scale*factor))]))}));
            setCanvasPositions(current=>({...current,...Object.fromEntries(bases.map(base=>[base.item.key,{x:Math.round(base.position.x+(base.rect.left+base.rect.width/2-centerX)*(factor-1)),y:Math.round(base.position.y+(base.rect.top+base.rect.height/2-centerY)*(factor-1))}]))}));
          };
          window.addEventListener("pointermove",move);window.addEventListener("pointerup",up,{once:true});window.addEventListener("pointercancel",up,{once:true});
        };
        handle.addEventListener("pointerdown",down);cleanups.push(()=>handle.removeEventListener("pointerdown",down));handles.push(handle);frame.appendChild(handle);
      });
      place();placeRotateHandle();
      window.addEventListener("scroll",place,true);window.addEventListener("resize",place);
      const groupDeleteButton=document.createElement("button");
      groupDeleteButton.type="button";groupDeleteButton.className="canvas-selection-delete";groupDeleteButton.textContent="×";groupDeleteButton.title="Xóa toàn bộ vật thể đang chọn";groupDeleteButton.setAttribute("aria-label","Xóa toàn bộ vật thể đang chọn");
      groupDeleteButton.addEventListener("pointerdown",event=>event.stopPropagation());
      groupDeleteButton.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();deleteSelectedCanvasSelection();});
      frame.appendChild(groupDeleteButton);
      return ()=>{
        cleanups.forEach(cleanup=>cleanup());
        window.removeEventListener("scroll",place,true);window.removeEventListener("resize",place);frame.remove();
      };
    }
    document.querySelectorAll("[data-canvas-resize-handle],[data-canvas-selection-frame]").forEach(handle=>handle.remove());
    const frame=document.createElement("div");
    frame.dataset.canvasSelectionFrame="true";
    frame.className="canvas-selection-frame";
    document.body.appendChild(frame);
    const handles=["top-left","top","top-right","right","bottom-right","bottom","bottom-left","left"];
    const nodes:HTMLElement[]=[];
    const placeHandles=()=>{
      const rect=element.getBoundingClientRect();
      frame.style.left=rect.left+"px";frame.style.top=rect.top+"px";frame.style.width=rect.width+"px";frame.style.height=rect.height+"px";
      nodes.forEach(node=>{
        node.style.position="absolute";
        node.style.left="";node.style.top="";node.style.right="";node.style.bottom="";
      });
    };
    const cleanups:Array<()=>void>=[];
    handles.forEach(handleName=>{
      const handle=document.createElement("span");
      handle.dataset.canvasResizeHandle=handleName;
      handle.className="canvas-resize-handle canvas-resize-"+handleName;
      handle.setAttribute("aria-hidden","true");
      const down=(event:globalThis.PointerEvent)=>{
        event.preventDefault();event.stopPropagation();
        if(canvasLocked[selectedCanvasItem.key])return;
        const rect=element.getBoundingClientRect();
        const position=canvasPositions[selectedCanvasItem.key]||{x:0,y:0};
        pushCanvasHistory();
        const initialFontSize=parseFloat(window.getComputedStyle(element).fontSize)||18;
        resizeDragRef.current={key:selectedCanvasItem.key,handle:handleName,startX:event.clientX,startY:event.clientY,width:rect.width,height:rect.height,position,element,startFontSize:initialFontSize,nextFontSize:initialFontSize,nextSize:{width:Math.round(rect.width),height:Math.round(rect.height)},nextPosition:position};
        const move=(moveEvent:globalThis.PointerEvent)=>{
          const drag=resizeDragRef.current;if(!drag)return;
          const dx=moveEvent.clientX-drag.startX,dy=moveEvent.clientY-drag.startY;
          let width=drag.width,height=drag.height,x=drag.position.x,y=drag.position.y;
          const fromLeft=handleName.includes("left"),fromRight=handleName.includes("right");
          const fromTop=handleName.includes("top"),fromBottom=handleName.includes("bottom");
          const isCorner=(fromLeft||fromRight)&&(fromTop||fromBottom);
          if(isCorner){
            // Chỉ bốn góc dùng để thay đổi kích thước; giữ nguyên tỷ lệ và neo góc đối diện.
            const horizontalFactor=1+(fromLeft?-dx:dx)/Math.max(1,drag.width);
            const verticalFactor=1+(fromTop?-dy:dy)/Math.max(1,drag.height);
            const factor=Math.max(.08,Math.abs(horizontalFactor-1)>=Math.abs(verticalFactor-1)?horizontalFactor:verticalFactor);
            width=Math.max(24,drag.width*factor);height=Math.max(24,drag.height*factor);
            x=drag.position.x+(fromLeft?-1:1)*(width-drag.width)/2;
            y=drag.position.y+(fromTop?-1:1)*(height-drag.height)/2;
          }else{
            // Bốn điểm giữa cạnh trên/dưới/trái/phải chỉ di chuyển toàn bộ vật thể.
            // Không thay đổi width/height khi kéo các điểm này.
            x=drag.position.x+dx;
            y=drag.position.y+dy;
          }
          drag.element.style.width=width+"px";drag.element.style.height=height+"px";drag.element.style.minWidth="0";drag.element.style.minHeight="0";drag.element.style.maxWidth="none";drag.element.style.maxHeight="none";drag.element.style.flex="0 0 auto";drag.element.style.boxSizing="border-box";drag.element.style.overflow=drag.element.matches("h1,h2,h3,h4,p,span,b,strong,small,em,figcaption,li,blockquote,.custom-canvas-text,input,textarea,[contenteditable=true]")?"visible":"hidden";if(drag.element.tagName==="IMG"||drag.element.tagName==="VIDEO"){(drag.element as HTMLImageElement|HTMLVideoElement).style.objectFit="cover";}drag.element.style.translate=x+"px "+y+"px";
          const isTextObject=selectedCanvasItem?.kind==="text"||drag.element.classList.contains("custom-canvas-text")||drag.element.isContentEditable;
          const isGraphicObject=selectedCanvasItem?.kind==="graphic";
          if(isCorner&&(isTextObject||isGraphicObject)&&drag.startFontSize){
            const fontScale=Math.max(.25,Math.min(4,width/Math.max(1,drag.width)));
            const nextFontSize=Math.max(isGraphicObject?8:6,Math.min(isGraphicObject?320:240,drag.startFontSize*fontScale));
            drag.element.style.fontSize=nextFontSize+"px";
            if(isGraphicObject)drag.nextGraphicSize=nextFontSize;else drag.nextFontSize=nextFontSize;
          }
          drag.nextSize={width:Math.round(width),height:Math.round(height)};
          drag.nextPosition={x:Math.round(x),y:Math.round(y)};
          placeHandles();
        };
        const up=()=>{
          window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);
          const drag=resizeDragRef.current;
          if(drag){
            const finalSize=drag.nextSize||{width:Math.round(drag.width),height:Math.round(drag.height)};
            if(selectedCanvasItem?.kind==="shape"&&selectedCanvasItem.key===drag.key){
              setCanvasShapes(current=>current.map(shape=>shape.id===drag.key?{...shape,width:finalSize.width,height:finalSize.height}:shape));
              setShapeWidth(finalSize.width);setShapeHeight(finalSize.height);
            }else{
              setCanvasElementSizes(old=>({...old,[drag.key]:finalSize}));
            }
            setCanvasPositions(old=>({...old,[drag.key]:drag.nextPosition||drag.position}));
            if(drag.nextGraphicSize){setCanvasGraphicSizes(current=>({...current,[drag.key]:drag.nextGraphicSize!}));}
            if(drag.nextFontSize){
              const style=window.getComputedStyle(drag.element);
              const color=style.color.match(/\d+/g);
              const computed:CanvasTextStyle={fontSize:drag.nextFontSize,color:color&&color.length>=3?"#"+color.slice(0,3).map(value=>Number(value).toString(16).padStart(2,"0")).join(""):"#354b5e",fontFamily:style.fontFamily||"inherit",displayFont:editorDisplayFont,fontWeight:style.fontWeight||"400",textAlign:(["left","center","right"].includes(style.textAlign)?style.textAlign:"center") as "left"|"center"|"right",verticalAlign:"top",lineHeight:1.5,letterSpacing:parseFloat(style.letterSpacing)||0,italic:style.fontStyle==="italic",underline:style.textDecorationLine.includes("underline"),opacity:Math.max(0,Math.min(1,Number(style.opacity)||1))};
              setCanvasTextStyles(current=>({...current,[drag.key]:{...computed,...current[drag.key],fontSize:drag.nextFontSize!}}));
            }
          }
          resizeDragRef.current=null;
        };
        window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);window.addEventListener("pointercancel",up);
      };
      handle.addEventListener("pointerdown",down);
      cleanups.push(()=>handle.removeEventListener("pointerdown",down));
      nodes.push(handle);frame.appendChild(handle);
    });
    placeHandles();
    window.addEventListener("scroll",placeHandles,true);
    window.addEventListener("resize",placeHandles);
    const removeButton=document.createElement("button");
    removeButton.type="button";removeButton.className="canvas-selection-delete";removeButton.textContent="×";removeButton.title="Xóa đối tượng đang chọn";removeButton.setAttribute("aria-label","Xóa đối tượng đang chọn");
    removeButton.addEventListener("pointerdown",event=>event.stopPropagation());
    removeButton.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();deleteSelectedCanvasSelection();});
    frame.appendChild(removeButton);
    return ()=>{cleanups.forEach(cleanup=>cleanup());window.removeEventListener("scroll",placeHandles,true);window.removeEventListener("resize",placeHandles);frame.remove();};
  },[selectedCanvasItem,selectedCanvasItems,canvasLocked,canvasPositions,canvasElementSizes,canvasGroupScales]);
  useEffect(()=>{
    const card=previewScrollRef.current?.querySelector(".preview-card");
    if(!card)return;
    card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]").forEach(node=>{
      const key=node.dataset.canvasEditKey||"";
      const border=canvasObjectBorders[key]||canvasGroupBorders[key];
      node.style.borderColor=border?.color||"";node.style.borderWidth=border&&border.width!==undefined?border.width+"px":"";node.style.borderStyle=border?.style||"";node.style.borderRadius=border&&border.radius!==undefined?border.radius+"px":"";
      const shadow=canvasObjectShadows[key]?.enabled?canvasObjectShadows[key]:canvasGroupShadows[key];
      if(node.dataset.canvasShadowBase===undefined)node.dataset.canvasShadowBase=node.style.boxShadow||"";
      if(shadow?.enabled){const hex=shadow.color.replace("#","");const rgb=hex.length===6?[parseInt(hex.slice(0,2),16),parseInt(hex.slice(2,4),16),parseInt(hex.slice(4,6),16)]:[196,154,87];node.style.boxShadow=`${shadow.offsetX}px ${shadow.offsetY}px ${shadow.blur}px ${shadow.spread}px rgba(${rgb.join(",")},${shadow.opacity/100})`;}else{node.style.boxShadow=node.dataset.canvasShadowBase||"";}
      node.style.scale=canvasGroupScales[key]&&canvasGroupScales[key]!==1?String(canvasGroupScales[key]):"";
      const opacity=canvasGroupOpacities[key]??1;
      if(node.dataset.canvasGroupFilterBase===undefined)node.dataset.canvasGroupFilterBase=node.style.filter||"";
      const baseFilter=node.dataset.canvasGroupFilterBase;
      node.style.filter=opacity<1?`${baseFilter}${baseFilter?" ":""}opacity(${opacity})`:baseFilter;
    });
  },[canvasGroupScales,canvasGroupOpacities,canvasGroupBorders,canvasObjectBorders,canvasObjectShadows,canvasGroupShadows,selected,previewOpened]);
  useEffect(()=>{
    const element=selectedCanvasElementRef.current;
    if(!element || !selectedCanvasItem)return;
    element.style.rotate=(canvasRotations[selectedCanvasItem.key]||0)+"deg";
    // Keep inserted decorations absolutely positioned so canvas coordinates remain effective.
    const selectedKey=selectedCanvasItem.key;
    if(!element.hasAttribute("data-canvas-graphic")&&!element.hasAttribute("data-canvas-shape")&&!selectedKey.startsWith("custom-")) element.style.position="relative";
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
      if(key.startsWith("custom-image-")){pushCanvasHistory();setCustomCanvasObjects(items=>items.map(item=>item.id===key?{...item,content:dataUrls[0]}:item));}else setField(key, multiple ? [...existing, ...dataUrls].slice(0, 10).join("\n") : dataUrls[0]);
    } catch {
      alert("Không thể tải ảnh này. Hãy thử lại với định dạng JPG, PNG hoặc WebP.");
    }
  }

  const clearAllInvitationText=()=>{
    const confirmed=window.confirm("Xóa toàn bộ nội dung chữ trên thiệp? Ảnh, hình khối và đồ họa sẽ được giữ lại. Bạn có thể dùng Hoàn tác để khôi phục.");
    if(!confirmed)return;
    pushCanvasHistory();
    const mediaKeys=new Set(["photo","photo2","photo3","gallery","brideQr","groomQr","audio"]);
    setValues(current=>Object.fromEntries(Object.entries(current).map(([key,value])=>[
      key,
      mediaKeys.has(key)||/^data:(?:image|audio)\//i.test(value) ? value : ""
    ])));
    setCustomCanvasObjects(items=>items.filter(item=>item.kind==="image"||item.kind==="video"));
    setSelectedCanvasItem(null);
    setSelectedCanvasItems([]);
    selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");
    selectedCanvasElementRef.current=null;
  };
  const getCanvasInsertionPosition=()=>{
    const card=previewScrollRef.current?.querySelector(".preview-card");
    const pointer=lastCanvasPointerRef.current;
    if(!card||!pointer)return {x:0,y:0};
    const rect=card.getBoundingClientRect();
    const scale=Math.max(.1,zoom/100);
    return {x:Math.round((pointer.x-(rect.left+rect.width/2))/scale),y:Math.round((pointer.y-(rect.top+rect.height/2))/scale)};
  };
  const addCustomTextObject=()=>{
    const id="custom-text-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
    const position=getCanvasInsertionPosition();
    pushCanvasHistory();
    setCustomCanvasObjects(items=>[...items,{id,kind:"text",label:"Ô văn bản mới",content:"Nhập nội dung văn bản"}]);
    setCanvasElementSizes(current=>({...current,[id]:{width:280,height:80}}));
    setCanvasPositions(current=>({...current,[id]:position}));
    setCanvasTextStyles(current=>({...current,[id]:{fontSize:editorFontSize,color:editorTextColor,fontFamily:editorFontFamily,displayFont:editorDisplayFont,fontWeight:editorFontWeight,textAlign,verticalAlign:"top",lineHeight:editorLineHeight,letterSpacing:editorLetterSpacing,italic:editorItalic,underline:editorUnderline,opacity:1}}));
    setSelectedCanvasItem({key:id,kind:"text",label:"Ô văn bản mới"});
    setActiveTool("text");
  };
  const duplicateCustomTextObject=()=>{
    const key=selectedCanvasItem?.key;
    if(!key?.startsWith("custom-text-"))return;
    const source=customCanvasObjects.find(item=>item.id===key&&item.kind==="text");
    if(!source)return;
    const id="custom-text-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
    pushCanvasHistory();
    setCustomCanvasObjects(items=>[...items,{...source,id,label:(source.label||"Ô văn bản")+" - bản sao",content:source.content}]);
    setCanvasElementSizes(current=>({...current,[id]:{...(current[key]||{width:280,height:80})}}));
    setCanvasTextStyles(current=>({...current,...(current[key]?{[id]:{...current[key]}}:{})}));
    setCanvasPositions(current=>({...current,[id]:{x:(current[key]?.x||0)+24,y:(current[key]?.y||0)+24}}));
    setCanvasRotations(current=>({...current,[id]:current[key]||0}));
    setCanvasLayers(current=>({...current,[id]:current[key]||3}));
    setSelectedCanvasItem({key:id,kind:"text",label:"Bản sao ô văn bản"});
    setSelectedCanvasItems([]);
    setActiveTool("text");
  };
  const removeCustomTextObject=(key:string)=>{
    if(!key.startsWith("custom-text-"))return;
    pushCanvasHistory();
    setCustomCanvasObjects(items=>items.filter(item=>item.id!==key));
    setCanvasTextStyles(current=>{const next={...current};delete next[key];return next;});
    setCanvasElementSizes(current=>{const next={...current};delete next[key];return next;});
    setCanvasPositions(current=>{const next={...current};delete next[key];return next;});
    setCanvasRotations(current=>{const next={...current};delete next[key];return next;});
    setCanvasLayers(current=>{const next={...current};delete next[key];return next;});
    setCanvasLocked(current=>{const next={...current};delete next[key];return next;});
    if(selectedCanvasItem?.key===key){setSelectedCanvasItem(null);setSelectedCanvasItems([]);selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");selectedCanvasElementRef.current=null;}
  };
  const changeCustomTextLayer=(key:string,direction:"up"|"down")=>{
    const current=canvasLayers[key]??3;
    pushCanvasHistory();
    setCanvasLayers(items=>({...items,[key]:Math.max(1,Math.min(999,(items[key]??3)+(direction==="up"?1:-1)))}));
  };
  const toggleSelectedTextLock=()=>{
    const key=selectedCanvasItem?.key;
    if(!key?.startsWith("custom-text-"))return;
    pushCanvasHistory();
    setCanvasLocked(current=>({...current,[key]:!current[key]}));
  };
  const addCustomImageObject=async(fileList:FileList|null)=>{
    const file=fileList?.[0];if(!file)return;
    if(!file.type.startsWith("image/")){alert("Vui lòng chọn tệp hình ảnh.");return;}
    if(file.size>8*1024*1024){alert("Mỗi ảnh tối đa 8 MB.");return;}
    try{
      const content=await compressImageToDataUrl(file);
      const id="custom-image-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
      const position=getCanvasInsertionPosition();
      pushCanvasHistory();
      setCustomCanvasObjects(items=>[...items,{id,kind:"image",content}]);
      setCanvasElementSizes(items=>({...items,[id]:{width:280,height:180}}));
      setCanvasPositions(items=>({...items,[id]:position}));
      setSelectedCanvasItem({key:id,kind:"image",label:"Ảnh mới"});
      setActiveTool("image");
    }catch{alert("Không thể tải ảnh này. Hãy thử JPG, PNG hoặc WebP.");}
  };
  const addCustomVideoObject=async(fileList:FileList|null)=>{
    const file=fileList?.[0];if(!file)return;
    if(!(file.type.startsWith("video/")||/\.(mp4|webm|mov|m4v)$/i.test(file.name))){alert("Chọn video MP4, WebM, MOV hoặc M4V.");return;}
    if(file.size>40*1024*1024){alert("Video tối đa 40 MB.");return;}
    try{
      const content=await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(new Error("Không đọc được video."));
        reader.onerror=()=>reject(new Error("Không đọc được video."));
        reader.readAsDataURL(file);
      });
      const id="custom-video-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
      const position=getCanvasInsertionPosition();
      pushCanvasHistory();
      setCustomCanvasObjects(items=>[...items,{id,kind:"video",label:file.name,content}]);
      setCanvasElementSizes(items=>({...items,[id]:{width:360,height:203}}));
      setCanvasPositions(items=>({...items,[id]:position}));
      setSelectedCanvasItem({key:id,kind:"image",label:"Video · "+file.name});
      setActiveTool("image");
    }catch{alert("Không thể đọc video này. Hãy thử lại với tệp MP4 hoặc WebM.");}
  };
  const replaceCustomVideoObject=async(key:string,fileList:FileList|null)=>{
    const file=fileList?.[0];if(!file)return;
    if(!(file.type.startsWith("video/")||/\\.(mp4|webm|mov|m4v)$/i.test(file.name))){alert("Chọn video MP4, WebM, MOV hoặc M4V.");return;}
    if(file.size>40*1024*1024){alert("Video tối đa 40 MB.");return;}
    try{
      const content=await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(new Error("Không đọc được video."));
        reader.onerror=()=>reject(new Error("Không đọc được video."));
        reader.readAsDataURL(file);
      });
      pushCanvasHistory();
      setCustomCanvasObjects(items=>items.map(item=>item.id===key&&item.kind==="video"?{...item,content,label:file.name}:item));
    }catch{alert("Không thể thay video này. Vui lòng thử lại.");}
  };
  const [imageTargetKey,setImageTargetKey]=useState("photo");
  const [imageLibrary,setImageLibrary]=useState<string[]>([]);
  const [draftHydratedFor,setDraftHydratedFor]=useState<string|null>(null);
  const [draftSaveStatus,setDraftSaveStatus]=useState<"idle"|"pending"|"saving"|"saved"|"error">("idle");
  const draftWriteQueueRef=useRef<Promise<void>>(Promise.resolve());
  const [draftVersions,setDraftVersions]=useState<DraftVersion<Record<string,unknown>>[]>([]);
  const [showDraftHistory,setShowDraftHistory]=useState(false);
  const [draftRestoreNonce,setDraftRestoreNonce]=useState(0);
  const draftSnapshot=useMemo(()=>({customFonts,canvasTextStyles,favoriteTextStyles,designName,values,passwordEnabled,password,hint,showExtra,layoutMode,autoScroll,weddingMode,graduationLayout,textAlign,fontScale,editorFontSize,editorTextColor,editorDecoration,editorShape,selectedEffects,shapeColor,shapeWidth,shapeHeight,canvasItemWidth,zoom,editorFontFamily,editorDisplayFont,editorFontWeight,editorLineHeight,editorLetterSpacing,editorItalic,editorUnderline,editorBackground,backgroundMode,backgroundTab,backgroundColorA,backgroundColorB,backgroundGradientDirection,backgroundImage,invitationTextStyles,particleEffectsEnabled,particleIntensity,particleMotion,particleTrigger,particleSpeed,particleTheme,imageFrameStyle,imageTilt,imageArrangement,imageOffsetX,imageOffsetY,visibility,rsvpEnabled,rsvpEmail,rsvpDeadline,guestRows,guestInviteHistory,greetingTemplate,weddingTextStyles,canvasPositions,canvasGraphicSizes,canvasGraphicColors,canvasElementSizes,canvasRotations,canvasLayers,canvasLayerNames,canvasHidden,canvasLocked,canvasGroups,canvasGroupNames,canvasGroupScales,canvasGroupOpacities,canvasGroupBorders,canvasObjectBorders,canvasObjectShadows,canvasGroupShadows,canvasObjectAnimations,canvasObjectAnimationExtras,canvasObjectKeyframes,canvasShapes,insertedGraphics,openingEffect,insertedBlocks,insertedWidgets,customCanvasObjects,imageLibrary,musicTrackName,musicLoopEnabled,musicShuffleEnabled}),[customFonts,canvasTextStyles,favoriteTextStyles,designName,values,passwordEnabled,password,hint,showExtra,layoutMode,autoScroll,weddingMode,graduationLayout,textAlign,fontScale,editorFontSize,editorTextColor,editorDecoration,editorShape,selectedEffects,shapeColor,shapeWidth,shapeHeight,canvasItemWidth,zoom,editorFontFamily,editorDisplayFont,editorFontWeight,editorLineHeight,editorLetterSpacing,editorItalic,editorUnderline,editorBackground,backgroundMode,backgroundTab,backgroundColorA,backgroundColorB,backgroundGradientDirection,backgroundImage,invitationTextStyles,particleEffectsEnabled,particleIntensity,particleMotion,particleTrigger,particleSpeed,particleTheme,imageFrameStyle,imageTilt,imageArrangement,imageOffsetX,imageOffsetY,visibility,rsvpEnabled,rsvpEmail,rsvpDeadline,guestRows,guestInviteHistory,greetingTemplate,weddingTextStyles,canvasPositions,canvasGraphicSizes,canvasGraphicColors,canvasElementSizes,canvasRotations,canvasLayers,canvasLayerNames,canvasHidden,canvasLocked,canvasGroups,canvasGroupScales,canvasGroupOpacities,canvasObjectAnimations,canvasObjectAnimationExtras,canvasObjectKeyframes,canvasShapes,insertedGraphics,openingEffect,insertedBlocks,insertedWidgets,imageLibrary,musicTrackName,musicLoopEnabled,musicShuffleEnabled]);
  const imageLibraryItems=imageLibrary.map((src,index)=>({key:"library-"+index,src,index}));
  useEffect(()=>{
    if(!selected?.id)return;
    let cancelled=false;
    setDraftHydratedFor(null);
    void readDraft<Record<string, unknown>>(draftKey(selected.id)).then(draft=>{
      if(cancelled)return;
      if(!draft){setDraftHydratedFor(selected.id);return;}
      const restoreString=(key:string,setter:(value:string)=>void)=>{if(typeof draft[key]==="string")setter(draft[key] as string);};
      const restoreBoolean=(key:string,setter:(value:boolean)=>void)=>{if(typeof draft[key]==="boolean")setter(draft[key] as boolean);};
      const restoreNumber=(key:string,setter:(value:number)=>void)=>{if(typeof draft[key]==="number"&&Number.isFinite(draft[key]))setter(draft[key] as number);};
      const restoreObject=<T,>(key:string,setter:(value:T)=>void)=>{const value=draft[key];if(value&&typeof value==="object"&&!Array.isArray(value))setter(value as T);};
      const restoreArray=<T,>(key:string,setter:(value:T[])=>void)=>{const value=draft[key];if(Array.isArray(value))setter(value as T[]);};
      restoreArray<CustomFont>("customFonts",setCustomFonts);
      restoreObject<Record<string,CanvasTextStyle>>("canvasTextStyles",setCanvasTextStyles);
      restoreObject<Record<string,CanvasTextStyle>>("favoriteTextStyles",setFavoriteTextStyles);
      restoreString("designName",setDesignName);
      restoreObject<Record<string,string>>("values",value=>setValues(Object.fromEntries(Object.entries(value).filter(([,item])=>typeof item==="string"))));
      restoreBoolean("passwordEnabled",setPasswordEnabled);
      restoreBoolean("showExtra",setShowExtra);
      restoreString("graduationLayout",value=>setGraduationLayout(value as typeof graduationLayout));
      restoreNumber("editorFontSize",setEditorFontSize);
      restoreString("editorTextColor",setEditorTextColor);
      restoreString("editorFontFamily",setEditorFontFamily);
      restoreString("editorDecoration",setEditorDecoration);
      restoreString("editorShape",setEditorShape);
      restoreArray<string>("selectedEffects",setSelectedEffects);
      restoreString("shapeColor",setShapeColor);
      restoreNumber("shapeWidth",setShapeWidth);
      restoreNumber("shapeHeight",setShapeHeight);
      restoreNumber("canvasItemWidth",setCanvasItemWidth);
      restoreNumber("zoom",setZoom);
      restoreString("password",setPassword);
      restoreString("hint",setHint);
      restoreString("layoutMode",value=>setLayoutMode(value as typeof layoutMode));
      restoreBoolean("autoScroll",setAutoScroll);
      restoreString("weddingMode",value=>setWeddingMode(value as WeddingMode));
      restoreString("textAlign",value=>setTextAlign(value as typeof textAlign));
      restoreNumber("fontScale",setFontScale);
      restoreString("editorFontFamily",setEditorFontFamily);
      restoreString("editorDisplayFont",setEditorDisplayFont);
      restoreString("editorFontWeight",setEditorFontWeight);
      restoreNumber("editorLineHeight",setEditorLineHeight);
      restoreNumber("editorLetterSpacing",setEditorLetterSpacing);
      restoreBoolean("editorItalic",setEditorItalic);
      restoreBoolean("editorUnderline",setEditorUnderline);
      restoreString("editorBackground",setEditorBackground);
      restoreString("backgroundMode",value=>setBackgroundMode(value as typeof backgroundMode));
      restoreString("backgroundTab",value=>setBackgroundTab(value as typeof backgroundTab));
      restoreString("backgroundColorA",setBackgroundColorA);
      restoreString("backgroundColorB",setBackgroundColorB);
      restoreString("backgroundGradientDirection",setBackgroundGradientDirection);
      restoreString("backgroundImage",setBackgroundImage);
      restoreObject<InvitationTextStyles>("invitationTextStyles",setInvitationTextStyles);
      restoreBoolean("particleEffectsEnabled",setParticleEffectsEnabled);
      restoreString("particleIntensity",value=>setParticleIntensity(value as typeof particleIntensity));
      restoreString("particleMotion",value=>setParticleMotion(value as typeof particleMotion));
      restoreString("particleTrigger",value=>setParticleTrigger(value as typeof particleTrigger));
      restoreNumber("particleSpeed",setParticleSpeed);
      restoreString("particleTheme",value=>setParticleTheme(value as typeof particleTheme));
      restoreString("imageFrameStyle",value=>setImageFrameStyle(value as typeof imageFrameStyle));
      restoreString("imageTilt",value=>setImageTilt(value as typeof imageTilt));
      restoreString("imageArrangement",value=>setImageArrangement(value as typeof imageArrangement));
      restoreNumber("imageOffsetX",setImageOffsetX);
      restoreNumber("imageOffsetY",setImageOffsetY);
      restoreString("visibility",setVisibility);
      restoreBoolean("rsvpEnabled",setRsvpEnabled);
      restoreString("rsvpEmail",setRsvpEmail);
      restoreString("rsvpDeadline",setRsvpDeadline);
      restoreArray<GuestRecord>("guestRows",setGuestRows);
      restoreArray<GuestInviteHistoryEntry>("guestInviteHistory",setGuestInviteHistory);
      restoreString("greetingTemplate",setGreetingTemplate);
      restoreObject<WeddingTextStyles>("weddingTextStyles",setWeddingTextStyles);
      restoreObject<Record<string,{x:number;y:number}>>("canvasPositions",setCanvasPositions);
      restoreObject<Record<string,number>>("canvasGraphicSizes",setCanvasGraphicSizes);
      restoreObject<Record<string,string>>("canvasGraphicColors",setCanvasGraphicColors);
      restoreObject<Record<string,{width:number;height:number}>>("canvasElementSizes",setCanvasElementSizes);
      restoreObject<Record<string,number>>("canvasRotations",setCanvasRotations);
      restoreObject<Record<string,number>>("canvasLayers",setCanvasLayers);
      restoreObject<Record<string,string>>("canvasLayerNames",setCanvasLayerNames);
      restoreObject<Record<string,string>>("canvasGroupNames",setCanvasGroupNames);
      restoreObject<Record<string,boolean>>("canvasHidden",setCanvasHidden);
      restoreObject<Record<string,boolean>>("canvasLocked",setCanvasLocked);
      restoreObject<Record<string,string>>("canvasGroups",setCanvasGroups);
      restoreObject<Record<string,number>>("canvasGroupScales",setCanvasGroupScales);
      restoreObject<Record<string,number>>("canvasGroupOpacities",setCanvasGroupOpacities);
      restoreObject<Record<string,{color:string;width:number;style:"solid"|"dashed"|"dotted";radius:number}>>("canvasGroupBorders",setCanvasGroupBorders);
      restoreObject<Record<string,{color:string;width:number;style:"solid"|"dashed"|"dotted";radius:number}>>("canvasObjectBorders",setCanvasObjectBorders);
      restoreArray<CanvasShape>("canvasShapes",setCanvasShapes);
      restoreArray<InsertedGraphic>("insertedGraphics",setInsertedGraphics);
      restoreString("openingEffect",value=>setOpeningEffect(value as typeof openingEffect));
      restoreArray<InsertedInvitationBlock>("insertedBlocks",setInsertedBlocks);
      restoreArray<InsertedInvitationWidget>("insertedWidgets",setInsertedWidgets);
      restoreArray<CustomCanvasObject>("customCanvasObjects",setCustomCanvasObjects);
      restoreArray<string>("imageLibrary",items=>setImageLibrary(items.filter((item):item is string=>typeof item==="string").slice(0,10)));
      restoreString("musicTrackName",setMusicTrackName);
      restoreBoolean("musicLoopEnabled",setMusicLoopEnabled);
      restoreBoolean("musicShuffleEnabled",setMusicShuffleEnabled);
      setDraftHydratedFor(selected.id);
    }).catch(()=>{if(!cancelled){setDraftSaveStatus("error");setDraftHydratedFor(null);}});
    return ()=>{cancelled=true;};
  },[selected?.id,draftRestoreNonce]);
  useEffect(()=>{
    if(!selected?.id||draftHydratedFor!==selected.id)return;
    let cancelled=false;
    setDraftSaveStatus("pending");
    const timeout=window.setTimeout(()=>{
      setDraftSaveStatus("saving");
      draftWriteQueueRef.current=draftWriteQueueRef.current.catch(()=>{}).then(async()=>{const key=draftKey(selected.id);await writeDraft(key,draftSnapshot);try{await saveDraftVersion(key,draftSnapshot);}catch(error){console.warn("Không thể tạo phiên bản khôi phục; bản nháp chính đã được lưu.",error);}});
      void draftWriteQueueRef.current.then(()=>{
        if(!cancelled)setDraftSaveStatus("saved");
      }).catch(()=>{
        if(!cancelled)setDraftSaveStatus("error");
      });
    },1000);
    return ()=>{cancelled=true;window.clearTimeout(timeout);};
  },[selected?.id,draftHydratedFor,draftSnapshot]);
  useEffect(()=>{
    if(!selected?.id||draftHydratedFor!==selected.id)return;
    let cancelled=false;
    void listDraftVersions<Record<string,unknown>>(draftKey(selected.id)).then(items=>{if(!cancelled)setDraftVersions(items);});
    return ()=>{cancelled=true;};
  },[selected?.id,draftHydratedFor,draftSaveStatus]);
  useEffect(()=>{
    if(draftSaveStatus!=="pending"&&draftSaveStatus!=="saving"&&draftSaveStatus!=="error")return;
    const warnBeforeLeaving=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};
    window.addEventListener("beforeunload",warnBeforeLeaving);
    return ()=>window.removeEventListener("beforeunload",warnBeforeLeaving);
  },[draftSaveStatus]);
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

  function applyBuiltInAudioPreset(preset:"piano"|"bells"|"ambient"|"waltz") {
    const sampleRate=16000;
    const duration=6;
    const frameCount=sampleRate*duration;
    const buffer=new ArrayBuffer(44+frameCount*2);
    const view=new DataView(buffer);
    const writeText=(offset:number,value:string)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i));};
    writeText(0,"RIFF");view.setUint32(4,36+frameCount*2,true);writeText(8,"WAVE");writeText(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);writeText(36,"data");view.setUint32(40,frameCount*2,true);
    const notes:Record<typeof preset,number[]>={piano:[261.63,329.63,392,523.25],bells:[523.25,659.25,783.99,1046.5],ambient:[196,246.94,293.66,369.99],waltz:[293.66,369.99,440,587.33]};
    const frequencies=notes[preset];
    for(let i=0;i<frameCount;i++){
      const t=i/sampleRate;
      const fade=Math.min(1,t/0.45,(duration-t)/0.55);
      let sample=0;
      frequencies.forEach((frequency,index)=>{
        const phase=2*Math.PI*frequency*t;
        const amplitude=preset==="bells"?0.16/(1+index*.35):preset==="ambient"?0.10:preset==="waltz"?0.12:0.13;
        const tone=preset==="bells"?(Math.sin(phase)*Math.exp(-((t%1.5)*1.7))):(Math.sin(phase)+0.22*Math.sin(phase*2)+0.08*Math.sin(phase*3));
        sample+=tone*amplitude*Math.sin(Math.PI*Math.min(1,t/duration));
      });
      sample=Math.max(-1,Math.min(1,sample*fade));
      view.setInt16(44+i*2,Math.round(sample*32767),true);
    }
    const bytes=new Uint8Array(buffer);
    let binary="";
    for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+0x8000,bytes.length)));
    const names={piano:"Piano tình yêu · Mẫu",bells:"Chuông pha lê · Mẫu",ambient:"Ambient lãng mạn · Mẫu",waltz:"Waltz dịu dàng · Mẫu"};
    setField("audio","data:audio/wav;base64,"+btoa(binary));
    setMusicTrackName(names[preset]);
    setMusicTab("mine");
    setMusicPreviewPlaying(false);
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


  async function persistCurrentDraft(showConfirmation=false) {
    if (!selected || draftHydratedFor!==selected.id) return;
    setDraftSaveStatus("saving");
    const key=draftKey(selected.id);
    draftWriteQueueRef.current=draftWriteQueueRef.current.catch(()=>{}).then(async()=>{await writeDraft(key,draftSnapshot);try{await saveDraftVersion(key,draftSnapshot);}catch(error){console.warn("Bản nháp đã lưu nhưng không tạo được phiên bản khôi phục.",error);}});
    try {
      await draftWriteQueueRef.current;
      setDraftSaveStatus("saved");
      if(showConfirmation)alert("Đã lưu bản nháp trên thiết bị này.");
    } catch (error) {
      setDraftSaveStatus("error");
      alert(error instanceof Error ? error.message : "Không thể lưu bản nháp.");
      throw error;
    }
  }

  async function handleRestoreDraftVersion(versionId:string) {
    if(!selected)return;
    const confirmed=window.confirm("Khôi phục phiên bản này? Nội dung hiện tại sẽ được thay bằng bản đã chọn.");
    if(!confirmed)return;
    try {
      const restored=await restoreDraftVersion<Record<string,unknown>>(draftKey(selected.id),versionId);
      if(!restored)throw new Error("Không tìm thấy phiên bản này.");
      setDraftSaveStatus("saved");
      setDraftRestoreNonce(value=>value+1);
      setShowDraftHistory(false);
      alert("Đã khôi phục phiên bản bản nháp.");
    } catch(error) { alert(error instanceof Error?error.message:"Không thể khôi phục phiên bản."); }
  }

  function deleteCanvasDecoration(key:string,kind:"graphic"|"shape") {
    deleteSelectedCanvasObject(key,kind);
  }
  function deleteSelectedCanvasObject(key:string,kind:"text"|"image"|"graphic"|"shape"|"block"|"widget",recordHistory=true) {
    if(recordHistory)pushCanvasHistory();
    if(kind==="graphic")setInsertedGraphics(items=>items.filter(item=>item.id!==key));
    else if(kind==="shape")setCanvasShapes(items=>items.filter(item=>item.id!==key));
    else if(key.startsWith("__block:"))setInsertedBlocks(items=>items.filter(item=>item.instanceId!==key.slice(8)));
    else if(key.startsWith("__widget:"))setInsertedWidgets(items=>items.filter(item=>item.instanceId!==key.slice(9)));
    else if(key.startsWith("custom-"))setCustomCanvasObjects(items=>items.filter(item=>item.id!==key));
    else setCanvasHidden(items=>({...items,[key]:true}));
    setCanvasPositions(items=>{const next={...items};delete next[key];return next;});
    setCanvasGraphicSizes(items=>{const next={...items};delete next[key];return next;});
    setCanvasGraphicColors(items=>{const next={...items};delete next[key];return next;});
    setCanvasElementSizes(items=>{const next={...items};delete next[key];return next;});
    setCanvasRotations(items=>{const next={...items};delete next[key];return next;});
    setCanvasLayers(items=>{const next={...items};delete next[key];return next;});
    selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");
    selectedCanvasElementRef.current=null;
    setSelectedCanvasItem(null);
    setSelectedCanvasItems([]);
  }
  function deleteSelectedCanvasSelection() {
    const items=selectedCanvasItems.length>1?selectedCanvasItems:selectedCanvasItem?[selectedCanvasItem]:[];
    if(!items.length)return;
    pushCanvasHistory();
    items.forEach(item=>deleteSelectedCanvasObject(item.key,item.kind,false));
    selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");
    selectedCanvasElementRef.current=null;
    setSelectedCanvasItem(null);
    setSelectedCanvasItems([]);
  }

  function exportInvitationPdf() {
    if (!selected) return;
    window.print();
  }
  
  function addGuestInviteHistory(guest:GuestRecord,action:GuestInviteHistoryEntry["action"],detail:string) {
    setGuestInviteHistory(old=>[{id:"history-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),guestId:guest.id,guestName:guest.name,action,detail,createdAt:new Date().toISOString()},...old].slice(0,500));
  }

  function startGuestInviteQueue() {
    const queue = guestRows.filter(guest => selectedGuestIds.includes(guest.id) && guest.sentStatus !== "Đã gửi").map(guest => guest.id);
    if (!queue.length) {
      alert("Không còn khách chưa gửi trong danh sách đã chọn.");
      return;
    }
    setGuestInviteQueue(queue);
    setGuestInviteQueueIndex(0);
    setGuestInviteQueueNotice("Đã tạo hàng đợi " + queue.length + " khách chưa gửi.");
    queue.forEach(id=>{const guest=guestRows.find(item=>item.id===id);if(guest)addGuestInviteHistory(guest,"queue-started","Được thêm vào hàng đợi gửi.");});
  }

  function getGuestInvitationUrl(guest: GuestRecord) {
    const url = new URL(window.location.href);
    url.hash = "preview";
    url.searchParams.set("guest", guest.name);
    url.searchParams.set("invite", guest.inviteCode);
    return url.toString();
  }

  async function shareCurrentQueuedGuest() {
    const guest = guestRows.find(item => item.id === guestInviteQueue[guestInviteQueueIndex]);
    if (!guest || !selected) return;
    const url = getGuestInvitationUrl(guest);
    const title = designName.trim() || selected.name;
    const message = personalizedGreeting(guest.name) + "\\n\\n" + title + "\\n" + url;
    try {
      await persistCurrentDraft(true);
      if (navigator.share) {
        await navigator.share({title:"Lời mời · "+title,text:message,url});
        addGuestInviteHistory(guest,"share-opened","Đã mở trình chia sẻ; chưa xác nhận giao thành công.");
        setGuestInviteQueueNotice("Đã mở trình chia sẻ cho "+guest.name+". Việc này chưa xác nhận người nhận đã nhận được lời mời; hãy nhấn Xác nhận đã gửi sau khi bạn hoàn tất gửi.");

      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
        setGuestInviteQueueNotice("Đã sao chép lời mời của "+guest.name+". Hãy gửi cho khách, sau đó nhấn Xác nhận đã gửi để chuyển người tiếp theo.");
      } else {
        window.prompt("Sao chép lời mời dành cho "+guest.name+":",message);
        setGuestInviteQueueNotice("Hãy gửi lời mời cho "+guest.name+", sau đó xác nhận để chuyển người tiếp theo.");
      }
    } catch(error) {
      if(error instanceof Error && error.name==="AbortError") {
        setGuestInviteQueueNotice("Bạn đã hủy chia sẻ. Khách này vẫn chưa được đánh dấu đã gửi.");
        return;
      }
      alert("Không thể chia sẻ lời mời. Hãy thử lại hoặc sao chép thủ công.");
    }
  }

  function confirmQueuedGuestSent() {
    const guestId=guestInviteQueue[guestInviteQueueIndex];
    if(!guestId)return;
    const guest=guestRows.find(item=>item.id===guestId);
    if(!guest)return;
    setGuestRows(old=>old.map(item=>item.id===guestId?{...item,sentStatus:"Đã gửi"}:item));
    addGuestInviteHistory(guest,"sent-confirmed","Người dùng xác nhận đã gửi lời mời.");
    setGuestInviteQueueNotice("Đã xác nhận gửi cho "+guest.name+".");
    setGuestInviteQueueIndex(index=>index+1);
  }

  function skipQueuedGuest() {
    const guestId=guestInviteQueue[guestInviteQueueIndex];
    const guest=guestRows.find(item=>item.id===guestId);
    if(!guest)return;
    addGuestInviteHistory(guest,"skipped","Bỏ qua trong hàng đợi; trạng thái gửi được giữ nguyên.");
    setGuestInviteQueueNotice("Đã bỏ qua "+guest.name+". Trạng thái gửi vẫn được giữ nguyên.");
    setGuestInviteQueueIndex(index=>index+1);
  }

  function stopGuestInviteQueue() {
    const remaining=guestRows.filter(guest=>guestInviteQueue.slice(guestInviteQueueIndex).includes(guest.id));
    remaining.forEach(guest=>addGuestInviteHistory(guest,"queue-stopped","Hàng đợi dừng trước khi xử lý khách này."));
    setGuestInviteQueue([]);
    setGuestInviteQueueIndex(0);
    setGuestInviteQueueNotice("Đã dừng hàng đợi. Trạng thái các khách chưa xử lý được giữ nguyên.");
  }

  async function copyBulkGuestInvitations() {
    if (!selected || !selectedGuestIds.length) return;
    const guests = guestRows.filter(guest => selectedGuestIds.includes(guest.id));
    if (!guests.length) return;
    try {
      await persistCurrentDraft(true);
      const baseUrl = new URL(window.location.href);
      baseUrl.hash = "preview";
      const messages = guests.map((guest, index) => {
        const url = new URL(baseUrl.toString());
        url.searchParams.set("guest", guest.name);
        url.searchParams.set("invite", guest.inviteCode);
        return (index + 1) + ". " + guest.name + "\\n" + personalizedGreeting(guest.name) + "\\n" + url.toString() + (guest.email ? "\\nEmail: " + guest.email : "") + (guest.phone ? "\\nĐiện thoại: " + guest.phone : "");
      });
      const content = "LỜI MỜI CÁ NHÂN HÓA · " + (designName.trim() || selected.name) + "\\n\\n" + messages.join("\\n\\n--------------------\\n\\n");
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(content);
        alert("Đã sao chép " + guests.length + " lời mời cá nhân hóa. Hãy gửi nội dung cho từng khách qua kênh bạn sử dụng. Link hiện vẫn là link xem trước cục bộ, chưa phải link công khai.");
      } else {
        window.prompt("Sao chép danh sách lời mời (mỗi khách có nội dung và link riêng):", content);
      }
    } catch {
      alert("Không thể tạo hoặc sao chép lời mời. Hãy thử lại.");
    }
  }

  async function copyGuestPreviewLink(guest: GuestRecord) {
    if (!selected) return;
    const url = new URL(window.location.href);
    url.hash = "preview";
    url.searchParams.set("guest", guest.name);
    url.searchParams.set("invite", guest.inviteCode);
    try {
      await persistCurrentDraft(true);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url.toString());
        alert("Đã sao chép link xem trước dành cho " + guest.name + ". Lưu ý: thiết kế vẫn lưu cục bộ trên trình duyệt này, link chưa phải thiệp công khai.");
      } else {
        window.prompt("Link xem trước cá nhân hóa (chưa công khai):", url.toString());
      }
    } catch {
      alert("Không thể sao chép link. Hãy thử lại hoặc dùng chức năng chia sẻ của trình duyệt.");
    }
  }

  async function shareInvitationPreview() {
    if (!selected) return;
    const shareUrl = window.location.href.split("#")[0] + "#preview";
    const title = designName.trim() || selected.name;
    try {
      await persistCurrentDraft(true);
      if (navigator.share) {
        await navigator.share({ title: title + " · CART", text: "Xem bản xem trước thiệp: " + title, url: shareUrl });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        alert("Đã sao chép đường dẫn phiên CART hiện tại. Lưu ý: đây chưa phải đường dẫn thiệp công khai; bản nháp vẫn lưu trên trình duyệt này.");
      } else {
        window.prompt("Sao chép đường dẫn phiên CART hiện tại (chưa phải link công khai):", shareUrl);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      alert("Không thể chia sẻ lúc này. Bạn có thể dùng In / Lưu bản xem trước để xuất PDF.");
    }
  }


  async function handleSaveDraft() {
    try { await persistCurrentDraft(true); } catch { /* Keep the editor open so the user can retry. */ }
  }

  function openEditor(template: Template) {
    const category = categories.find((item) => item.id === template.category)!;
    // Mỗi mẫu mở ra như một canvas trắng; người dùng tự thêm nội dung và ảnh.
    const initial: Record<string, string> = { title: "", host: "" };
    category.fields.forEach((field) => { initial[field.key] = ""; });
    extras.forEach((field) => { initial[field.key] = ""; });
    setValues(initial);
    clearCanvasHistory();
    setCanvasPositions({});
    setCanvasRotations({});
    setCanvasLayers({});
    setCanvasHidden({});
    setCanvasLocked({});
    setCanvasGroups({});
    setCanvasGroupScales({});
    setCanvasShapes([]);
    setInsertedGraphics([]);
    setInsertedBlocks([]);
    setInsertedWidgets([]);
    setImageLibrary([]);
    setSelectedCanvasItem(null);
    setCanvasLayerItems([]);
    setImageTargetKey("photo");
    setGraphicCategory("Tất cả");
    setExpandedGraphicCategories([]);
    setBlockCategory("Tất cả");
    setWidgetCategory("Tất cả");
    setWidgetSlideIndex({});
    setGuestbookEntries([]);
    setGuestbookDraft("");
    setCustomWidgetAnswer("");
    setMusicTrackName("May Mắn / 有幸 - Nhậm Nhiên");
    setMusicPreviewPlaying(false);
    setMusicLoopEnabled(false);
    setMusicShuffleEnabled(false);
    setOpeningEffect("cover");
    setBackgroundImage("");
    setBackgroundMode("solid");
    setBackgroundTab("color");
    setBackgroundColorA("#f6d8c9");
    setBackgroundColorB("#f7e8ed");
    setBackgroundGradientDirection("135deg");
    setImageFrameStyle("white");
    setImageTilt("alternating");
    setImageOffsetX(0);
    setImageOffsetY(0);
    setImageArrangement("stack");
    setCanvasItemWidth(240);
    setEditorPage(1);
    setPasswordEnabled(false);
    setPassword("");
    setHint("");
    setShowExtra(false);
    setGiftDetailsOpen(false);
    setPreviewOpened(false);
    setParticleEffectsEnabled(true);
    setParticleIntensity("medium");
    setParticleMotion("auto");
    setParticleTrigger("always");
    setParticleSpeed(1);
    setParticleTheme("auto");
    setSelectedEffects([]);
    setGraduationLayout("classic");
    setLayoutMode(template.category === "wedding" ? "save-date" : "classic");
    setWeddingMode("vertical");
    setAutoScroll(false);
    setTextAlign("center");
    setFontScale(1);
    setEditorFontSize(18);
    setEditorTextColor("#354b5e");
    setEditorFontFamily("inherit");
    setEditorDisplayFont("Georgia, serif");
    setEditorFontWeight("400");
    setEditorLineHeight(1.5);
    setEditorLetterSpacing(0);
    setEditorItalic(false);
    setEditorUnderline(false);
    setEditorDecoration("✦");
    setEditorShape("rounded");
    setEditorBackground("#fffaf3");
    setBackgroundNotice("");
    setInvitationTextStyles(DEFAULT_INVITATION_TEXT_STYLES);
    setWeddingTextStyles(DEFAULT_WEDDING_TEXT_STYLES);
    setGuestRows([]);
    setGreetingTemplate("Trân trọng kính mời {guestName} đến chung vui cùng chúng tôi.");
    setRsvpDeadline("");
    setBirthdayLikes(0);
    setBirthdayWishes([]);
    setBirthdayWish("");
    setWidgetNotice("");
    setBlockNotice("");
    setGraphicNotice("");
    setShapeNotice("");
    setActiveTool("text"); setEditorPage(1); setSettingsTab("general"); setZoom(100);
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
    // Prevent spreadsheet formula injection from guest-provided names and contact fields.
    const safeCsvCell=(value:unknown)=>{const text=String(value??"");return /^[\s]*[=+@-]/.test(text)?"'"+text:text;};
    const csv="\uFEFF"+lines.map(line=>line.map(v=>'"'+safeCsvCell(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="CART_guest_invitation_mapping.csv";a.click();URL.revokeObjectURL(url);
  }

  function exportGuestInviteHistory() {
    if (!guestInviteHistory.length) {
      window.alert("Chưa có lịch sử xử lý lời mời để xuất.");
      return;
    }
    const actionLabels:Record<GuestInviteHistoryEntry["action"],string>={
      "queue-started":"Thêm vào hàng đợi",
      "share-opened":"Mở trình chia sẻ (chưa xác nhận gửi)",
      "sent-confirmed":"Người dùng xác nhận đã gửi",
      "skipped":"Bỏ qua khách này",
      "queue-stopped":"Dừng hàng đợi"
    };
    const header=["Thời gian","Mã khách","Tên khách","Hoạt động","Chi tiết"];
    const lines=[header,...guestInviteHistory.map(entry=>[
      new Date(entry.createdAt).toLocaleString("vi-VN"),
      entry.guestId,
      entry.guestName,
      actionLabels[entry.action]||String(entry.action),
      entry.detail
    ])];
    // Chặn CSV formula injection và escape dấu ngoặc kép theo chuẩn CSV.
    const safeCsvCell=(value:unknown)=>{
      const cell=String(value??"");
      return /^[\s]*[=+\-@]/.test(cell)?"'"+cell:cell;
    };
    const csv=String.fromCharCode(0xfeff)+lines
      .map(line=>line.map(value=>'"'+safeCsvCell(value).replace(/"/g,'""')+'"').join(","))
      .join(String.fromCharCode(13,10));
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;
    link.download="CART_guest_invitation_history.csv";
    link.style.display="none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  async function closeEditor() {
    if(selected && draftHydratedFor===selected.id) {
      try { await persistCurrentDraft(false); }
      catch { return; }
    }
    setSelected(null);
  }

  return (
    <main>
      {canvasAlignmentGuides.x!==null&&<div aria-hidden="true" style={{position:"fixed",left:canvasAlignmentGuides.x,top:0,bottom:0,width:1,borderLeft:"1px dashed #e05b78",pointerEvents:"none",zIndex:99999}}/>}
      {canvasAlignmentGuides.y!==null&&<div aria-hidden="true" style={{position:"fixed",top:canvasAlignmentGuides.y,left:0,right:0,height:1,borderTop:"1px dashed #e05b78",pointerEvents:"none",zIndex:99999}}/>}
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
          <EditorTopbar title={designName || selected.name} subtitle={selectedCategory.subtitle} canUndo={canvasHistoryRef.current.past.length>0} canRedo={canvasHistoryRef.current.future.length>0} onUndo={undoCanvas} onRedo={redoCanvas} onSave={handleSaveDraft} onExportPdf={exportInvitationPdf} saveStatus={draftSaveStatus} onTogglePreview={()=>setPreviewOpened(value=>!value)} onClose={closeEditor} />\n          <div className="draft-history-toolbar"><button type="button" className="studio-icon-button" onClick={()=>setShowDraftHistory(value=>!value)}>↶ Phiên bản ({draftVersions.length})</button>{showDraftHistory&&<section className="draft-history-panel" aria-label="Lịch sử bản nháp"><header><b>Lịch sử phiên bản</b><button type="button" onClick={()=>setShowDraftHistory(false)} aria-label="Đóng lịch sử">×</button></header>{draftVersions.length===0?<p>Chưa có phiên bản khôi phục. Các mốc sẽ được tạo khi bản nháp được lưu.</p>:draftVersions.map(version=><article key={version.id}><span>{new Date(version.createdAt).toLocaleString("vi-VN")}</span><button type="button" onClick={()=>void handleRestoreDraftVersion(version.id)}>Khôi phục</button></article>)}</section>}</div>
          <EditorToolRail activeTool={activeTool} onChange={setActiveTool} />
          <div className="editor-body">
            <div className={"editor-form"+(selectedCanvasItem?.kind==="text"?" canvas-inspecting-text":selectedCanvasItem?.kind==="image"?" canvas-inspecting-image":"")}><div className="studio-tool-title"><span>THIẾT KẾ</span><b>{({templates:"Thư viện mẫu thiệp",text:"Nội dung chữ",image:"Thư viện hình ảnh",graphics:"Đồ họa & nền",shapes:"Hình dạng",music:"Âm thanh và nhạc nền",widgets:"Tiện ích thiệp",effects:"Hiệu ứng",layers:"Quản lý lớp",blocks:"Thư viện khối mẫu"} as Record<string,string>)[activeTool]}</b></div>
              <section className="canvas-quick-controls" aria-label="Công cụ chỉnh sửa vật thể">
                <div className="canvas-quick-controls-heading"><b>CHỈNH SỬA VẬT THỂ</b><span>{selectedCanvasItem?selectedCanvasItem.label:"Chưa chọn vật thể"}</span></div>
                <div className="canvas-quick-controls-grid">
                  <label>Vị trí ngang<input type="number" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={selectedCanvasItem?canvasPositions[selectedCanvasItem.key]?.x||0:0} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("position:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:Number(e.target.value)||0,y:old[selectedCanvasItem.key]?.y||0}}))}/></label>
                  <label>Vị trí dọc<input type="number" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={selectedCanvasItem?canvasPositions[selectedCanvasItem.key]?.y||0:0} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("position:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:old[selectedCanvasItem.key]?.x||0,y:Number(e.target.value)||0}}))}/></label>
                  <label className="canvas-quick-rotation">Góc xoay · {selectedCanvasItem?canvasRotations[selectedCanvasItem.key]||0:0}°<input type="range" min="-180" max="180" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={selectedCanvasItem?canvasRotations[selectedCanvasItem.key]||0:0} onPointerDown={()=>selectedCanvasItem&&pushCanvasHistory()} onChange={e=>selectedCanvasItem&&setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/></label>
                </div>
                <div className="canvas-object-border-controls" aria-label="Định dạng viền vật thể">
                  <b>ĐỊNH DẠNG VIỀN RIÊNG</b>
                  <div className="canvas-quick-controls-grid">
                    <label>Màu viền<input type="color" aria-label="Màu viền vật thể" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={selectedCanvasItem?(canvasObjectBorders[selectedCanvasItem.key]?.color||"#c49a57"):"#c49a57"} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-border:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectBorders(old=>({...old,[selectedCanvasItem.key]:{color:e.target.value,width:old[selectedCanvasItem.key]?.width||1,style:old[selectedCanvasItem.key]?.style||"solid",radius:old[selectedCanvasItem.key]?.radius||0}}))}/></label>
                    <label>Độ dày<input type="number" min="0" max="12" step="1" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={selectedCanvasItem?canvasObjectBorders[selectedCanvasItem.key]?.width??1:1} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-border:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectBorders(old=>({...old,[selectedCanvasItem.key]:{color:old[selectedCanvasItem.key]?.color||"#c49a57",width:Math.max(0,Math.min(12,Number(e.target.value)||0)),style:old[selectedCanvasItem.key]?.style||"solid",radius:old[selectedCanvasItem.key]?.radius||0}}))}/></label>
                    <label>Kiểu nét<select disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={selectedCanvasItem?canvasObjectBorders[selectedCanvasItem.key]?.style||"solid":"solid"} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-border:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectBorders(old=>({...old,[selectedCanvasItem.key]:{color:old[selectedCanvasItem.key]?.color||"#c49a57",width:old[selectedCanvasItem.key]?.width??1,style:e.target.value as "solid"|"dashed"|"dotted",radius:old[selectedCanvasItem.key]?.radius||0}}))}><option value="solid">Liền</option><option value="dashed">Đứt</option><option value="dotted">Chấm</option></select></label>
                    <label>Bo góc<input type="number" min="0" max="100" step="1" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={selectedCanvasItem?canvasObjectBorders[selectedCanvasItem.key]?.radius||0:0} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-border:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectBorders(old=>({...old,[selectedCanvasItem.key]:{color:old[selectedCanvasItem.key]?.color||"#c49a57",width:old[selectedCanvasItem.key]?.width??1,style:old[selectedCanvasItem.key]?.style||"solid",radius:Math.max(0,Math.min(100,Number(e.target.value)||0))}}))}/></label>
                  </div>
                  <button type="button" disabled={!selectedCanvasItem||!canvasObjectBorders[selectedCanvasItem.key]||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} onClick={()=>selectedCanvasItem&&(pushCanvasHistory(),setCanvasObjectBorders(old=>{const next={...old};delete next[selectedCanvasItem.key];return next;}))}>Dùng lại viền nhóm / mặc định</button>
                </div>
                <div className="canvas-object-border-controls" aria-label="Chuyển động vật thể">
                  <b>HIỆU ỨNG CHUYỂN ĐỘNG</b>
                  <div className="canvas-quick-controls-grid">
                    <label>Kiểu hiệu ứng<select aria-label="Kiểu chuyển động vật thể" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={selectedCanvasItem?canvasObjectAnimations[selectedCanvasItem.key]?.type||"none":"none"} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-animation:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectAnimations(old=>({...old,[selectedCanvasItem.key]:{type:e.target.value as "none"|"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float",duration:old[selectedCanvasItem.key]?.duration??700,delay:old[selectedCanvasItem.key]?.delay??0,iterations:old[selectedCanvasItem.key]?.iterations??1,order:old[selectedCanvasItem.key]?.order??1,stagger:old[selectedCanvasItem.key]?.stagger??250}}))}><option value="none">Không có</option><option value="fade">Mờ dần xuất hiện</option><option value="slide-up">Trượt lên</option><option value="slide-left">Trượt từ phải sang trái</option><option value="zoom">Phóng to xuất hiện</option><option value="bounce">Nảy nhẹ</option><option value="float">Bay nhẹ liên tục</option></select></label>
                    <label>Thời lượng (ms)<input type="number" min="100" max="10000" step="100" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectAnimations[selectedCanvasItem.key]||canvasObjectAnimations[selectedCanvasItem.key].type==="none"} value={selectedCanvasItem?canvasObjectAnimations[selectedCanvasItem.key]?.duration??700:700} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-animation:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectAnimations(old=>({...old,[selectedCanvasItem.key]:{type:old[selectedCanvasItem.key]?.type||"fade",duration:Math.max(100,Math.min(10000,Number(e.target.value)||100)),delay:old[selectedCanvasItem.key]?.delay??0,iterations:old[selectedCanvasItem.key]?.iterations??1,order:old[selectedCanvasItem.key]?.order??1,stagger:old[selectedCanvasItem.key]?.stagger??250}}))}/></label>
                    <label>Độ trễ (ms)<input type="number" min="0" max="30000" step="100" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectAnimations[selectedCanvasItem.key]||canvasObjectAnimations[selectedCanvasItem.key].type==="none"} value={selectedCanvasItem?canvasObjectAnimations[selectedCanvasItem.key]?.delay??0:0} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-animation:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectAnimations(old=>({...old,[selectedCanvasItem.key]:{type:old[selectedCanvasItem.key]?.type||"fade",duration:old[selectedCanvasItem.key]?.duration??700,delay:Math.max(0,Math.min(30000,Number(e.target.value)||0)),iterations:old[selectedCanvasItem.key]?.iterations??1,order:old[selectedCanvasItem.key]?.order??1,stagger:old[selectedCanvasItem.key]?.stagger??250}}))}/></label>
                    <label>Thứ tự xuất hiện<input type="number" min="1" max="100" step="1" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectAnimations[selectedCanvasItem.key]||canvasObjectAnimations[selectedCanvasItem.key].type==="none"} value={selectedCanvasItem?canvasObjectAnimations[selectedCanvasItem.key]?.order??1:1} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-animation:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectAnimations(old=>({...old,[selectedCanvasItem.key]:{type:old[selectedCanvasItem.key]?.type||"fade",duration:old[selectedCanvasItem.key]?.duration??700,delay:old[selectedCanvasItem.key]?.delay??0,iterations:old[selectedCanvasItem.key]?.iterations??1,order:Math.max(1,Math.min(100,Number(e.target.value)||1)),stagger:old[selectedCanvasItem.key]?.stagger??250}}))}/></label>
                    <label>Khoảng cách giữa các vật thể (ms)<input type="number" min="0" max="5000" step="50" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectAnimations[selectedCanvasItem.key]||canvasObjectAnimations[selectedCanvasItem.key].type==="none"} value={selectedCanvasItem?canvasObjectAnimations[selectedCanvasItem.key]?.stagger??250:250} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-animation:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectAnimations(old=>({...old,[selectedCanvasItem.key]:{type:old[selectedCanvasItem.key]?.type||"fade",duration:old[selectedCanvasItem.key]?.duration??700,delay:old[selectedCanvasItem.key]?.delay??0,iterations:old[selectedCanvasItem.key]?.iterations??1,order:old[selectedCanvasItem.key]?.order??1,stagger:Math.max(0,Math.min(5000,Number(e.target.value)||0))}}))}/></label>
                    <label>Số lần lặp<input type="number" min="1" max="10" step="1" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectAnimations[selectedCanvasItem.key]||canvasObjectAnimations[selectedCanvasItem.key].type==="none"} value={selectedCanvasItem?canvasObjectAnimations[selectedCanvasItem.key]?.iterations??1:1} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-animation:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectAnimations(old=>({...old,[selectedCanvasItem.key]:{type:old[selectedCanvasItem.key]?.type||"fade",duration:old[selectedCanvasItem.key]?.duration??700,delay:old[selectedCanvasItem.key]?.delay??0,iterations:Math.max(1,Math.min(10,Number(e.target.value)||1)),order:old[selectedCanvasItem.key]?.order??1,stagger:old[selectedCanvasItem.key]?.stagger??250}}))}/></label>
                  </div>
                  <button type="button" disabled={!selectedCanvasItem||!canvasObjectAnimations[selectedCanvasItem.key]||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} onClick={()=>selectedCanvasItem&&(pushCanvasHistory(),setCanvasObjectAnimations(old=>{const next={...old};delete next[selectedCanvasItem.key];return next;}))}>Xóa hiệu ứng riêng</button>
                  <div style={{display:"grid",gap:7,padding:9,border:"1px solid rgba(166,111,117,.25)",borderRadius:9,marginTop:8}}>
                     <b style={{fontSize:12}}>HIỆU ỨNG BỔ SUNG TRÊN CÙNG VẬT THỂ</b>
                     <small>Kết hợp nhiều chuyển động. Các hiệu ứng dùng chung thời lượng, độ trễ và số lần lặp của hiệu ứng chính.</small>
                     <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
                       <select aria-label="Chọn hiệu ứng bổ sung" value={animationExtraType} onChange={e=>setAnimationExtraType(e.target.value as typeof animationExtraType)}><option value="fade">Mờ dần</option><option value="slide-up">Trượt lên</option><option value="slide-left">Trượt ngang</option><option value="zoom">Phóng to</option><option value="bounce">Nảy</option><option value="float">Bay nhẹ</option></select>
                       <button type="button" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectAnimations[selectedCanvasItem.key]||canvasObjectAnimations[selectedCanvasItem.key].type==="none"||(canvasObjectAnimationExtras[selectedCanvasItem.key]||[]).some(effect=>effect.type===animationExtraType)} onClick={()=>selectedCanvasItem&&(pushCanvasHistory("animation-extra:"+selectedCanvasItem.key),setCanvasObjectAnimationExtras(old=>({...old,[selectedCanvasItem.key]:[...(old[selectedCanvasItem.key]||[]),{id:"extra-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),type:animationExtraType,duration:700,delay:0,iterations:1}]})))}>＋ Thêm hiệu ứng</button>
                     </div>
                     <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>{(selectedCanvasItem?canvasObjectAnimationExtras[selectedCanvasItem.key]||[]:[]).map((effect,index)=><div key={effect.id} style={{display:"grid",gridTemplateColumns:"1fr 75px 75px 65px auto",gap:5,alignItems:"end",padding:6,border:"1px solid rgba(166,111,117,.2)",borderRadius:7}}><b style={{fontSize:11}}>{({fade:"Mờ dần","slide-up":"Trượt lên","slide-left":"Trượt ngang",zoom:"Phóng to",bounce:"Nảy",float:"Bay nhẹ"} as Record<string,string>)[effect.type]}</b><label style={{fontSize:10}}>Bắt đầu ms<input type="number" min="0" max="30000" step="100" disabled={Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={effect.delay} onFocus={()=>pushCanvasHistory("extra-delay:"+effect.id)} onChange={e=>selectedCanvasItem&&setCanvasObjectAnimationExtras(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===effect.id?{...item,delay:Math.max(0,Math.min(30000,Number(e.target.value)||0))}:item)}))} style={{width:"100%"}}/></label><label style={{fontSize:10}}>Dài ms<input type="number" min="100" max="10000" step="100" disabled={Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={effect.duration} onFocus={()=>pushCanvasHistory("extra-duration:"+effect.id)} onChange={e=>selectedCanvasItem&&setCanvasObjectAnimationExtras(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===effect.id?{...item,duration:Math.max(100,Math.min(10000,Number(e.target.value)||100))}:item)}))} style={{width:"100%"}}/></label><label style={{fontSize:10}}>Lặp<input type="number" min="1" max="10" disabled={Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} value={effect.iterations} onFocus={()=>pushCanvasHistory("extra-iterations:"+effect.id)} onChange={e=>selectedCanvasItem&&setCanvasObjectAnimationExtras(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===effect.id?{...item,iterations:Math.max(1,Math.min(10,Number(e.target.value)||1))}:item)}))} style={{width:"100%"}}/></label><button type="button" disabled={Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} onClick={()=>selectedCanvasItem&&(pushCanvasHistory("animation-extra-remove"),setCanvasObjectAnimationExtras(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).filter(item=>item.id!==effect.id)})))}>×</button></div>)}{!selectedCanvasItem||!(canvasObjectAnimationExtras[selectedCanvasItem.key]||[]).length?<small>Chưa có hiệu ứng bổ sung.</small>:null}</div>
                  </div>
                  <div className="canvas-object-border-controls" aria-label="Dòng thời gian hoạt ảnh">
                    <b>TIMELINE · TRÌNH TỰ XUẤT HIỆN</b>
                    <small>Các thanh được sắp xếp theo thời điểm bắt đầu dự kiến. Chọn vật thể trong danh sách lớp để chỉnh thông số.</small>
                    <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginTop:8}}>
                      <button type="button" onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(0);setTimelineRunToken(value=>value+1);setTimelinePlaying(true);}}>▶ Phát lại</button>
                      <button type="button" disabled={timelineElapsed>=timelineDurationMs&&!timelinePlaying} onClick={()=>setTimelinePlaying(value=>!value)}>{timelinePlaying?"Ⅱ Tạm dừng":"▶ Tiếp tục"}</button>
                      <button type="button" onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(0);setTimelineRunToken(value=>value+1);}}>↺ Đặt lại</button>
                      <span style={{fontSize:12,fontVariantNumeric:"tabular-nums"}}>{(timelineElapsed/1000).toFixed(2)} / {(timelineDurationMs/1000).toFixed(2)} giây</span>
                    </div>
                    <label style={{display:"grid",gap:5,marginTop:10,fontSize:12}}>
                      <span style={{display:"flex",justifyContent:"space-between"}}><b>THANH TUA THỜI GIAN</b><span>Kéo để xem tại bất kỳ thời điểm nào</span></span>
                      <input aria-label="Tua đến thời điểm trong timeline" type="range" min="0" max={timelineDurationMs} step="10" value={Math.min(timelineElapsed,timelineDurationMs)} onChange={event=>setTimelineElapsed(Number(event.target.value))} style={{width:"100%",accentColor:"#a66f75"}}/>
                    </label>
                    <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap",marginTop:8,padding:8,border:"1px solid rgba(166,111,117,.25)",borderRadius:8}}>
                      <b style={{fontSize:11,letterSpacing:".04em"}}>PLAYHEAD</b>
                      <button type="button" aria-label="Lùi 100 mili giây" onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(value=>Math.max(0,value-100));}}>−100 ms</button>
                      <button type="button" aria-label="Lùi 10 mili giây" onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(value=>Math.max(0,value-10));}}>−10 ms</button>
                      <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12}}>Vị trí (ms)
                        <input aria-label="Vị trí playhead theo mili giây" type="number" min="0" max={timelineDurationMs} step="10" value={Math.round(timelineElapsed)} onChange={event=>{setTimelinePlaying(false);setTimelineElapsed(Math.max(0,Math.min(timelineDurationMs,Number(event.target.value)||0)));}} style={{width:100}}/>
                      </label>
                      <button type="button" aria-label="Tiến 10 mili giây" onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(value=>Math.min(timelineDurationMs,value+10));}}>+10 ms</button>
                      <button type="button" aria-label="Tiến 100 mili giây" onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(value=>Math.min(timelineDurationMs,value+100));}}>+100 ms</button>
                      <button type="button" onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(value=>Math.min(timelineDurationMs,Math.ceil(value/1000)*1000));}}>Đến giây kế tiếp</button>
                    </div>
                    <div style={{display:"grid",gap:8,marginTop:10,padding:9,border:"1px solid rgba(166,111,117,.3)",borderRadius:9,background:"rgba(166,111,117,.06)"}}>
                      <b style={{fontSize:12}}>KEYFRAME · MỐC CHUYỂN ĐỘNG</b>
                      <div style={{display:"grid",gap:6,padding:8,border:"1px solid rgba(166,111,117,.25)",borderRadius:8,background:"rgba(255,255,255,.8)"}}>
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}><b style={{fontSize:11}}>LỊCH SỬ TIMELINE</b><span style={{fontSize:10,color:"#806b69"}}>{timelineActionHistory.length}/30 thao tác</span></div>
                        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}><button type="button" onClick={()=>{undoCanvas();setTimelineActionHistory(old=>[{id:"undo-"+Date.now(),label:"Hoàn tác",time:Date.now()},...old].slice(0,30));}}>↶ Undo</button><button type="button" onClick={()=>{redoCanvas();setTimelineActionHistory(old=>[{id:"redo-"+Date.now(),label:"Làm lại",time:Date.now()},...old].slice(0,30));}}>↷ Redo</button><button type="button" disabled={!timelineActionHistory.length} onClick={()=>setTimelineActionHistory([])}>Xóa nhật ký</button></div>
                        {timelineActionHistory.length>0?<div style={{display:"grid",gap:3,maxHeight:105,overflowY:"auto"}}>{timelineActionHistory.map((entry,index)=><div key={entry.id} style={{display:"flex",justifyContent:"space-between",gap:8,fontSize:10,color:index===0?"#8a5a37":"#806b69"}}><span>{entry.label}</span><span>{new Date(entry.time).toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}</span></div>)}</div>:<small style={{color:"#806b69"}}>Các thao tác keyframe sẽ xuất hiện tại đây.</small>}
                      </div>
                      <small>Chọn vật thể, đặt Playhead đến thời điểm mong muốn rồi lưu trạng thái vị trí và góc xoay làm một mốc.</small>
                      <div style={{display:"grid",gap:7,padding:8,border:"1px solid rgba(166,111,117,.22)",borderRadius:8,background:"#fff"}}>
                        <b style={{fontSize:11}}>CHỌN NHIỀU VẬT THỂ - ĐỒNG BỘ TIMELINE</b>
                        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}><button type="button" onClick={()=>setSelectedTimelineObjects(canvasLayerItems.filter(item=>(canvasObjectKeyframes[item.key]||[]).length>0).map(item=>item.key))}>Chọn tất cả có keyframe</button><button type="button" onClick={()=>setSelectedTimelineObjects([])}>Bỏ chọn</button><span>Đã chọn: {selectedTimelineObjects.length}</span></div>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:5,maxHeight:130,overflowY:"auto"}}>{canvasLayerItems.filter(item=>(canvasObjectKeyframes[item.key]||[]).length>0).map(item=><label key={item.key} style={{display:"flex",alignItems:"center",gap:6,fontSize:11}}><input type="checkbox" checked={selectedTimelineObjects.includes(item.key)} onChange={event=>setSelectedTimelineObjects(old=>event.target.checked?[...old,item.key]:old.filter(key=>key!==item.key))}/><span>{item.label||item.key}</span></label>)}</div>
                        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                          <button type="button" disabled={!selectedTimelineObjects.length} onClick={()=>{recordTimelineAction("bulk-keyframe-shift");setCanvasObjectKeyframes(old=>{const next={...old};selectedTimelineObjects.forEach(key=>{next[key]=(next[key]||[]).map(frame=>({...frame,time:Math.min(60000,frame.time+100)}));});return next;});}}>Đẩy tất cả +100 ms</button>
                          <button type="button" disabled={!selectedTimelineObjects.length} onClick={()=>{recordTimelineAction("bulk-keyframe-shift");setCanvasObjectKeyframes(old=>{const next={...old};selectedTimelineObjects.forEach(key=>{next[key]=(next[key]||[]).map(frame=>({...frame,time:Math.max(0,frame.time-100)}));});return next;});}}>Lùi tất cả -100 ms</button>
                          <button type="button" disabled={selectedTimelineObjects.length<2} onClick={()=>{recordTimelineAction("align-keyframe-starts");setCanvasObjectKeyframes(old=>{const starts=selectedTimelineObjects.map(key=>(old[key]||[]).length?Math.min(...old[key].map(frame=>frame.time)):Infinity);const target=Math.min(...starts);if(!Number.isFinite(target))return old;const next={...old};selectedTimelineObjects.forEach(key=>{const frames=old[key]||[];if(frames.length){const offset=target-Math.min(...frames.map(frame=>frame.time));next[key]=frames.map(frame=>({...frame,time:Math.max(0,frame.time+offset)}));}});return next;});}}>Căn đầu mốc cùng thời điểm</button>
                          <button type="button" disabled={!selectedTimelineObjects.length} onClick={()=>{recordTimelineAction("align-keyframes-playhead");setCanvasObjectKeyframes(old=>{const next={...old};selectedTimelineObjects.forEach(key=>{const frames=old[key]||[];if(frames.length){const offset=Math.round(timelineElapsed)-Math.min(...frames.map(frame=>frame.time));next[key]=frames.map(frame=>({...frame,time:Math.max(0,Math.min(60000,frame.time+offset))}));}});return next;});}}>Đưa mốc đầu đến Playhead</button>
                        </div><small>Thao tác áp dụng cho toàn bộ keyframe của các vật thể đã chọn.</small>
                      </div>
                      <div style={{display:"flex",gap:7,alignItems:"center",flexWrap:"wrap"}}>
                        <button type="button" disabled={!selectedCanvasItem||!!canvasLocked[selectedCanvasItem.key]} onClick={()=>{
                          if(!selectedCanvasItem)return;
                          const node=document.querySelector<HTMLElement>(`[data-canvas-edit-key="${CSS.escape(selectedCanvasItem.key)}"]`);
                          const computed=node?getComputedStyle(node):null;
                          const opacity=computed?Number(computed.opacity):1;
                          const rect=node?.getBoundingClientRect();
                          pushCanvasHistory("save-keyframe:"+selectedCanvasItem.key);
                          const frame={id:`kf-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,time:Math.round(timelineElapsed),x:canvasPositions[selectedCanvasItem.key]?.x||0,y:canvasPositions[selectedCanvasItem.key]?.y||0,rotation:canvasRotations[selectedCanvasItem.key]||0,opacity:Number.isFinite(opacity)?opacity:1,width:rect?.width,height:rect?.height,color:computed?.color,backgroundColor:computed?.backgroundColor,easing:"ease-in-out" as const};
                          setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:[...(old[selectedCanvasItem.key]||[]).filter(item=>item.time!==frame.time),frame].sort((a,b)=>a.time-b.time)}));
                        }}>＋ Lưu keyframe tại {Math.round(timelineElapsed)} ms</button>
                        <button type="button" disabled={!selectedCanvasItem||!!canvasLocked[selectedCanvasItem.key]||(canvasObjectKeyframes[selectedCanvasItem.key]||[]).length<2} title="Tạo quỹ đạo cong từ keyframe đầu đến cuối" onClick={()=>{
                          if(!selectedCanvasItem)return;
                          const key=selectedCanvasItem.key;
                          const frames=[...(canvasObjectKeyframes[key]||[])].sort((a,b)=>a.time-b.time);
                          if(frames.length<2)return;
                          const first=frames[0],last=frames[frames.length-1];
                          const span=last.time-first.time;
                          if(span<4)return;
                          pushCanvasHistory("create-arc-motion-path:"+key);
                          const arcId=Date.now();
                          const arcFrames=[0.25,0.5,0.75].map((t,index)=>({
                            id:"arc-"+arcId+"-"+index,
                            time:Math.round(first.time+span*t),
                            x:first.x+(last.x-first.x)*t,
                            y:first.y+(last.y-first.y)*t-Math.sin(Math.PI*t)*90,
                            rotation:first.rotation+(last.rotation-first.rotation)*t,
                            opacity:first.opacity+(last.opacity-first.opacity)*t,
                            width:first.width!==undefined&&last.width!==undefined?first.width+(last.width-first.width)*t:undefined,
                            height:first.height!==undefined&&last.height!==undefined?first.height+(last.height-first.height)*t:undefined,
                            easing:"ease-in-out" as const
                          }));
                          setCanvasObjectKeyframes(old=>({...old,[key]:[...(old[key]||[]),...arcFrames].sort((a,b)=>a.time-b.time)}));
                          setTimelinePlaying(false);
                          recordTimelineAction("create-arc-motion-path");
                        }}>⌁ Tạo đường chuyển động cong</button>
                        <span style={{fontSize:11}}>{selectedCanvasItem?(canvasObjectKeyframes[selectedCanvasItem.key]||[]).length:0} mốc của vật thể đang chọn</span>
                        <button type="button" disabled={!selectedCanvasItem||(canvasObjectKeyframes[selectedCanvasItem.key]||[]).length===0} onClick={()=>{if(!selectedCanvasItem)return;setKeyframeClipboard({frames:(canvasObjectKeyframes[selectedCanvasItem.key]||[]).map(frame=>({...frame})),animation:canvasObjectAnimations[selectedCanvasItem.key],extras:(canvasObjectAnimationExtras[selectedCanvasItem.key]||[]).map(effect=>({...effect}))});}}>Sao chép chuyển động</button>
                        <button type="button" disabled={!selectedCanvasItem||!keyframeClipboard||!!canvasLocked[selectedCanvasItem.key]} onClick={()=>{if(!selectedCanvasItem||!keyframeClipboard)return;const key=selectedCanvasItem.key;pushCanvasHistory("paste-motion:"+key);setCanvasObjectKeyframes(old=>({...old,[key]:keyframeClipboard.frames.map(frame=>({...frame,id:"kf-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)}))}));if(keyframeClipboard.animation)setCanvasObjectAnimations(old=>({...old,[key]:{...keyframeClipboard.animation!}}));setCanvasObjectAnimationExtras(old=>({...old,[key]:keyframeClipboard.extras.map(effect=>({...effect,id:"fx-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)}))}));setTimelinePlaying(false);setTimelineElapsed(0);}}>Dán vào vật thể đang chọn</button>
                        <button type="button" disabled={!selectedCanvasItem||!keyframeClipboard||!!canvasLocked[selectedCanvasItem.key]} onClick={()=>{if(!selectedCanvasItem||!keyframeClipboard)return;const key=selectedCanvasItem.key;pushCanvasHistory("duplicate-motion:"+key);setCanvasObjectKeyframes(old=>({...old,[key]:[...(old[key]||[]),...keyframeClipboard.frames.map(frame=>({...frame,id:"kf-"+Date.now()+"-"+Math.random().toString(36).slice(2,8),time:frame.time+Math.max(100,...(old[key]||[]).map(item=>item.time+100))}))].sort((a,b)=>a.time-b.time)}));if(keyframeClipboard.animation)setCanvasObjectAnimations(old=>({...old,[key]:{...keyframeClipboard.animation!,delay:(old[key]?.delay||0)+Math.max(100,...(canvasObjectKeyframes[key]||[]).map(item=>item.time+100))}}));setTimelinePlaying(false);}}>Nhân đôi chuyển động</button>
                      </div>
                      {selectedTimelineObjects.length>1&&<div style={{display:"grid",gap:7,padding:9,border:"1px solid rgba(166,111,117,.3)",borderRadius:9,background:"rgba(166,111,117,.045)"}}>
                        <b style={{fontSize:11}}>CHỌN KEYFRAME RIÊNG · KÉO NHÓM ĐƯỢC CHỌN</b><small style={{color:"#806b69"}}>Chọn mốc bằng checkbox hoặc Ctrl/⌘ + nhấp chấm. Kéo mốc đã chọn để dịch chuyển riêng nhóm này.</small><div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}><button type="button" onClick={()=>setSelectedTimelineKeyframes(selectedTimelineObjects.flatMap(key=>(canvasObjectKeyframes[key]||[]).map(frame=>key+"::"+frame.id)))}>Chọn tất cả mốc</button><button type="button" onClick={()=>setSelectedTimelineKeyframes([])}>Bỏ chọn mốc</button><span style={{fontSize:11}}>Đã chọn: {selectedTimelineKeyframes.length}</span></div><div style={{display:"flex",gap:6,flexWrap:"wrap"}}><button type="button" disabled={!selectedTimelineKeyframes.length} onClick={()=>{const frames=selectedTimelineObjects.flatMap(sourceKey=>(canvasObjectKeyframes[sourceKey]||[]).filter(frame=>selectedTimelineKeyframes.includes(sourceKey+"::"+frame.id)).map(frame=>({sourceKey,frame:{...frame}})));if(frames.length)setSelectedKeyframeClipboard({frames,originTime:Math.min(...frames.map(entry=>entry.frame.time))});}}>Sao chép mốc</button><button type="button" disabled={!selectedTimelineKeyframes.length} onClick={()=>{const frames=selectedTimelineObjects.flatMap(sourceKey=>(canvasObjectKeyframes[sourceKey]||[]).filter(frame=>selectedTimelineKeyframes.includes(sourceKey+"::"+frame.id)).map(frame=>({sourceKey,frame:{...frame}})));if(!frames.length)return;setSelectedKeyframeClipboard({frames,originTime:Math.min(...frames.map(entry=>entry.frame.time))});recordTimelineAction("cut-selected-keyframes");setCanvasObjectKeyframes(old=>{const next={...old};frames.forEach(({sourceKey,frame})=>{next[sourceKey]=(next[sourceKey]||[]).filter(entry=>entry.id!==frame.id);});return next;});setSelectedTimelineKeyframes([]);}}>Cắt</button><button type="button" disabled={!selectedTimelineKeyframes.length} onClick={()=>{const frames=selectedTimelineObjects.flatMap(sourceKey=>(canvasObjectKeyframes[sourceKey]||[]).filter(frame=>selectedTimelineKeyframes.includes(sourceKey+"::"+frame.id)).map(frame=>({sourceKey,frame:{...frame}})));if(!frames.length)return;recordTimelineAction("delete-selected-keyframes");setCanvasObjectKeyframes(old=>{const next={...old};frames.forEach(({sourceKey,frame})=>{next[sourceKey]=(next[sourceKey]||[]).filter(entry=>entry.id!==frame.id);});return next;});setSelectedTimelineKeyframes([]);}}>Xóa mốc</button><button type="button" disabled={!selectedCanvasItem||!!canvasLocked[selectedCanvasItem.key]||!selectedKeyframeClipboard} onClick={()=>{if(!selectedCanvasItem||!selectedKeyframeClipboard)return;const targetKey=selectedCanvasItem.key;const pasted=selectedKeyframeClipboard.frames.map(({frame})=>({...frame,id:"kf-"+Date.now()+"-"+Math.random().toString(36).slice(2,9),time:Math.max(0,timelineElapsed+frame.time-selectedKeyframeClipboard.originTime)}));recordTimelineAction("paste-selected-keyframes");setCanvasObjectKeyframes(old=>({...old,[targetKey]:[...(old[targetKey]||[]),...pasted].sort((a,b)=>a.time-b.time)}));setSelectedTimelineKeyframes(pasted.map(frame=>targetKey+"::"+frame.id));}}>Dán vào vật thể đang chọn</button><small style={{alignSelf:"center",color:"#806b69"}}>⌘/Ctrl+C · X · V · Delete</small></div>
                        <small style={{color:"#806b69"}}>Kéo bất kỳ chấm nào bên dưới để dịch toàn bộ keyframe của các vật thể đang chọn, giữ nguyên khoảng cách thời gian giữa chúng.</small>
                        {selectedTimelineObjects.filter(key=>(canvasObjectKeyframes[key]||[]).length>0).map(key=>{
                          const item=canvasLayerItems.find(entry=>entry.key===key);
                          const frames=canvasObjectKeyframes[key]||[];
                          return <div key={key} style={{display:"grid",gridTemplateColumns:"minmax(90px,150px) 1fr",alignItems:"center",gap:8}}>
                            <span title={item?.label||key} style={{fontSize:11,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item?.label||key}</span>
                            <div onPointerMove={event=>{const drag=keyframeGroupDragRef.current;if(!drag||drag.pointerId!==event.pointerId)return;const delta=(event.clientX-drag.startX)/Math.max(1,drag.trackWidth)*timelineDurationMs;setCanvasObjectKeyframes(old=>{const next={...old};Object.entries(drag.frames).forEach(([objectKey,snapshot])=>{next[objectKey]=(old[objectKey]||[]).map(frame=>{const original=snapshot.find(entry=>entry.id===frame.id);return original?{...frame,time:Math.max(0,Math.min(60000,Math.round((original.time+delta)/10)*10))}:frame;}).sort((a,b)=>a.time-b.time);});return next;});}}
                              onPointerUp={event=>{if(keyframeGroupDragRef.current?.pointerId===event.pointerId)keyframeGroupDragRef.current=null;}}
                              onPointerCancel={()=>{keyframeGroupDragRef.current=null;}}
                              style={{height:26,position:"relative",borderRadius:6,background:"linear-gradient(90deg,rgba(166,111,117,.07),rgba(166,111,117,.14))",border:"1px solid rgba(166,111,117,.2)",touchAction:"none"}}>
                              {frames.map(frame=>{const frameKey=key+"::"+frame.id;const active=selectedTimelineKeyframes.includes(frameKey);return <button key={frame.id} type="button" aria-pressed={active} title={"Ctrl/⌘+nhấp chọn · kéo để dịch nhóm · "+frame.time+" ms"} onClick={event=>{setTimelinePlaying(false);setTimelineElapsed(frame.time);if(event.ctrlKey||event.metaKey)setSelectedTimelineKeyframes(old=>old.includes(frameKey)?old.filter(entry=>entry!==frameKey):[...old,frameKey]);}} onPointerDown={event=>{event.preventDefault();event.stopPropagation();const track=event.currentTarget.parentElement;const rect=track?.getBoundingClientRect();if(!track||!rect)return;track.setPointerCapture(event.pointerId);const chosen=selectedTimelineKeyframes.includes(frameKey)?selectedTimelineKeyframes:[frameKey];if(!selectedTimelineKeyframes.includes(frameKey))setSelectedTimelineKeyframes(chosen);recordTimelineAction("move-selected-keyframes");const snapshot:Record<string,Array<{id:string;time:number}>>={};selectedTimelineObjects.forEach(objectKey=>{snapshot[objectKey]=(canvasObjectKeyframes[objectKey]||[]).filter(entry=>chosen.includes(objectKey+"::"+entry.id)).map(entry=>({id:entry.id,time:entry.time}));});keyframeGroupDragRef.current={pointerId:event.pointerId,startX:event.clientX,trackWidth:rect.width,frames:snapshot};}} style={{position:"absolute",left:Math.min(100,frame.time/timelineDurationMs*100)+"%",top:4,width:active?13:10,height:16,padding:0,transform:"translateX(-50%)",borderRadius:3,border:"1px solid #fff",background:active?"#d18b45":"#66877d",cursor:"ew-resize",zIndex:active?3:1}}/>;})}
                            </div>
                          </div>;
                        })}
                      </div>}
                      {selectedCanvasItem&&(canvasObjectKeyframes[selectedCanvasItem.key]||[]).length>0&&<div style={{display:"grid",gap:5}}>
                        <b style={{fontSize:11}}>KEYFRAME TRACK · KÉO CHẤM ĐỂ ĐỔI THỜI ĐIỂM</b>
                        <div
                          onPointerMove={event=>{const drag=keyframeDragRef.current;if(!drag||drag.pointerId!==event.pointerId)return;const delta=(event.clientX-drag.startX)/Math.max(1,drag.trackWidth)*timelineDurationMs;const time=Math.max(0,Math.min(60000,Math.round((drag.startTime+delta)/10)*10));setCanvasObjectKeyframes(old=>({...old,[drag.key]:(old[drag.key]||[]).map(frame=>frame.id===drag.frameId?{...frame,time}:frame).sort((a,b)=>a.time-b.time)}));}}
                          onPointerUp={event=>{if(keyframeDragRef.current?.pointerId===event.pointerId)keyframeDragRef.current=null;}}
                          onPointerCancel={()=>{keyframeDragRef.current=null;}}
                          style={{height:30,position:"relative",borderRadius:7,background:"linear-gradient(90deg,rgba(166,111,117,.08),rgba(166,111,117,.16))",border:"1px solid rgba(166,111,117,.25)",touchAction:"none"}}
                        >
                          {(canvasObjectKeyframes[selectedCanvasItem.key]||[]).map(frame=><button key={frame.id} type="button" title={"Keyframe "+frame.time+" ms · kéo để di chuyển"} onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(frame.time);}} onPointerDown={event=>{event.stopPropagation();event.preventDefault();const track=event.currentTarget.parentElement;const rect=track?.getBoundingClientRect();if(!track||!rect)return;track.setPointerCapture(event.pointerId);pushCanvasHistory("move-keyframe:"+selectedCanvasItem.key);keyframeDragRef.current={key:selectedCanvasItem.key,frameId:frame.id,pointerId:event.pointerId,startX:event.clientX,startTime:frame.time,trackWidth:rect.width};}} style={{position:"absolute",left:(Math.min(100,frame.time/timelineDurationMs*100))+"%",top:5,width:12,height:18,padding:0,transform:"translateX(-50%)",borderRadius:4,border:"1px solid #fff",background:"#a66f75",cursor:"ew-resize",zIndex:2}} />)}
                        </div>
                        <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#8b7774"}}><span>0 ms</span><span>{timelineDurationMs} ms</span></div>
                      </div>}
                      {selectedCanvasItem&&(canvasObjectKeyframes[selectedCanvasItem.key]||[]).length>1&&<div style={{display:"grid",gap:6,padding:9,border:"1px solid rgba(166,111,117,.28)",borderRadius:8,background:"#fff"}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap"}}><b style={{fontSize:11}}>⌁ BẢN ĐỒ QUỸ ĐẠO BÉZIER</b><div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{([{label:"Thẳng",kind:"straight"},{label:"Vòm",kind:"arc"},{label:"Chữ S",kind:"s"}] as const).map(preset=><button key={preset.kind} type="button" disabled={!!canvasLocked[selectedCanvasItem.key]} onClick={()=>{const frames=[...(canvasObjectKeyframes[selectedCanvasItem.key]||[])].sort((a,b)=>a.time-b.time);pushCanvasHistory("motion-path-preset:"+preset.kind+":"+selectedCanvasItem.key);setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(frame=>{const index=frames.findIndex(item=>item.id===frame.id);if(index<=0)return frame;if(preset.kind==="straight"){const {motionPath,...rest}=frame;return rest;}const previous=frames[index-1],dx=frame.x-previous.x,dy=frame.y-previous.y,length=Math.sqrt(dx*dx+dy*dy)||1,nx=-dy/length,ny=dx/length,bend=length*(preset.kind==="arc"?.22:.2),sign=preset.kind==="s"?(index%2===0?-1:1):1;return {...frame,motionPath:{x1:previous.x+dx/3+nx*bend*sign,y1:previous.y+dy/3+ny*bend*sign,x2:previous.x+dx*2/3+nx*bend*sign,y2:previous.y+dy*2/3+ny*bend*sign}};})}));}} style={{fontSize:10,padding:"4px 7px",borderRadius:5,border:"1px solid rgba(166,111,117,.3)",background:"#fff",color:"#76545a",cursor:canvasLocked[selectedCanvasItem.key]?"not-allowed":"pointer"}}>{preset.label}</button>)}<button type="button" disabled={!!canvasLocked[selectedCanvasItem.key]} onClick={()=>{pushCanvasHistory("reset-motion-path:"+selectedCanvasItem.key);setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(frame=>{const {motionPath,...rest}=frame;return rest;})}));}} style={{fontSize:10,padding:"4px 7px",borderRadius:5,border:"1px solid rgba(166,111,117,.3)",background:"#fff",color:"#76545a",cursor:canvasLocked[selectedCanvasItem.key]?"not-allowed":"pointer"}}>Đặt lại</button></div><small style={{color:"#806b69"}}>Kéo điểm để sửa · kéo tay nắm để uốn cong</small></div>
                        {(()=>{const frames=[...(canvasObjectKeyframes[selectedCanvasItem.key]||[])].sort((a,b)=>a.time-b.time);const minX=Math.min(...frames.map(frame=>frame.x)),maxX=Math.max(...frames.map(frame=>frame.x)),minY=Math.min(...frames.map(frame=>frame.y)),maxY=Math.max(...frames.map(frame=>frame.y));const spanX=Math.max(1,maxX-minX),spanY=Math.max(1,maxY-minY);const toSvg=(x:number,y:number)=>({x:18+((x-minX)/spanX)*284,y:112-((y-minY)/spanY)*88});const toWorld=(x:number,y:number)=>({x:minX+Math.max(0,Math.min(1,(x-18)/284))*spanX,y:minY+(112-y)/88*spanY});const points=frames.map(frame=>({frame,...toSvg(frame.x,frame.y)}));const segments=points.slice(1).map((point,index)=>{const previous=points[index],dx=point.frame.x-previous.frame.x,dy=point.frame.y-previous.frame.y,length=Math.sqrt(dx*dx+dy*dy)||1,bend=length*.18,nx=-dy/length,ny=dx/length;const motion=point.frame.motionPath||{x1:previous.frame.x+dx/3+nx*bend,y1:previous.frame.y+dy/3+ny*bend,x2:previous.frame.x+dx*2/3+nx*bend,y2:previous.frame.y+dy*2/3+ny*bend};return {point,previous,c1:toSvg(motion.x1,motion.y1),c2:toSvg(motion.x2,motion.y2),motion};});return <svg viewBox="0 0 320 132" preserveAspectRatio="none" role="img" aria-label="Bản đồ quỹ đạo Bézier có tay nắm điều khiển" style={{width:"100%",height:160,touchAction:"none",border:"1px solid rgba(166,111,117,.16)",borderRadius:7,background:"linear-gradient(#fff,#fff9f8)"}}>
                          {[0,1,2,3].map(line=><line key={"grid-"+line} x1="12" x2="308" y1={16+line*32} y2={16+line*32} stroke="#eadede" strokeDasharray="3 4"/> )}
                          {segments.map((segment,index)=><g key={"curve-"+segment.point.frame.id}>
                            <path d={"M "+segment.previous.x+" "+segment.previous.y+" C "+segment.c1.x+" "+segment.c1.y+", "+segment.c2.x+" "+segment.c2.y+", "+segment.point.x+" "+segment.point.y} fill="none" stroke="#a66f75" strokeWidth="2.5" strokeLinecap="round"/>
                            <line x1={segment.previous.x} y1={segment.previous.y} x2={segment.c1.x} y2={segment.c1.y} stroke="#c49a9e" strokeDasharray="3 3"/>
                            <line x1={segment.point.x} y1={segment.point.y} x2={segment.c2.x} y2={segment.c2.y} stroke="#c49a9e" strokeDasharray="3 3"/>
                            {(["x1","x2"] as const).map(handle=>{const cp=handle==="x1"?segment.c1:segment.c2;return <circle key={handle} cx={cp.x} cy={cp.y} r="4.5" fill="#fff" stroke="#4d8290" strokeWidth="2" style={{cursor:"crosshair",touchAction:"none"}} onPointerDown={event=>{if(canvasLocked[selectedCanvasItem.key])return;event.preventDefault();event.stopPropagation();pushCanvasHistory("drag-motion-bezier:"+selectedCanvasItem.key);event.currentTarget.setPointerCapture(event.pointerId);}} onPointerMove={event=>{if(!event.currentTarget.hasPointerCapture(event.pointerId)||canvasLocked[selectedCanvasItem.key])return;const svg=event.currentTarget.ownerSVGElement;if(!svg)return;const rect=svg.getBoundingClientRect();if(!rect.width||!rect.height)return;const world=toWorld((event.clientX-rect.left)/rect.width*320,(event.clientY-rect.top)/rect.height*132);setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===segment.point.frame.id?{...item,motionPath:{...(item.motionPath||segment.motion),[handle]:world.x,[handle==="x1"?"y1":"y2"]:world.y}}:item)}));}} onPointerUp={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}} onPointerCancel={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}}/>;})}
                          </g>)}
                          {points.map((point,index)=><g key={point.frame.id} onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(point.frame.time);}} onPointerDown={event=>{if(canvasLocked[selectedCanvasItem.key])return;event.preventDefault();event.stopPropagation();pushCanvasHistory("drag-motion-path:"+selectedCanvasItem.key);event.currentTarget.setPointerCapture(event.pointerId);}} onPointerMove={event=>{if(!event.currentTarget.hasPointerCapture(event.pointerId)||canvasLocked[selectedCanvasItem.key])return;const svg=event.currentTarget.ownerSVGElement;if(!svg)return;const rect=svg.getBoundingClientRect();if(!rect.width||!rect.height)return;const world=toWorld((event.clientX-rect.left)/rect.width*320,(event.clientY-rect.top)/rect.height*132);setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===point.frame.id?{...item,x:world.x,y:world.y}:item)}));}} onPointerUp={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}} onPointerCancel={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}} style={{cursor:canvasLocked[selectedCanvasItem.key]?"not-allowed":"grab",touchAction:"none"}}>
                            <circle cx={point.x} cy={point.y} r={timelineElapsed===point.frame.time?7:5.5} fill={index===0?"#4b8b70":index===points.length-1?"#bd8050":"#a66f75"} stroke="#fff" strokeWidth="2"/>
                            <circle cx={point.x} cy={point.y} r="11" fill="transparent"/>
                            <text x={point.x} y={Math.max(10,point.y-10)} textAnchor="middle" fontSize="8" fill="#76545a" pointerEvents="none">{index+1}</text>
                          </g>)}
                        </svg>})()}
                        <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#806b69"}}><span>● Bắt đầu</span><span>○ Tay nắm Bézier</span><span>● Kết thúc</span></div>
                        <small style={{fontSize:10,color:"#806b69"}}>Đường cong được dùng trực tiếp khi phát timeline. Kéo chấm tròn để đổi keyframe; kéo tay nắm xanh để điều khiển độ cong. Vật thể bị khóa sẽ không thể chỉnh sửa.</small>
                      </div>}
                      {selectedCanvasItem&&(canvasObjectKeyframes[selectedCanvasItem.key]||[]).map(frame=><div key={frame.id} style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",fontSize:12}}>
                        <button type="button" onClick={()=>{setTimelinePlaying(false);setTimelineElapsed(frame.time);}}>{frame.time} ms</button>
                        <span>X: {Math.round(frame.x)} · Y: {Math.round(frame.y)} · Xoay: {Math.round(frame.rotation)}° · {frame.width?Math.round(frame.width)+"×"+Math.round(frame.height||0)+" px":"kích thước gốc"}</span>
                        <select aria-label="Kiểu nội suy đến keyframe này" value={frame.easing||"ease-in-out"} onChange={event=>{pushCanvasHistory("keyframe-easing:"+selectedCanvasItem.key);setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===frame.id?{...item,easing:event.target.value as "linear"|"ease-in"|"ease-out"|"ease-in-out"}:item)}));}} style={{fontSize:11,border:"1px solid rgba(166,111,117,.3)",borderRadius:6,padding:"3px 5px",background:"#fff",color:"#76545a"}}>
                          <option value="linear">Linear</option>
                          <option value="ease-in">Ease In</option>
                          <option value="ease-out">Ease Out</option>
                          <option value="ease-in-out">Ease In-Out</option>
                          <option value="bezier">Custom Bézier</option>
                        </select>
                        {frame.easing==="bezier"&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(88px,1fr))",gap:7,width:"100%",padding:8,border:"1px solid rgba(166,111,117,.25)",borderRadius:8,background:"rgba(166,111,117,.045)"}}>
                          <div style={{gridColumn:"1/-1",fontSize:11,fontWeight:700,color:"#76545a"}}>ĐƯỜNG CONG BÉZIER · CUBIC</div>
                          <svg viewBox="0 0 100 100" role="img" aria-label="Đồ thị đường cong Bézier" style={{gridColumn:"1/-1",width:"100%",height:104,background:"#fff",border:"1px solid rgba(166,111,117,.16)",borderRadius:6}}>
                            <path d="M 0 100 L 100 0" stroke="#d8c5c5" strokeDasharray="3 3" fill="none"/>
                            <path d={"M 0 100 C "+((frame.bezier?.x1??0.25)*100)+" "+(100-(frame.bezier?.y1??0.1)*100)+", "+((frame.bezier?.x2??0.25)*100)+" "+(100-(frame.bezier?.y2??1)*100)+", 100 0"} stroke="#a66f75" strokeWidth="2.5" fill="none"/>
                            <circle cx={(frame.bezier?.x1??0.25)*100} cy={100-(frame.bezier?.y1??0.1)*100} r="3" fill="#a66f75"/><circle cx={(frame.bezier?.x2??0.25)*100} cy={100-(frame.bezier?.y2??1)*100} r="3" fill="#a66f75"/>
                          </svg>
                          {([{key:"x1",label:"Điểm 1 · X",value:frame.bezier?.x1??0.25,min:0,max:1},{key:"y1",label:"Điểm 1 · Y",value:frame.bezier?.y1??0.1,min:-2,max:2},{key:"x2",label:"Điểm 2 · X",value:frame.bezier?.x2??0.25,min:0,max:1},{key:"y2",label:"Điểm 2 · Y",value:frame.bezier?.y2??1,min:-2,max:2}] as const).map(point=><label key={point.key} style={{display:"grid",gap:3,fontSize:10,color:"#806b69"}}>{point.label}<input type="number" min={point.min} max={point.max} step={0.01} value={point.value} onBlur={()=>pushCanvasHistory("edit-bezier:"+selectedCanvasItem.key)} onChange={event=>{const value=Number(event.target.value);if(!Number.isFinite(value))return;setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===frame.id?{...item,bezier:{x1:item.bezier?.x1??0.25,y1:item.bezier?.y1??0.1,x2:item.bezier?.x2??0.25,y2:item.bezier?.y2??1,[point.key]:Math.max(point.min,Math.min(point.max,value))}}:item)}));}} style={{width:"100%",minWidth:0,boxSizing:"border-box",border:"1px solid rgba(166,111,117,.28)",borderRadius:6,padding:5,fontSize:11,color:"#59464a",background:"#fff"}}/></label>)}
                          <button type="button" style={{gridColumn:"1/-1"}} onClick={()=>{pushCanvasHistory("reset-bezier:"+selectedCanvasItem.key);setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===frame.id?{...item,bezier:{x1:0.25,y1:0.1,x2:0.25,y2:1}}:item)}));}}>Đặt lại đường cong mặc định</button>
                        </div>}
                        <button type="button" aria-label="Xóa keyframe" onClick={()=>{pushCanvasHistory("delete-keyframe:"+selectedCanvasItem.key);setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:old[selectedCanvasItem.key].filter(item=>item.id!==frame.id)}));}}>×</button>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(92px,1fr))",gap:6,width:"100%",padding:"7px 0 9px",borderBottom:"1px solid rgba(166,111,117,.16)"}}>
                          {([{key:"x",label:"X (px)",value:frame.x},{key:"y",label:"Y (px)",value:frame.y},{key:"rotation",label:"Góc xoay (°)",value:frame.rotation},{key:"opacity",label:"Độ trong suốt",value:frame.opacity},{key:"width",label:"Rộng (px)",value:frame.width},{key:"height",label:"Cao (px)",value:frame.height}] as const).map(field=><label key={field.key} style={{display:"grid",gap:3,fontSize:10,color:"#806b69"}}>{field.label}<input type="number" min={field.key==="opacity"?0:field.key==="width"||field.key==="height"?1:undefined} max={field.key==="opacity"?1:undefined} step={field.key==="opacity"?0.05:1} value={field.value??""} placeholder="—" onBlur={()=>pushCanvasHistory("edit-keyframe:"+selectedCanvasItem.key)} onChange={event=>{const raw=event.target.value;const value=raw===""?undefined:Number(raw);setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===frame.id?{...item,[field.key]:value}:item)}));}} style={{width:"100%",minWidth:0,boxSizing:"border-box",border:"1px solid rgba(166,111,117,.28)",borderRadius:6,padding:"5px 6px",fontSize:11,color:"#59464a",background:"#fff"}}/></label>)}
                          {([{key:"color",label:"Màu chữ",value:frame.color},{key:"backgroundColor",label:"Màu nền",value:frame.backgroundColor}] as const).map(field=><label key={field.key} style={{display:"grid",gap:3,fontSize:10,color:"#806b69"}}>{field.label}<input type="text" value={field.value||""} placeholder="CSS color / #hex" onBlur={()=>pushCanvasHistory("edit-keyframe-color:"+selectedCanvasItem.key)} onChange={event=>{const value=event.target.value;setCanvasObjectKeyframes(old=>({...old,[selectedCanvasItem.key]:(old[selectedCanvasItem.key]||[]).map(item=>item.id===frame.id?{...item,[field.key]:value}:item)}));}} style={{width:"100%",minWidth:0,boxSizing:"border-box",border:"1px solid rgba(166,111,117,.28)",borderRadius:6,padding:"5px 6px",fontSize:11,color:"#59464a",background:"#fff"}}/></label>)}
                        </div>
                      </div>)}
                      <small>Kéo các chấm trên Keyframe Track để chỉnh thời điểm; bấm chấm để tua Playhead đến mốc tương ứng.</small>
                    </div>
                    <div style={{display:"grid",gap:7,marginTop:10,padding:9,border:"1px solid rgba(166,111,117,.25)",borderRadius:9,background:"rgba(166,111,117,.045)"}}>
                      <b style={{fontSize:12}}>SAO CHÉP & ÁP DỤNG HIỆU ỨNG</b>
                      <small>Chọn nhiều vật thể trên thiệp hoặc trong danh sách lớp để áp dụng cùng một cấu hình chuyển động.</small>
                      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                        <button type="button" disabled={!selectedCanvasItem||!canvasObjectAnimations[selectedCanvasItem.key]||canvasObjectAnimations[selectedCanvasItem.key].type==="none"} onClick={()=>selectedCanvasItem&&canvasObjectAnimations[selectedCanvasItem.key]&&setAnimationClipboard({...canvasObjectAnimations[selectedCanvasItem.key]})}>Sao chép hiệu ứng</button>
                        <button type="button" disabled={!animationClipboard||(!selectedCanvasItems.length&&!selectedCanvasItem)} onClick={()=>{
                          const targets=selectedCanvasItems.length?selectedCanvasItems:(selectedCanvasItem?[selectedCanvasItem]:[]);
                          const editable=targets.filter(item=>!canvasLocked[item.key]);
                          if(!editable.length||!animationClipboard)return;
                          pushCanvasHistory("animation-bulk-paste");
                          setCanvasObjectAnimations(old=>({...old,...Object.fromEntries(editable.map(item=>[item.key,{...animationClipboard}]))}));
                        }}>Dán cho vật thể đã chọn ({selectedCanvasItems.length|| (selectedCanvasItem?1:0)})</button>
                        <button type="button" disabled={!animationClipboard||selectedCanvasItems.length<2||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>{
                          if(!animationClipboard)return;
                          pushCanvasHistory("animation-bulk-stagger");
                          setCanvasObjectAnimations(old=>({...old,...Object.fromEntries(selectedCanvasItems.map((item,index)=>[item.key,{...animationClipboard,order:index+1,delay:animationClipboard.delay,stagger:Math.max(100,animationClipboard.stagger||250)}]))}));
                        }}>Áp dụng tuần tự</button>
                        <button type="button" disabled={!selectedCanvasItems.length&&!selectedCanvasItem} onClick={()=>{
                          const targets=selectedCanvasItems.length?selectedCanvasItems:(selectedCanvasItem?[selectedCanvasItem]:[]);
                          const editable=targets.filter(item=>!canvasLocked[item.key]&&canvasObjectAnimations[item.key]);
                          if(!editable.length)return;
                          pushCanvasHistory("animation-bulk-clear");
                          setCanvasObjectAnimations(old=>{const next={...old};editable.forEach(item=>delete next[item.key]);return next;});
                        }}>Xóa hiệu ứng đã chọn</button>
                      </div>
                      <small>{animationClipboard?"Đã sao chép: "+animationClipboard.type+" · "+animationClipboard.duration+" ms":"Chưa có hiệu ứng được sao chép."} {selectedCanvasItems.some(item=>canvasLocked[item.key])?"· Vật thể đang khóa sẽ được bỏ qua.":""}</small>
                    </div>
                    <div style={{display:"flex",alignItems:"center",gap:6,marginTop:10,fontSize:12}}>
                      <b style={{marginRight:"auto"}}>TỶ LỆ THỜI GIAN</b>
                      <button type="button" aria-label="Thu nhỏ timeline" disabled={timelineZoom<=0.5} onClick={()=>setTimelineZoom(value=>Math.max(0.5,Number((value/1.25).toFixed(2))))}>−</button>
                      <span style={{minWidth:42,textAlign:"center"}}>{Math.round(timelineZoom*100)}%</span>
                      <button type="button" aria-label="Phóng to timeline" disabled={timelineZoom>=4} onClick={()=>setTimelineZoom(value=>Math.min(4,Number((value*1.25).toFixed(2))))}>＋</button>
                      <button type="button" onClick={()=>setTimelineZoom(1)}>Đặt lại</button>
                    </div>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center",marginTop:9}}>
                      <small style={{marginRight:"auto"}}>Chọn track bổ sung bằng Ctrl/Cmd + nhấp · Đã chọn: {selectedTimelineEffects.length}</small>
                      <button type="button" disabled={!selectedTimelineEffects.length} onClick={()=>{
                        const chosen=canvasLayerItems.flatMap(item=>(canvasObjectAnimationExtras[item.key]||[]).filter(effect=>selectedTimelineEffects.includes(item.key+"::"+effect.id)).map(effect=>({item,effect}))).filter(entry=>!canvasLocked[entry.item.key]);
                        if(!chosen.length)return;
                        pushCanvasHistory("animation-extra-bulk-align");
                        const earliest=Math.min(...chosen.map(entry=>entry.effect.delay));
                        setCanvasObjectAnimationExtras(old=>{const next={...old};chosen.forEach(({item,effect})=>{next[item.key]=(next[item.key]||[]).map(value=>value.id===effect.id?{...value,delay:earliest}:value);});return next;});
                      }}>Căn cùng thời điểm</button>
                      <button type="button" disabled={!selectedTimelineEffects.length} onClick={()=>{
                        const chosen=canvasLayerItems.flatMap(item=>(canvasObjectAnimationExtras[item.key]||[]).filter(effect=>selectedTimelineEffects.includes(item.key+"::"+effect.id)).map(effect=>({item,effect}))).filter(entry=>!canvasLocked[entry.item.key]);
                        if(!chosen.length)return;
                        pushCanvasHistory("animation-extra-bulk-shift");
                        setCanvasObjectAnimationExtras(old=>{const next={...old};chosen.forEach(({item,effect})=>{next[item.key]=(next[item.key]||[]).map(value=>value.id===effect.id?{...value,delay:Math.max(0,Math.min(30000,value.delay+100))}:value);});return next;});
                      }}>Dịch +100 ms</button>
                      <button type="button" disabled={!selectedTimelineEffects.length} onClick={()=>{
                        const chosen=canvasLayerItems.flatMap(item=>(canvasObjectAnimationExtras[item.key]||[]).filter(effect=>selectedTimelineEffects.includes(item.key+"::"+effect.id)).map(effect=>({item,effect}))).filter(entry=>!canvasLocked[entry.item.key]);
                        if(!chosen.length)return;
                        pushCanvasHistory("animation-extra-bulk-shift-back");
                        setCanvasObjectAnimationExtras(old=>{const next={...old};chosen.forEach(({item,effect})=>{next[item.key]=(next[item.key]||[]).map(value=>value.id===effect.id?{...value,delay:Math.max(0,value.delay-100)}:value);});return next;});
                      }}>Dịch −100 ms</button>
                      <button type="button" disabled={!selectedTimelineEffects.length} onClick={()=>setSelectedTimelineEffects([])}>Bỏ chọn</button>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"minmax(90px,1fr) minmax(100px,2fr) 72px 76px",gap:7,alignItems:"center",marginTop:8,padding:"4px 5px",fontSize:10,color:"#8b7470",borderBottom:"1px solid rgba(166,111,117,.2)"}}>
                      <span>THƯỚC THỜI GIAN</span>
                      <div style={{height:24,position:"relative",borderBottom:"1px solid rgba(139,116,112,.35)"}}>
                        {Array.from({length:Math.min(31,Math.ceil(timelineDurationMs/500)+1)},(_,index)=>index*500).filter(value=>value<=timelineDurationMs).map(value=><span key={value} style={{position:"absolute",left:(value/timelineDurationMs*100*timelineZoom)+"%",top:0,bottom:0,borderLeft:"1px solid rgba(139,116,112,.25)",paddingLeft:3,whiteSpace:"nowrap"}}>{value>=1000?(value/1000)+"s":value+"ms"}</span>)}
                      </div>
                      <span></span><span></span>
                    </div>
                    <div style={{display:"grid",gap:8,marginTop:10}}>
                      {canvasLayerItems.filter(item=>(canvasObjectAnimations[item.key]?.type||"none")!=="none").map(item=>({item,animation:canvasObjectAnimations[item.key]})).sort((a,b)=>(a.animation.delay+(a.animation.order-1)*a.animation.stagger)-(b.animation.delay+(b.animation.order-1)*b.animation.stagger)).map(({item,animation})=>{
                        const start=animation.delay+(animation.order-1)*animation.stagger;
                        const duration=Math.max(100,animation.duration||700);
                        const total=Math.max(1000,...canvasLayerItems.filter(layer=>(canvasObjectAnimations[layer.key]?.type||"none")!=="none").map(layer=>{const value=canvasObjectAnimations[layer.key];return value.delay+(value.order-1)*value.stagger+value.duration*Math.max(1,value.iterations||1);}));
                        return <div key={item.key} draggable onDragStart={event=>{event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",item.key);}} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();const source=event.dataTransfer.getData("text/plain");if(!source||source===item.key)return;const ordered=canvasLayerItems.filter(layer=>(canvasObjectAnimations[layer.key]?.type||"none")!=="none").sort((a,b)=>{const aa=canvasObjectAnimations[a.key],bb=canvasObjectAnimations[b.key];return (aa.delay+(aa.order-1)*aa.stagger)-(bb.delay+(bb.order-1)*bb.stagger);});const from=ordered.findIndex(layer=>layer.key===source),to=ordered.findIndex(layer=>layer.key===item.key);if(from<0||to<0)return;const moved=[...ordered];const [entry]=moved.splice(from,1);moved.splice(to,0,entry);pushCanvasHistory("animation-timeline-reorder");setCanvasObjectAnimations(old=>{const next={...old};moved.forEach((layer,index)=>{const current=next[layer.key];if(current)next[layer.key]={...current,order:index+1};});return next;});}} onClick={()=>setSelectedCanvasItem(item)} style={{display:"grid",gridTemplateColumns:"minmax(90px,1fr) minmax(100px,2fr) 72px 76px",gap:7,alignItems:"center",fontSize:12,padding:5,borderRadius:6,cursor:"grab",outline:selectedCanvasItem?.key===item.key?"1px solid #b98283":"1px solid transparent",background:selectedCanvasItem?.key===item.key?"rgba(185,130,131,.08)":"transparent"}}>
                          <span title={item.label} style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.label}</span>
                          <div
                            onPointerMove={event=>{
                              const drag=timelineDragRef.current;if(!drag||drag.pointerId!==event.pointerId)return;
                              const delta=(event.clientX-drag.startX)/Math.max(1,drag.trackWidth)*(timelineDurationMs/timelineZoom);
                              const nextStart=Math.max(0,Math.min(30000,drag.start+(drag.mode==="move"||drag.mode==="start"?delta:0)));
                              const nextDuration=Math.max(100,Math.min(10000,drag.duration+(drag.mode==="end"?delta:drag.mode==="start"?-delta:0)));
                              if(drag.effectId){setCanvasObjectAnimationExtras(old=>({...old,[drag.key]:(old[drag.key]||[]).map(effect=>effect.id===drag.effectId?{...effect,delay:nextStart,duration:nextDuration}:effect)}));}else{setCanvasObjectAnimations(old=>({...old,[drag.key]:{...old[drag.key],delay:Math.max(0,nextStart-(old[drag.key].order-1)*old[drag.key].stagger),duration:nextDuration}}));}
                            }}
                            onPointerUp={event=>{if(timelineDragRef.current?.pointerId===event.pointerId)timelineDragRef.current=null;}}
                            onPointerCancel={()=>{timelineDragRef.current=null;}}
                            style={{height:20,background:"rgba(160,130,110,.12)",borderRadius:20,position:"relative",overflow:"hidden",touchAction:"none",cursor:"crosshair"}}
                          >
                            <span
                              onPointerDown={event=>{event.stopPropagation();event.preventDefault();const track=event.currentTarget.parentElement;const rect=track?.getBoundingClientRect();if(!track||!rect)return;track.setPointerCapture(event.pointerId);timelineDragRef.current={key:item.key,mode:"move",pointerId:event.pointerId,startX:event.clientX,start,duration,trackWidth:rect.width};}}
                              title="Kéo để thay đổi thời điểm bắt đầu"
                              style={{position:"absolute",left:(start/total*100*timelineZoom)+"%",width:Math.max(2,duration*Math.max(1,animation.iterations||1)/total*100*timelineZoom)+"%",top:3,bottom:3,borderRadius:20,background:"linear-gradient(90deg,#c89c83,#9e6b70)",cursor:"grab",minWidth:8}}
                            >
                              <span
                                onPointerDown={event=>{event.stopPropagation();event.preventDefault();const track=event.currentTarget.parentElement?.parentElement;const rect=track?.getBoundingClientRect();if(!track||!rect)return;track.setPointerCapture(event.pointerId);timelineDragRef.current={key:item.key,mode:"start",pointerId:event.pointerId,startX:event.clientX,start,duration,trackWidth:rect.width};}}
                                title="Kéo để đổi điểm bắt đầu"
                                style={{position:"absolute",left:0,top:0,bottom:0,width:8,background:"#704c50",borderRadius:"20px 0 0 20px",cursor:"ew-resize"}}
                              />
                              <span
                                onPointerDown={event=>{event.stopPropagation();event.preventDefault();const track=event.currentTarget.parentElement?.parentElement;const rect=track?.getBoundingClientRect();if(!track||!rect)return;track.setPointerCapture(event.pointerId);timelineDragRef.current={key:item.key,mode:"end",pointerId:event.pointerId,startX:event.clientX,start,duration,trackWidth:rect.width};}}
                                title="Kéo để thay đổi thời lượng"
                                style={{position:"absolute",right:0,top:0,bottom:0,width:8,background:"#704c50",borderRadius:"0 20px 20px 0",cursor:"ew-resize"}}
                              />
                            </span>
                          </div>
                          <label style={{display:"grid",gap:2}}>Bắt đầu<input aria-label={"Thời điểm bắt đầu "+item.label} type="number" min="0" max="30000" step="100" value={start} onClick={event=>event.stopPropagation()} onFocus={()=>pushCanvasHistory("animation-timeline-time:"+item.key)} onChange={event=>{const target=Math.max(0,Math.min(30000,Number(event.target.value)||0));setCanvasObjectAnimations(old=>({...old,[item.key]:{...old[item.key],delay:Math.max(0,target-(old[item.key].order-1)*old[item.key].stagger)}}));}} style={{width:"100%",minWidth:0}}/></label>
                          <label style={{display:"grid",gap:2}}>Dài<input aria-label={"Thời lượng "+item.label} type="number" min="100" max="10000" step="100" value={duration} onClick={event=>event.stopPropagation()} onFocus={()=>pushCanvasHistory("animation-timeline-duration:"+item.key)} onChange={event=>setCanvasObjectAnimations(old=>({...old,[item.key]:{...old[item.key],duration:Math.max(100,Math.min(10000,Number(event.target.value)||100))}}))} style={{width:"100%",minWidth:0}}/></label>
                        </div>;
                      })}
                      {!canvasLayerItems.some(item=>(canvasObjectAnimations[item.key]?.type||"none")!=="none")&&<small>Chưa có vật thể nào được gán hiệu ứng.</small>}
                    </div>
                  </div>
                    <div style={{display:"grid",gap:7,marginTop:12,paddingTop:10,borderTop:"1px dashed rgba(166,111,117,.35)"}}>
                      <b style={{fontSize:12}}>TRACK HIỆU ỨNG BỔ SUNG</b>
                      {canvasLayerItems.flatMap(item=>(canvasObjectAnimationExtras[item.key]||[]).map(effect=>({item,effect}))).map(({item,effect})=>{
                        const start=Math.max(0,effect.delay||0);
                        const duration=Math.max(100,effect.duration||700);
                        const total=Math.max(1000,timelineDurationMs);
                        const locked=Boolean(canvasLocked[item.key]);
                        return <div key={item.key+":"+effect.id} onClick={event=>{setSelectedCanvasItem(item);if(event.ctrlKey||event.metaKey){setSelectedTimelineEffects(old=>old.includes(item.key+"::"+effect.id)?old.filter(value=>value!==item.key+"::"+effect.id):[...old,item.key+"::"+effect.id]);}else{setSelectedTimelineEffects([item.key+"::"+effect.id]);}}} style={{display:"grid",gridTemplateColumns:"minmax(90px,1fr) minmax(100px,2fr) 72px 76px",gap:7,alignItems:"center",fontSize:12,padding:5,borderRadius:6,cursor:"pointer",outline:selectedTimelineEffects.includes(item.key+"::"+effect.id)?"2px solid #66877d":selectedCanvasItem?.key===item.key?"1px solid #b98283":"1px solid transparent",background:selectedTimelineEffects.includes(item.key+"::"+effect.id)?"rgba(102,135,125,.12)":selectedCanvasItem?.key===item.key?"rgba(185,130,131,.08)":"transparent"}}>
                          <span title={item.label+" · "+effect.type} style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.label} <small style={{color:"#a06e73"}}>· {effect.type}</small></span>
                          <div onPointerMove={event=>{
                            const drag=timelineDragRef.current;if(!drag||drag.pointerId!==event.pointerId||drag.effectId!==effect.id)return;
                            const delta=(event.clientX-drag.startX)/Math.max(1,drag.trackWidth)*(timelineDurationMs/timelineZoom);
                            const nextStart=Math.max(0,Math.min(30000,drag.start+(drag.mode==="move"||drag.mode==="start"?delta:0)));
                            const nextDuration=Math.max(100,Math.min(10000,drag.duration+(drag.mode==="end"?delta:drag.mode==="start"?-delta:0)));
                            setCanvasObjectAnimationExtras(old=>({...old,[drag.key]:(old[drag.key]||[]).map(entry=>entry.id===drag.effectId?{...entry,delay:nextStart,duration:nextDuration}:entry)}));
                          }} onPointerUp={event=>{if(timelineDragRef.current?.pointerId===event.pointerId)timelineDragRef.current=null;}} onPointerCancel={()=>{timelineDragRef.current=null;}} style={{height:20,background:"rgba(160,130,110,.12)",borderRadius:20,position:"relative",overflow:"hidden",touchAction:"none",cursor:locked?"not-allowed":"crosshair"}}>
                            <span onPointerDown={event=>{if(locked)return;event.stopPropagation();event.preventDefault();pushCanvasHistory("animation-extra-timeline:"+item.key+":"+effect.id);const track=event.currentTarget.parentElement;const rect=track?.getBoundingClientRect();if(!track||!rect)return;track.setPointerCapture(event.pointerId);timelineDragRef.current={key:item.key,effectId:effect.id,mode:"move",pointerId:event.pointerId,startX:event.clientX,start,duration,trackWidth:rect.width};}} title="Kéo để đổi thời điểm bắt đầu" style={{position:"absolute",left:(start/total*100*timelineZoom)+"%",width:Math.max(2,duration*Math.max(1,effect.iterations||1)/total*100*timelineZoom)+"%",top:3,bottom:3,borderRadius:20,background:"linear-gradient(90deg,#8ca9a0,#66877d)",cursor:locked?"not-allowed":"grab",minWidth:8}}>
                              <span onPointerDown={event=>{if(locked)return;event.stopPropagation();event.preventDefault();pushCanvasHistory("animation-extra-start:"+item.key+":"+effect.id);const track=event.currentTarget.parentElement?.parentElement;const rect=track?.getBoundingClientRect();if(!track||!rect)return;track.setPointerCapture(event.pointerId);timelineDragRef.current={key:item.key,effectId:effect.id,mode:"start",pointerId:event.pointerId,startX:event.clientX,start,duration,trackWidth:rect.width};}} title="Kéo để đổi điểm bắt đầu" style={{position:"absolute",left:0,top:0,bottom:0,width:8,background:"#496e63",borderRadius:"20px 0 0 20px",cursor:"ew-resize"}}/>
                              <span onPointerDown={event=>{if(locked)return;event.stopPropagation();event.preventDefault();pushCanvasHistory("animation-extra-end:"+item.key+":"+effect.id);const track=event.currentTarget.parentElement?.parentElement;const rect=track?.getBoundingClientRect();if(!track||!rect)return;track.setPointerCapture(event.pointerId);timelineDragRef.current={key:item.key,effectId:effect.id,mode:"end",pointerId:event.pointerId,startX:event.clientX,start,duration,trackWidth:rect.width};}} title="Kéo để đổi thời lượng" style={{position:"absolute",right:0,top:0,bottom:0,width:8,background:"#496e63",borderRadius:"0 20px 20px 0",cursor:"ew-resize"}}/>
                            </span>
                          </div>
                          <label style={{display:"grid",gap:2}}>Bắt đầu<input aria-label={"Thời điểm bắt đầu hiệu ứng "+effect.type} disabled={locked} type="number" min="0" max="30000" step="100" value={start} onClick={event=>event.stopPropagation()} onFocus={()=>pushCanvasHistory("animation-extra-time:"+effect.id)} onChange={event=>{const value=Math.max(0,Math.min(30000,Number(event.target.value)||0));setCanvasObjectAnimationExtras(old=>({...old,[item.key]:(old[item.key]||[]).map(entry=>entry.id===effect.id?{...entry,delay:value}:entry)}));}} style={{width:"100%",minWidth:0}}/></label>
                          <label style={{display:"grid",gap:2}}>Dài<input aria-label={"Thời lượng hiệu ứng "+effect.type} disabled={locked} type="number" min="100" max="10000" step="100" value={duration} onClick={event=>event.stopPropagation()} onFocus={()=>pushCanvasHistory("animation-extra-duration:"+effect.id)} onChange={event=>{const value=Math.max(100,Math.min(10000,Number(event.target.value)||100));setCanvasObjectAnimationExtras(old=>({...old,[item.key]:(old[item.key]||[]).map(entry=>entry.id===effect.id?{...entry,duration:value}:entry)}));}} style={{width:"100%",minWidth:0}}/></label>
                        </div>;
                      })}
                      {!canvasLayerItems.some(item=>(canvasObjectAnimationExtras[item.key]||[]).length>0)&&<small>Chưa có hiệu ứng bổ sung. Thêm hiệu ứng trong bảng thuộc tính của vật thể.</small>}
                    </div>
                  <small>Hiệu ứng chạy khi thiệp được mở; thiết bị bật giảm chuyển động sẽ tự tắt hoạt ảnh.</small>
                </div>
                <div className="canvas-object-border-controls" aria-label="Đổ bóng vật thể">
                  <b>ĐỔ BÓNG RIÊNG</b>
                  <label className="canvas-shadow-toggle"><input type="checkbox" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} checked={Boolean(selectedCanvasItem&&canvasObjectShadows[selectedCanvasItem.key]?.enabled)} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-shadow:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectShadows(old=>({...old,[selectedCanvasItem.key]:{enabled:e.target.checked,color:old[selectedCanvasItem.key]?.color||"#49372d",opacity:old[selectedCanvasItem.key]?.opacity??28,blur:old[selectedCanvasItem.key]?.blur??14,spread:old[selectedCanvasItem.key]?.spread??0,offsetX:old[selectedCanvasItem.key]?.offsetX??0,offsetY:old[selectedCanvasItem.key]?.offsetY??6}}))}/> Bật đổ bóng</label>
                  <div className="canvas-quick-controls-grid">
                    <label>Màu bóng<input type="color" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectShadows[selectedCanvasItem.key]?.enabled} value={selectedCanvasItem?canvasObjectShadows[selectedCanvasItem.key]?.color||"#49372d":"#49372d"} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-shadow:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectShadows(old=>({...old,[selectedCanvasItem.key]:{enabled:true,color:e.target.value,opacity:old[selectedCanvasItem.key]?.opacity??28,blur:old[selectedCanvasItem.key]?.blur??14,spread:old[selectedCanvasItem.key]?.spread??0,offsetX:old[selectedCanvasItem.key]?.offsetX??0,offsetY:old[selectedCanvasItem.key]?.offsetY??6}}))}/></label>
                    <label>Độ mờ · {selectedCanvasItem?canvasObjectShadows[selectedCanvasItem.key]?.opacity??28:28}%<input type="range" min="0" max="100" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectShadows[selectedCanvasItem.key]?.enabled} value={selectedCanvasItem?canvasObjectShadows[selectedCanvasItem.key]?.opacity??28:28} onPointerDown={()=>selectedCanvasItem&&pushCanvasHistory("object-shadow:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectShadows(old=>({...old,[selectedCanvasItem.key]:{enabled:true,color:old[selectedCanvasItem.key]?.color||"#49372d",opacity:Number(e.target.value),blur:old[selectedCanvasItem.key]?.blur??14,spread:old[selectedCanvasItem.key]?.spread??0,offsetX:old[selectedCanvasItem.key]?.offsetX??0,offsetY:old[selectedCanvasItem.key]?.offsetY??6}}))}/></label>
                    <label>Độ nhòe · {selectedCanvasItem?canvasObjectShadows[selectedCanvasItem.key]?.blur??14:14}px<input type="range" min="0" max="60" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectShadows[selectedCanvasItem.key]?.enabled} value={selectedCanvasItem?canvasObjectShadows[selectedCanvasItem.key]?.blur??14:14} onPointerDown={()=>selectedCanvasItem&&pushCanvasHistory("object-shadow:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectShadows(old=>({...old,[selectedCanvasItem.key]:{enabled:true,color:old[selectedCanvasItem.key]?.color||"#49372d",opacity:old[selectedCanvasItem.key]?.opacity??28,blur:Number(e.target.value),spread:old[selectedCanvasItem.key]?.spread??0,offsetX:old[selectedCanvasItem.key]?.offsetX??0,offsetY:old[selectedCanvasItem.key]?.offsetY??6}}))}/></label>
                    <label>Lan rộng<input type="number" min="-20" max="40" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectShadows[selectedCanvasItem.key]?.enabled} value={selectedCanvasItem?canvasObjectShadows[selectedCanvasItem.key]?.spread??0:0} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-shadow:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectShadows(old=>({...old,[selectedCanvasItem.key]:{enabled:true,color:old[selectedCanvasItem.key]?.color||"#49372d",opacity:old[selectedCanvasItem.key]?.opacity??28,blur:old[selectedCanvasItem.key]?.blur??14,spread:Math.max(-20,Math.min(40,Number(e.target.value)||0)),offsetX:old[selectedCanvasItem.key]?.offsetX??0,offsetY:old[selectedCanvasItem.key]?.offsetY??6}}))}/></label>
                    <label>Lệch ngang<input type="number" min="-60" max="60" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectShadows[selectedCanvasItem.key]?.enabled} value={selectedCanvasItem?canvasObjectShadows[selectedCanvasItem.key]?.offsetX??0:0} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-shadow:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectShadows(old=>({...old,[selectedCanvasItem.key]:{enabled:true,color:old[selectedCanvasItem.key]?.color||"#49372d",opacity:old[selectedCanvasItem.key]?.opacity??28,blur:old[selectedCanvasItem.key]?.blur??14,spread:old[selectedCanvasItem.key]?.spread??0,offsetX:Math.max(-60,Math.min(60,Number(e.target.value)||0)),offsetY:old[selectedCanvasItem.key]?.offsetY??6}}))}/></label>
                    <label>Lệch dọc<input type="number" min="-60" max="60" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])||!canvasObjectShadows[selectedCanvasItem.key]?.enabled} value={selectedCanvasItem?canvasObjectShadows[selectedCanvasItem.key]?.offsetY??6:6} onFocus={()=>selectedCanvasItem&&pushCanvasHistory("object-shadow:"+selectedCanvasItem.key)} onChange={e=>selectedCanvasItem&&setCanvasObjectShadows(old=>({...old,[selectedCanvasItem.key]:{enabled:true,color:old[selectedCanvasItem.key]?.color||"#49372d",opacity:old[selectedCanvasItem.key]?.opacity??28,blur:old[selectedCanvasItem.key]?.blur??14,spread:old[selectedCanvasItem.key]?.spread??0,offsetX:old[selectedCanvasItem.key]?.offsetX??0,offsetY:Math.max(-60,Math.min(60,Number(e.target.value)||0))}}))}/></label>
                  </div>
                  <button type="button" disabled={!selectedCanvasItem||!canvasObjectShadows[selectedCanvasItem.key]||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} onClick={()=>selectedCanvasItem&&(pushCanvasHistory(),setCanvasObjectShadows(old=>{const next={...old};delete next[selectedCanvasItem.key];return next;}))}>Xóa bóng riêng</button>
                </div>
                <div className="canvas-quick-actions">
                  <button type="button" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} onClick={()=>selectedCanvasItem&& (pushCanvasHistory(),setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)})))}>Đưa lên trước ↑</button>
                  <button type="button" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} onClick={()=>selectedCanvasItem&& (pushCanvasHistory(),setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)})))}>Đưa ra sau ↓</button>
                  <button type="button" disabled={!selectedCanvasItem} onClick={()=>selectedCanvasItem&&(pushCanvasHistory(),setCanvasHidden(old=>({...old,[selectedCanvasItem.key]:!old[selectedCanvasItem.key]})))}>{selectedCanvasItem&&canvasHidden[selectedCanvasItem.key]?"Hiện vật thể":"Ẩn vật thể"}</button>
                  <button type="button" disabled={!selectedCanvasItem} onClick={()=>selectedCanvasItem&&(pushCanvasHistory(),setCanvasLocked(old=>({...old,[selectedCanvasItem.key]:!old[selectedCanvasItem.key]})))}>{selectedCanvasItem&&canvasLocked[selectedCanvasItem.key]?"Mở khóa":"Khóa vật thể"}</button>
                  <button type="button" className="canvas-quick-delete" disabled={!selectedCanvasItem} onClick={deleteSelectedCanvasSelection}>Xóa vật thể</button>
                  <button type="button" disabled={!selectedCanvasItem||Boolean(selectedCanvasItem&&canvasLocked[selectedCanvasItem.key])} onClick={()=>selectedCanvasItem&&(pushCanvasHistory(),setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:0,y:0}})),setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:0})),setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:1})),setCanvasGroupScales(old=>({...old,[selectedCanvasItem.key]:1})))}>Đặt lại vị trí & góc</button>
                </div>
                <div className="canvas-quick-multi">
                  <b>CHỈNH SỬA NHIỀU VẬT THỂ</b>
                  <small>{selectedCanvasItems.length} vật thể đang chọn · Cần chọn ít nhất 2 vật thể (3 để phân bố đều). {selectedCanvasItems.some(item=>canvasLocked[item.key])?"Có vật thể đang khóa: căn chỉnh và thay đổi kích thước nhóm sẽ bị vô hiệu hóa.":""}</small>
                  <div className="canvas-quick-actions">
                    <button type="button" disabled={selectedCanvasItems.length<2} onClick={groupSelectedCanvasItems}>Nhóm vật thể</button>
                    <button type="button" disabled={!selectedCanvasItems.length||!selectedCanvasItems.some(item=>canvasGroups[item.key])} onClick={ungroupSelectedCanvasItems}>Tách nhóm</button>
                    <button type="button" disabled={selectedCanvasItems.length<2||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>alignSelectedCanvasItems("left")}>Căn trái</button>
                    <button type="button" disabled={selectedCanvasItems.length<2||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>alignSelectedCanvasItems("center")}>Căn giữa ngang</button>
                    <button type="button" disabled={selectedCanvasItems.length<2||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>alignSelectedCanvasItems("right")}>Căn phải</button>
                    <button type="button" disabled={selectedCanvasItems.length<2||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>alignSelectedCanvasItems("top")}>Căn trên</button>
                    <button type="button" disabled={selectedCanvasItems.length<2||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>alignSelectedCanvasItems("middle")}>Căn giữa dọc</button>
                    <button type="button" disabled={selectedCanvasItems.length<2||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>alignSelectedCanvasItems("bottom")}>Căn dưới</button>
                    <button type="button" disabled={selectedCanvasItems.length<3||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>distributeSelectedCanvasItems("horizontal")}>Phân bố ngang</button>
                    <button type="button" disabled={selectedCanvasItems.length<3||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>distributeSelectedCanvasItems("vertical")}>Phân bố dọc</button><button type="button" disabled={selectedCanvasItems.length<3||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>distributeSelectedCanvasCenters("horizontal")}>Tâm ngang đều</button><button type="button" disabled={selectedCanvasItems.length<3||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>distributeSelectedCanvasCenters("vertical")}>Tâm dọc đều</button>
                    <button type="button" disabled={selectedCanvasItems.length<2||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>scaleSelectedCanvasGroup(1.1)}>Phóng to nhóm</button>
                    <button type="button" disabled={selectedCanvasItems.length<2||selectedCanvasItems.some(item=>canvasLocked[item.key])} onClick={()=>scaleSelectedCanvasGroup(.9)}>Thu nhỏ nhóm</button>
                    <button type="button" disabled={selectedCanvasItems.length<2} onClick={toggleSelectedCanvasLocks}>Khóa / mở khóa nhóm</button>
                  </div>
                </div>
                {!selectedCanvasItem&&<small className="canvas-quick-hint">Các công cụ chỉnh sửa đơn và nhóm sẽ mở khi chọn vật thể. Thêm chữ, ảnh, hình dạng và nhãn dán vẫn dùng được bình thường.</small>}
              </section>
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
                <div className="text-add-object-card"><div><b>THÊM NỘI DUNG CHỮ</b><small>Tạo một ô văn bản mới và chỉnh sửa trực tiếp trên thiệp.</small></div><button type="button" className="primary-action" onClick={addCustomTextObject}>＋ Thêm ô văn bản</button></div>
                {selectedCanvasItem?.kind==="text" && <div className="canvas-selection-inspector"><b>ĐANG CHỌN CHỮ TRÊN THIỆP</b><span>{selectedCanvasItem.label}</span><label htmlFor="selected-canvas-text-content">Nội dung chữ</label><textarea id="selected-canvas-text-content" rows={4} value={values[selectedCanvasItem.key]??selectedCanvasElementRef.current?.innerText??""} onChange={e=>{const next=e.target.value;if(selectedCanvasItem.key.startsWith("custom-text-")){pushCanvasHistory("custom-text:"+selectedCanvasItem.key);setCustomCanvasObjects(items=>items.map(item=>item.id===selectedCanvasItem.key?{...item,content:next}:item));}else setField(selectedCanvasItem.key,next);if(selectedCanvasElementRef.current)selectedCanvasElementRef.current.textContent=next;}} placeholder="Nhập nội dung cần hiển thị trên thiệp..."/><small className="canvas-text-edit-hint">Bạn cũng có thể nhấp đúp trực tiếp vào chữ trên thiệp để sửa.</small><button type="button" className="secondary-action" onClick={()=>{selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");selectedCanvasElementRef.current=null;setSelectedCanvasItem(null);}}>Bỏ chọn</button><div className="canvas-transform-controls"><label>Vị trí ngang · {Math.round(canvasPositions[selectedCanvasItem.key]?.x||0)}px</label><input aria-label="Nhập vị trí ngang chính xác của chữ" type="number" step="1" value={canvasPositions[selectedCanvasItem.key]?.x||0} onFocus={()=>pushCanvasHistory("position:"+selectedCanvasItem.key)} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:Number(e.target.value)||0,y:old[selectedCanvasItem.key]?.y||0}}))}/><input aria-label="Thanh trượt vị trí ngang của chữ" type="range" min="-500" max="500" step="1" value={canvasPositions[selectedCanvasItem.key]?.x||0} onPointerDown={()=>pushCanvasHistory("position:"+selectedCanvasItem.key)} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:Number(e.target.value),y:old[selectedCanvasItem.key]?.y||0}}))}/><label>Vị trí dọc · {Math.round(canvasPositions[selectedCanvasItem.key]?.y||0)}px</label><input aria-label="Nhập vị trí dọc chính xác của chữ" type="number" step="1" value={canvasPositions[selectedCanvasItem.key]?.y||0} onFocus={()=>pushCanvasHistory("position:"+selectedCanvasItem.key)} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:old[selectedCanvasItem.key]?.x||0,y:Number(e.target.value)||0}}))}/><input aria-label="Thanh trượt vị trí dọc của chữ" type="range" min="-500" max="500" step="1" value={canvasPositions[selectedCanvasItem.key]?.y||0} onPointerDown={()=>pushCanvasHistory("position:"+selectedCanvasItem.key)} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:old[selectedCanvasItem.key]?.x||0,y:Number(e.target.value)}}))}/><label>Góc xoay · {canvasRotations[selectedCanvasItem.key]||0}°</label><input aria-label="Xoay đối tượng đã chọn" type="range" min="-180" max="180" step="1" value={canvasRotations[selectedCanvasItem.key]||0} onPointerDown={() => pushCanvasHistory()} onChange={e=>setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/><div className="canvas-layer-actions"><button type="button" onClick={()=>{pushCanvasHistory();setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)}));}}>Đưa lên trước ↑</button><button type="button" onClick={()=>{pushCanvasHistory();setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)}));}}>Đưa ra sau ↓</button><button type="button" onClick={()=>{pushCanvasHistory();setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:0}));setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:0,y:0}}));setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:1}));if(selectedCanvasElementRef.current)selectedCanvasElementRef.current.style.translate="0px 0px";}}>Đặt lại vị trí</button></div></div></div>}<nav className="editor-page-tabs" aria-label="Chọn trang thiệp">{EDITOR_PAGES.map(page=><button type="button" key={page.number} className={editorPage===page.number?"active":""} onClick={()=>setEditorPage(page.number)}><span>0{page.number}</span><small>{page.label}</small></button>)}</nav><div className="editor-page-heading"><b>MỤC {editorPage} · {EDITOR_PAGES[editorPage-1].label.toUpperCase()}</b><small>Tất cả thông tin được quản lý chung tại đây.</small></div><section className="editor-category-intro"><span>THÔNG TIN CHÍNH CỦA THIỆP</span><p>{EDITOR_COPY[selected.category]?.intro}</p></section>
                {editorPage===1 && <><label htmlFor="inv-title">{EDITOR_COPY[selected.category]?.title}</label><input id="inv-title" value={values.title ?? ""} onChange={(e) => setField("title", e.target.value)} placeholder={selectedCategory.defaultTitle} />
                <label htmlFor="inv-host">{EDITOR_COPY[selected.category]?.host}</label><input id="inv-host" value={values.host ?? ""} onChange={(e) => setField("host", e.target.value)} placeholder={selectedCategory.defaultHost} /></>}
                <section className="editor-fields-group"><h3>NỘI DUNG & THÔNG TIN THEO MẪU</h3><p>Toàn bộ nội dung chữ của mẫu được nhập tại đây. Các trường gia đình, bố mẹ cô dâu/chú rể và nghi lễ vẫn được giữ nguyên.</p>
                  {selectedCategory.fields.filter(field => getEditorPageForField(field.key,selected.category)===editorPage && !(field.key === "coverPhoto" || field.key === "photo" || field.key === "photo2" || field.key === "photo3" || field.key === "bridePortrait" || field.key === "groomPortrait" || field.key.startsWith("extraPhoto") || field.key === "thumbnail" || /Qr|video|audio|gallery/i.test(field.key))).map(field => <div className="field" key={field.key}><label htmlFor={"field-"+field.key}>{field.label}</label>{MULTILINE_FIELDS.has(field.key) ? <textarea id={"field-"+field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={e=>setField(field.key,e.target.value)} rows={3}/> : <input id={"field-"+field.key} type={field.type || "text"} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={e=>setField(field.key,e.target.value)}/>} {FIELD_HELP[field.key] && <small>{FIELD_HELP[field.key]}</small>}</div>)}
                </section>
                <section className="editor-fields-group extra-information-group"><button type="button" className="secondary-action" onClick={() => setShowExtra(old=>!old)}>{showExtra ? "Ẩn" : "＋ Mở"} THÔNG TIN BỔ SUNG</button>
                  {showExtra && <><p>Các trường tùy chọn, không bắt buộc. Phần này được tách riêng khỏi nội dung chính.</p>{extras.filter(field=>getEditorPageForField(field.key,selected.category)===editorPage && !(field.key === "coverPhoto" || field.key === "photo" || field.key.startsWith("extraPhoto") || field.key === "thumbnail" || /Qr|video|audio/i.test(field.key))).map(field=><div className="field" key={field.key}><label htmlFor={"field-"+field.key}>{field.label}</label><input id={"field-"+field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={e=>setField(field.key,e.target.value)}/></div>)}</>}
                </section>
              </>}
              {activeTool === "image" && <>
                <section className="canvas-media-insert-panel"><b>THÊM MEDIA VÀO THIỆP</b><div className="canvas-media-insert-actions"><label className="image-upload-button" htmlFor="insert-canvas-image">＋ Thêm ảnh</label><input id="insert-canvas-image" className="image-upload-input" type="file" accept="image/*" onChange={e=>{void addCustomImageObject(e.currentTarget.files);e.currentTarget.value="";}}/><label className="image-upload-button" htmlFor="insert-canvas-video">＋ Thêm video</label><input id="insert-canvas-video" className="image-upload-input" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v" onChange={e=>{void addCustomVideoObject(e.currentTarget.files);e.currentTarget.value="";}}/></div><small>Ảnh tối đa 8 MB · Video tối đa 40 MB. Media được chèn thành vật thể riêng, có thể kéo, đổi kích thước và xóa.</small></section>
                {selectedCanvasItem?.kind==="image" && selectedCanvasItem.key.startsWith("custom-video-") && <section className="canvas-selection-inspector canvas-image-selection-panel"><b>CHỈNH SỬA VIDEO ĐANG CHỌN</b><span>{selectedCanvasItem.label}</span><label className="image-upload-button" htmlFor="replace-selected-canvas-video">▣ Thay video đã chọn</label><input id="replace-selected-canvas-video" className="image-upload-input" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v" onChange={e=>{void replaceCustomVideoObject(selectedCanvasItem.key,e.currentTarget.files);e.currentTarget.value="";}}/><small>Video tối đa 40 MB. Kích thước và vị trí hiện tại sẽ được giữ lại.</small></section>}
                {selectedCanvasItem?.kind==="image" && !selectedCanvasItem.key.startsWith("custom-video-") && <section className="canvas-selection-inspector canvas-image-selection-panel"><b>CHỈNH SỬA ẢNH ĐANG CHỌN</b><span>{selectedCanvasItem.label}</span><label className="image-upload-button" htmlFor="replace-selected-canvas-image-focused">▧ Thay ảnh đã chọn</label><input className="image-upload-input" id="replace-selected-canvas-image-focused" type="file" accept="image/*" onChange={e=>{void handleImageSelection(selectedCanvasItem.key,e.currentTarget.files);e.currentTarget.value="";}}/><div className="canvas-image-frame-tools"><b>KIỂU KHUNG ẢNH</b><div className="canvas-image-frame-options">{([{id:"square",label:"Vuông",shape:"□"},{id:"rounded",label:"Bo góc",shape:"▢"},{id:"circle",label:"Tròn",shape:"○"},{id:"arch",label:"Vòm",shape:"⌒"},{id:"diamond",label:"Kim cương",shape:"◇"}] as const).map(frame=><button type="button" key={frame.id} className={(canvasImageFrames[selectedCanvasItem.key]||"square")===frame.id?"active":""} onClick={()=>{pushCanvasHistory();setCanvasImageFrames(old=>({...old,[selectedCanvasItem.key]:frame.id}));if(selectedCanvasElementRef.current){selectedCanvasElementRef.current.style.borderRadius=frame.id==="rounded"?"18px":frame.id==="circle"?"50%":frame.id==="arch"?"50% 50% 0 0":"0";selectedCanvasElementRef.current.style.clipPath=frame.id==="diamond"?"polygon(50% 0,100% 50%,50% 100%,0 50%)":"none";}}}><span>{frame.shape}</span><small>{frame.label}</small></button>)}</div><small>Chọn hình khung cho ảnh đang chỉnh sửa.</small></div><label>Kích thước · {canvasItemWidth}px</label><input type="number" min="60" max="1400" step="1" value={canvasItemWidth} onFocus={()=>pushCanvasHistory()} onChange={e=>setCanvasItemWidth(Math.max(60,Math.min(1400,Number(e.target.value)||60)))}/><input type="range" min="60" max="700" value={canvasItemWidth} onPointerDown={()=>pushCanvasHistory()} onChange={e=>setCanvasItemWidth(Number(e.target.value))}/><label>Vị trí ngang · {(canvasPositions[selectedCanvasItem.key]?.x||0)}px</label><input type="number" step="1" value={canvasPositions[selectedCanvasItem.key]?.x||0} onFocus={()=>pushCanvasHistory("position:"+selectedCanvasItem.key)} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:Number(e.target.value)||0,y:old[selectedCanvasItem.key]?.y||0}}))}/><label>Vị trí dọc · {(canvasPositions[selectedCanvasItem.key]?.y||0)}px</label><input type="number" step="1" value={canvasPositions[selectedCanvasItem.key]?.y||0} onFocus={()=>pushCanvasHistory("position:"+selectedCanvasItem.key)} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:old[selectedCanvasItem.key]?.x||0,y:Number(e.target.value)||0}}))}/><div className="canvas-transform-controls"><label>Góc xoay · {canvasRotations[selectedCanvasItem.key]||0}°</label><input aria-label="Xoay ảnh đang chọn" type="range" min="-180" max="180" value={canvasRotations[selectedCanvasItem.key]||0} onChange={e=>setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/><div className="canvas-layer-actions"><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)}))}>Đưa lên trước ↑</button><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)}))}>Đưa ra sau ↓</button><button type="button" onClick={()=>{setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:0}));setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:0,y:0}}));setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:1}));if(selectedCanvasElementRef.current)selectedCanvasElementRef.current.style.translate="0px 0px";}}>Đặt lại vị trí</button></div></div><button type="button" className="secondary-action" onClick={()=>{selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");selectedCanvasElementRef.current=null;setSelectedCanvasItem(null);}}>Bỏ chọn ảnh</button></section>}
                <section className="image-design-controls"><b>THÊM HÌNH ẢNH</b><label className="image-upload-button" htmlFor="add-custom-canvas-image">＋ Thêm ảnh vào thiệp</label><input id="add-custom-canvas-image" className="image-upload-input" type="file" accept="image/*" onChange={e=>{void addCustomImageObject(e.currentTarget.files);e.currentTarget.value="";}}/></section>
                <section className="image-design-controls">{selectedCanvasItem?.kind==="image" && <div className="canvas-selection-inspector"><b>ĐANG CHỌN ẢNH TRÊN THIỆP</b><span>{selectedCanvasItem.label}</span><label className="image-upload-button" htmlFor="replace-selected-canvas-image">▧ Thay ảnh đã chọn</label><input className="image-upload-input" id="replace-selected-canvas-image" type="file" accept="image/*" onChange={e=>{void handleImageSelection(selectedCanvasItem.key,e.currentTarget.files);e.currentTarget.value="";}}/><div className="canvas-image-frame-tools"><b>KIỂU KHUNG ẢNH</b><div className="canvas-image-frame-options">{([{id:"square",label:"Vuông",shape:"□"},{id:"rounded",label:"Bo góc",shape:"▢"},{id:"circle",label:"Tròn",shape:"○"},{id:"arch",label:"Vòm",shape:"⌒"},{id:"diamond",label:"Kim cương",shape:"◇"}] as const).map(frame=><button type="button" key={frame.id} className={(canvasImageFrames[selectedCanvasItem.key]||"square")===frame.id?"active":""} onClick={()=>{pushCanvasHistory();setCanvasImageFrames(old=>({...old,[selectedCanvasItem.key]:frame.id}));if(selectedCanvasElementRef.current){selectedCanvasElementRef.current.style.borderRadius=frame.id==="rounded"?"18px":frame.id==="circle"?"50%":frame.id==="arch"?"50% 50% 0 0":"0";selectedCanvasElementRef.current.style.clipPath=frame.id==="diamond"?"polygon(50% 0,100% 50%,50% 100%,0 50%)":"none";}}}><span>{frame.shape}</span><small>{frame.label}</small></button>)}</div><small>Chọn hình khung cho ảnh đang chỉnh sửa.</small></div><label>Kích thước · {canvasItemWidth}px</label><input type="range" min="60" max="700" value={canvasItemWidth} onPointerDown={() => pushCanvasHistory()} onChange={e=>setCanvasItemWidth(Number(e.target.value))}/><div className="canvas-transform-controls"><label>Góc xoay · {canvasRotations[selectedCanvasItem.key]||0}°</label><input aria-label="Xoay đối tượng đã chọn" type="range" min="-180" max="180" step="1" value={canvasRotations[selectedCanvasItem.key]||0} onChange={e=>setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/><div className="canvas-layer-actions"><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)}))}>Đưa lên trước ↑</button><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)}))}>Đưa ra sau ↓</button><button type="button" onClick={()=>{setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:0}));setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{x:0,y:0}}));setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:1}));if(selectedCanvasElementRef.current)selectedCanvasElementRef.current.style.translate="0px 0px";}}>Đặt lại vị trí</button></div></div><button type="button" className="secondary-action" onClick={()=>{selectedCanvasElementRef.current?.classList.remove("canvas-item-selected");selectedCanvasElementRef.current=null;setSelectedCanvasItem(null);}}>Bỏ chọn</button></div>}<nav className="editor-page-tabs" aria-label="Chọn trang thiệp">{EDITOR_PAGES.map(page=><button type="button" key={page.number} className={editorPage===page.number?"active":""} onClick={()=>setEditorPage(page.number)}><span>0{page.number}</span><small>{page.label}</small></button>)}</nav><div className="editor-page-heading"><b>TRANG {editorPage} · {EDITOR_PAGES[editorPage-1].label.toUpperCase()}</b><small>Toàn bộ ảnh của thiệp được quản lý chung tại đây.</small></div><div className="image-design-heading"><b>THƯ VIỆN ẢNH</b><small>{imageLibraryItems.length} / 10 ảnh · {(imageLibraryItems.reduce((sum,item)=>sum+(item.src.length*0.75),0)/1024/1024).toFixed(2)} MB ước tính</small></div>
                  <EditorImageLibrary
                    items={imageLibraryItems}
                    targetKey={imageTargetKey}
                    onTargetChange={setImageTargetKey}
                    onUpload={handleImageLibraryUpload}
                    onUse={(src)=>{pushCanvasHistory();setField(imageTargetKey,src);setGraphicNotice("");}}
                    onRemove={(index)=>setImageLibrary(current=>current.filter((_,i)=>i!==index))}
                  />
                  <div className="image-design-heading"><b>VỊ TRÍ ẢNH TRÊN THIỆP</b><small>Thay ảnh cho từng khung độc lập bên dưới.</small></div>
                  {extras.filter(field=>!(selected.category === "wedding" && /^extraPhoto(?:2|3|9|10)$/.test(field.key)) && (field.key === "coverPhoto" || field.key === "photo" || field.key.startsWith("extraPhoto") || field.key === "thumbnail" || /Qr/i.test(field.key)) && getEditorPageForField(field.key,selected.category)===editorPage).map(field=><div className="field image-library-slot" key={field.key}><label htmlFor={"upload-extra-"+field.key}>{selected.category === "wedding" && field.key.startsWith("extraPhoto") ? ("Ảnh phụ "+field.key.replace("extraPhoto","")) || field.label : field.label}</label>{field.key.startsWith("extraPhoto") && values[field.key] && <img src={values[field.key]} alt={field.label} className="image-slot-preview" style={{width:"100%",maxHeight:150,objectFit:"cover",borderRadius:12,margin:"8px 0"}}/>}{!field.key.startsWith("extraPhoto") && <input id={"field-"+field.key} placeholder={field.placeholder} value={values[field.key] ?? ""} onChange={e=>setField(field.key,e.target.value)}/>}<div className="image-upload-control"><label className="image-upload-button" htmlFor={"upload-extra-"+field.key}>▧ {field.key.startsWith("extraPhoto") ? "Thay ảnh này từ thiết bị" : "Chọn ảnh từ thiết bị"}</label><input className="image-upload-input" id={"upload-extra-"+field.key} type="file" accept="image/*" onChange={e=>{void handleImageSelection(field.key,e.currentTarget.files);e.currentTarget.value="";}}/><small>JPG, PNG, WebP · tối đa 8 MB · ảnh được thay đúng vị trí này</small></div></div>)}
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
                <section className="built-in-audio-presets"><div><b>MẪU NHẠC NỀN TẠO SẴN</b><small>Âm thanh mẫu tổng hợp ngay trong trình duyệt · không cần tải file ngoài.</small></div><div className="built-in-audio-grid">{([{id:"piano",name:"Piano tình yêu",icon:"♬",desc:"Hợp âm êm dịu"},{id:"bells",name:"Chuông pha lê",icon:"✧",desc:"Âm thanh trong trẻo"},{id:"ambient",name:"Ambient lãng mạn",icon:"☾",desc:"Không gian nhẹ nhàng"},{id:"waltz",name:"Waltz dịu dàng",icon:"♫",desc:"Sắc thái cổ điển"}] as const).map(item=><button type="button" key={item.id} onClick={()=>applyBuiltInAudioPreset(item.id)}><span>{item.icon}</span><b>{item.name}</b><small>{item.desc}</small><em>＋ Dùng mẫu</em></button>)}</div></section>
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
              {activeTool === "text" && <><section className="image-design-controls"><b>QUẢN LÝ NỘI DUNG CHỮ</b><button type="button" className="secondary-action" onClick={clearAllInvitationText}>⌫ Xóa toàn bộ nội dung chữ</button></section>
               <section className="image-design-controls canvas-text-format-panel">
                 <b>ĐỊNH DẠNG CHỮ</b>
                 <section className="favorite-text-style-panel" aria-label="Kiểu chữ yêu thích">
                   <strong>KIỂU CHỮ YÊU THÍCH</strong>
                   <div className="favorite-text-style-save">
                     <input type="text" value={favoriteTextStyleName} onChange={e=>setFavoriteTextStyleName(e.target.value)} placeholder="Đặt tên kiểu chữ..." aria-label="Tên kiểu chữ yêu thích"/>
                     <button type="button" onClick={saveFavoriteTextStyle} disabled={!selectedCanvasItem?.kind||selectedCanvasItem.kind!=="text"||!canvasTextStyles[selectedCanvasItem.key]}>☆ Lưu kiểu</button>
                   </div>
                   <div className="favorite-text-style-apply">
                     <select aria-label="Chọn kiểu chữ yêu thích" value={selectedFavoriteTextStyle} onChange={e=>{setSelectedFavoriteTextStyle(e.target.value);applyFavoriteTextStyle(e.target.value);}} disabled={!Object.keys(favoriteTextStyles).length}>
                       <option value="">Chọn kiểu chữ đã lưu</option>
                       {Object.keys(favoriteTextStyles).map(name=><option key={name} value={name}>{name}</option>)}
                     </select>
                     <button type="button" onClick={()=>selectedFavoriteTextStyle&&deleteFavoriteTextStyle(selectedFavoriteTextStyle)} disabled={!selectedFavoriteTextStyle}>Xóa</button>
                   </div>
                   <small>Áp dụng cho ô chữ đang chọn; nếu chọn nhiều ô chữ, kiểu sẽ áp dụng đồng loạt.</small>
                 </section>
                 <section className="custom-font-library" aria-label="Phông chữ tải lên">
                    <div className="custom-font-library-heading"><strong>PHÔNG CHỮ CỦA BẠN</strong><span>{customFonts.length} phông</span></div>
                    <p>Tải phông chữ riêng từ máy tính để dùng trực tiếp trên thiệp. Hỗ trợ TTF, OTF, WOFF, WOFF2 · tối đa 5 MB mỗi tệp.</p>
                    <input ref={customFontInputRef} className="custom-font-file-input" type="file" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" onChange={e=>{handleCustomFontUpload(e.currentTarget.files?.[0]);e.currentTarget.value="";}}/>
                    <button type="button" className="custom-font-upload-button" onClick={()=>customFontInputRef.current?.click()} disabled={customFontBusy}>{customFontBusy?"ĐANG TẢI PHÔNG…":"＋ Tải phông chữ từ thiết bị"}</button>
                    {customFonts.length>0&&<div className="custom-font-list">{customFonts.map(font=><div className="custom-font-item" key={font.id}><button type="button" className="custom-font-apply" onClick={()=>applyCustomFont(font)} disabled={!selectedCanvasItem||selectedCanvasItem.kind!=="text"}><span style={{fontFamily:'"'+font.family+'", cursive'}}>Aa Bb 123</span><b>{font.name}</b><small>{font.format.toUpperCase()}</small></button><button type="button" className="custom-font-remove" onClick={()=>removeCustomFont(font)} aria-label={"Xóa phông "+font.name} title="Xóa phông">×</button></div>)}</div>}
                    {customFontNotice&&<p className="custom-font-notice" role="status">{customFontNotice}</p>}
                    <small className="custom-font-storage-note">Phông được lưu trong bản nháp IndexedDB của trình duyệt hiện tại; khi mở thiệp trên thiết bị khác, cần tải phông lên lại.</small>
                  </section>
                  <section className="typography-preset-library" aria-label="Thư viện 50 mẫu kiểu chữ">
                   <strong>THƯ VIỆN 50 KIỂU CHỮ</strong>
                   <p>Gồm 35 mẫu viết tay và 15 mẫu cổ điển, hiện đại. Chọn mẫu để áp dụng cho một hoặc nhiều ô chữ.</p>
                   <input className="typography-preset-search" type="search" value={typographySearch} onChange={e=>setTypographySearch(e.target.value)} placeholder="Tìm tên phông hoặc kiểu chữ..." aria-label="Tìm kiểu chữ"/>
                   <div className="typography-preset-filters">
                     {["Tất cả","Viết tay","Cổ điển","Hiện đại"].map(category=><button type="button" key={category} className={typographyCategory===category?"is-active":""} onClick={()=>setTypographyCategory(category)}>{category}</button>)}
                   </div>
                   <div className="typography-preset-count">{TYPOGRAPHY_PRESETS.filter(preset=>(typographyCategory==="Tất cả"||preset.category===typographyCategory)&&(!typographySearch.trim()||(preset.name+" "+preset.description+" "+preset.sample).toLocaleLowerCase().includes(typographySearch.trim().toLocaleLowerCase()))).length} / 50 kiểu chữ</div>
                   <div className="typography-preset-grid">
                     {TYPOGRAPHY_PRESETS.filter(preset=>(typographyCategory==="Tất cả"||preset.category===typographyCategory)&&(!typographySearch.trim()||(preset.name+" "+preset.description+" "+preset.sample).toLocaleLowerCase().includes(typographySearch.trim().toLocaleLowerCase()))).map(preset=><button type="button" className="typography-preset-card" key={preset.id} onClick={()=>applyTypographyPreset(preset.id)} disabled={!((selectedCanvasItem?.kind==="text")||(selectedCanvasItems.length>1&&selectedCanvasItems.every(item=>item.kind==="text")))} title={"Áp dụng mẫu "+preset.name}>
                       <span className="typography-preset-sample" style={{fontFamily:preset.style.displayFont,color:preset.style.color,fontSize:Math.min(preset.style.fontSize,25),fontWeight:preset.style.fontWeight,fontStyle:preset.style.italic?"italic":"normal",letterSpacing:preset.style.letterSpacing}}>{preset.sample}</span>
                       <b>{preset.name}</b><small>{preset.description}</small>
                     </button>)}
                   </div>
                   {TYPOGRAPHY_PRESETS.filter(preset=>(typographyCategory==="Tất cả"||preset.category===typographyCategory)&&(!typographySearch.trim()||(preset.name+" "+preset.description+" "+preset.sample).toLocaleLowerCase().includes(typographySearch.trim().toLocaleLowerCase()))).length===0&&<p className="typography-preset-empty">Không tìm thấy kiểu chữ phù hợp.</p>}
                 </section>
                 <section className="custom-text-manager" aria-label="Danh sách ô văn bản">
                   <div className="custom-text-manager-heading"><strong>DANH SÁCH Ô VĂN BẢN</strong><span>{customCanvasObjects.filter(item=>item.kind==="text").length} ô</span></div>
                   <input className="custom-text-manager-search" type="search" value={customTextSearch} onChange={e=>setCustomTextSearch(e.target.value)} placeholder="Tìm theo tên hoặc nội dung ô chữ..." aria-label="Tìm ô văn bản"/>
                   {customCanvasObjects.filter(item=>item.kind==="text" && ((item.label||"").toLocaleLowerCase().includes(customTextSearch.trim().toLocaleLowerCase())||item.content.toLocaleLowerCase().includes(customTextSearch.trim().toLocaleLowerCase()))).length===0
                     ? <p className="custom-text-manager-empty">{customCanvasObjects.some(item=>item.kind==="text")?"Không tìm thấy ô văn bản phù hợp.":"Chưa có ô văn bản riêng. Nhấn “Thêm ô văn bản” để bắt đầu."}</p>
                     : customCanvasObjects.filter(item=>item.kind==="text" && ((item.label||"").toLocaleLowerCase().includes(customTextSearch.trim().toLocaleLowerCase())||item.content.toLocaleLowerCase().includes(customTextSearch.trim().toLocaleLowerCase()))).map((item,index)=><div className={"custom-text-manager-item "+(selectedCanvasItem?.key===item.id?"is-selected":"")} key={item.id}>
                         <button type="button" className="custom-text-manager-select" onClick={()=>{setSelectedCanvasItem({key:item.id,kind:"text",label:item.label||"Ô văn bản "+(index+1)});setSelectedCanvasItems([]);setActiveTool("text");}} title="Chọn ô văn bản">
                           <span className="custom-text-manager-index">{index+1}</span><span className="custom-text-manager-preview">{item.content.trim()||"Ô văn bản trống"}</span>
                         </button>
                         <input className="custom-text-manager-name" type="text" value={item.label||"Ô văn bản "+(index+1)} aria-label={"Đổi tên ô văn bản "+(index+1)} onFocus={()=>pushCanvasHistory("text-label:"+item.id)} onChange={e=>setCustomCanvasObjects(items=>items.map(object=>object.id===item.id?{...object,label:e.target.value}:object))} />
                         <button type="button" aria-label={"Đưa ô chữ "+(index+1)+" lên trên"} title="Đưa lên trên" onClick={()=>changeCustomTextLayer(item.id,"up")}>↑</button>
                         <button type="button" aria-label={"Đưa ô chữ "+(index+1)+" xuống dưới"} title="Đưa xuống dưới" onClick={()=>changeCustomTextLayer(item.id,"down")}>↓</button>
                         <button type="button" aria-label={"Xóa ô chữ "+(index+1)} title="Xóa ô chữ" onClick={()=>removeCustomTextObject(item.id)}>×</button>
                       </div>)}
                 </section>
                 {selectedCanvasItem?.key.startsWith("custom-text-") && <div className="text-format-toggle-row">
                   <button type="button" onClick={duplicateCustomTextObject}>＋ Nhân bản ô chữ</button>
                   <button type="button" onClick={toggleSelectedTextLock}>{canvasLocked[selectedCanvasItem.key]?"Mở khóa ô chữ":"Khóa ô chữ"}</button>
                 </div>}
                 {selectedCanvasItem?.key.startsWith("custom-text-") && <div className="canvas-text-size-row">
                   <label htmlFor="custom-text-width">Kích thước · {canvasElementSizes[selectedCanvasItem.key]?.width||280}px</label>
                   <input id="custom-text-width" type="number" min="40" max="1600" step="10" value={canvasElementSizes[selectedCanvasItem.key]?.width||280} onFocus={()=>pushCanvasHistory("text-width:"+selectedCanvasItem.key)} onChange={e=>{const width=Math.max(40,Math.min(1600,Number(e.target.value)||40));setCanvasElementSizes(old=>({...old,[selectedCanvasItem.key]:{width,height:old[selectedCanvasItem.key]?.height||80}}));}}/>
                   <input aria-label="Thanh trượt chiều rộng khung chữ" type="range" min="40" max="1000" step="5" value={Math.min(1000,canvasElementSizes[selectedCanvasItem.key]?.width||280)} onPointerDown={()=>pushCanvasHistory("text-width:"+selectedCanvasItem.key)} onChange={e=>setCanvasElementSizes(old=>({...old,[selectedCanvasItem.key]:{width:Number(e.target.value),height:old[selectedCanvasItem.key]?.height||80}}))}/>
                   <label htmlFor="custom-text-height">Chiều cao khung chữ · {canvasElementSizes[selectedCanvasItem.key]?.height||80}px</label>
                   <input id="custom-text-height" type="number" min="24" max="1200" step="10" value={canvasElementSizes[selectedCanvasItem.key]?.height||80} onFocus={()=>pushCanvasHistory("text-height:"+selectedCanvasItem.key)} onChange={e=>{const height=Math.max(24,Math.min(1200,Number(e.target.value)||24));setCanvasElementSizes(old=>({...old,[selectedCanvasItem.key]:{width:old[selectedCanvasItem.key]?.width||280,height}}));}}/>
                   <input aria-label="Thanh trượt chiều cao khung chữ" type="range" min="24" max="600" step="5" value={Math.min(600,canvasElementSizes[selectedCanvasItem.key]?.height||80)} onPointerDown={()=>pushCanvasHistory("text-height:"+selectedCanvasItem.key)} onChange={e=>setCanvasElementSizes(old=>({...old,[selectedCanvasItem.key]:{width:old[selectedCanvasItem.key]?.width||280,height:Number(e.target.value)}}))}/>
                 </div>}
                 <div className="canvas-text-size-row">
                   <label htmlFor="canvas-font-size">Kích thước chữ · {editorFontSize}px</label>
                   <input id="canvas-font-size" type="number" min="8" max="120" step="1" value={editorFontSize} onChange={e=>updateSelectedTextStyle({fontSize:Math.max(8,Math.min(120,Number(e.target.value)||8))})}/>
                 </div>
                 <input aria-label="Điều chỉnh cỡ chữ" type="range" min="8" max="120" step="1" value={Math.max(8,Math.min(120,editorFontSize))} onChange={e=>updateSelectedTextStyle({fontSize:Number(e.target.value)})}/>
                 <div className="canvas-text-control-row">
                   <label>Màu chữ</label>
                   <input aria-label="Màu chữ" type="color" value={editorTextColor} onChange={e=>updateSelectedTextStyle({color:e.target.value})}/>
                 </div>
                 <label htmlFor="canvas-font-family">Phông chữ</label>
                 <select id="canvas-font-family" value={editorFontFamily} onChange={e=>updateSelectedTextStyle({fontFamily:e.target.value,displayFont:e.target.value})}>
                   <option value="inherit">Theo kiểu chữ của mẫu</option>
                   <optgroup label="Sans-serif · Hiện đại">
                     <option value="Inter, sans-serif">Inter</option><option value="Be Vietnam Pro, sans-serif">Be Vietnam Pro</option><option value="Montserrat, sans-serif">Montserrat</option><option value="Poppins, sans-serif">Poppins</option><option value="DM Sans, sans-serif">DM Sans</option><option value="Nunito Sans, sans-serif">Nunito Sans</option><option value="Roboto, sans-serif">Roboto</option><option value="Lato, sans-serif">Lato</option><option value="Arial, sans-serif">Arial</option>
                   </optgroup>
                   <optgroup label="Serif · Cổ điển">
                     <option value="Lora, serif">Lora</option><option value="Playfair Display, serif">Playfair Display</option><option value="Cormorant Garamond, serif">Cormorant Garamond</option><option value="Merriweather, serif">Merriweather</option><option value="Noto Serif, serif">Noto Serif</option><option value="Libre Baskerville, serif">Libre Baskerville</option><option value="Bodoni Moda, serif">Bodoni Moda</option><option value="DM Serif Display, serif">DM Serif Display</option><option value="Georgia, serif">Georgia</option><option value="Times New Roman, serif">Times New Roman</option>
                   </optgroup>
                   <optgroup label="Khác"><option value="Dancing Script, cursive">Dancing Script</option><option value="Great Vibes, cursive">Great Vibes</option><option value="Parisienne, cursive">Parisienne</option><option value="Sacramento, cursive">Sacramento</option><option value="Courier New, monospace">Courier New</option></optgroup>
                    {customFonts.length>0&&<optgroup label="Phông chữ của bạn">{customFonts.map(font=><option key={font.id} value={'"'+font.family+'", cursive'}>{font.name}</option>)}</optgroup>}
                 </select>
                 <label>Độ đậm chữ</label>
                 <select value={editorFontWeight} onChange={e=>updateSelectedTextStyle({fontWeight:e.target.value})}><option value="300">Mỏng</option><option value="400">Thường</option><option value="500">Vừa</option><option value="600">Đậm vừa</option><option value="700">Đậm</option></select>
                 <label>Căn chữ theo chiều ngang</label>
                 <select value={textAlign} onChange={e=>updateSelectedTextStyle({textAlign:e.target.value as "left"|"center"|"right"})}><option value="left">Trái</option><option value="center">Giữa</option><option value="right">Phải</option></select>
                 {selectedCanvasItem?.key.startsWith("custom-text-") && <>
                   <label>Căn chữ theo chiều dọc</label>
                   <select value={canvasTextStyles[selectedCanvasItem.key]?.verticalAlign||"top"} onChange={e=>updateSelectedTextStyle({verticalAlign:e.target.value as "top"|"middle"|"bottom"})}><option value="top">Trên</option><option value="middle">Giữa</option><option value="bottom">Dưới</option></select>
                 </>}
                 <div className="text-format-toggle-row"><button type="button" className={editorItalic?"is-active":""} onClick={()=>updateSelectedTextStyle({italic:!editorItalic})} aria-pressed={editorItalic}><i>I</i> Nghiêng</button><button type="button" className={editorUnderline?"is-active":""} onClick={()=>updateSelectedTextStyle({underline:!editorUnderline})} aria-pressed={editorUnderline}><u>U</u> Gạch chân</button></div>
                 <label>Độ trong suốt · {Math.round((canvasTextStyles[selectedCanvasItem?.key||""]?.opacity??1)*100)}%</label>
                 <input type="range" min="0.1" max="1" step="0.05" value={canvasTextStyles[selectedCanvasItem?.key||""]?.opacity??1} onChange={e=>updateSelectedTextStyle({opacity:Number(e.target.value)})}/>
                 <label>Khoảng cách dòng · {editorLineHeight.toFixed(1)}</label><input type="range" min="1" max="2.5" step="0.1" value={editorLineHeight} onChange={e=>updateSelectedTextStyle({lineHeight:Number(e.target.value)})}/>
                 <label>Giãn cách ký tự · {editorLetterSpacing.toFixed(1)}px</label><input type="range" min="-1" max="8" step="0.5" value={editorLetterSpacing} onChange={e=>updateSelectedTextStyle({letterSpacing:Number(e.target.value)})}/>
               </section></>}
              
              {activeTool === "graphics" && <><section className="graphic-library"><header className="graphic-library-heading"><span>STICKER & DECORATION LIBRARY</span><h3>Đồ họa</h3><p>Bấm hoặc kéo vào thiệp để thêm. Chọn sticker trên canvas để di chuyển, xoay và sắp xếp lớp.</p><b>{insertedGraphics.length} sticker đã chèn</b></header><div className="graphic-library-filters"><input type="search" value={graphicSearch} onChange={e=>setGraphicSearch(e.target.value)} placeholder="Tìm sticker theo tên hoặc ký tự..." aria-label="Tìm sticker"/><button type="button" className={graphicFavoritesOnly?"active":""} onClick={()=>setGraphicFavoritesOnly(value=>!value)}>{graphicFavoritesOnly?"★ Đang xem yêu thích":"☆ Chỉ xem yêu thích"}</button><span>{GRAPHIC_STICKERS.filter(item=>(!graphicFavoritesOnly||favoriteGraphicIds.includes(item.id))&&(!graphicSearch.trim()||(item.name+" "+item.glyph+" "+item.category).toLocaleLowerCase().includes(graphicSearch.trim().toLocaleLowerCase()))).length} kết quả</span></div><nav className="graphic-category-tabs" aria-label="Danh mục đồ họa">{GRAPHIC_CATEGORIES.map(category=><button type="button" key={category} className={graphicCategory===category?"active":""} onClick={()=>setGraphicCategory(category)}>{category}</button>)}</nav>{(graphicCategory==="Tất cả"?GRAPHIC_CATEGORIES.filter((category):category is GraphicCategory=>category!=="Tất cả"): [graphicCategory]).map(category=>{const items=GRAPHIC_STICKERS.filter(item=>item.category===category&&(!graphicFavoritesOnly||favoriteGraphicIds.includes(item.id))&&(!graphicSearch.trim()||(item.name+" "+item.glyph+" "+item.category).toLocaleLowerCase().includes(graphicSearch.trim().toLocaleLowerCase())));const expanded=expandedGraphicCategories.includes(category)||graphicCategory!=="Tất cả";const visible=expanded?items:items.slice(0,3);return <section className="graphic-category-section" key={category}><header><b>{category}</b><span>{items.length} mẫu</span></header><div className="graphic-sticker-grid">{visible.map(sticker=><button type="button" draggable onDragStart={event=>{event.dataTransfer.setData("application/cart-graphic",sticker.id);event.dataTransfer.effectAllowed="copy";}} onClick={()=>insertGraphic(sticker.id)} key={sticker.id} title={"Thêm "+sticker.name} className={"graphic-sticker-tile graphic-style-"+sticker.style}><span style={{color:sticker.color}}>{sticker.glyph}</span><small>{sticker.name}</small><span className="graphic-favorite-toggle" role="button" tabIndex={0} aria-label={favoriteGraphicIds.includes(sticker.id)?"Bỏ yêu thích":"Thêm yêu thích"} onClick={event=>{event.stopPropagation();setFavoriteGraphicIds(old=>old.includes(sticker.id)?old.filter(id=>id!==sticker.id):[...old,sticker.id]);}} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.stopPropagation();setFavoriteGraphicIds(old=>old.includes(sticker.id)?old.filter(id=>id!==sticker.id):[...old,sticker.id]);}}}>{favoriteGraphicIds.includes(sticker.id)?"★":"☆"}</span></button>)}</div>{items.length>3&&graphicCategory==="Tất cả"&&!graphicSearch.trim()&&!graphicFavoritesOnly&&<button type="button" className="graphic-see-all" onClick={()=>setExpandedGraphicCategories(old=>old.includes(category)?old.filter(item=>item!==category):[...old,category])}>{expanded?"Thu gọn":"Xem tất cả"} {expanded?"↑":"→"}</button>}</section>})}{graphicCategory==="Tất cả"&&graphicSearch.trim()===""&&graphicFavoritesOnly&&GRAPHIC_STICKERS.every(item=>!favoriteGraphicIds.includes(item.id))&&<p className="graphic-library-notice">Bạn chưa lưu sticker yêu thích nào. Nhấn ☆ trên sticker để lưu nhanh.</p>}{GRAPHIC_CATEGORIES.every(category=>GRAPHIC_STICKERS.filter(item=>item.category===category&&(!graphicFavoritesOnly||favoriteGraphicIds.includes(item.id))&&(!graphicSearch.trim()||(item.name+" "+item.glyph+" "+item.category).toLocaleLowerCase().includes(graphicSearch.trim().toLocaleLowerCase()))).length===0)&&<p className="graphic-library-notice">Không tìm thấy sticker phù hợp. Thử từ khóa hoặc danh mục khác.</p>}{graphicNotice&&<p className="graphic-library-notice">{graphicNotice}</p>}{selectedCanvasItem?.kind==="graphic"&&<div className="graphic-selection-tools"><b>STICKER ĐANG CHỌN</b><span>{selectedCanvasItem.label}</span><div className="graphic-palette-picker"><b>BẢNG MÀU GỢI Ý</b>{GRAPHIC_COLOR_PALETTES.map(palette=><div className="graphic-palette-row" key={palette.name}><span>{palette.name}</span><div>{palette.colors.map(color=><button type="button" key={color} title={palette.name+" · "+color} aria-label={"Áp dụng màu "+color} style={{backgroundColor:color}} onClick={()=>{pushCanvasHistory();setCanvasGraphicColors(old=>({...old,[selectedCanvasItem.key]:color}));}}/>)}</div></div>)}</div><label>Màu tùy chỉnh <input type="color" value={canvasGraphicColors[selectedCanvasItem.key]||GRAPHIC_STICKERS.find(item=>item.id===insertedGraphics.find(entry=>entry.id===selectedCanvasItem.key)?.stickerId)?.color||"#c58b68"} onChange={e=>{pushCanvasHistory();setCanvasGraphicColors(old=>({...old,[selectedCanvasItem.key]:e.target.value}));}}/></label><label>Kích thước · {(canvasGraphicSizes[selectedCanvasItem.key]||44)}px<input type="range" min="18" max="140" value={canvasGraphicSizes[selectedCanvasItem.key]||44} onPointerDown={()=>pushCanvasHistory()} onChange={e=>setCanvasGraphicSizes(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/></label><label>Vị trí ngang · {(canvasPositions[selectedCanvasItem.key]?.x||0)}px<input type="range" min="-500" max="500" value={canvasPositions[selectedCanvasItem.key]?.x||0} onPointerDown={()=>pushCanvasHistory()} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{...(old[selectedCanvasItem.key]||{x:0,y:0}),x:Number(e.target.value)}}))}/></label><label>Vị trí dọc · {(canvasPositions[selectedCanvasItem.key]?.y||0)}px<input type="range" min="-800" max="800" value={canvasPositions[selectedCanvasItem.key]?.y||0} onPointerDown={()=>pushCanvasHistory()} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{...(old[selectedCanvasItem.key]||{x:0,y:0}),y:Number(e.target.value)}}))}/></label><label>Góc xoay · {canvasRotations[selectedCanvasItem.key]||0}°<input type="range" min="-180" max="180" value={canvasRotations[selectedCanvasItem.key]||0} onPointerDown={() => pushCanvasHistory()} onChange={e=>setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/></label><div className="canvas-layer-actions"><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)}))}>Đưa lên trước ↑</button><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)}))}>Đưa ra sau ↓</button><button type="button" onClick={()=>{pushCanvasHistory();setInsertedGraphics(old=>old.filter(item=>item.id!==selectedCanvasItem.key));setSelectedCanvasItem(null);}}>Xóa sticker</button></div></div>}</section><section className="image-design-controls"><b>HÌNH & KHUNG</b><label>Kiểu khung nội dung</label><select value={editorShape} onChange={e=>setEditorShape(e.target.value)}><option value="rounded">Bo góc</option><option value="circle">Viền tròn</option><option value="double">Viền kép</option><option value="none">Không khung</option></select></section>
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
              {activeTool === "shapes" && <section className="canvas-shape-library"><header><span>CANVAS ELEMENTS</span><h3>Hình dạng</h3><p>Chạm để thêm vào thiệp. Sau khi chèn, chọn hình để đổi màu, kích thước, xoay và sắp xếp lớp.</p></header><div className="shape-library-list">{([{type:"line",label:"Đường kẻ",icon:"━",hint:"Phân tách nội dung"},{type:"rectangle",label:"Hình chữ nhật",icon:"▭",hint:"Khung nền / banner"},{type:"square",label:"Hình vuông",icon:"□",hint:"Huy hiệu / khung ảnh"},{type:"circle",label:"Hình tròn",icon:"○",hint:"Avatar / dấu mốc"},{type:"triangle",label:"Tam giác",icon:"△",hint:"Điểm nhấn hình học"},{type:"star",label:"Ngôi sao",icon:"☆",hint:"Trang trí nổi bật"},{type:"heart",label:"Trái tim",icon:"♡",hint:"Chủ đề tình yêu"},{type:"diamond",label:"Hình thoi",icon:"◇",hint:"Khung trang trí"},{type:"hexagon",label:"Lục giác",icon:"⬡",hint:"Nhãn / huy hiệu"},{type:"pentagon",label:"Ngũ giác",icon:"⬠",hint:"Hình trang trí"},{type:"arrow",label:"Mũi tên",icon:"➜",hint:"Chỉ dẫn nội dung"}] as const).map(item=><button type="button" key={item.type} onClick={()=>insertCanvasShape(item.type)}><span>{item.icon}</span><b>{item.label}</b><small>{item.hint}</small><i>＋</i></button>)}</div>{selectedCanvasItem?.kind==="shape"&&<div className="canvas-shape-inspector"><b>CHỈNH SỬA HÌNH ĐANG CHỌN</b><label>Màu hình <input type="color" value={shapeColor} onChange={e=>{setShapeColor(e.target.value);setCanvasShapes(old=>old.map(item=>item.id===selectedCanvasItem.key?{...item,color:e.target.value}:item));}}/></label><label>Chiều rộng · {shapeWidth}px <input type="range" min="20" max="520" value={shapeWidth} onPointerDown={() => pushCanvasHistory()} onChange={e=>{const value=Number(e.target.value);setShapeWidth(value);setCanvasShapes(old=>old.map(item=>item.id===selectedCanvasItem.key?{...item,width:value,...(item.type==="square"||item.type==="circle"||item.type==="star"||item.type==="heart"||item.type==="diamond"||item.type==="hexagon"||item.type==="pentagon"?{height:value}:{})}:item));if(canvasShapes.find(item=>item.id===selectedCanvasItem.key)?.type==="square"||canvasShapes.find(item=>item.id===selectedCanvasItem.key)?.type==="circle")setShapeHeight(value);}}/></label><label>Chiều cao · {shapeHeight}px <input type="range" min="2" max="360" value={shapeHeight} onPointerDown={() => pushCanvasHistory()} onChange={e=>{const value=Number(e.target.value);setShapeHeight(value);setCanvasShapes(old=>old.map(item=>item.id===selectedCanvasItem.key?{...item,height:value,...(item.type==="square"||item.type==="circle"||item.type==="star"||item.type==="heart"||item.type==="diamond"||item.type==="hexagon"||item.type==="pentagon"?{width:value}:{})}:item));if(canvasShapes.find(item=>item.id===selectedCanvasItem.key)?.type==="square"||canvasShapes.find(item=>item.id===selectedCanvasItem.key)?.type==="circle")setShapeWidth(value);}}/></label><label>Vị trí ngang · {(canvasPositions[selectedCanvasItem.key]?.x||0)}px<input type="range" min="-500" max="500" value={canvasPositions[selectedCanvasItem.key]?.x||0} onPointerDown={()=>pushCanvasHistory()} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{...(old[selectedCanvasItem.key]||{x:0,y:0}),x:Number(e.target.value)}}))}/></label><label>Vị trí dọc · {(canvasPositions[selectedCanvasItem.key]?.y||0)}px<input type="range" min="-800" max="800" value={canvasPositions[selectedCanvasItem.key]?.y||0} onPointerDown={()=>pushCanvasHistory()} onChange={e=>setCanvasPositions(old=>({...old,[selectedCanvasItem.key]:{...(old[selectedCanvasItem.key]||{x:0,y:0}),y:Number(e.target.value)}}))}/></label><label>Góc xoay · {canvasRotations[selectedCanvasItem.key]||0}° <input type="range" min="-180" max="180" value={canvasRotations[selectedCanvasItem.key]||0} onChange={e=>setCanvasRotations(old=>({...old,[selectedCanvasItem.key]:Number(e.target.value)}))}/></label><div className="canvas-layer-actions"><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.min(999,(old[selectedCanvasItem.key]||1)+1)}))}>Đưa lên trước ↑</button><button type="button" onClick={()=>setCanvasLayers(old=>({...old,[selectedCanvasItem.key]:Math.max(0,(old[selectedCanvasItem.key]||1)-1)}))}>Đưa ra sau ↓</button><button type="button" onClick={()=>{pushCanvasHistory();setCanvasShapes(old=>old.filter(item=>item.id!==selectedCanvasItem.key));setSelectedCanvasItem(null);}}>Xóa hình</button></div></div>}{shapeNotice&&<p className="shape-library-notice">{shapeNotice}</p>}<small className="shape-library-foot">{canvasShapes.length} hình đã thêm · Tông kem, cam đất và nâu nhạt phù hợp thiệp cưới.</small></section>}
              {activeTool === "layers" && <CanvasLayerManager
                items={canvasLayerItems}
                selectedKey={selectedCanvasItem?.key || null}
                selectedKeys={selectedCanvasItems.map(item=>item.key)}
                onToggleSelection={(item) => setSelectedCanvasItems(current=>current.some(entry=>entry.key===item.key)?current.filter(entry=>entry.key!==item.key):[...current,item])}
                onRename={(key,name) => { pushCanvasHistory(); setCanvasLayerNames(current=>({...current,[key]:name})); }}
                groups={canvasGroups}
                groupNames={canvasGroupNames}
                onRenameGroup={(groupId,name)=>{pushCanvasHistory();setCanvasGroupNames(current=>({...current,[groupId]:name}));}}
                onCreateGroup={(keys)=>{if(keys.length<2)return;const groupId="group-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6);pushCanvasHistory();setCanvasGroups(current=>({...current,...Object.fromEntries(keys.map(key=>[key,groupId]))}));setCanvasGroupNames(current=>({...current,[groupId]:"Nhóm mới"}));}}
                onAssignToGroup={(keys,groupId)=>{if(!keys.length||!groupId)return;pushCanvasHistory();setCanvasGroups(current=>({...current,...Object.fromEntries(keys.map(key=>[key,groupId]))}));}}
                onRemoveFromGroup={(keys)=>{const removable=keys.filter(key=>canvasGroups[key]);if(!removable.length)return;pushCanvasHistory();setCanvasGroups(current=>Object.fromEntries(Object.entries(current).filter(([key])=>!removable.includes(key))));}}
                onMergeGroups={(sourceGroupId,targetGroupId)=>{if(!sourceGroupId||!targetGroupId||sourceGroupId===targetGroupId)return;pushCanvasHistory();setCanvasGroups(current=>Object.fromEntries(Object.entries(current).map(([key,groupId])=>[key,groupId===sourceGroupId?targetGroupId:groupId])));setCanvasGroupNames(current=>{const next={...current};delete next[sourceGroupId];return next;});}}
                onDuplicateGroup={(groupId,keys)=>duplicateCanvasGroup(groupId,keys)}
                onToggleGroupHidden={(groupId)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId);if(!members.length)return;const shouldHide=!members.every(item=>canvasHidden[item.key]);pushCanvasHistory();setCanvasHidden(current=>({...current,...Object.fromEntries(members.map(item=>[item.key,shouldHide]))}));}}
                onToggleGroupLocked={(groupId)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId);if(!members.length)return;const shouldLock=!members.every(item=>canvasLocked[item.key]);pushCanvasHistory();setCanvasLocked(current=>({...current,...Object.fromEntries(members.map(item=>[item.key,shouldLock]))}));}}
                onNudgeGroup={(groupId,dx,dy)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId);if(!members.length||members.some(item=>canvasLocked[item.key]))return;pushCanvasHistory();setCanvasPositions(current=>({...current,...Object.fromEntries(members.map(item=>{const position=current[item.key]||{x:0,y:0};return [item.key,{x:position.x+dx,y:position.y+dy}];}))}));}}
                onRotateGroup={(groupId,delta)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId);if(!members.length||members.some(item=>canvasLocked[item.key]))return;pushCanvasHistory();setCanvasRotations(current=>({...current,...Object.fromEntries(members.map(item=>[item.key,((current[item.key]||0)+delta+360)%360]))}));}}
                onResetGroup={(groupId)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId);if(!members.length||members.some(item=>canvasLocked[item.key]))return;pushCanvasHistory();const keys=members.map(item=>item.key);setCanvasPositions(current=>({...current,...Object.fromEntries(keys.map(key=>[key,{x:0,y:0}]))}));setCanvasRotations(current=>({...current,...Object.fromEntries(keys.map(key=>[key,0]))}));setCanvasGroupScales(current=>({...current,...Object.fromEntries(keys.map(key=>[key,1]))}));setCanvasGroupOpacities(current=>({...current,...Object.fromEntries(keys.map(key=>[key,1]))}));}}
                onSetGroupTextColor={(groupId,color)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId&&item.kind==="text");if(!members.length||members.some(item=>canvasLocked[item.key]))return;const card=previewScrollRef.current?.querySelector(".preview-card");if(!card)return;const updates:Record<string,CanvasTextStyle>={};members.forEach(item=>{const current=canvasTextStyles[item.key];if(current){updates[item.key]={...current,color};return;}const node=Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(element=>element.dataset.canvasEditKey===item.key);const style=node?window.getComputedStyle(node):null;updates[item.key]={fontSize:Math.max(10,Math.min(72,Math.round(parseFloat(style?.fontSize||"18")||18))),color,fontFamily:style?.fontFamily||"inherit",displayFont:editorDisplayFont,fontWeight:style?.fontWeight||"400",textAlign:(["left","center","right"].includes(style?.textAlign||"")?style!.textAlign:"center") as "left"|"center"|"right",verticalAlign:"top",lineHeight:Math.max(1,Math.min(2.5,parseFloat(style?.lineHeight||"24")/Math.max(1,parseFloat(style?.fontSize||"18")||18)||1.5)),letterSpacing:Math.max(-2,Math.min(12,parseFloat(style?.letterSpacing||"0")||0)),italic:style?.fontStyle==="italic",underline:!!style?.textDecorationLine.includes("underline"),opacity:Math.max(0,Math.min(1,Number(style?.opacity)||1))};});pushCanvasHistory();setCanvasTextStyles(current=>({...current,...updates}));setEditorTextColor(color);}}
                onSetGroupShapeColor={(groupId,color)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId&&item.kind==="shape");if(!members.length||members.some(item=>canvasLocked[item.key]))return;if(members.every(item=>canvasShapes.find(shape=>shape.id===item.key)?.color===color))return;pushCanvasHistory();setCanvasShapes(current=>current.map(shape=>members.some(item=>item.key===shape.id)?{...shape,color}:shape));}}
                onSetGroupGraphicColor={(groupId,color)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId&&item.kind==="graphic");if(!members.length||members.some(item=>canvasLocked[item.key]))return;pushCanvasHistory();setCanvasGraphicColors(current=>({...current,...Object.fromEntries(members.map(item=>[item.key,color]))}));}}
                onSetGroupBorder={(groupId,border)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId);if(!members.length||members.some(item=>canvasLocked[item.key]))return;pushCanvasHistory();setCanvasGroupBorders(current=>({...current,...Object.fromEntries(members.map(item=>[item.key,{...current[item.key],...border,style:border.style??current[item.key]?.style??"solid",radius:border.radius??current[item.key]?.radius??0,width:border.width??current[item.key]?.width??1,color:border.color||current[item.key]?.color||"#c49a57"}]))}));}}
                onSetGroupShadow={(groupId,shadow)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId);if(!members.length||members.some(item=>canvasLocked[item.key]))return;pushCanvasHistory();setCanvasGroupShadows(current=>({...current,...Object.fromEntries(members.map(item=>[item.key,{enabled:true,color:"#49372d",opacity:28,blur:14,spread:0,offsetX:0,offsetY:6,...current[item.key],...shadow}]))}));}}
                onSetGroupOpacity={(groupId,opacity)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId);if(!members.length||members.some(item=>canvasLocked[item.key]))return;const next=Math.max(.1,Math.min(1,opacity));if(members.every(item=>(canvasGroupOpacities[item.key]??1)===next))return;pushCanvasHistory();setCanvasGroupOpacities(current=>({...current,...Object.fromEntries(members.map(item=>[item.key,next]))}));}}
                onScaleGroup={(groupId,factor)=>{const members=canvasLayerItems.filter(item=>canvasGroups[item.key]===groupId);if(!members.length||members.some(item=>canvasLocked[item.key]))return;const card=previewScrollRef.current?.querySelector(".preview-card");if(!card)return;const entries=members.map(item=>({item,node:Array.from(card.querySelectorAll<HTMLElement>("[data-canvas-edit-key]")).find(node=>node.dataset.canvasEditKey===item.key)})).filter((entry):entry is {item:typeof members[number];node:HTMLElement}=>!!entry.node);if(!entries.length)return;const rects=entries.map(entry=>({key:entry.item.key,rect:entry.node.getBoundingClientRect(),position:canvasPositions[entry.item.key]||{x:0,y:0},scale:canvasGroupScales[entry.item.key]||1}));const left=Math.min(...rects.map(entry=>entry.rect.left)),right=Math.max(...rects.map(entry=>entry.rect.right)),top=Math.min(...rects.map(entry=>entry.rect.top)),bottom=Math.max(...rects.map(entry=>entry.rect.bottom));const centerX=(left+right)/2,centerY=(top+bottom)/2;pushCanvasHistory();setCanvasGroupScales(current=>({...current,...Object.fromEntries(rects.map(entry=>[entry.key,Math.max(.2,Math.min(4,entry.scale*factor))]))}));setCanvasPositions(current=>({...current,...Object.fromEntries(rects.map(entry=>[entry.key,{x:Math.round(entry.position.x+(entry.rect.left+entry.rect.width/2-centerX)*(factor-1)),y:Math.round(entry.position.y+(entry.rect.top+entry.rect.height/2-centerY)*(factor-1))}]))}));}}
                onMoveGroup={(groupId,direction)=>{const ordered=[...canvasLayerItems].sort((a,b)=>(canvasLayers[b.key]??1)-(canvasLayers[a.key]??1));const members=ordered.filter(item=>canvasGroups[item.key]===groupId);if(!members.length||members.some(item=>canvasLocked[item.key]))return;const memberKeys=new Set(members.map(item=>item.key));const firstIndex=ordered.findIndex(item=>memberKeys.has(item.key));const lastIndex=ordered.map(item=>item.key).reduce((last,key,index)=>memberKeys.has(key)?index:last,-1);const remaining=ordered.filter(item=>!memberKeys.has(item.key));let insertAt=0;if(direction===-1){const previous=ordered.slice(0,firstIndex).reverse().find(item=>!memberKeys.has(item.key));insertAt=previous?remaining.findIndex(item=>item.key===previous.key):0;}else{const next=ordered.slice(lastIndex+1).find(item=>!memberKeys.has(item.key));insertAt=next?remaining.findIndex(item=>item.key===next.key)+1:remaining.length;}const reordered=[...remaining.slice(0,insertAt),...members,...remaining.slice(insertAt)];if(reordered.every((item,index)=>item.key===ordered[index]?.key))return;pushCanvasHistory();setCanvasLayers(current=>({...current,...Object.fromEntries(reordered.map((item,index)=>[item.key,reordered.length-index]))}));}}
                onSelectGroup={(keys)=>{const selected=canvasLayerItems.filter(item=>keys.includes(item.key));setSelectedCanvasItems(selected);if(selected[0]){const card=previewScrollRef.current?.querySelector(".preview-card");const node=Array.from(card?.querySelectorAll("[data-canvas-edit-key]")||[]).find(element=>(element as HTMLElement).dataset.canvasEditKey===selected[0].key) as HTMLElement|undefined;if(node)selectCanvasElement(node,selected[0].key,selected[0].kind,true);}}}
                onReorder={(sourceKey,targetKey) => { if(canvasLocked[sourceKey]||canvasLocked[targetKey])return; const ordered=[...canvasLayerItems].sort((a,b)=>(canvasLayers[b.key]??1)-(canvasLayers[a.key]??1)); const from=ordered.findIndex(item=>item.key===sourceKey),to=ordered.findIndex(item=>item.key===targetKey); if(from<0||to<0)return; const [moved]=ordered.splice(from,1); ordered.splice(to,0,moved); pushCanvasHistory(); setCanvasLayers(current=>({...current,...Object.fromEntries(ordered.map((item,index)=>[item.key,ordered.length-index]))})); }}
                layers={canvasLayers}
                hidden={canvasHidden}
                locked={canvasLocked}
                onSelect={(item) => {
                  const card = previewScrollRef.current?.querySelector(".preview-card");
                  const node = Array.from(card?.querySelectorAll("[data-canvas-edit-key]") || []).find(
                    (element) => (element as HTMLElement).dataset.canvasEditKey === item.key,
                  ) as HTMLElement | undefined;
                  if (node) selectCanvasElement(node, item.key, item.kind);
                }}
                onToggleHidden={(key) => {
                  pushCanvasHistory();
                  setCanvasHidden((old) => ({ ...old, [key]: !old[key] }));
                }}
                onToggleLocked={(key) => {
                  pushCanvasHistory();
                  setCanvasLocked((old) => ({ ...old, [key]: !old[key] }));
                }}
                onMoveLayer={(key, direction) => {
                  pushCanvasHistory();
                  setCanvasLayers((old) => ({
                    ...old,
                    [key]: Math.max(0, (old[key] || 1) + direction),
                  }));
                }}
              />}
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
                   <div className="guest-table-toolbar"><b>PHẢN HỒI RSVP TRÊN THIẾT BỊ NÀY</b><span>{rsvpSubmissions.length} phản hồi đã đọc</span><button type="button" onClick={loadLocalRsvpSubmissions}>↻ Tải phản hồi</button><button type="button" onClick={exportLocalRsvpSubmissions}>↓ Xuất RSVP CSV</button></div>
                {rsvpSubmissions.length>0&&<><div className="guest-tracking-summary"><span><b>{rsvpSubmissions.filter(item=>item.reply==="yes").length}</b> Sẽ tham dự</span><span><b>{rsvpSubmissions.filter(item=>item.reply==="no").length}</b> Không tham dự</span><span><b>{rsvpSubmissions.filter(item=>item.message).length}</b> Có lời nhắn</span></div><div className="guest-table-wrap"><table className="guest-table"><thead><tr><th>Khách mời</th><th>Phản hồi</th><th>Lời nhắn</th><th>Thời gian</th><th>Nguồn</th></tr></thead><tbody>{rsvpSubmissions.map((item,index)=><tr key={item.createdAt+"-"+index}><td><b>{item.name}</b></td><td>{item.reply==="yes"?"Tham dự":item.reply==="no"?"Không tham dự":item.reply||"—"}</td><td>{item.message||"—"}</td><td>{item.createdAt?new Date(item.createdAt).toLocaleString("vi-VN"):"—"}</td><td>{item.source}</td></tr>)}</tbody></table></div></>}
                <p className="security-note">Chỉ đọc RSVP đã lưu trong localStorage của trình duyệt hiện tại; phản hồi từ thiết bị khách khác chưa tự đồng bộ nếu chưa có backend.</p>
                {guestRows.length>0&&<><label htmlFor="guest-greeting-preview">Xem thử lời chào theo tên khách</label><select id="guest-greeting-preview" value={previewGuestId || guestRows[0].id} onChange={e=>setPreviewGuestId(e.target.value)}>{guestRows.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select><p className="guest-greeting-preview">{personalizedGreeting(previewGuestName)}</p></>}
                 </div>
                {guestRows.length>0&&<>
                  <div className="guest-table-toolbar" style={{flexWrap:"wrap",gap:8}}>
                    <b>MỜI KHÁCH HÀNG LOẠT</b>
                    <span>{selectedGuestIds.length}/{guestRows.length} khách được chọn</span>
                    <button type="button" onClick={()=>setSelectedGuestIds(guestRows.map(guest=>guest.id))}>Chọn tất cả</button>
                    <button type="button" onClick={()=>setSelectedGuestIds([])} disabled={!selectedGuestIds.length}>Bỏ chọn</button>
                    <button type="button" onClick={()=>void copyBulkGuestInvitations()} disabled={!selectedGuestIds.length}>✉ Tạo & sao chép {selectedGuestIds.length||""} lời mời</button>
                    <button type="button" onClick={startGuestInviteQueue} disabled={!selectedGuestIds.some(id=>guestRows.some(guest=>guest.id===id&&guest.sentStatus!=="Đã gửi"))}>▶ Bắt đầu hàng đợi gửi</button>
                  </div>
                  <p className="guest-privacy-note">Mỗi khách sẽ nhận lời chào và mã xem trước riêng. Thao tác này chỉ tạo nội dung để bạn gửi thủ công, không tự gửi email/Zalo và không đánh dấu khách là đã gửi.</p>                  {guestInviteQueue.length>0&&<section className="guest-queue-panel" style={{border:"1px solid #e7d9d5",borderRadius:12,padding:14,margin:"12px 0",background:"#fffaf8"}}>
                    <div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"center",flexWrap:"wrap"}}>
                      <b>HÀNG ĐỢI GỬI LỜI MỜI</b>
                      <span>{Math.min(guestInviteQueueIndex+1,guestInviteQueue.length)} / {guestInviteQueue.length}</span>
                    </div>
                    {guestInviteQueueIndex<guestInviteQueue.length?(()=>{const current=guestRows.find(item=>item.id===guestInviteQueue[guestInviteQueueIndex]);return current?<><h4 style={{margin:"10px 0 4px"}}>{current.name}</h4><p>{personalizedGreeting(current.name)}</p><small>{current.email||current.phone||"Chưa có thông tin liên hệ"}</small><div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><button type="button" onClick={()=>void shareCurrentQueuedGuest()}>↗ Chia sẻ lời mời</button><button type="button" onClick={confirmQueuedGuestSent}>✓ Xác nhận đã gửi & tiếp theo</button><button type="button" onClick={skipQueuedGuest}>Bỏ qua khách này</button><button type="button" onClick={stopGuestInviteQueue}>Dừng hàng đợi</button></div></>:<p>Không tìm thấy khách hiện tại.</p>;})():<><b>Đã xử lý hết hàng đợi!</b><button type="button" onClick={stopGuestInviteQueue}>Đóng hàng đợi</button></>}
                    {guestInviteQueueNotice&&<p className="guest-privacy-note" role="status">{guestInviteQueueNotice}</p>}
                    <p className="guest-privacy-note">Mở trình chia sẻ hoặc sao chép nội dung không đồng nghĩa lời mời đã được gửi thành công. Chỉ nhấn Xác nhận đã gửi sau khi bạn hoàn tất gửi; Bỏ qua khách này sẽ giữ nguyên trạng thái.</p>
                  </section>}

                  <details className="guest-invite-history" style={{border:"1px solid #eadfda",borderRadius:12,padding:12,margin:"12px 0",background:"#fff"}}><summary style={{cursor:"pointer",fontWeight:700}}>LỊCH SỬ XỬ LÝ LỜI MỜI · {guestInviteHistory.length} hoạt động</summary>{guestInviteHistory.length?<div style={{maxHeight:260,overflowY:"auto",marginTop:10}}><ol style={{paddingLeft:22,margin:0}}>{guestInviteHistory.slice(0,100).map(entry=><li key={entry.id} style={{padding:"6px 0"}}><b>{entry.guestName}</b> · {entry.action==="queue-started"?"Thêm vào hàng đợi":entry.action==="share-opened"?"Mở trình chia sẻ":entry.action==="sent-confirmed"?"Xác nhận đã gửi":entry.action==="skipped"?"Bỏ qua":"Dừng hàng đợi"}<small style={{display:"block",opacity:.7}}>{new Date(entry.createdAt).toLocaleString("vi-VN")} · {entry.detail}</small></li>)}</ol></div>:<p className="guest-privacy-note">Chưa có hoạt động. Lịch sử sẽ được lưu cùng bản nháp hiện tại trên trình duyệt.</p>}</details>
                  <div className="guest-table-toolbar"><b>BẢNG PHÁT THIỆP & THEO DÕI KHÁCH MỜI</b><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button type="button" onClick={exportGuestAssignments}>↓ Xuất báo cáo CSV</button><button type="button" onClick={exportGuestInviteHistory}>↓ Xuất lịch sử CSV</button></div></div>
                   <div className="guest-tracking-summary"><span><b>{guestRows.filter(g=>g.sentStatus==="Đã gửi").length}</b> Đã gửi</span><span><b>{guestRows.filter(g=>g.openedStatus==="Đã mở").length}</b> Đã mở</span><span><b>{guestRows.filter(g=>g.rsvpStatus==="Tham dự").length}</b> Tham dự</span><span><b>{guestRows.filter(g=>g.rsvpStatus==="Không tham dự").length}</b> Không tham dự</span></div>
                  <div className="guest-table-wrap"><table className="guest-table"><thead><tr><th>Khách mời</th><th>Liên hệ</th><th>Nhóm</th><th>Mẫu thiệp dùng chung</th><th>Lời chào cá nhân hóa</th><th>Đường dẫn mở thiệp</th><th>Đã gửi</th><th>Đã mở</th><th>Xác nhận tham dự</th><th></th></tr></thead><tbody>
                    {guestRows.map(guest=><tr key={guest.id}><td><label style={{display:"inline-flex",alignItems:"center",gap:6}}><input type="checkbox" aria-label={"Chọn lời mời cho "+guest.name} checked={selectedGuestIds.includes(guest.id)} onChange={event=>setSelectedGuestIds(old=>event.target.checked?[...old.filter(id=>id!==guest.id),guest.id]:old.filter(id=>id!==guest.id))}/><b>{guest.name}</b></label></td><td>{guest.email||"—"}<small>{guest.phone}</small></td><td>{guest.group||"—"}</td><td><span className="guest-shared-template">{selected?.name || templates.find(t=>t.id===guest.templateId)?.name || guest.templateId}</span><small>Đồng bộ toàn bộ khách</small></td><td className="guest-greeting-cell">{personalizedGreeting(guest.name)}</td><td><span className="guest-link-pending">Link xem trước</span><small>Mã: {guest.inviteCode}</small><button type="button" className="guest-copy-link" onClick={()=>void copyGuestPreviewLink(guest)}>Sao chép link riêng</button></td><td><select aria-label={"Trạng thái gửi "+guest.name} value={guest.sentStatus} onChange={e=>setGuestRows(old=>old.map(item=>item.id===guest.id?{...item,sentStatus:e.target.value as GuestRecord["sentStatus"]}:item))}><option>Chưa gửi</option><option>Đã gửi</option></select></td><td><select aria-label={"Trạng thái mở "+guest.name} value={guest.openedStatus} onChange={e=>setGuestRows(old=>old.map(item=>item.id===guest.id?{...item,openedStatus:e.target.value as GuestRecord["openedStatus"]}:item))}><option>Chưa mở</option><option>Đã mở</option></select></td><td><select aria-label={"Xác nhận tham dự "+guest.name} value={guest.rsvpStatus} onChange={e=>setGuestRows(old=>old.map(item=>item.id===guest.id?{...item,rsvpStatus:e.target.value as GuestRecord["rsvpStatus"]}:item))}><option>Chưa phản hồi</option><option>Tham dự</option><option>Không tham dự</option></select></td><td><button type="button" className="guest-remove" aria-label={"Xóa "+guest.name} onClick={()=>setGuestRows(old=>old.filter(item=>item.id!==guest.id))}>×</button></td></tr>)}
                  </tbody></table></div>
                  <p className="guest-privacy-note">Mẫu thiệp được đồng bộ cho toàn bộ khách; mật mã cấu hình bên dưới cũng dùng chung. Các trạng thái gửi/mở/RSVP hiện có thể cập nhật thủ công và xuất báo cáo. Có thể tạo link xem trước kèm tên từng khách để kiểm tra lời chào cá nhân hóa; link này chưa phải thiệp công khai vì bản nháp vẫn lưu cục bộ. Theo dõi lượt mở và nhận RSVP từ điện thoại khách cần backend, cơ sở dữ liệu và trang thiệp công khai.</p>
                </>}
              </section>
              <div className="security-toggle"><div><b>Bảo vệ thiệp bằng mật mã</b><p>Khách cần nhập mật mã mới xem được thiệp.</p></div><input aria-label="Bật bảo vệ mật mã" type="checkbox" checked={passwordEnabled} onChange={(e) => setPasswordEnabled(e.target.checked)} /></div>
              {passwordEnabled && <><label htmlFor="inv-password">Mật mã (số hoặc chữ/ký tự)</label><input id="inv-password" type="password" autoComplete="new-password" placeholder="Nhập mật mã" value={password} onChange={(e) => setPassword(e.target.value)} /><label htmlFor="inv-hint">Gợi ý mật mã (không bắt buộc)</label><input id="inv-hint" placeholder="Ví dụ: ngày kỷ niệm của chúng tôi" value={hint} onChange={(e) => setHint(e.target.value)} /><p className="security-note">Mật mã và gợi ý này là cấu hình chung của sự kiện, áp dụng giống nhau cho toàn bộ khách trong bảng. Lưu ý: hiện mới lưu cấu hình ở bản nháp trên trình duyệt; cần backend để xác thực mật mã khi khách mở thiệp trên thiết bị khác.</p></>}
              </>}
              <div className="publish-preview-actions">
                <button className="primary full" onClick={shareInvitationPreview}>↗ Lưu bản nháp & chia sẻ phiên xem trước</button>
                <button className="primary full" onClick={exportInvitationPdf}>↓ In / Lưu thiệp thành PDF</button>
              </div>
              <p className="security-note">Chia sẻ hiện gửi đường dẫn phiên CART đang mở, không phải URL thiệp công khai. Bản nháp vẫn được lưu cục bộ trên trình duyệt; người nhận dùng thiết bị khác chưa thể mở đúng thiết kế. Muốn xuất bản công khai và tạo link riêng cho từng khách cần backend.</p>
              <p className="security-note">Bản hiện tại là trình tạo và xem trước phía trình duyệt; chức năng xuất bản đường dẫn, lưu dữ liệu và xác thực mật mã cần kết nối backend.</p>
            </div>
            <div className="preview-column">
              <div className="canvas-toolbar"><span>CANVAS · THIẾT KẾ TRỰC TIẾP</span><b>{selectedCanvasItem ? "Đang chọn: "+selectedCanvasItem.label : "Nhấp chữ/ảnh để chọn · nhấp đúp chữ để sửa · kéo để di chuyển"}</b><div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}><button type="button" onClick={()=>setSafeAreaVisible(value=>!value)} aria-pressed={safeAreaVisible}>{safeAreaVisible?"Ẩn vùng an toàn":"Hiện vùng an toàn"}</button><label style={{fontSize:12}}>Lề <select aria-label="Lề vùng an toàn" value={safeAreaMargin} onChange={event=>setSafeAreaMargin(Number(event.target.value))}><option value={5}>5%</option><option value={8}>8%</option><option value={10}>10%</option><option value={12}>12%</option></select></label><button type="button" onClick={moveSelectedCanvasIntoSafeArea} disabled={!(selectedCanvasItems.length?selectedCanvasItems:selectedCanvasItem?[selectedCanvasItem]:[]).some(item=>!canvasLocked[item.key])} title="Di chuyển vật thể đang chọn vào trong lề an toàn">Đưa vào vùng an toàn</button><button type="button" onClick={()=>alignSelectedCanvasToSafeEdge("left")} disabled={!(selectedCanvasItems.length?selectedCanvasItems:selectedCanvasItem?[selectedCanvasItem]:[]).some(item=>!canvasLocked[item.key])} title="Căn mép trái theo vùng an toàn">Lề trái</button><button type="button" onClick={()=>alignSelectedCanvasToSafeEdge("right")} disabled={!(selectedCanvasItems.length?selectedCanvasItems:selectedCanvasItem?[selectedCanvasItem]:[]).some(item=>!canvasLocked[item.key])} title="Căn mép phải theo vùng an toàn">Lề phải</button><button type="button" onClick={()=>alignSelectedCanvasToSafeEdge("top")} disabled={!(selectedCanvasItems.length?selectedCanvasItems:selectedCanvasItem?[selectedCanvasItem]:[]).some(item=>!canvasLocked[item.key])} title="Căn mép trên theo vùng an toàn">Lề trên</button><button type="button" onClick={()=>alignSelectedCanvasToSafeEdge("bottom")} disabled={!(selectedCanvasItems.length?selectedCanvasItems:selectedCanvasItem?[selectedCanvasItem]:[]).some(item=>!canvasLocked[item.key])} title="Căn mép dưới theo vùng an toàn">Lề dưới</button><button type="button" onClick={()=>alignSelectedCanvasToSafeCenter("horizontal")} disabled={!(selectedCanvasItems.length?selectedCanvasItems:selectedCanvasItem?[selectedCanvasItem]:[]).some(item=>!canvasLocked[item.key])} title="Căn tâm nhóm vật thể theo chiều ngang của vùng an toàn">Giữa ngang</button><button type="button" onClick={()=>alignSelectedCanvasToSafeCenter("vertical")} disabled={!(selectedCanvasItems.length?selectedCanvasItems:selectedCanvasItem?[selectedCanvasItem]:[]).some(item=>!canvasLocked[item.key])} title="Căn tâm nhóm vật thể theo chiều dọc của vùng an toàn">Giữa dọc</button><button type="button" onClick={()=>alignSelectedCanvasToSafeCenter("both")} disabled={!(selectedCanvasItems.length?selectedCanvasItems:selectedCanvasItem?[selectedCanvasItem]:[]).some(item=>!canvasLocked[item.key])} title="Căn giữa toàn bộ nhóm vật thể trong vùng an toàn">Giữa vùng an toàn</button></div></div>
              {selectedCanvasItems.length>1&&selectedCanvasItems.every(item=>item.kind==="text")&&<div className="canvas-multi-text-toolbar" role="toolbar" aria-label="Định dạng nhiều ô chữ">
                <strong>ĐỊNH DẠNG {selectedCanvasItems.length} Ô CHỮ</strong>
                <label>Cỡ chữ <input aria-label="Cỡ chữ cho các ô đang chọn" type="number" min="8" max="120" value={editorFontSize} onChange={e=>updateSelectedTextStyle({fontSize:Math.max(8,Math.min(120,Number(e.target.value)||8))})}/></label>
                <label>Màu chữ <input aria-label="Màu chữ cho các ô đang chọn" type="color" value={editorTextColor} onChange={e=>updateSelectedTextStyle({color:e.target.value})}/></label>
                <label>Độ đậm <select aria-label="Độ đậm cho các ô đang chọn" value={editorFontWeight} onChange={e=>updateSelectedTextStyle({fontWeight:e.target.value})}><option value="300">Mỏng</option><option value="400">Thường</option><option value="500">Vừa</option><option value="600">Đậm vừa</option><option value="700">Đậm</option></select></label>
                <label>Căn chữ <select aria-label="Căn chữ cho các ô đang chọn" value={textAlign} onChange={e=>updateSelectedTextStyle({textAlign:e.target.value as "left"|"center"|"right"})}><option value="left">Trái</option><option value="center">Giữa</option><option value="right">Phải</option></select></label>
                <button type="button" onClick={()=>updateSelectedTextStyle({italic:!editorItalic})} aria-pressed={editorItalic}>Nghiêng</button>
                <button type="button" onClick={()=>updateSelectedTextStyle({underline:!editorUnderline})} aria-pressed={editorUnderline}>Gạch chân</button>
              </div>}
              {selectedCanvasItems.length>1&&<div className="canvas-multi-toolbar" role="toolbar" aria-label="Căn chỉnh các đối tượng đã chọn"><b>{selectedCanvasItems.length} đối tượng đang chọn</b><span>Căn chỉnh:</span><button type="button" onClick={()=>alignSelectedCanvasItems("left")}>Trái</button><button type="button" onClick={()=>alignSelectedCanvasItems("center")}>Giữa ngang</button><button type="button" onClick={()=>alignSelectedCanvasItems("right")}>Phải</button><button type="button" onClick={()=>alignSelectedCanvasItems("top")}>Trên</button><button type="button" onClick={()=>alignSelectedCanvasItems("middle")}>Giữa dọc</button><button type="button" onClick={()=>alignSelectedCanvasItems("bottom")}>Dưới</button><button type="button" onClick={groupSelectedCanvasItems} disabled={selectedCanvasItems.length<2}>Nhóm</button><button type="button" onClick={()=>scaleSelectedCanvasGroup(.9)} disabled={selectedCanvasItems.length<2}>Thu nhỏ nhóm</button><button type="button" onClick={()=>scaleSelectedCanvasGroup(1.1)} disabled={selectedCanvasItems.length<2}>Phóng to nhóm</button><button type="button" onClick={ungroupSelectedCanvasItems} disabled={!selectedCanvasItems.some(item=>canvasGroups[item.key])}>Tách nhóm</button><span>Phân bố:</span><button type="button" onClick={()=>distributeSelectedCanvasItems("horizontal")} disabled={selectedCanvasItems.length<3}>Ngang đều</button><button type="button" onClick={()=>distributeSelectedCanvasItems("vertical")} disabled={selectedCanvasItems.length<3}>Dọc đều</button><button type="button" onClick={()=>distributeSelectedCanvasCenters("horizontal")} disabled={selectedCanvasItems.length<3||selectedCanvasItems.some(item=>canvasLocked[item.key])}>Tâm ngang</button><button type="button" onClick={()=>distributeSelectedCanvasCenters("vertical")} disabled={selectedCanvasItems.length<3||selectedCanvasItems.some(item=>canvasLocked[item.key])}>Tâm dọc</button><button type="button" onClick={toggleSelectedCanvasLocks}>{selectedCanvasItems.every(item=>canvasLocked[item.key])?"Mở khóa nhóm":"Khóa nhóm"}</button><button type="button" className="canvas-multi-clear" onClick={()=>{setSelectedCanvasItems(selectedCanvasItem?[selectedCanvasItem]:[]);}}>Bỏ chọn nhiều</button></div>}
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
              <div onClick={handleCanvasClick} onDoubleClick={handleCanvasDoubleClick} onInput={handleCanvasInput} onBlur={handleCanvasBlur} onPointerDown={handleCanvasPointerDown} onPointerMove={handleCanvasPointerMove} onPointerUp={handleCanvasPointerUp} onPointerCancel={handleCanvasPointerUp} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();const widgetId=event.dataTransfer.getData("application/cart-widget");const blockId=event.dataTransfer.getData("application/cart-block");const graphicId=event.dataTransfer.getData("application/cart-graphic");if(widgetId)insertInvitationWidget(widgetId);else if(blockId)insertInvitationBlock(blockId);else if(graphicId)insertGraphic(graphicId,{x:event.clientX,y:event.clientY});}} className={"preview-card design design-" + (selected.category === "event" ? selected.style % 60 : selected.category === "anniversary" ? selected.style % 132 : selected.style % 36) + " layout-" + layoutMode + " category-preview-" + selected.category + (selected.category === "graduation" ? " graduation-style-" + (selected.style % 48) + " graduation-layout-" + graduationLayout : "") + " presentation-" + weddingMode + (selected.category === "wedding" ? " wedding-" + weddingMode + " wedding-skin-w" + String(selected.style + 1).padStart(2,"0") + "" : "") + (selected.category === "birthday" ? " birthday-skin-b" + String(selected.style + 1).padStart(2,"0") : "") + (selected.category === "anniversary" ? " anniversary-skin-a" + String(selected.style + 1).padStart(2,"0") : "") + (selected.category === "event" ? " event-skin-e" + String(selected.style + 1).padStart(2,"0") : "") + (selected.category === "congratulations" ? " congratulations-skin-c" + String(selected.style + (selected.style >= 24 ? 13 : 1)).padStart(2,"0") : "") + (selected.category === "graduation" ? " graduation-skin-" + (selected.style % 8) : "") + (previewOpened ? " is-opened" : "") + " scroll-reveal-auto" + ((Object.values(values).some(value=>value.trim().length>0)||customCanvasObjects.length>0||insertedGraphics.length>0||insertedBlocks.length>0||insertedWidgets.length>0||canvasShapes.length>0) ? "" : " is-empty-canvas") + " image-frame-" + imageFrameStyle + " image-tilt-" + imageTilt + " image-arrangement-" + imageArrangement + " shape-" + editorShape} style={{ "--paper": editorBackground, "--paper-image": backgroundImage ? `url("${backgroundImage}")` : "none", "--editor-font-size": editorFontSize + "px", "--editor-text-color": editorTextColor, "--editor-font-family": editorFontFamily, "--editor-display-font": editorDisplayFont, "--editor-font-weight": editorFontWeight, "--editor-background": editorBackground, "--ink": palettes[selected.style % palettes.length][1], "--category-accent": palettes[selected.style % palettes.length][1], "--font-scale": fontScale, "--image-shift-x": imageOffsetX + "px", "--image-shift-y": imageOffsetY + "px", ...Object.fromEntries(Object.entries(invitationTextStyles).flatMap(([key,style])=>[[`--text-${key}-font-family`,style.fontFamily],[`--text-${key}-color`,style.color],[`--text-${key}-size`,style.fontSize+"px"],[`--text-${key}-weight`,style.fontWeight],[`--text-${key}-align`,style.textAlign]])), textAlign } as CSSVars}>{safeAreaVisible&&<div aria-hidden="true" style={{position:"absolute",inset:safeAreaMargin+"%",border:"1px dashed rgba(218,74,112,.9)",outline:"1px solid rgba(255,255,255,.75)",pointerEvents:"none",zIndex:9998,boxSizing:"border-box"}}><span style={{position:"absolute",top:4,left:6,fontSize:10,letterSpacing:1,color:"#b64c69",background:"rgba(255,255,255,.82)",padding:"2px 5px",borderRadius:3}}>VÙNG AN TOÀN · {safeAreaMargin}%</span></div>}<div className="editor-decoration-overlay" aria-hidden="true">{editorDecoration}</div>
                    {customCanvasObjects.map(object=>object.kind==="text"
                      ? <div key={object.id} data-canvas-edit-key={object.id} className="custom-canvas-text" style={{position:"absolute",left:"50%",top:"50%",transform:"translate(-50%,-50%)",width:canvasElementSizes[object.id]?.width||280,minHeight:canvasElementSizes[object.id]?.height||80,boxSizing:"border-box",display:"flex",flexDirection:"column",justifyContent:canvasTextStyles[object.id]?.verticalAlign==="middle"?"center":canvasTextStyles[object.id]?.verticalAlign==="bottom"?"flex-end":"flex-start",fontSize:canvasTextStyles[object.id]?.fontSize,color:canvasTextStyles[object.id]?.color,fontFamily:canvasTextStyles[object.id]?.fontFamily,fontWeight:canvasTextStyles[object.id]?.fontWeight,textAlign:canvasTextStyles[object.id]?.textAlign,lineHeight:canvasTextStyles[object.id]?.lineHeight,letterSpacing:canvasTextStyles[object.id]?.letterSpacing,opacity:canvasTextStyles[object.id]?.opacity,fontStyle:canvasTextStyles[object.id]?.italic?"italic":"normal",textDecoration:canvasTextStyles[object.id]?.underline?"underline":"none",zIndex:canvasLayers[object.id]||3}}>{object.content}</div>
                      : object.kind==="video"
                        ? <video key={object.id} data-canvas-edit-key={object.id} className="custom-canvas-video" src={object.content} controls playsInline preload="metadata" style={{position:"absolute",left:"50%",top:"50%",transform:"translate(-50%,-50%)",width:canvasElementSizes[object.id]?.width||360,height:canvasElementSizes[object.id]?.height||203,objectFit:"cover",zIndex:canvasLayers[object.id]||3}}/>
                        : <img key={object.id} data-canvas-edit-key={object.id} className="custom-canvas-image" src={object.content} alt="Ảnh được thêm" style={{position:"absolute",left:"50%",top:"50%",transform:"translate(-50%,-50%)",width:canvasElementSizes[object.id]?.width||280,height:canvasElementSizes[object.id]?.height||180,objectFit:"cover",zIndex:canvasLayers[object.id]||3,borderRadius:(canvasImageFrames[object.id]||"square")==="rounded"?"18px":canvasImageFrames[object.id]==="circle"?"50%":canvasImageFrames[object.id]==="arch"?"50% 50% 0 0":"0",clipPath:canvasImageFrames[object.id]==="diamond"?"polygon(50% 0,100% 50%,50% 100%,0 50%)":"none"}} />)}<button type="button" className={"preview-autoscroll-control "+(autoScroll?"is-playing":"")} aria-label={autoScroll?"Tạm dừng tự động cuộn":"Bắt đầu tự động cuộn"} onClick={()=>{setWeddingMode("vertical");setAutoScroll(v=>!v);}}>{autoScroll?"Ⅱ":"▶"} <span>{autoScroll?"Tạm dừng":"Tự động lướt"}</span></button>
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
                      {(values.venue || values.venueName) && <section className="generic-invitation-map"><span>LOCATION</span><h3>{values.venueName || "Địa điểm tổ chức"}</h3><p>{values.venue}</p><iframe className="invitation-map-embed" title="Bản đồ địa điểm tổ chức" loading="lazy" src={"https://www.google.com/maps?q="+encodeURIComponent([values.venueName,values.venue].filter(Boolean).join(", "))+"&output=embed"}/></section>}
                       {values.photo && selected.category !== "anniversary" && <img className="category-inside-photo" src={values.photo} alt="Ảnh minh họa thiệp mời" />}
                      {supplementalPhotos.length > 0 && <section className="extra-album-preview"><span>ẢNH BỔ SUNG</span><h3>Những khoảnh khắc đáng nhớ</h3><div className="birthday-gallery">{supplementalPhotos.map((src,index)=><figure key={"extra-photo-"+index}><img src={src} alt={"Ảnh "+(index+1)}/><figcaption>Ảnh {index+1}</figcaption></figure>)}</div></section>}
                      {selected.category !== "anniversary" && <div className="category-inside-footer"><span>WITH JOY & GRATITUDE</span><b>{values.host || selectedCategory.defaultHost}</b><small>MADE WITH CART ✦</small></div>}
                    </>}
                    </InvitationContentPages>
                    {insertedWidgets.map((entry,index)=>{const widget=INVITATION_WIDGETS.find(item=>item.id===entry.widgetId);if(!widget)return null;const dateValue=values.date||"";const eventDate=dateValue?new Date(dateValue+"T"+(values.time||"00:00")+":00"):null;const validDate=!!eventDate&&!Number.isNaN(eventDate.getTime());const remaining=validDate?Math.max(0,eventDate!.getTime()-countdownNow):0;const days=Math.floor(remaining/86400000),hours=Math.floor(remaining%86400000/3600000),minutes=Math.floor(remaining%3600000/60000),seconds=Math.floor(remaining%60000/1000);const mapQuery=values.venue||values.venueName||"";const mapHref=values.mapUrl||"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(mapQuery);const youtubeId=(values.videoUrl||"").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/)?.[1];const phone=values.contactPhone||values.phone||"";const photos=(values.gallery||"").split(",").map((v:string)=>v.trim()).filter(Boolean);const slide=widgetSlideIndex[entry.instanceId]||0;const guestParam=typeof window!=="undefined"?new URLSearchParams(window.location.search).get("guest")||new URLSearchParams(window.location.search).get("to"):"";return <section key={entry.instanceId} className={"inserted-invitation-widget widget-"+widget.id} data-canvas-edit-key={"__widget:"+entry.instanceId}><button type="button" className="inserted-widget-remove" onClick={()=>{pushCanvasHistory();setInsertedWidgets(current=>current.filter(item=>item.instanceId!==entry.instanceId));}} aria-label={"Xóa "+widget.name}>×</button><span data-canvas-edit-key={"__part:widget:"+entry.instanceId+":kicker"} className="inserted-widget-kicker">{widget.category} · {String(index+1).padStart(2,"0")}</span><h3 data-canvas-edit-key={"__part:widget:"+entry.instanceId+":heading"}>{widget.name}</h3>
                    {widget.id==="calendar"&&<div data-canvas-edit-key={"__part:widget:"+entry.instanceId+":calendar"} className="widget-calendar"><b>{validDate?eventDate!.toLocaleDateString("vi-VN",{month:"long",year:"numeric"}):"Lịch ngày cưới"}</b><div className="widget-calendar-days">{["T2","T3","T4","T5","T6","T7","CN"].map(d=><small key={d}>{d}</small>)}{Array.from({length:validDate?(new Date(eventDate!.getFullYear(),eventDate!.getMonth(),1).getDay()+6)%7:0},(_,i)=><i key={"blank"+i}/>)}{Array.from({length:validDate?new Date(eventDate!.getFullYear(),eventDate!.getMonth()+1,0).getDate():31},(_,i)=><span key={i} className={validDate&&i+1===eventDate!.getDate()?"is-wedding-day":""}>{i+1}</span>)}</div></div>}
                    {widget.id==="countdown"&&<div data-canvas-edit-key={"__part:widget:"+entry.instanceId+":countdown"} className="widget-countdown">{[["Ngày",days],["Giờ",hours],["Phút",minutes],["Giây",seconds]].map(([label,value])=><div key={String(label)}><b>{String(value).padStart(2,"0")}</b><small>{label}</small></div>)}</div>}
                    {widget.id==="map"&&<><p data-canvas-edit-key={"__part:widget:"+entry.instanceId+":description"}>{values.venueName||values.venue||"Vui lòng cập nhật địa điểm tổ chức"}</p>{mapQuery&&<iframe className="widget-map-embed" title="Bản đồ địa điểm tổ chức" loading="lazy" src={"https://www.google.com/maps?q="+encodeURIComponent(mapQuery)+"&output=embed"}/>}<a href={mapHref} target="_blank" rel="noreferrer">⌖ Mở trong Maps ↗</a></>}
                    {widget.id==="reminder"&&<><p data-canvas-edit-key={"__part:widget:"+entry.instanceId+":description"}>Đừng quên chung vui cùng {values.bride||"cô dâu"} & {values.groom||"chú rể"}.</p><a target="_blank" rel="noreferrer" href={"https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent("Đám cưới "+(values.bride||"")+" & "+(values.groom||""))+"&dates="+(validDate?eventDate!.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"")+"/"+new Date(eventDate!.getTime()+2*3600000).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""):"")+"&location="+encodeURIComponent(values.venue||"")}>＋ Lưu vào Google Calendar</a></>}
                    {widget.id==="timeline"&&<ol className="widget-timeline">{(values.timeline||"17:00 | Đón khách\n17:30 | Khai tiệc\n19:00 | Văn nghệ\n21:00 | Tiễn khách").split(/\r?\n/).filter(Boolean).map((line:string,i:number)=>{const parts=line.split("|");return <li key={i}><b>{(parts[0]||"").trim()}</b><span>{(parts.slice(1).join("|")||"Sự kiện").trim()}</span></li>;})}</ol>}
                    {widget.id==="call"&&<><p data-canvas-edit-key={"__part:widget:"+entry.instanceId+":description"}>{values.contactName||"Liên hệ gia đình"}</p>{phone?<a href={"tel:"+phone}>☎ Gọi ngay {phone}</a>:<span>Thêm số điện thoại liên hệ trong phần thông tin thiệp.</span>}</>}
                    {widget.id==="rsvp"&&<form className="widget-rsvp" onSubmit={event=>{event.preventDefault();setRsvpReply("Cảm ơn bạn! Phản hồi tham dự đã được ghi nhận trên bản xem trước.");}}><input required value={rsvpGuestName} onChange={e=>setRsvpGuestName(e.target.value)} placeholder="Họ và tên khách mời"/><select value={rsvpReply.startsWith("Tham dự")?"yes":rsvpReply.startsWith("Không")?"no":""} onChange={e=>setRsvpReply(e.target.value==="yes"?"Tham dự":"Không tham dự")} required><option value="">Bạn sẽ tham dự chứ?</option><option value="yes">Có, tôi sẽ tham dự</option><option value="no">Rất tiếc, tôi không thể</option></select><button type="submit">Gửi xác nhận</button>{rsvpReply.startsWith("Cảm ơn")&&<small>{rsvpReply}</small>}</form>}
                    {widget.id==="custom-form"&&<form className="widget-rsvp" onSubmit={e=>{e.preventDefault();setWidgetNotice("Đã ghi nhận câu trả lời xem trước: "+customWidgetAnswer);}}><label>Bạn muốn gửi lời nhắn hoặc yêu cầu gì cho cô dâu chú rể?</label><textarea value={customWidgetAnswer} onChange={e=>setCustomWidgetAnswer(e.target.value)} placeholder="Nhập câu trả lời..."/><button type="submit">Gửi câu trả lời</button></form>}
                    {widget.id==="guest-name"&&<p data-canvas-edit-key={"__part:widget:"+entry.instanceId+":description"} className="widget-guest-greeting">Trân trọng kính mời <b>{guestParam||rsvpGuestName||"Quý khách"}</b> đến chung vui cùng chúng tôi.</p>}
                    {widget.id==="gift-qr"&&<div className="widget-gift-qr">{values.brideQr&&<div>{/* QR ảnh cô dâu */}<img src={values.brideQr} alt="QR cô dâu"/><b>{values.brideAccountName||"Cô dâu"}</b><small>{values.brideBank} · {values.brideAccount}</small></div>}{values.groomQr&&<div><img src={values.groomQr} alt="QR chú rể"/><b>{values.groomAccountName||"Chú rể"}</b><small>{values.groomBank} · {values.groomAccount}</small></div>}{!values.brideQr&&!values.groomQr&&<p>Thêm ảnh QR và thông tin tài khoản trong phần Hộp quà mừng.</p>}</div>}
                    {widget.id==="guestbook"&&<form className="widget-rsvp" onSubmit={e=>{e.preventDefault();if(guestbookDraft.trim()){setGuestbookEntries(old=>[...old,guestbookDraft.trim()]);setGuestbookDraft("");}}}><textarea value={guestbookDraft} onChange={e=>setGuestbookDraft(e.target.value)} placeholder="Viết lời chúc dành cho hai bạn..."/><button type="submit">Gửi lời chúc</button><div className="widget-guestbook-entries">{guestbookEntries.map((wish,i)=><p key={i}>❝ {wish}</p>)}</div></form>}
                    {(widget.id==="album"||widget.id==="slideshow")&&<div className="widget-photo-gallery">{photos.length? <><img data-canvas-edit-key={"__part:widget:"+entry.instanceId+":album-photo"} src={photos[slide%photos.length]} alt="Ảnh trong album"/><div><button type="button" onClick={()=>setWidgetSlideIndex(old=>({...old,[entry.instanceId]:(slide+photos.length-1)%photos.length}))}>‹</button><small>{slide%photos.length+1}/{photos.length}</small><button type="button" onClick={()=>setWidgetSlideIndex(old=>({...old,[entry.instanceId]:(slide+1)%photos.length}))}>›</button></div></>:<p>Thêm các URL ảnh, phân cách bằng dấu phẩy, trong mục Album ảnh.</p>}</div>}
                    {widget.id==="youtube"&&<div className="widget-youtube">{youtubeId?<iframe title="Video kỷ niệm trên YouTube" src={"https://www.youtube-nocookie.com/embed/"+youtubeId} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>:<p>Thêm liên kết YouTube hợp lệ vào trường videoUrl để nhúng video tại đây.</p>}</div>}
                    {widget.id==="envelope"&&<div className="widget-envelope"><span data-canvas-edit-key={"__part:widget:"+entry.instanceId+":icon"}>✉</span><b data-canvas-edit-key={"__part:widget:"+entry.instanceId+":heading"}>With love,</b><small data-canvas-edit-key={"__part:widget:"+entry.instanceId+":description"}>Nhấn mở thiệp để bắt đầu hành trình hạnh phúc</small></div>}
                    {widget.id==="particles"&&<div className="widget-particles">✧　♡　✦　❀　✧　♡<small>Hiệu ứng hạt trang trí đang bật trong bản xem trước</small></div>}
                    </section>;})}
                    <CanvasDecorationLayer graphics={insertedGraphics} shapes={canvasShapes} stickers={GRAPHIC_STICKERS} selectedKey={selectedCanvasItem?.key||null} positions={canvasPositions} rotations={canvasRotations} layers={canvasLayers} graphicSizes={canvasGraphicSizes} graphicColors={canvasGraphicColors} onDelete={deleteCanvasDecoration}/>
                    {insertedBlocks.map((entry,index)=>{const item=INVITATION_BLOCK_TEMPLATES.find(template=>template.id===entry.templateId);if(!item)return null;const photo=values.coverPhoto||values.photo||"";const title=values.title||"Ngày vui của chúng mình";const couple=(values.bride||"Cô dâu")+" & "+(values.groom||"Chú rể");const date=values.date||"Ngày tổ chức";const venue=values.venue||values.venueName||"Địa điểm sẽ được cập nhật";return <section key={entry.instanceId} className={"inserted-invitation-block block-variant-"+item.variant} data-canvas-edit-key={"__block:"+entry.instanceId}><button type="button" className="inserted-block-remove" onClick={()=>{pushCanvasHistory();setInsertedBlocks(current=>current.filter(block=>block.instanceId!==entry.instanceId));}} aria-label={"Xóa khối "+item.name}>×</button><span data-canvas-edit-key={"__part:block:"+entry.instanceId+":eyebrow"} className="inserted-block-eyebrow">{item.category.toUpperCase()} · {String(index+1).padStart(2,"0")}</span>
                      {item.variant==="photo"||item.variant==="polaroid"||item.variant==="film"?<><h3 data-canvas-edit-key={"__part:block:"+entry.instanceId+":heading"}>{item.name==="Khung ảnh lớn"?"A MOMENT TO REMEMBER":item.name}</h3>{photo?<img data-canvas-edit-key={"__part:block:"+entry.instanceId+":photo"} src={photo} alt="Ảnh minh họa khối mẫu"/>:<div className="inserted-block-photo-placeholder">＋ Thêm ảnh cưới trong mục Hình ảnh</div>}</>
                      :item.variant==="couple"||item.variant==="pair"||item.variant==="grid"?<><h3 data-canvas-edit-key={"__part:block:"+entry.instanceId+":heading"}>{couple}</h3><div className="inserted-block-photo-grid">{[0,1,2].slice(0,item.variant==="pair"?2:3).map(n=><div key={n}>{photo?<img data-canvas-edit-key={"__part:block:"+entry.instanceId+":photo-"+n} src={photo} alt={"Ảnh kỷ niệm "+(n+1)}/>:<span>＋ Ảnh {n+1}</span>}</div>)}</div></>
                      :item.variant==="calendar"?<><h3 data-canvas-edit-key={"__part:block:"+entry.instanceId+":heading"}>{title}</h3><div className="inserted-block-calendar"><b>{date}</b><strong>♡</strong><small>{couple}</small></div>{photo&&<img data-canvas-edit-key={"__part:block:"+entry.instanceId+":photo"} src={photo} alt="Ảnh cưới"/>}</>
                      :item.variant==="info"||item.variant==="family"||item.variant==="venue"||item.variant==="lunar"||item.variant==="couple-info"?<><h3 data-canvas-edit-key={"__part:block:"+entry.instanceId+":heading"}>{item.variant==="family"?"THÔNG TIN HAI BÊN GIA ĐÌNH":item.variant==="venue"?"ĐỊA ĐIỂM TỔ CHỨC":item.variant==="lunar"?"NGÀY LÀNH THÁNG TỐT":item.variant==="couple-info"?couple:"THÔNG TIN BUỔI LỄ"}</h3><div className="inserted-block-info"><p data-canvas-edit-key={"__part:block:"+entry.instanceId+":time"}><b>Thời gian</b><span>{date}{values.time?" · "+values.time:""}</span></p><p data-canvas-edit-key={"__part:block:"+entry.instanceId+":venue"}><b>Địa điểm</b><span>{venue}</span></p></div></>
                      :item.variant==="timeline"?<><h3 data-canvas-edit-key={"__part:block:"+entry.instanceId+":heading"}>LỊCH TRÌNH NGÀY VUI</h3><ol className="inserted-block-timeline">{(values.timeline||"08:00 | Lễ thành hôn\n10:30 | Đón khách & chụp ảnh\n11:00 | Khai tiệc").split(/\r?\n/).filter(Boolean).map((line,i)=>{const parts=line.split("|");return <li data-canvas-edit-key={"__part:block:"+entry.instanceId+":timeline-"+i} key={i}><b>{(parts[0]||"").trim()}</b><span>{(parts.slice(1).join("|")||"Hoạt động").trim()}</span></li>;})}</ol></>
                      :item.variant==="dresscode"?<><h3 data-canvas-edit-key={"__part:block:"+entry.instanceId+":heading"}>DRESSCODE</h3><p>Gợi ý trang phục cho ngày đặc biệt</p><div className="inserted-block-swatches">{["#ead8c6","#b77b70","#d5bd8e","#6e7770","#f4eee5"].map(color=><i key={color} style={{background:color}}/>)}</div></>
                      :item.category==="Lời mời"?<><span className="inserted-block-ornament">✦</span><h3 data-canvas-edit-key={"__part:block:"+entry.instanceId+":heading"}>{item.variant==="script"?"Groom & Bride":"TRÂN TRỌNG KÍNH MỜI"}</h3><b className="inserted-block-couple">{couple}</b><p data-canvas-edit-key={"__part:block:"+entry.instanceId+":description"}>{values.invitation||"Sự hiện diện của bạn là niềm vui và vinh dự của gia đình chúng tôi."}</p></>
                      :<><span className="inserted-block-ornament">❝</span><h3 data-canvas-edit-key={"__part:block:"+entry.instanceId+":heading"}>LỜI CẢM ƠN</h3><p data-canvas-edit-key={"__part:block:"+entry.instanceId+":description"}>{values.gratitude||values.message||"Cảm ơn bạn đã cùng chúng mình lưu giữ khoảnh khắc đáng nhớ này."}</p></>}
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
              <div className="preview-actions">{values.audio && <audio ref={birthdayAudioRef} loop preload="auto" src={values.audio} style={{display:"none"}}/>}{values.video && <div className="anniversary-audio-control"><span>▶ Video giới thiệu</span><video controls playsInline preload="metadata" src={values.video} style={{width:"100%",maxHeight:420,borderRadius:14}}/></div>}{selected.category === "wedding" && <p className="wedding-mode-caption">&quot;VERTICAL WEDDING · CUỘN DỌC&quot;</p>}<p className="preview-label">XEM TRƯỚC · {selectedCategory.name.toUpperCase()}</p></div>
            </div>
          </div>
        </section>
      </div>}
    </main>
  );
}
