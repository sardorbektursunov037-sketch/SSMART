// Yangi yil dizayni (eski saytdagi ny-design.js — o'zgarishsiz ko'chirildi).
// Fon: /ny-bg.png. Natija 3x (3900 px) — Telegram'da ham tiniq.
import { state, BRANDS, fmt, m6, m12, el, toast } from "/common.js?v=20261217g";

/* ================= YANGI YIL DIZAYNI (narx rasmi) =================
   Fon: ny-bg.png (dizayndan matnlari o'chirilgan toza nusxa, 1300x924).
   Matnlar canvas'da Inter shriftida yoziladi, natija 3x (3900x2772).
   Koordinatalar make.py o'lchagan template.json dan olingan. */
const NY_T={"size":[1300,924],"cap":15.5,"maxX":378,"hideBottom":866,"brand":{"box":[36,216,122,230],"area":[27,205,132,241],"color":"#1d4f4a"},"count":{"box":[150,218,265,229],"area":[142,205,276,241],"color":"#59787b"},"date":{"box":[1110,48,1234,61],"pill":[1084,35,1259,71]},"rows":[{"model":[34,274,296,292],"cash":[561,274,675,290],"usd":[771,272,811,291],"oy6":[947,274,1028,290],"oy12":[1187,274,1267,290],"card":[8,255,1292,310],"model_color":"#071521","cash_color":"#9a6631","usd_color":"#305c54","oy6_color":"#1f3f4b","oy12_color":"#214447"},{"model":[34,334,244,352],"cash":[561,335,676,351],"usd":[770,333,815,352],"oy6":[948,335,1028,351],"oy12":[1186,335,1269,351],"card":[8,316,1292,371],"model_color":"#071421","cash_color":"#9b662e","usd_color":"#375e50","oy6_color":"#223e49","oy12_color":"#254546"},{"model":[34,396,249,415],"cash":[561,396,675,412],"usd":[770,395,814,413],"oy6":[948,396,1029,412],"oy12":[1186,396,1268,412],"card":[8,377,1292,432],"model_color":"#071420","cash_color":"#986631","usd_color":"#305e54","oy6_color":"#1f3f4c","oy12_color":"#244348"},{"model":[34,456,251,474],"cash":[561,457,675,473],"usd":[769,454,815,473],"oy6":[947,457,1029,473],"oy12":[1188,457,1268,474],"card":[8,438,1292,493],"model_color":"#071422","cash_color":"#9d672f","usd_color":"#375d51","oy6_color":"#203f48","oy12_color":"#244345"},{"model":[34,517,291,536],"cash":[561,519,675,534],"usd":[770,517,815,535],"oy6":[929,518,1029,535],"oy12":[1186,518,1267,535],"card":[8,500,1292,555],"model_color":"#071521","cash_color":"#976632","usd_color":"#315d54","oy6_color":"#203f4c","oy12_color":"#214446"},{"model":[34,578,252,597],"cash":[561,580,676,595],"usd":[770,577,815,595],"oy6":[929,580,1029,596],"oy12":[1187,579,1269,596],"card":[8,561,1292,616],"model_color":"#081521","cash_color":"#9d662e","usd_color":"#345c52","oy6_color":"#203f49","oy12_color":"#254445"},{"model":[34,639,289,658],"cash":[563,641,675,657],"usd":[771,638,812,656],"oy6":[929,641,1029,657],"oy12":[1186,640,1267,657],"card":[8,622,1292,677],"model_color":"#071421","cash_color":"#986532","usd_color":"#315b53","oy6_color":"#20404e","oy12_color":"#254448"},{"model":[34,700,289,719],"cash":[562,702,675,718],"usd":[770,699,816,717],"oy6":[929,702,1030,718],"oy12":[1186,702,1268,718],"card":[8,683,1292,738],"model_color":"#091521","cash_color":"#9c672f","usd_color":"#345e51","oy6_color":"#214049","oy12_color":"#254446"},{"model":[34,761,283,780],"cash":[561,763,676,779],"usd":[769,761,815,780],"oy6":[929,762,1029,778],"oy12":[1188,762,1268,778],"card":[8,744,1292,799],"model_color":"#081522","cash_color":"#996732","usd_color":"#315c55","oy6_color":"#1d3f4e","oy12_color":"#224545"},{"model":[34,822,279,841],"cash":[561,824,676,840],"usd":[770,821,815,840],"oy6":[929,823,1029,839],"oy12":[1186,823,1264,839],"card":[8,805,1292,860],"model_color":"#081623","cash_color":"#9d6730","usd_color":"#355b4f","oy6_color":"#23404a","oy12_color":"#234444"}]};
const NY_CAP=0.727;          // Inter: bosh harf balandligi / font-size
const NY_PER_PAGE=10;
const NY_LS='ssmart_ny_design';
let nyBgImg=null;

function nyOn(){try{return localStorage.getItem(NY_LS)!=='0'}catch(e){return true}}   // sukut bo'yicha yoqilgan
function nySetOn(v){try{localStorage.setItem(NY_LS,v?'1':'0')}catch(e){}}

