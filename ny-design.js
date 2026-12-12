/* ================= YANGI YIL DIZAYNI (narx rasmi) =================
   Fon: ny-bg.png (dizayndan matnlari o'chirilgan toza nusxa, 1300x924).
   Matnlar canvas'da Inter shriftida yoziladi, natija 2x (2600x1848).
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
  return fetch('ny-bg.png').then(r=>{if(!r.ok)throw new Error('ny-bg.png: HTTP '+r.status);return r.blob()})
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
  return data[brand].filter(r=>(+r[1]||0)>=10000).map(   // 1, 2 kabi "narx yo'q" qatorlar chiqmasin([model,price,usd])=>{
    const u=parseInt(String(usd||'').replace(/\D/g,''))||0;
    const usdVal=u>0?u:Math.round(price/KURS);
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
  const c1=document.createElement('canvas');c1.width=W;c1.height=H;
  c1.getContext('2d').drawImage(bg,0,0,W,H);
  nyHideRows(c1,rows.length);
  // 2x natija
  const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;
  const x=cv.getContext('2d');
  x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  x.drawImage(c1,0,0,W*2,H*2);
  x.scale(2,2);x.textBaseline='alphabetic';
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
async function nyRenderBrand(brand){
  const rows=nyRows(brand);if(!rows.length)return [];
  const dateStr=nyDate(),out=[];
  const pages=Math.ceil(rows.length/NY_PER_PAGE);
  for(let p=0;p<pages;p++){
    const cv=await nyRenderPage(brand,rows.slice(p*NY_PER_PAGE,(p+1)*NY_PER_PAGE),rows.length,dateStr);
    const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
    const suffix=pages>1?'_'+(p+1):'';
    out.push({name:brand+'_narxlar_'+dateStr+suffix+'.png',blob});
  }
  return out;
}
function nySave(img){
  const a=document.createElement('a');a.href=URL.createObjectURL(img.blob);a.download=img.name;
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
async function nyDownload(brand){
  const brands=brand==='ALL'?BRANDS:[brand];
  try{
    let n=0;
    for(const b of brands){
      const imgs=await nyRenderBrand(b);
      for(const im of imgs){nySave(im);n++;await new Promise(r=>setTimeout(r,400))}
    }
    toast(n?'✓ '+n+' ta PNG saqlandi!':'⚠ Ro’yxat bo’sh');
  }catch(e){console.error(e);toast('✕ Yangi yil dizayni: '+(e.message||'xatolik'))}
}

/* ---- saytda ko'rinadigan galereya: barcha brendlar narxi yangi dizaynda ---- */
const NY_GAL_LS='ssmart_ny_gallery_closed';
let nyGalTimer=null,nyGalBusy=false,nyGalAgain=false,nyGalUrls=[];
function nyGalInit(){
  if(document.getElementById('nyGallery'))return;
  const st=document.createElement('style');
  st.textContent=`
  #nyGallery{margin:14px auto 18px;max-width:1300px;padding:14px;border-radius:16px;
    background:linear-gradient(135deg,#0b2340,#15406a);box-shadow:0 6px 24px rgba(0,0,0,.18)}
  #nyGallery .nyg-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;color:#fff;font-weight:800;font-size:17px}
  #nyGallery .nyg-head .sp{flex:1}
  #nyGallery button{border:0;border-radius:10px;padding:8px 14px;font-weight:700;cursor:pointer;font-size:13px}
  #nyGallery .b-gold{background:linear-gradient(90deg,#e7b95c,#c98b2c);color:#2a1600}
  #nyGallery .b-ghost{background:rgba(255,255,255,.14);color:#fff}
  #nyGallery .nyg-list{display:grid;grid-template-columns:1fr;gap:14px;margin-top:12px}
  @media(min-width:1100px){#nyGallery .nyg-list{grid-template-columns:1fr 1fr}}
  #nyGallery .nyg-item{position:relative}
  #nyGallery .nyg-item img{width:100%;display:block;border-radius:10px;cursor:zoom-in;background:#0b2340}
  #nyGallery .nyg-item .dl{position:absolute;right:8px;bottom:8px;opacity:.92}
  #nyGallery .nyg-msg{color:#cfe0f0;font-size:13px;margin-top:10px}
  #nyGallery.closed .nyg-list,#nyGallery.closed .nyg-msg{display:none}
  #nyZoom{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.88);display:none;align-items:center;justify-content:center;cursor:zoom-out}
  #nyZoom img{max-width:98vw;max-height:96vh;border-radius:8px}`;
  document.head.appendChild(st);
  const box=document.createElement('div');box.id='nyGallery';
  box.innerHTML=`<div class="nyg-head">🎄 Yangi yil narxlari <span class="sp"></span>
    <button class="b-gold" onclick="nyDownload('ALL')">⬇ Hammasini yuklab olish</button>
    <button class="b-ghost" id="nygToggle" onclick="nyGalToggle()">Yashirish</button></div>
    <div class="nyg-msg" id="nygMsg">⏳ Tayyorlanmoqda...</div><div class="nyg-list" id="nygList"></div>`;
  const tabs=document.querySelector('.tabs');
  if(tabs&&tabs.parentNode)tabs.parentNode.insertBefore(box,tabs);else document.body.prepend(box);
  const z=document.createElement('div');z.id='nyZoom';z.innerHTML='<img>';z.onclick=()=>z.style.display='none';
  document.body.appendChild(z);
  try{if(localStorage.getItem(NY_GAL_LS)==='1')nyGalSetClosed(true)}catch(e){}
  // narx o'zgarsa (autoSave chaqiriladi) — galereya avtomatik yangilanadi
  if(typeof window.autoSave==='function'&&!window.autoSave.__ny){
    const orig=window.autoSave;
    window.autoSave=function(){const r=orig.apply(this,arguments);nyGalSchedule();return r};
    window.autoSave.__ny=true;
  }
  nyGalSchedule(300);
}
function nyGalSetClosed(c){
  const g=document.getElementById('nyGallery');g.classList.toggle('closed',c);
  document.getElementById('nygToggle').textContent=c?'Ko‘rsatish':'Yashirish';
  try{localStorage.setItem(NY_GAL_LS,c?'1':'0')}catch(e){}
  if(!c)nyGalSchedule(50);
}
function nyGalToggle(){nyGalSetClosed(!document.getElementById('nyGallery').classList.contains('closed'))}
function nyGalSchedule(ms){clearTimeout(nyGalTimer);nyGalTimer=setTimeout(nyGalRefresh,ms==null?900:ms)}
async function nyGalRefresh(){
  const g=document.getElementById('nyGallery');if(!g||g.classList.contains('closed'))return;
  if(nyGalBusy){nyGalAgain=true;return}
  nyGalBusy=true;
  const list=document.getElementById('nygList'),msg=document.getElementById('nygMsg');
  try{
    const items=[];
    for(const b of BRANDS){for(const im of await nyRenderBrand(b))items.push(im)}
    nyGalUrls.forEach(u=>URL.revokeObjectURL(u));nyGalUrls=[];
    list.innerHTML='';
    items.forEach(im=>{
      const u=URL.createObjectURL(im.blob);nyGalUrls.push(u);
      const d=document.createElement('div');d.className='nyg-item';
      const img=document.createElement('img');img.src=u;img.alt=im.name;img.loading='lazy';
      img.onclick=()=>{const z=document.getElementById('nyZoom');z.querySelector('img').src=u;z.style.display='flex'};
      const bt=document.createElement('button');bt.className='b-gold dl';bt.textContent='⬇ PNG';bt.onclick=()=>nySave(im);
      d.append(img,bt);list.appendChild(d);
    });
    msg.textContent=items.length?'':'Narxi kiritilgan model yo‘q.';
    msg.style.display=items.length?'none':'';
  }catch(e){console.error(e);msg.style.display='';msg.textContent='✕ Rasm tayyorlanmadi: '+(e.message||e)}
  nyGalBusy=false;
  if(nyGalAgain){nyGalAgain=false;nyGalSchedule(200)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',nyGalInit);else nyGalInit();
