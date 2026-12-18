"use client";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import "./wedding-invitation-pages.css";

type WeddingTextGroup = "couple" | "family" | "event" | "message" | "other";
type WeddingTextStyles = Record<WeddingTextGroup,{fontFamily:string;color:string;fontSize:number}>;
type Props = { values: Record<string,string>; mode: "vertical" | "flip"; guestName: string; countdownNow: number; templateId: string; textStyles: WeddingTextStyles };
const img = (v:Record<string,string>, ...keys:string[]) => keys.map(k=>v[k]).find(Boolean) || "";
const dateText = (v:Record<string,string>) => v.date ? new Date(v.date+"T12:00:00").toLocaleDateString("vi-VN",{weekday:"long",day:"2-digit",month:"long",year:"numeric"}) : "Ngày tổ chức sẽ được cập nhật";
const parseTimeline = (v:string) => (v||"").split(/\r?\n/).map(x=>x.split("|").map(y=>y.trim())).filter(x=>x.length>1&&x[1]);
export default function WeddingInvitationPages({values:v,mode,guestName,countdownNow,templateId,textStyles}:Props) {
 const [page,setPage]=useState(0),[guest,setGuest]=useState(guestName||""),[party,setParty]=useState("2"),[reply,setReply]=useState("yes"),[note,setNote]=useState(""),[giftOpen,setGiftOpen]=useState(false),[feedback,setFeedback]=useState("");
 const textStyle=(group:WeddingTextGroup):CSSProperties=>({fontFamily:textStyles[group].fontFamily,color:textStyles[group].color,fontSize:`${textStyles[group].fontSize*100}%`});
 const touchStartX=useRef<number|null>(null);
 useEffect(()=>{setPage(0);setGuest(guestName||"");setGiftOpen(false);setFeedback("");},[templateId,mode,guestName]);
 const extra=(n:number)=>img(v,"extraPhoto"+n);
 const photo3=extra(1),brideProfile=extra(2)||img(v,"bridePortrait"),groomProfile=extra(3)||img(v,"groomPortrait"),photo5Top=extra(4),photo5Bottom=extra(5),photo6Left=extra(6),photo6Right=extra(7),photo7Background=extra(8),brideCloseup=extra(9),groomCloseup=extra(10);
 const timeline=parseTimeline(v.timeline);
 const calendar=useMemo(()=>{if(!v.date)return [];const weddingDay=new Date(v.date+"T12:00:00");const firstDay=new Date(weddingDay);firstDay.setDate(weddingDay.getDate()-29);const offset=(firstDay.getDay()+6)%7;return [...Array(offset).fill(null),...Array.from({length:30},(_,i)=>{const d=new Date(firstDay);d.setDate(firstDay.getDate()+i);return d;})] as Array<Date|null>;},[v.date]);
 const total=v.date?Math.max(0,Math.floor((new Date(v.date+"T"+(v.time||"00:00")+":00").getTime()-countdownNow)/1000)):0;
 const hasFamily=!!(v.brideFather||v.brideMother||v.groomFather||v.groomMother||v.brideAddress||v.groomAddress);
 const hasBio=!!(v.brideBirthYear||v.groomBirthYear||v.brideHometown||v.groomHometown||v.brideZodiac||v.groomZodiac||v.story);
 const mapQuery=encodeURIComponent([v.venueName,v.venue].filter(Boolean).join(", "));
 const mapLink=v.mapUrl||("https://www.google.com/maps/search/?api=1&query="+mapQuery);
 const pages=[
  <section className="wip-page wip-opening" data-page-number="01 / 07" key="p1" style={{backgroundImage:"linear-gradient(rgba(255,250,244,.42),rgba(245,233,225,.58)),url("+img(v,"photo","coverPhoto")+")",backgroundSize:"cover",backgroundPosition:"center"}}><span className="wip-eyebrow">SAVE THE DATE · OUR WEDDING</span><p className="wip-script">{v.coverSubtitle||"With love, we invite you to celebrate"}</p><h2 style={textStyle("couple")}>{v.bride||"Cô dâu"} <i>&</i> {v.groom||"Chú rể"}</h2><p style={textStyle("message")}>{v.guest||"Trân trọng kính mời bạn đến chung vui và chứng kiến khoảnh khắc hạnh phúc của chúng mình."}</p><strong className="wip-date" style={textStyle("event")}>{dateText(v)}{v.time?" · "+v.time:""}</strong><span className="wip-flourish">❧ ✦ ❧</span></section>,
  <section className="wip-page" data-page-number="02 / 07" key="p2">
   <span className="wip-eyebrow">THE WEDDING DETAILS</span>
   <h2>Trân trọng báo tin</h2>
   <h3 style={textStyle("couple")}>{v.bride || "Cô dâu"} <i>&amp;</i> {v.groom || "Chú rể"}</h3>
   {hasFamily ? (
    <div className="wip-family" style={textStyle("family")}>
     {(v.brideFather || v.brideMother || v.brideAddress) ? (
      <article>
       <b>NHÀ GÁI</b>
       {v.brideFather ? <p>Bố cô dâu: {v.brideFather}</p> : null}
       {v.brideMother ? <p>Mẹ cô dâu: {v.brideMother}</p> : null}
       {v.brideAddress ? <p>{v.brideAddress}</p> : null}
      </article>
     ) : null}
     {(v.groomFather || v.groomMother || v.groomAddress) ? (
      <article>
       <b>NHÀ TRAI</b>
       {v.groomFather ? <p>Bố chú rể: {v.groomFather}</p> : null}
       {v.groomMother ? <p>Mẹ chú rể: {v.groomMother}</p> : null}
       {v.groomAddress ? <p>{v.groomAddress}</p> : null}
      </article>
     ) : null}
    </div>
   ) : null}
   <div className="wip-detail-grid" style={textStyle("event")}>
    <article><small>NGÀY DƯƠNG LỊCH</small><b>{dateText(v)}</b></article>
    {v.lunarDate ? <article><small>NGÀY ÂM LỊCH</small><b>{v.lunarDate}</b></article> : null}
    <article><small>THỜI GIAN</small><b>{v.time || "Sẽ cập nhật"}</b></article>
    <article><small>NGHI THỨC</small><b>{v.ceremony || "Lễ thành hôn"}</b></article>
   </div>
   <div className="wip-venue" style={textStyle("event")}>
    <h3>{v.venueName || "Địa điểm tổ chức hôn lễ"}</h3>
    <p>{v.venue || "Địa chỉ sẽ được cập nhật"}</p>
    {(v.venue || v.venueName) ? (
     <>
      <iframe title="Bản đồ địa điểm tổ chức hôn lễ" loading="lazy" src={"https://www.google.com/maps?q=" + mapQuery + "&output=embed"}></iframe>
      <a href={mapLink} target="_blank" rel="noreferrer"><b>⌖ Chạm để mở Google Maps / chỉ đường ↗</b></a>
     </>
    ) : null}
   </div>
   {v.dressCode ? <p className="wip-note" style={textStyle("other")}>✧ Trang phục: {v.dressCode}</p> : null}
  </section>,
  <section className="wip-page" data-page-number="03 / 07" key="p3"><span className="wip-eyebrow">A MOMENT TO REMEMBER</span><h2 style={textStyle("couple")}>Our precious moments</h2><p className="wip-script" style={textStyle("message")}>Every love story is beautiful, but ours is our favorite.</p><div className="wip-couple-gallery">{photo3&&<img src={photo3} alt="Ảnh phụ 1 cô dâu chú rể"/>}</div><h3 style={textStyle("couple")}>{v.bride||"Cô dâu"} <i>♡</i> {v.groom||"Chú rể"}</h3>{v.photoCaption&&<p style={textStyle("message")}>{v.photoCaption}</p>}<span className="wip-flourish">✦ ❀ ✦</span></section>,
  <section className="wip-page" data-page-number="04 / 07" key="p4"><span className="wip-eyebrow">MEET THE COUPLE</span><h2 style={textStyle("couple")}>Hai nửa của một hành trình</h2><div className="wip-bios" style={textStyle("couple")}><article>{brideProfile&&<img className="wip-profile-photo wip-bride-profile" src={brideProfile} alt="Ảnh chân dung cô dâu"/>}<h3>{v.bride||"Cô dâu"}</h3>{v.brideBirthYear&&<p>Năm sinh: {v.brideBirthYear}</p>}{v.brideAge&&<p>Tuổi: {v.brideAge}</p>}{v.brideZodiac&&<p>Cung hoàng đạo: {v.brideZodiac}</p>}{v.brideHometown&&<p>Quê quán: {v.brideHometown}</p>}</article><article>{groomProfile&&<img className="wip-profile-photo wip-groom-profile" src={groomProfile} alt="Ảnh chân dung chú rể"/>}<h3>{v.groom||"Chú rể"}</h3>{v.groomBirthYear&&<p>Năm sinh: {v.groomBirthYear}</p>}{v.groomAge&&<p>Tuổi: {v.groomAge}</p>}{v.groomZodiac&&<p>Cung hoàng đạo: {v.groomZodiac}</p>}{v.groomHometown&&<p>Quê quán: {v.groomHometown}</p>}</article></div>{hasBio&&<div className="wip-love-story" style={textStyle("message")}><h3>Hành trình yêu thương</h3><p>{v.story}</p>{v.anniversaryDate&&<small>CHÚNG MÌNH BẮT ĐẦU TỪ · {v.anniversaryDate}</small>}</div>}</section>,
  <section className="wip-page" data-page-number="05 / 07" key="p5" style={textStyle("event")}><span className="wip-eyebrow">THE WEDDING DAY</span><h2 style={textStyle("event")}>Hẹn bạn ngày chung đôi</h2>{photo5Top&&<img className="wip-banner-photo" src={photo5Top} alt="Ảnh phụ 4 cô dâu chú rể"/>}<div className="wip-calendar" style={textStyle("event")}><b>30 NGÀY ĐẾN NGÀY VUI · {v.date?new Date(v.date+"T12:00:00").toLocaleDateString("vi-VN",{month:"long",year:"numeric"}):"Lịch ngày cưới"}</b><div className="wip-calendar-grid">{["T2","T3","T4","T5","T6","T7","CN"].map(x=><small key={x}>{x}</small>)}{calendar.map((d,i)=><span key={i} className={d&&v.date&&d.toDateString()===new Date(v.date+"T12:00:00").toDateString()?"is-wedding-day":""}>{d?d.getDate():""}</span>)}</div></div>{timeline.length>0&&<div className="wip-timeline" style={textStyle("event")}><h3>Lịch trình ngày vui</h3>{timeline.map((x,i)=><article key={i}><b>{x[0]}</b><span>{x.slice(1).join(" · ")}</span></article>)}</div>}{photo5Bottom&&<div className="wip-one-photo"><img src={photo5Bottom} alt="Ảnh phụ 5 cô dâu chú rể"/></div>}</section>,
  <section className="wip-page" data-page-number="06 / 07" key="p6"><span className="wip-eyebrow">WITH LOVE & GRATITUDE</span><h2 style={textStyle("message")}>Cảm ơn và hẹn gặp bạn</h2><div className="wip-thanks-photos">{[photo6Left,photo6Right].filter(Boolean).map((src,i)=><img key={src+i} src={src} alt={"Ảnh phụ "+(6+i)+" cô dâu chú rể"}/>)}</div><p style={textStyle("message")}>{v.thankYou||"Cảm ơn gia đình và bạn bè đã luôn yêu thương, đồng hành cùng chúng mình. Sự hiện diện của bạn sẽ làm ngày vui thêm trọn vẹn."}</p><h3 style={textStyle("couple")}>{v.bride||"Cô dâu"} <i>&</i> {v.groom||"Chú rể"}</h3><p className="wip-script" style={textStyle("message")}>Rất mong được đón tiếp bạn trong ngày trọng đại!</p><div className="wip-countdown wip-countdown-page-six"><small>COUNTDOWN TO OUR DAY</small><div>{[{n:Math.floor(total/86400),t:"NGÀY"},{n:Math.floor(total%86400/3600),t:"GIỜ"},{n:Math.floor(total%3600/60),t:"PHÚT"},{n:total%60,t:"GIÂY"}].map(x=><b key={x.t}>{String(x.n).padStart(2,"0")}<small>{x.t}</small></b>)}</div></div></section>,
  <section className="wip-page wip-final" data-page-number="07 / 07" key="p7" style={textStyle("other")}><span className="wip-eyebrow">A LITTLE NOTE FOR THE COUPLE</span><div className="wip-final-bg" style={{backgroundImage:"url("+(photo7Background||img(v,"photo","coverPhoto"))+")"}}></div><h2>Gửi lời chúc đến chúng mình</h2><form onSubmit={e=>{e.preventDefault();try{const key="cart-wedding-wishes-"+templateId;const old=JSON.parse(localStorage.getItem(key)||"[]");localStorage.setItem(key,JSON.stringify([{name:guest,message:note,createdAt:new Date().toISOString()},...old].slice(0,100)));setFeedback("Đã lưu lời chúc trên thiết bị này.");setNote("");}catch{setFeedback("Không thể lưu lời chúc trên trình duyệt này.");}}}><input value={guest} onChange={e=>setGuest(e.target.value)} placeholder="Tên người tham dự" required/><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder={"Lời chúc gửi "+(v.bride||"cô dâu")+" & "+(v.groom||"chú rể")+"..."}/><button type="submit">Gửi lời chúc ♡</button></form><div className="wip-rsvp"><h3>Xác nhận tham dự</h3><select value={reply} onChange={e=>setReply(e.target.value)}><option value="yes">Tôi sẽ tham dự</option><option value="no">Rất tiếc, tôi không thể tham dự</option></select><label>Số người tham dự</label><input type="number" min="1" max="20" value={party} onChange={e=>setParty(e.target.value)}/><button type="button" onClick={()=>{try{const key="cart-rsvp-"+templateId;const old=JSON.parse(localStorage.getItem(key)||"[]");localStorage.setItem(key,JSON.stringify([...old,{name:guest,reply,partySize:Number(party),createdAt:new Date().toISOString()}]));setFeedback("Đã lưu xác nhận tham dự trên thiết bị này.");}catch{setFeedback("Không thể lưu xác nhận trên trình duyệt này.");}}}>Xác nhận tham dự</button></div>{feedback&&<p className="wip-feedback" role="status">{feedback}</p>}<div className="wip-heart-gift"><button type="button" onClick={()=>setGiftOpen(true)}><span>♡</span><b>HỘP QUÀ MỪNG</b><small>Chạm để gửi lời chúc phúc</small></button></div><p className="wip-final-names">{v.bride||"Cô dâu"} & {v.groom||"Chú rể"}</p>{giftOpen&&<div className="wip-gift-modal" onClick={()=>setGiftOpen(false)}><div onClick={e=>e.stopPropagation()}><button className="wip-close" type="button" onClick={()=>setGiftOpen(false)}>×</button><h3>Gửi quà mừng cưới</h3>{(["bride","groom"] as const).map(person=>{const bride=person==="bride",bank=v[bride?"brideBank":"groomBank"],account=v[bride?"brideAccount":"groomAccount"],holder=v[bride?"brideAccountName":"groomAccountName"],qr=v[bride?"brideQr":"groomQr"],portrait=bride?(brideCloseup||brideProfile):(groomCloseup||groomProfile);return <article key={person}><img className="wip-gift-person" src={portrait||img(v,"photo")} alt={bride?"Ảnh cận mặt cô dâu":"Ảnh cận mặt chú rể"}/><b>{bride?"Mừng cưới cô dâu":"Mừng cưới chú rể"}</b><p>{bank||"Chưa cập nhật ngân hàng"}</p>{holder&&<p>{holder}</p>}{account?<strong>{account}</strong>:<small>Chưa cập nhật số tài khoản</small>}{qr&&<img className="wip-qr" src={qr} alt="Mã QR chuyển khoản"/>}</article>;})}</div></div>}</section>
 ];
 return <div className={"wip-book "+(mode==="flip"?"is-flip":"is-vertical")} data-template={templateId}>{mode==="vertical"?<div className="wip-vertical-pages">{pages}</div>:<div className="wip-flip-shell" onTouchStart={e=>{touchStartX.current=e.touches[0]?.clientX??null;}} onTouchEnd={e=>{const start=touchStartX.current;const end=e.changedTouches[0]?.clientX??start;if(start!==null&&end!==null&&Math.abs(end-start)>45)setPage(p=>Math.max(0,Math.min(6,p+(end<start?1:-1))));touchStartX.current=null;}}><div className="wip-page-stack" key={page}><div className="wip-flip-page">{pages[page]}</div></div><div className="wip-page-controls"><button type="button" className="wip-nav-prev" aria-label="Trang trước" title="Trang trước" disabled={page===0} onClick={()=>setPage(p=>Math.max(0,p-1))}>‹</button><span>TRANG {page+1} / 7</span><button type="button" className="wip-nav-next" aria-label="Trang tiếp theo" title="Trang tiếp theo" disabled={page===6} onClick={()=>setPage(p=>Math.min(6,p+1))}>›</button></div><p className="wip-touch-hint">Vuốt ngang hoặc chạm mũi tên để lật trang</p></div>}</div>;
}