function nyLoadBg(){
  if(nyBgImg)return Promise.resolve(nyBgImg);
  // fetch -> dataURL: canvas "tainted" bo'lmasligi uchun
  return fetch('/ny-bg.png').then(r=>{if(!r.ok)throw new Error('ny-bg.png: HTTP '+r.status);return r.blob()})
    .then(b=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(b)}))
    .then(src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>{nyBgImg=i;res(i)};i.onerror=rej;i.src=src}));
}

/* ---- ma'lumot ---- */
function nyDate(){const d=new Date();return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear()}
function nyName(brand,name){
  name=String(name||'').trim();
  if(brand==='NOUTBUK'||brand==='PLANSHET')return name;
  const re=new RegExp('(^|\\s)'+brand+'(?=\\s|$)','i');
  if(re.test(name))return name.replace(re,(m,p)=>p+brand);   // brend bor: faqat katta harf bilan
  return brand+' '+name;
}
function nyRows(brand){
  const noUsd=(brand==='NOUTBUK'||brand==='PLANSHET');
  // 1, 2 kabi "narx yo'q" qatorlar chiqmasin
  return state.data[brand].filter(r=>(+r[1]||0)>=10000).map(([model,price,usd])=>{
    const u=parseInt(String(usd||'').replace(/\D/g,''))||0;
    const usdVal=u>0?u:Math.round(price/state.kurs);
    return {name:nyName(brand,model),cash:fmt(price),usd:noUsd?'':'$'+fmt(usdVal),oy6:fmt(m6(price)),oy12:fmt(m12(price))};
  });
}

/* ---- matn chizish ---- */
function nyFont(w,fs){return w+' '+fs.toFixed(2)+'px Inter, "Segoe UI", Arial, sans-serif'}
// harflar oralig'i bilan matn eni
function nyWidth(x,text,ls){if(!ls)return x.measureText(text).width;let w=0;for(const ch of text)w+=x.measureText(ch).width+ls;return w-ls}
// align: 'left' | 'right' | 'center'; y = baseline
function nyText(x,text,px,y,align,ls){
  const w=nyWidth(x,text,ls);
  let sx=align==='right'?px-w:align==='center'?px-w/2:px;
  if(!ls){x.textAlign='left';x.fillText(text,sx,y);return w}
  x.textAlign='left';
  for(const ch of text){x.fillText(ch,sx,y);sx+=x.measureText(ch).width+ls}
  return w;
}

/* ---- bo'sh qatorlarni yopish (fon gradienti + qor) ---- */
function nyRng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function nySmoothRow(px,W,y,k){
  const out=new Float32Array(W*3),h=k>>1;
  for(let c=0;c<3;c++){
    let sum=0;
    const at=i=>px[(y*W+Math.min(W-1,Math.max(0,i)))*4+c];
    for(let i=-h;i<=h;i++)sum+=at(i);
    for(let xx=0;xx<W;xx++){out[xx*3+c]=sum/k;sum+=at(xx+h+1)-at(xx-h)}
  }
  return out;
}
function nyFlake(x,cx,cy,s,a,lw){
  x.strokeStyle='rgba(255,255,255,'+a+')';x.lineWidth=lw;x.lineCap='round';
  for(let i=0;i<6;i++){
    const an=(i*60+90)*Math.PI/180,ex=cx+s*Math.cos(an),ey=cy-s*Math.sin(an);
    x.beginPath();x.moveTo(cx,cy);x.lineTo(ex,ey);x.stroke();
    for(const [f,L] of [[.5,.32],[.75,.22]]){
      const bx=cx+s*f*Math.cos(an),by=cy-s*f*Math.sin(an);
      for(const sg of [-1,1]){const a2=an+sg*Math.PI/4;x.beginPath();x.moveTo(bx,by);x.lineTo(bx+s*L*Math.cos(a2),by-s*L*Math.sin(a2));x.stroke()}
    }
  }
}
function nyHideRows(cv,n){
  const T=NY_T,rows=T.rows;if(n>=rows.length)return;
  const W=T.size[0],x=cv.getContext('2d');
  const top=n>0?rows[n-1].card[3]+2:rows[0].card[1]-4,bot=T.hideBottom;
  const img=x.getImageData(0,0,W,T.size[1]),px=img.data;
  const ya=rows[0].card[1]-6,yb=bot+2;
  const A=nySmoothRow(px,W,ya,91),B=nySmoothRow(px,W,yb,91);
  for(let y=top;y<=bot;y++){
    const s=Math.max(0,(y-(bot-30))/32),i=y-top,fe=i<3?(i+1)/4:1;
    for(let xx=0;xx<W;xx++){
      const o=(y*W+xx)*4;
      for(let c=0;c<3;c++){const v=A[xx*3+c]*(1-s)+B[xx*3+c]*s;px[o+c]=px[o+c]*(1-fe)+v*fe}
    }
  }
  x.putImageData(img,0,0);
  const r=nyRng(2027+n),hgt=bot-top;
  x.save();x.beginPath();x.rect(0,top,W,hgt);x.clip();
  for(let k=0;k<Math.floor(hgt/22);k++){
    const cx=30+r()*(W-60),cy=top+25+r()*(hgt-50),s=[7,9,12,16,22,30][Math.floor(r()*6)];
    nyFlake(x,cx,cy,s,(70+r()*80)/255,s>=16?2:1);
  }
  for(let k=0;k<Math.floor(hgt/6);k++){
    const cx=10+r()*(W-20),cy=top+8+r()*(hgt-16),rad=[1,1.5,2,3][Math.floor(r()*4)];
    x.fillStyle='rgba(255,255,255,'+((60+r()*100)/255)+')';x.beginPath();x.arc(cx,cy,rad,0,Math.PI*2);x.fill();
  }
  x.restore();
}

/* ---- bitta rasm ---- */
async function nyRenderPage(brand,rows,total,dateStr){
  const T=NY_T,[W,H]=T.size,cap=T.cap;
  const bg=await nyLoadBg();
  try{await Promise.all(['500','700','800'].map(w=>document.fonts.load(w+' 20px Inter')))}catch(e){}
  // 1x fon + yashirilgan qatorlar
  // Model kam bo'lsa rasm qisqaradi: oxirgi qatordan keyin darhol pastki yo'lak keladi (bo'sh joy qolmaydi)
  const FOOT_Y=864,n=Math.min(rows.length,T.rows.length);
  const cut=n<T.rows.length?T.rows[n-1].card[3]+4:FOOT_Y;
  const Hc=cut+(H-FOOT_Y);
  const c1=document.createElement('canvas');c1.width=W;c1.height=Hc;
  const g1=c1.getContext('2d');
  g1.drawImage(bg,0,0,W,cut,0,0,W,cut);
  g1.drawImage(bg,0,FOOT_Y,W,H-FOOT_Y,0,cut,W,H-FOOT_Y);
  // 3x natija (3900 px) — juda tiniq
  const NY_S=3;const cv=document.createElement('canvas');cv.width=W*NY_S;cv.height=Hc*NY_S;
  const x=cv.getContext('2d');
  x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  x.drawImage(c1,0,0,W*NY_S,Hc*NY_S);
  x.scale(NY_S,NY_S);x.textBaseline='alphabetic';
  const tight=f=>-0.025*f;
  rows.forEach((r,i)=>{
    const R=T.rows[i];
    // model (chapdan; sig'masa kichrayadi, 12px dan keyin ikki qator)
    const mcap=cap-0.5;let fs=mcap/NY_CAP;const minF=12/NY_CAP;
    x.fillStyle=R.model_color;x.font=nyFont(500,fs);
    while(R.model[0]+x.measureText(r.name).width>T.maxX&&fs>minF){fs-=0.25;x.font=nyFont(500,fs)}
    const mTop=R.model[1]+1;
    if(R.model[0]+x.measureText(r.name).width<=T.maxX){
      x.fillText(r.name,R.model[0],mTop+fs*NY_CAP);
    }else{
      const maxW=T.maxX-R.model[0],words=r.name.split(/\s+/),lines=[''];
      words.forEach(w=>{const cur=lines[lines.length-1],t=cur?cur+' '+w:w;
        if(x.measureText(t).width<=maxW||!cur)lines[lines.length-1]=t;else lines.push(w)});
      const lh=fs*1.12,c=fs*NY_CAP,mid=mTop+mcap/2,b0=mid-((lines.length-1)*lh)/2+c/2;
      lines.slice(0,2).forEach((ln,k)=>x.fillText(ln,R.model[0],b0+k*lh));
    }
    // narxlar
    let f=cap/NY_CAP;
    x.font=nyFont(700,f);x.fillStyle=R.cash_color;nyText(x,r.cash,R.cash[2]+1,R.cash[1]+0.75+cap,'right',tight(f));
    x.font=nyFont(500,f);x.fillStyle=R.oy6_color;nyText(x,r.oy6,R.oy6[2]+1,R.oy6[1]+0.75+cap,'right',tight(f));
    x.fillStyle=R.oy12_color;nyText(x,r.oy12,R.oy12[2]+1,R.oy12[1]+0.75+cap,'right',tight(f));
    if(r.usd){const uc=cap-1,uf=uc/NY_CAP;x.font=nyFont(500,uf);x.fillStyle=R.usd_color;
      nyText(x,r.usd,(R.usd[0]+R.usd[2]+1)/2,R.usd[1]+2.75+uc,'center',tight(uf))}
  });
  // brend yorlig'i: tilla qism + oq qism (sig'masa oraliq, so'ng shrift kichrayadi)
  const label=(text,o,weight,lsK)=>{
    const c0=o.box[3]-o.box[1];let fs=c0/NY_CAP,ls=c0*lsK;const maxW=o.area[2]-o.area[0]-6;
    x.font=nyFont(weight,fs);
    while(nyWidth(x,text,ls)>maxW&&ls>0.02*fs){ls-=0.25}
    while(nyWidth(x,text,ls)>maxW&&fs>7){fs-=0.25;x.font=nyFont(weight,fs)}
    const capNow=fs*NY_CAP,baseline=o.box[1]+0.5+c0/2+capNow/2;
    x.fillStyle=o.color;nyText(x,text,(o.area[0]+o.area[2])/2,baseline,'center',ls);
  };
  label(brand,T.brand,800,0.3);
  label(total+' TA MODEL',T.count,500,0.1);
  // sana
  const d=T.date,dc=d.box[3]-d.box[1],df=dc/NY_CAP;
  x.font=nyFont(800,df);x.fillStyle='#fff4e2';
  x.shadowColor='rgba(120,60,0,.35)';x.shadowOffsetY=1;x.shadowBlur=1;
  nyText(x,dateStr,(d.pill[0]+d.pill[2])/2,d.box[1]+0.5+dc,'center',0.14*df);
  x.shadowColor='transparent';
  return cv;
}

/* ---- brend bo'yicha barcha rasmlar (10 tadan) ---- */
async function nyRenderBrand(brand,jpeg){
  const rows=nyRows(brand);if(!rows.length)return [];
  const dateStr=nyDate(),out=[];
  const pages=Math.ceil(rows.length/NY_PER_PAGE);
  for(let p=0;p<pages;p++){
    const cv=await nyRenderPage(brand,rows.slice(p*NY_PER_PAGE,(p+1)*NY_PER_PAGE),rows.length,dateStr);
    const blob=await new Promise(r=>jpeg?cv.toBlob(r,'image/jpeg',0.97):cv.toBlob(r,'image/png'));
    const suffix=pages>1?'_'+(p+1):'';
    out.push({name:brand+'_narxlar_'+dateStr+suffix+(jpeg?'.jpg':'.png'),blob});
  }
  return out;
}
function nySave(img){
  const a=document.createElement('a');a.href=URL.createObjectURL(img.blob);a.download=img.name;
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}


export { nyRenderBrand, nySave };

/* ---- bir nechta brend: Telegram uchun (ko'pi bilan 10 ta rasm) ---- */
// jpeg = true: Telegram uchun (PNG'dan 5-6 barobar yengil, tiniqligi bir xil — Telegram baribir JPEG qiladi)
export async function nyRenderBrands(brands, jpeg) {
  const out = [];
  for (const b of brands) out.push(...await renderBrand(b, jpeg));
  return out;
}

/* ---- PNG yuklab olish ---- */
// brands === "ALL" — hamma brend bitta rasmda
export async function nyDownload(brands) {
  try {
    let n = 0;
    const list = brands === "ALL" ? await renderAll() : [];
    if (brands !== "ALL") for (const b of brands) list.push(...await renderBrand(b));
    for (const im of list) { nySave(im); n++; await new Promise(r => setTimeout(r, 400)); }
    toast(n ? "✓ " + n + " ta PNG saqlandi!" : "⚠ Ro'yxat bo'sh");
  } catch (e) { console.error(e); toast("✕ Rasm: " + (e.message || "xatolik")); }
}

/* ---- saytdagi "Yangi yil narxlari" bo'limi (eski saytdagidek) ---- */
const NY_GAL_LS = "ssmart_ny_gallery_closed";
let galBusy = false, galAgain = false, galUrls = [];

export function nyGalInit(beforeEl) {
  if (document.getElementById("nyGallery")) return;
  const list = el("div", { class: "nyg-list", id: "nygList" });
  const msg = el("div", { class: "nyg-msg", id: "nygMsg" }, "⏳ Tayyorlanmoqda...");
  const box = el("div", { id: "nyGallery" },
    el("div", { class: "nyg-head" }, el("span", { id: "nygTitle" }, galTitle()), el("span", { class: "sp" }),
      el("button", { type: "button", class: "b-gold", onclick: () => nyDownload("ALL") }, "⬇ Yuklab olish (PNG)")),
    msg, list);
  beforeEl.parentNode.insertBefore(box, beforeEl);
  const zoom = el("div", { id: "nyZoom", onclick: () => zoom.style.display = "none" }, el("img", { alt: "" }));
  document.body.append(zoom);
  // Bo'lim doim ochiq (yashirish tugmasi yo'q); eski "yopiq" eslatmasini o'chiramiz
  try { localStorage.removeItem(NY_GAL_LS); } catch (e) { }
}

export async function nyGalRefresh() {
  const g = document.getElementById("nyGallery");
  if (!g || g.classList.contains("closed") || !state.loaded) return;
  if (galBusy) { galAgain = true; return; }
  galBusy = true;
  const list = document.getElementById("nygList"), msg = document.getElementById("nygMsg");
  try {
    const items = await renderAll();   // hamma brend bitta rasmda
    setGalTitle();
    galUrls.forEach(u => URL.revokeObjectURL(u)); galUrls = [];
    list.replaceChildren(...items.map(im => {
      const u = URL.createObjectURL(im.blob); galUrls.push(u);
      const img = el("img", { src: u, alt: im.name, loading: "lazy" });
      img.addEventListener("click", () => { const z = document.getElementById("nyZoom"); z.querySelector("img").src = u; z.style.display = "flex"; });
      return el("div", { class: "nyg-item" }, img,
        el("button", { type: "button", class: "b-gold dl", onclick: () => nySave(im) }, "⬇ PNG"));
    }));
    msg.textContent = items.length ? "" : "Narxi kiritilgan model yo‘q.";
    msg.style.display = items.length ? "none" : "";
  } catch (e) { console.error(e); msg.style.display = ""; msg.textContent = "✕ Rasm tayyorlanmadi: " + (e.message || e); }
  galBusy = false;
  if (galAgain) { galAgain = false; nyGalRefresh(); }
}


/* ================= ODDIY DIZAYN (eski saytdagi rasm: oldingi saytda.webp) =================
   Balandlik modellar soniga qarab — pastda bo'sh joy qolmaydi. Natija ~3900 px kenglikda. */
const CL = { W: 1568, S: 3900 / 1568, HEAD: 160, LINE: 6, TH: 68, BR: 68, ROW: 72, FOOT: 78 };
let clLogo = null;
function clLoadLogo() {
  if (clLogo) return Promise.resolve(clLogo);
  return fetch("/logo.png").then(r => r.blob())
    .then(b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); }))
    .then(src => new Promise(res => { const i = new Image(); i.onload = () => { clLogo = i; res(i); }; i.onerror = () => res(null); i.src = src; }));
}
function clText(x, t, px, y, align, ls) {
  x.save(); if ("letterSpacing" in x) x.letterSpacing = (ls || 0) + "px";
  x.textAlign = align || "left"; x.fillText(t, px, y); x.restore();
}
function clFit(x, t, weight, size, maxW) {
  let f = size; x.font = weight + " " + f + "px Inter, 'Segoe UI', Arial, sans-serif";
  while (x.measureText(t).width > maxW && f > 13) { f -= 0.5; x.font = weight + " " + f + "px Inter, 'Segoe UI', Arial, sans-serif"; }
}
function clGrad(x, y0, y1) {
  const g = x.createLinearGradient(0, 0, CL.W, 0);
  g.addColorStop(0, "#0b3b30"); g.addColorStop(.45, "#0f5e4c"); g.addColorStop(1, "#1e3a8a");
  x.fillStyle = g; x.fillRect(0, y0, CL.W, y1 - y0);
}
async function clRenderBrand(brand, jpeg) {
  const noUsd = (brand === "NOUTBUK" || brand === "PLANSHET");
  const rows = state.data[brand].filter(r => (+r[1] || 0) >= 10000);
  if (!rows.length) return [];
  const logo = await clLoadLogo();
  try { await Promise.all(["500", "600", "700", "800"].map(w => document.fonts.load(w + " 20px Inter"))); } catch (e) { }
  const yTh = CL.HEAD + CL.LINE, yBr = yTh + CL.TH, yRows = yBr + CL.BR, yFoot = yRows + rows.length * CL.ROW, H = yFoot + CL.FOOT;
  // Telegram: eni + bo'yi 10000 px dan oshmasin (ko'p modelli ro'yxatda masshtab biroz kamayadi)
  const S = Math.min(CL.S, 9800 / (CL.W + H));
  const cv = document.createElement("canvas"); cv.width = Math.round(CL.W * S); cv.height = Math.round(H * S);
  const x = cv.getContext("2d"); x.scale(S, S); x.textBaseline = "middle";
  // sarlavha
  let g = x.createLinearGradient(0, 0, CL.W, 0);
  g.addColorStop(0, "#f8fbff"); g.addColorStop(.4, "#e3eefc"); g.addColorStop(.75, "#efe6fb"); g.addColorStop(1, "#fcefe4");
  x.fillStyle = g; x.fillRect(0, 0, CL.W, CL.HEAD);
  if (logo) { const h = 86, w = h * logo.naturalWidth / logo.naturalHeight; x.drawImage(logo, 40, 37, w, h); }
  const dateStr = nyDate();
  x.fillStyle = "#d97706"; x.beginPath(); x.roundRect(1306, 41, 215, 48, 24); x.fill();
  x.fillStyle = "#fff"; x.font = "800 27px Inter, Arial, sans-serif"; clText(x, dateStr, 1413.5, 66, "center", 1.5);
  x.fillStyle = "#64748b"; x.font = "600 19px Inter, Arial, sans-serif"; clText(x, "QARSHI · 1 YIL KAFOLAT", 1519, 112, "right", 4);
  g = x.createLinearGradient(0, 0, CL.W, 0);
  g.addColorStop(0, "#6366f1"); g.addColorStop(.35, "#14b8a6"); g.addColorStop(.7, "#a78bfa"); g.addColorStop(1, "#f59e0b");
  x.fillStyle = g; x.fillRect(0, CL.HEAD, CL.W, CL.LINE);
  // ustun nomlari
  clGrad(x, yTh, yBr);
  const thY = yTh + CL.TH / 2; x.font = "800 18px Inter, Arial, sans-serif";
  x.fillStyle = "#ffffff"; clText(x, "MODEL", 38, thY, "left", 3);
  x.fillStyle = "#facc15"; clText(x, "NAQT NARXI", 933, thY, "right", 3);
  if (!noUsd) { x.fillStyle = "#6ee7b7"; clText(x, "USD", 1050, thY, "center", 3); }
  x.fillStyle = "#7dd3fc"; clText(x, "6 OY / OY", 1293, thY, "right", 3);
  x.fillStyle = "#5eead4"; clText(x, "12 OY / OY", 1530, thY, "right", 3);
  // brend qatori
  x.fillStyle = "#e2e8f0"; x.fillRect(0, yBr, CL.W, CL.BR);
  x.fillStyle = "#64748b"; x.fillRect(0, yBr, 6, CL.BR);
  x.font = "800 25px Inter, Arial, sans-serif"; x.fillStyle = "#64748b"; clText(x, brand, 42, yBr + CL.BR / 2, "left", 5);
  const bw = x.measureText(brand).width + brand.length * 5;
  x.font = "600 19px Inter, Arial, sans-serif"; x.fillStyle = "#94a3b8"; clText(x, rows.length + " TA MODEL", 42 + bw + 22, yBr + CL.BR / 2 + 1, "left", 1);
  // modellar
  rows.forEach((r, i) => {
    const y0 = yRows + i * CL.ROW, cy = y0 + CL.ROW / 2, price = +r[1];
    x.fillStyle = i % 2 ? "#f0f7f5" : "#ffffff"; x.fillRect(0, y0, CL.W, CL.ROW);
    x.fillStyle = "#e2e8f0"; x.fillRect(0, y0 + CL.ROW - 1, CL.W, 1);
    x.fillStyle = "#1e293b"; clFit(x, String(r[0]).trim(), 600, 23, 700); clText(x, String(r[0]).trim(), 38, cy, "left", 0);
    x.fillStyle = "#b45309"; x.font = "700 27px Inter, Arial, sans-serif"; clText(x, fmt(price), 938, cy, "right", 0);
    if (!noUsd) {
      const u = parseInt(String(r[2] || "").replace(/\D/g, "")) || Math.round(price / state.kurs);
      x.fillStyle = "#047857"; x.font = "600 21px Inter, Arial, sans-serif"; clText(x, "$" + u, 1055, cy, "center", 0);
    }
    x.fillStyle = "#0369a1"; x.font = "600 24px Inter, Arial, sans-serif"; clText(x, fmt(m6(price)), 1295, cy, "right", 0);
    x.fillStyle = "#047857"; x.font = "700 24px Inter, Arial, sans-serif"; clText(x, fmt(m12(price)), 1532, cy, "right", 0);
  });
  // pastki yo'lak
  clGrad(x, yFoot, H);
  x.fillStyle = "#e2e8f0"; x.font = "600 19px Inter, Arial, sans-serif"; clText(x, "Qarshi · t.me/ssmart_uz", 46, yFoot + CL.FOOT / 2, "left", 0);
  x.fillStyle = "#5eead4"; x.font = "800 19px Inter, Arial, sans-serif"; clText(x, "1 YIL KAFOLAT", 1519, yFoot + CL.FOOT / 2, "right", 3);
  const blob = await new Promise(r => jpeg ? cv.toBlob(r, "image/jpeg", 0.97) : cv.toBlob(r, "image/png"));
  return [{ name: brand + "_narxlar_" + dateStr + (jpeg ? ".jpg" : ".png"), blob }];
}

/* Tanlangan dizayn (admin tugmasi) bo'yicha rasm */
export function renderBrand(brand, jpeg) { return state.design === "classic" ? clRenderBrand(brand, jpeg) : nyRenderBrand(brand, jpeg); }
function galTitle() { return "📋 Narxlar rasmi"; }
function setGalTitle() { const t = document.getElementById("nygTitle"); if (t) t.textContent = galTitle(); }

/* ================= HAMMASI BITTA RASMDA (do'kondagi varaq: preview.webp) =================
   Faqat telefonlar, bitta varaqda. Dizayn admin tanlovidan: "classic" (Oddiy) yoki "ny" (Yangi yil). */
const AL = { W: 1200, HEAD: 132, CH: 46, TH: 50, BR: 40, ROW: 42, FOOT: 46 };
const AL_PHONES = ["SAMSUNG", "XIAOMI", "HONOR", "POCO", "APPLE"];
const AL_THEME = {
  classic: {
    head: ["#0b3b30", "#0f5e4c", "#1e3a8a"], bar: ["#6366f1", "#14b8a6", "#a78bfa", "#f59e0b"],
    top: ["#f8fbff", "#e3eefc", "#efe6fb", "#fcefe4"], pill: "#d97706", topSub: "#64748b", flake: null,
    title: "#ffffff",
    chBg: "#f1f5f9", link: "#1d4ed8", cash: "#b91c1c", ink: "#0f172a", alt: "#f6f8fb", line: "#e5e9f0", footAccent: "#5eead4", snow: false,
    brand: { SAMSUNG: ["#1d4ed8", "#e8f0fe"], XIAOMI: ["#c2410c", "#fdeee6"], HONOR: ["#0f766e", "#e3f4f1"], POCO: ["#7c3aed", "#f1eafe"], APPLE: ["#334155", "#eef1f5"] }
  },
  ny: {
    head: ["#0a1a33", "#123a5e", "#0d2f4a"], bar: ["#b8860b", "#f5d37a", "#d4a23c", "#f5d37a"],
    top: ["#f3f8ff", "#e4eefb", "#edf3fb", "#fbf3e2"], pill: "#c8952f", topSub: "#5b6b7f", flake: "96,140,200",
    title: "#f5d37a",
    chBg: "#fbf6ec", link: "#9a6631", cash: "#9a5a1c", ink: "#071521", alt: "#fdfaf3", line: "#ece3d2", footAccent: "#f5d37a", snow: true,
    brand: { SAMSUNG: ["#1d4f4a", "#f3ecdd"], XIAOMI: ["#1d4f4a", "#f3ecdd"], HONOR: ["#1d4f4a", "#f3ecdd"], POCO: ["#1d4f4a", "#f3ecdd"], APPLE: ["#1d4f4a", "#f3ecdd"] }
  }
};
export async function renderAll(jpeg) {
  const T = AL_THEME[state.design === "classic" ? "classic" : "ny"];
  const groups = AL_PHONES.map(b => [b, state.data[b].filter(r => (+r[1] || 0) >= 10000)]).filter(g => g[1].length);
  if (!groups.length) return [];
  try { await Promise.all(["500", "600", "700", "800"].map(w => document.fonts.load(w + " 20px Inter"))); } catch (e) { }
  const nRows = groups.reduce((s, g) => s + g[1].length, 0);
  const yCh = AL.HEAD, yTh = yCh + AL.CH, yBody = yTh + AL.TH;
  const H = yBody + groups.length * AL.BR + nRows * AL.ROW + AL.FOOT;
  const S = Math.min(3, 9800 / (AL.W + H));            // Telegram: eni + bo'yi < 10000 px
  const cv = document.createElement("canvas"); cv.width = Math.round(AL.W * S); cv.height = Math.round(H * S);
  const x = cv.getContext("2d"); x.scale(S, S); x.textBaseline = "middle";
  const F = (w, s) => w + " " + s + "px Inter, 'Segoe UI', Arial, sans-serif";
  const grad = (cols, y0, y1) => { const g = x.createLinearGradient(0, 0, AL.W, 0); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); x.fillStyle = g; x.fillRect(0, y0, AL.W, y1 - y0); };
  const snow = (y0, y1, seed) => {
    if (!T.snow) return; const r = nyRng(seed);
    x.save(); x.beginPath(); x.rect(0, y0, AL.W, y1 - y0); x.clip();
    for (let k = 0; k < 14; k++) nyFlake(x, 300 + r() * (AL.W - 620), y0 + 10 + r() * (y1 - y0 - 20), [5, 7, 9, 12][Math.floor(r() * 4)], .25 + r() * .3, 1);
    for (let k = 0; k < 60; k++) { x.fillStyle = "rgba(255,255,255," + (.2 + r() * .45) + ")"; x.beginPath(); x.arc(r() * AL.W, y0 + r() * (y1 - y0), [1, 1.5, 2][Math.floor(r() * 3)], 0, Math.PI * 2); x.fill(); }
    x.restore();
  };
  const dateStr = nyDate();
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, AL.W, H);
  // sarlavha: saytdagidek och fon + SSMART asl logosi
  grad(T.top, 0, AL.HEAD);
  if (T.flake) {                                        // Yangi yil: och ko'k qor parchalari
    const r = nyRng(2027);
    for (let k = 0; k < 16; k++) {
      const fx = 300 + r() * (AL.W - 720), fy = 14 + r() * (AL.HEAD - 34), fs = [6, 8, 10, 13][Math.floor(r() * 4)];
      x.strokeStyle = "rgba(" + T.flake + "," + (.25 + r() * .3) + ")"; x.lineWidth = 1.3; x.lineCap = "round";
      for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + fs * Math.cos(an), fy + fs * Math.sin(an)); x.stroke(); }
    }
  }
  const logo = await clLoadLogo();
  if (logo) { const lh = 84, lw = lh * logo.naturalWidth / logo.naturalHeight; x.drawImage(logo, 30, (AL.HEAD - 5 - lh) / 2, lw, lh); }
  else { x.fillStyle = "#334155"; x.font = F(800, 44); clText(x, "SSMART", 34, 62, "left", 4); }
  x.fillStyle = T.pill; x.beginPath(); x.roundRect(AL.W - 254, 24, 220, 50, 25); x.fill();
  x.fillStyle = "#ffffff"; x.font = F(800, 27); clText(x, dateStr, AL.W - 144, 50, "center", 1.5);
  x.fillStyle = T.topSub; x.font = F(600, 17); clText(x, "✓ QARSHI · 1 YIL KAFOLAT · UZS", AL.W - 36, 100, "right", 3);
  grad(T.bar, AL.HEAD - 5, AL.HEAD);
  // kanal qatori
  x.fillStyle = T.chBg; x.fillRect(0, yCh, AL.W, AL.CH);
  const cy0 = yCh + AL.CH / 2;
  x.font = F(500, 19); x.fillStyle = "#475569"; clText(x, "Kanal:", 34, cy0, "left", 0);
  let cx = 34 + x.measureText("Kanal: ").width;
  x.font = F(700, 19); x.fillStyle = T.link; clText(x, "@ssmart_uz", cx, cy0, "left", 0);
  cx += x.measureText("@ssmart_uz ").width;
  x.font = F(500, 19); x.fillStyle = "#475569"; clText(x, "— aksiyalar va yangiliklar", cx, cy0, "left", 0);
  // ustun nomlari
  const C = { model: 30, cash: 612, dol: 626, usd: 768, m6: 968, m12: 1172 };
  grad(T.head, yTh, yBody);
  const ty = yTh + AL.TH / 2; x.font = F(800, 17); x.fillStyle = T.snow ? T.title : "#ffffff";
  clText(x, "MODEL", C.model, ty, "left", 2.5); clText(x, "NAQT NARXI", C.cash, ty, "right", 2.5);
  clText(x, "USD", C.usd, ty, "right", 2.5); clText(x, "6 OYLIK / OY", C.m6, ty, "right", 2);
  clText(x, "12 OYLIK / OY", C.m12, ty, "right", 2);
  // brendlar
  let y = yBody;
  groups.forEach(([brand, rows]) => {
    const [col, bg] = T.brand[brand];
    x.fillStyle = bg; x.fillRect(0, y, AL.W, AL.BR);
    x.fillStyle = col; x.fillRect(0, y, 5, AL.BR);
    x.font = F(800, 19); clText(x, "▶ " + brand, 30, y + AL.BR / 2 + 1, "left", 3);
    y += AL.BR;
    rows.forEach((r, i) => {
      const cy = y + AL.ROW / 2 + 1, price = +r[1], name = String(r[0]).trim();
      x.fillStyle = i % 2 ? T.alt : "#ffffff"; x.fillRect(0, y, AL.W, AL.ROW);
      x.fillStyle = T.line; x.fillRect(0, y + AL.ROW - 1, AL.W, 1);
      x.fillStyle = T.ink; clFit(x, name, 600, 21, C.cash - 150 - C.model); clText(x, name, C.model, cy, "left", 0);
      x.fillStyle = T.cash; x.font = F(700, 23); clText(x, fmt(price), C.cash, cy, "right", 0);
      const u = parseInt(String(r[2] || "").replace(/\D/g, "")) || Math.round(price / state.kurs);
      x.fillStyle = T.ink; x.font = F(700, 20); clText(x, "$", C.dol, cy, "left", 0);
      x.font = F(600, 21); clText(x, String(u), C.usd, cy, "right", 0);
      x.font = F(600, 21); clText(x, fmt(m6(price)), C.m6, cy, "right", 0);
      x.font = F(700, 21); clText(x, fmt(m12(price)), C.m12, cy, "right", 0);
      y += AL.ROW;
    });
  });
  // pastki yo'lak
  grad(T.head, y, H); snow(y, H, 2028);
  x.fillStyle = "#e2e8f0"; x.font = F(600, 17); clText(x, "Qarshi · t.me/ssmart_uz", 34, y + AL.FOOT / 2, "left", 0);
  x.fillStyle = T.footAccent; x.font = F(800, 17); clText(x, "1 YIL KAFOLAT", AL.W - 34, y + AL.FOOT / 2, "right", 3);
  const blob = await new Promise(r => jpeg ? cv.toBlob(r, "image/jpeg", 0.97) : cv.toBlob(r, "image/png"));
  return [{ name: "SSMART_narxlar_" + dateStr + (jpeg ? ".jpg" : ".png"), blob }];
}

/* ---- Printer: umumiy varaqni A4 qog'ozga chiqarish ---- */
export async function nyPrint() {
  try {
    toast("⏳ Tayyorlanmoqda…");
    const [im] = await renderAll();
    if (!im) { toast("⚠ Ro'yxat bo'sh"); return; }
    const url = URL.createObjectURL(im.blob);
    const fr = document.createElement("iframe");
    fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.append(fr);
    const d = fr.contentDocument;
    d.open();
    d.write('<!DOCTYPE html><html><head><title>' + im.name + '</title><style>@page{size:A4 portrait;margin:6mm}html,body{margin:0;height:100%}' +
      'body{display:flex;align-items:flex-start;justify-content:center}img{max-width:100%;max-height:100%;object-fit:contain}</style></head>' +
      '<body><img src="' + url + '"></body></html>');
    d.close();
    const img = d.querySelector("img");
    await (img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; }));
    fr.contentWindow.focus(); fr.contentWindow.print();
    setTimeout(() => { fr.remove(); URL.revokeObjectURL(url); }, 60000);
  } catch (e) { console.error(e); toast("✕ Printer: " + (e.message || "xatolik")); }
}
