// Daily Spending: a phone app that keeps everything on this phone.
// No network calls: screenshots and PDFs are read here with bundled Tesseract and pdf.js.
{
'use strict';
const SOURCES=[["Google Pay","--s-gpay"],["Milk Basket","--s-mb"],["Cash","--s-cash"],["Card","--s-card"],["Other","--s-oth"]];
const CATS=["Groceries","Food & eating out","Transport","Bills & recharges","Shopping","Health","Home","Other"];
const RULES=[[/milk ?basket|milkbasket/i,"Groceries","Milk Basket"],[/milk|dairy|bigbasket|blinkit|zepto|instamart|grocer|kirana|mart\b|dmart|vegetable|sabzi/i,"Groceries"],[/swiggy|zomato|restaurant|cafe|hotel|food|bakery|tea|chai/i,"Food & eating out"],[/uber|ola\b|rapido|metro|petrol|fuel|irctc|railway|fastag|parking|auto/i,"Transport"],[/airtel|jio|\bvi\b|vodafone|electric|bescom|msedcl|torrent|recharge|gas|bill|broadband|dth|insurance|rent/i,"Bills & recharges"],[/amazon|flipkart|myntra|meesho|ajio|nykaa/i,"Shopping"],[/pharma|medical|chemist|apollo|hospital|clinic|1mg|netmeds/i,"Health"]];
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today=()=>ymd(new Date());
const rupee=n=>"₹"+Math.round(n).toLocaleString("en-IN");
const rupee2=n=>"₹"+Number(n).toLocaleString("en-IN",{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const srcVar=s=>(SOURCES.find(x=>x[0]===s)||SOURCES[4])[1];
const fullYear=y=>{y=+y;return y<100?2000+y:y};
const okDate=(y,m,d)=>{y=fullYear(y);m=+m;d=+d;if(!(m>=1&&m<=12&&d>=1&&d<=31&&y>2000&&y<2100))return null;return y+"-"+pad(m)+"-"+pad(d)};
function findDate(t){let m;
 if(m=t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/))return okDate(m[1],m[2],m[3]);
 if(m=t.match(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})\b/))return okDate(m[3],m[2],m[1]);
 if(m=t.match(/\b(\d{1,2})[- ]?([A-Za-z]{3})[a-z]*[-, ]*'?(\d{2,4})\b/)){const mo=MON[m[2].toLowerCase()];if(mo)return okDate(m[3],mo,m[1])}
 if(m=t.match(/\b([A-Za-z]{3})[a-z]* (\d{1,2}),? (\d{4})\b/)){const mo=MON[m[1].toLowerCase()];if(mo)return okDate(m[3],mo,m[2])}
 return null}
const AMT=/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i;
const num=s=>parseFloat(String(s).replace(/,/g,""));
function classify(payee,src){for(const r of RULES)if(r[0].test(payee))return{cat:r[1],src:r[2]||src};return{cat:"Other",src}}
function parseStatement(text){
 const t=text.replace(/\s+/g," "),re=/\b(\d{1,2}) ([A-Za-z]{3})[a-z]*,? (\d{4})\b/g,hits=[];let m;
 while(m=re.exec(t))if(MON[m[2].toLowerCase()])hits.push({i:m.index,d:okDate(m[3],MON[m[2].toLowerCase()],m[1])});
 const out=[];
 hits.forEach((h,k)=>{const chunk=t.slice(h.i,k+1<hits.length?hits[k+1].i:t.length);
  if(/received from|refund|cashback|credited to/i.test(chunk))return;
  const pm=chunk.match(/(?:paid to|sent to|money sent to|paid)\s+(.+?)(?=\s+(?:upi|transaction|paid by|from|₹|rs\.?\s|inr)|$)/i);
  const am=chunk.match(AMT);if(!pm||!am||!h.d)return;
  const ref=(chunk.match(/upi transaction id:?\s*(\d{6,})/i)||[])[1]||"";
  const payee=pm[1].trim().slice(0,60),c=classify(payee,"Google Pay");
  out.push({date:h.d,amount:num(am[1]),payee,source:c.src,category:c.cat,ref})});
 return out}
function parseTexts(text,src){
 const parts=text.split(/\n\s*\n|\r?\n(?=.*(?:₹|rs\.?|inr)\s*\d)/i).map(s=>s.replace(/\s+/g," ").trim()).filter(Boolean),out=[];
 for(const p of parts){const am=p.match(AMT);if(!am)continue;
  const debit=/debited|spent|paid|sent|withdrawn|\bdr\b|purchase|deducted/i.test(p),credit=/credited|received|refund|\bcr\b/i.test(p);
  if(!debit||(credit&&!/debited|spent|sent|paid/i.test(p)))continue;
  const pm=p.match(/(?:\bto\b|\bat\b|vpa|trf to|towards|info:?)\s*:?\s*([A-Za-z0-9@._&' -]{2,50}?)(?=\s+(?:on|ref|upi|via|avl|avbl|from|not you|if not)\b|[.;]|$)/i);
  const payee=pm?pm[1].replace(/^vpa\s+/i,"").trim():"",c=classify(payee+" "+p,src);
  const ref=(p.match(/(?:upi ref(?:erence)?(?: no)?|ref(?: no)?|rrn|txn(?: id)?)[:.\s#-]*(\d{6,})/i)||[])[1]||"";
  out.push({date:findDate(p)||today(),amount:num(am[1]),payee:payee||p.slice(0,40),source:c.src,category:c.cat,ref})}
 return out}
function splitCsv(line){const r=[];let cur="",q=false;for(const ch of line){if(ch=='"')q=!q;else if(ch==","&&!q){r.push(cur);cur=""}else cur+=ch}r.push(cur);return r.map(s=>s.trim())}
function parseCsv(text){const out=[];
 for(const line of text.split(/\r?\n/)){if(!line.trim())continue;const c=splitCsv(line);const d=findDate(c[0]||"");const a=num((c[1]||"").replace(/[₹rs]/gi,""));if(!d||!(a>0))continue;
  const src=SOURCES.some(s=>s[0]===c[2])?c[2]:"Other",cat=CATS.includes(c[3])?c[3]:classify(c[4]||"",src).cat;out.push({date:d,amount:a,payee:c[4]||"",source:src,category:cat,ref:""})}
 return out}


// ---------- screenshot text (OCR) reader
const AMT2=/(?:₹|rs\.?|inr|%|¥|=|₹)\s*([\d,]+(?:\.\d{1,2})?)/i;
function shortDate(line){const t=today(),now=new Date();let m;
 if(/\btoday\b/i.test(line))return t;
 if(/\byesterday\b/i.test(line)){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1);return ymd(d)}
 const mk=(d,mo)=>{let y=now.getFullYear(),r=okDate(y,mo,d);if(r&&r>t)r=okDate(y-1,mo,d);return r};
 if(m=line.match(/\b(\d{1,2})\s+([A-Za-z]{3})[a-z]*\b/)){const mo=MON[m[2].toLowerCase()];if(mo)return mk(m[1],mo)}
 if(m=line.match(/\b([A-Za-z]{3})[a-z]*\s+(\d{1,2})\b/)){const mo=MON[m[1].toLowerCase()];if(mo)return mk(m[2],mo)}
 return null}
function cleanPayee(s){return s.replace(AMT2,"").replace(/^\s*(?:[O0o@]|\(\)|\[\])\s+/,"").replace(/[-–+]\s*$/,"").replace(/^(?:paid to|sent to|to|paid)\s*:?\s*/i,"").replace(/\b(completed|successful|pending|failed)\b/ig,"").replace(/\s{2,}/g," ").replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9.)]+$/g,"").trim().slice(0,60)}
function parseOcr(text){
 // A date line belongs to the payment just above it if that payment has no date yet (Google Pay list rows),
 // otherwise it labels the payments that follow (date headers).
 const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),out=[];let ctx=null,saw=false,last=null,prev="",firstDate=null;
 for(const line of lines){const d=findDate(line)||shortDate(line);
  const am=line.match(AMT2),isAmt=am&&num(am[1])>0&&!/\d%/.test(line.replace(am[0],""));
  if(d&&!isAmt){firstDate=firstDate||d;if(last&&!last.date)last.date=d;else{ctx=d;saw=true}continue}
  if(isAmt){
   if(/received|credited|refund|cashback|^\s*\+/i.test(line)||/^\+/.test(line.trim().split(/\s+/).pop())||/\+\s*(?:₹|rs|%)/i.test(line)||/balance|limit|reward|offer|scratch|earn/i.test(line)){last={date:d||null};prev="";continue}
   let payee=cleanPayee(line.replace(/\b\d{1,2}\s+[A-Za-z]{3}[a-z]*(,?\s*\d{4})?\b/,""));if(payee.length<2)payee=cleanPayee(prev);
   last={date:d||(saw?ctx:null),amount:num(am[1]),payee,raw:line};saw=false;out.push(last);prev="";continue}
  if(!/^(upi|transaction|google|from|paid by|bank|completed|successful)/i.test(line))prev=line}
 const ref=(text.match(/upi transaction id:?\s*(\d{6,})/i)||[])[1]||"";
 return out.map(e=>{const c=classify(e.payee+" "+e.raw,"Google Pay");return{date:e.date||firstDate||today(),amount:e.amount,payee:e.payee,source:c.src,category:c.cat,ref:out.length===1?ref:""}})}

// Tesseract has no ₹ glyph: it reads it as 3, 2, 7, % or similar, or fuses it into the first digit.
// Rebuild each line from word boxes and turn the line's closing amount back into ₹ + digits.
const median=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[b.length>>1]:0};
const indian=s=>/^\d{1,3}$/.test(s)||/^\d{1,2}(,\d{2})*,\d{3}$/.test(s);
function fixAmount(word){
 let t=word.text.replace(/[^\d,.%=¥₹+\-xXzZF?]/g,""),sign="";
 if(/^[+\-]/.test(t)){sign=t[0];t=t.slice(1)}
 t=t.replace(/^\d?[^\d,.]+(?=\d)/,"%");
 if(!t||!/\d/.test(t))return null;
 if(/^\D/.test(t))return/^[\d,]+(\.\d{1,2})?$/.test(t.slice(1))?sign+"₹"+t.slice(1):null;
 if(!/^\d[\d,]*(\.\d{1,2})?$/.test(t))return null;
 const int=t.split(".")[0],syms=(word.symbols||[]).filter(x=>/\d/.test(x.text)),ws=syms.map(x=>x.bbox.x1-x.bbox.x0);
 if(ws.length>1&&ws[0]>=1.5*median(ws.slice(1)))return sign+"₹"+t;
 const lead=/[237]/.test(int[0]),rest=int.slice(1);
 if(!int.includes(",")){if(int.length>=4||(lead&&int.length>=2))return sign+"₹"+t.slice(1);return sign+"₹"+t}
 if(!indian(int)&&indian(rest))return sign+"₹"+t.slice(1);
 if(lead&&indian(rest))return sign+"₹"+t.slice(1);
 return sign+"₹"+t}
function linesFromBlocks(data){const out=[];
 for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[]){const words=(l.words||[]).slice();if(!words.length)continue;
  let txt=words.map(w=>w.text);const lw=words[words.length-1],plain=txt.join(" ");
  const guard=/\b(id|ref|upi|bank|a\/c|ac|xx|card|ending|no\.?|phone|mobile|\d{1,2}:\d{2})\b/i.test(plain)||/\d{8,}/.test(lw.text);
  if(!guard&&/\d/.test(lw.text)&&lw.text.replace(/\D/g,"").length<=7&&!(findDate(plain)||shortDate(plain))){const f=fixAmount(lw);if(f)txt[txt.length-1]=f}
  out.push(txt.join(" "))}
 return out.join("\n")}

// ---------- state & storage (this phone only)
let items=[],pending=null;
const LS="spend.v1";
const keyOf=e=>e.ref?"r:"+e.ref:"k:"+e.date+"|"+e.amount+"|"+(e.payee||"").toLowerCase();
function setItems(list){items=list.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0));render()}
function save(){try{localStorage.setItem(LS,JSON.stringify(items))}catch(e){$("store").textContent="This phone's storage is full, so the last change was not saved."}}
function load(){try{const l=JSON.parse(localStorage.getItem(LS)||"[]");return Array.isArray(l)?l.filter(valid).map(norm):[]}catch(e){return[]}}
const valid=e=>e&&typeof e.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&+e.amount>0;
const norm=e=>({id:String(e.id||Math.random().toString(36).slice(2)),ts:+e.ts||0,date:e.date,amount:+e.amount,payee:String(e.payee||"").slice(0,80),source:SOURCES.some(s=>s[0]===e.source)?e.source:"Other",category:CATS.includes(e.category)?e.category:"Other",ref:String(e.ref||"")});
function addEntries(list){const seen=new Set(items.map(keyOf));let added=0;const now=Date.now();
 for(const e of list){if(!valid(e))continue;const k=keyOf(e);if(seen.has(k))continue;seen.add(k);items.push(norm({...e,id:now.toString(36)+Math.random().toString(36).slice(2,7),ts:now+added}));added++}
 setItems(items);save();return{added,skipped:list.length-added}}
function removeEntry(id){items=items.filter(x=>x.id!==id);setItems(items);save()}

function sum(l){return l.reduce((s,e)=>s+e.amount,0)}
function render(){
 const t=today(),mk=$("mPick").value||t.slice(0,7),mItems=items.filter(e=>e.date.slice(0,7)===mk);
 const tSum=sum(items.filter(e=>e.date===t)),mSum=sum(mItems);
 const isNow=mk===t.slice(0,7),[y,m]=mk.split("-").map(Number),days=isNow?new Date().getDate():new Date(y,m,0).getDate();
 const mName=new Date(y,m-1,1).toLocaleString("en-IN",{month:"long",year:"numeric"});
 $("kToday").textContent=rupee(tSum);$("kMonth").textContent=rupee(mSum);$("kMonthL").textContent=isNow?"This month":mName;$("kAvg").textContent=rupee(days?mSum/days:0);
 $("headline").textContent=items.length?(tSum?"You've spent "+rupee(tSum)+" today":"Nothing spent today yet"):"Your daily spending";
 $("catH").textContent="By category, "+mName;$("srcH").textContent="By source, "+mName;
 bars("byCat",group(mItems,"category"),()=>"var(--cob)");bars("bySrc",group(mItems,"source"),k=>"var("+srcVar(k)+")");
 drawChart();renderLog(mk)}
function group(l,f){const g={};for(const e of l)g[e[f]]=(g[e[f]]||0)+e.amount;return Object.entries(g).sort((a,b)=>b[1]-a[1])}
function bars(id,rows,col){const max=rows[0]?rows[0][1]:1;$(id).innerHTML=rows.length?rows.map(([k,v])=>`<div><span>${esc(k)}</span><span class="track"><span class="fill" style="display:block;width:${(v/max*100).toFixed(1)}%;background:${col(k)}"></span></span><span class="amt">${rupee(v)}</span></div>`).join(""):'<p class="hint">Nothing yet for this month.</p>'}
function renderLog(mk){
 const q=$("q").value.trim().toLowerCase(),l=items.filter(e=>e.date.slice(0,7)===mk&&(!q||(e.payee+" "+e.category+" "+e.source).toLowerCase().includes(q)));
 if(!l.length){$("logWrap").innerHTML=`<div class="empty">${items.length?"No spends match this month.":"No spends yet. Share a Google Pay screenshot to this app, or add one above."}</div>`;return}
 const byDay={};for(const e of l)(byDay[e.date]=byDay[e.date]||[]).push(e);
 const rows=Object.keys(byDay).sort().reverse().map(d=>{const dt=new Date(d+"T00:00");return`<tr class="day"><td colspan="4">${esc(dt.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"}))}</td><td class="amt">${rupee(sum(byDay[d]))}</td><td></td></tr>`+byDay[d].map(e=>`<tr><td>${esc(e.payee||"—")}</td><td><span class="dot" style="background:var(${srcVar(e.source)})"></span>${esc(e.source)}</td><td>${esc(e.category)}</td><td></td><td class="amt">${rupee2(e.amount)}</td><td><button class="ghost" data-del="${esc(e.id)}" aria-label="Delete">Delete</button></td></tr>`).join("")}).join("");
 $("logWrap").innerHTML=`<div class="scroll"><table class="stack"><thead><tr><th>What for</th><th>Source</th><th>Category</th><th></th><th style="text-align:right">Amount</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`}
const svg=$("chart");
function drawChart(){
 const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
 const days=[],base=new Date();for(let i=29;i>=0;i--){const d=new Date(base.getFullYear(),base.getMonth(),base.getDate()-i);days.push(ymd(d))}
 const per=days.map(d=>{const g={};for(const e of items)if(e.date===d)g[e.source]=(g[e.source]||0)+e.amount;return g});
 const tot=per.map(g=>Object.values(g).reduce((a,b)=>a+b,0)),max=Math.max(100,...tot),narrow=W<520;
 const L=narrow?8:56,R=8,T=14,B=28,cw=(W-L-R)/30,bw=Math.max(3,cw*0.68),sc=v=>(H-T-B)*v/max;
 const step=Math.pow(10,Math.floor(Math.log10(max))),tick=max/step>5?step*2:max/step>2.5?step:step/2;let g="";
 if(!narrow)for(let v=0;v<=max;v+=tick){const y=H-B-sc(v);g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${L-8}" y="${y+4}" text-anchor="end" font-size="12" fill="var(--mut)">${v>=1000?(v/1000)+"k":v}</text>`}
 per.forEach((p,i)=>{let y=H-B;const x=L+i*cw+(cw-bw)/2;for(const[s,c]of SOURCES){const v=p[s];if(!v)continue;const h=sc(v);y-=h;g+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1,h).toFixed(1)}" fill="var(${c})" rx="1.5"><title>${esc(days[i])}: ${esc(s)} ${rupee(v)}</title></rect>`}
  if(i%(narrow?7:5)===4||i===29){const d=new Date(days[i]+"T00:00");g+=`<text x="${(x+bw/2).toFixed(1)}" y="${H-8}" text-anchor="middle" font-size="12" fill="var(--mut)">${i===29?"Today":d.getDate()+" "+d.toLocaleString("en-IN",{month:"short"})}</text>`}});
 if(!items.length)g+=`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="15" fill="var(--mut)">Your days will fill in here</text>`;
 svg.innerHTML=g}
const ro=new ResizeObserver(drawChart);ro.observe(svg);


// ---------- preview (every field editable)
const catOpts=v=>CATS.map(c=>`<option${c===v?" selected":""}>${esc(c)}</option>`).join("");
function showPreview(list,note){pending=list;
 if(!list.length){$("preview").hidden=true;$("impNote").textContent=note||"Couldn't find any payments in that.";return}
 $("pvBody").innerHTML=list.map((e,i)=>`<tr data-i="${i}"><td><input type="checkbox" class="chk" checked aria-label="Include"></td><td class="c"><input type="date" value="${esc(e.date)}" aria-label="Date"></td><td class="p"><input value="${esc(e.payee)}" aria-label="Paid to"></td><td class="c"><select aria-label="Category">${catOpts(e.category)}</select></td><td><input type="number" inputmode="decimal" step="0.01" min="0" value="${esc(e.amount)}" aria-label="Amount" style="text-align:right"></td></tr>`).join("");
 $("preview").hidden=false;$("impNote").textContent=`Found ${list.length} payment${list.length>1?"s":""}. Check each one, fix anything misread, then add.`}
$("pvAdd").onclick=()=>{const keep=[];
 for(const tr of $("pvBody").rows){const f=tr.querySelectorAll("input,select"),e=pending[+tr.dataset.i];if(!f[0].checked)continue;
  const payee=f[2].value.trim(),c=classify(payee,e.source);keep.push({...e,date:f[1].value||e.date,payee,category:f[3].value,amount:num(f[4].value),source:/milk ?basket/i.test(payee)?"Milk Basket":e.source})}
 const r=addEntries(keep);$("preview").hidden=true;pending=null;$("impNote").textContent=`Added ${r.added}.`+(r.skipped?` ${r.skipped} were already here or had no amount, so I skipped them.`:"")};
$("pvCancel").onclick=()=>{$("preview").hidden=true;pending=null;$("impNote").textContent=""};
$("txtGo").onclick=()=>showPreview(parseTexts($("txtIn").value,"Google Pay"));
$("csvGo").onclick=()=>showPreview(parseCsv($("txtIn").value),"No rows had a date and an amount.");

// ---------- reading files on the phone
const V=new URL("vendor/",location.href).href;
const prog=(p,label)=>{$("prog").hidden=p==null;$("progBar").style.width=Math.round((p||0)*100)+"%";if(label)$("impNote").textContent=label};
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
let ocrWorker=null;
async function getOcr(){if(ocrWorker)return ocrWorker;if(!window.Tesseract)await loadScript(V+"tesseract.min.js");
 ocrWorker=await Tesseract.createWorker("eng",1,{workerPath:V+"worker.min.js",corePath:V,langPath:V,gzip:false,workerBlobURL:false,
  logger:m=>{if(m.status==="recognizing text")prog(m.progress,"Reading the screenshot…");else prog(0.05,"Getting the reader ready…")}});
 return ocrWorker}
async function prepImage(blob){const bmp=await createImageBitmap(blob),scale=bmp.width<900?2:1,c=document.createElement("canvas");c.width=bmp.width*scale;c.height=bmp.height*scale;
 const x=c.getContext("2d");x.drawImage(bmp,0,0,c.width,c.height);const im=x.getImageData(0,0,c.width,c.height),p=im.data;let sum=0;
 for(let i=0;i<p.length;i+=4){const g=0.299*p[i]+0.587*p[i+1]+0.114*p[i+2];p[i]=p[i+1]=p[i+2]=g;sum+=g}
 if(sum/(p.length/4)<128)for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=255-p[i];
 x.putImageData(im,0,0);return c}
async function readImages(blobs){const found=[];let raw="";
 try{const w=await getOcr();
  for(const [i,b] of blobs.entries()){prog(0,`Reading screenshot ${i+1} of ${blobs.length}…`);const {data}=await w.recognize(await prepImage(b),{},{text:true,blocks:true});const t=linesFromBlocks(data)||data.text;raw+=(raw?"\n\n":"")+t;found.push(...parseOcr(t))}}
 catch(e){prog(null);$("impNote").textContent="Couldn't read that screenshot. Try a clearer one, or add it by hand.";return}
 prog(null);$("raw").value=raw;$("rawBox").hidden=!raw;showPreview(found,"I read the screenshot but couldn't spot a payment amount. The text I read is below.")}
let pdfBuf=null;
async function readPdf(pw){prog(0.1,"Reading the statement…");
 try{if(!window.pdfjsLib){await loadScript(V+"pdf.min.js");pdfjsLib.GlobalWorkerOptions.workerSrc=V+"pdf.worker.min.js"}
  const doc=await pdfjsLib.getDocument({data:pdfBuf.slice(0),password:pw||undefined,isEvalSupported:false}).promise;let text="";
  for(let p=1;p<=doc.numPages;p++){const c=await(await doc.getPage(p)).getTextContent();text+=c.items.map(i=>i.str).join(" ")+"\n";prog(p/doc.numPages)}
  prog(null);$("pwBox").hidden=true;$("raw").value=text;$("rawBox").hidden=false;showPreview(parseStatement(text),"I read the PDF but couldn't find Google Pay payments in it.")}
 catch(e){prog(null);if(e&&e.name==="PasswordException"){$("pwBox").hidden=false;$("impNote").textContent=pw?"That password didn't work.":"";$("pw").focus()}else $("impNote").textContent="Couldn't read that PDF."}}
async function handleFiles(files){const imgs=[],pdfs=[];for(const f of files){if(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name||""))pdfs.push(f);else if(/^image\//.test(f.type))imgs.push(f)}
 $("rawBox").hidden=true;
 if(pdfs.length){pdfBuf=new Uint8Array(await pdfs[0].arrayBuffer());await readPdf();return}
 if(imgs.length)await readImages(imgs);else $("impNote").textContent="That isn't a picture or a PDF."}
$("fileIn").onchange=e=>{const f=[...e.target.files];e.target.value="";if(f.length)handleFiles(f)};
$("pwGo").onclick=()=>pdfBuf&&readPdf($("pw").value);

// files shared from the gallery land in a local cache via sw.js
async function readInbox(){if(!("caches" in window))return;const inbox=await caches.open("share-inbox"),reqs=await inbox.keys();if(!reqs.length)return;
 const files=[];let text="";
 for(const r of reqs){const res=await inbox.match(r);if(!res)continue;const type=res.headers.get("Content-Type")||"";
  if(type.startsWith("text/plain"))text+=await res.text()+"\n\n";else{const b=await res.blob();files.push(new File([b],decodeURIComponent(res.headers.get("X-Name")||"shared"),{type}))}
  await inbox.delete(r)}
 history.replaceState(null,"",location.pathname);
 if(files.length)await handleFiles(files);else if(text.trim()){$("txtIn").value=text.trim();showPreview(parseTexts(text,"Google Pay"),"I couldn't spot a payment in what you shared.")}}

// ---------- backup
function download(name,type,body){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
$("bkSave").onclick=()=>{download(`spending-backup-${today()}.json`,"application/json",JSON.stringify({app:"daily-spending",version:1,items},null,1));$("bkNote").textContent=`Saved ${items.length} spends to your Downloads.`};
$("csvSave").onclick=()=>{const q=s=>/[",]/.test(s)?'"'+String(s).replace(/"/g,'""')+'"':s;download(`spending-${today()}.csv`,"text/csv","date,amount,source,category,note\n"+items.slice().reverse().map(e=>[e.date,e.amount,e.source,e.category,q(e.payee||"")].join(",")).join("\n"))};
$("bkIn").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
 try{const j=JSON.parse(await f.text()),l=Array.isArray(j)?j:j.items;if(!Array.isArray(l))throw 0;const r=addEntries(l.filter(valid));$("bkNote").textContent=`Restored ${r.added}. ${r.skipped?r.skipped+" were already here.":""}`}
 catch(_){$("bkNote").textContent="That file isn't a Daily Spending backup."}};

// ---------- install
let deferred=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;$("installBtn").hidden=false});
$("installBtn").onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$("installBtn").hidden=true};

// ---------- wiring
const opts=a=>a.map(x=>`<option>${esc(Array.isArray(x)?x[0]:x)}</option>`).join("");
$("fSrc").innerHTML=opts(SOURCES);$("fCat").innerHTML=opts(CATS);
$("fDate").value=today();$("mPick").value=today().slice(0,7);
$("legend").innerHTML=SOURCES.map(([s,c])=>`<span><i style="background:var(${c})"></i>${esc(s)}</span>`).join("");
$("fNote").oninput=()=>{const c=classify($("fNote").value,$("fSrc").value);if(c.cat!=="Other")$("fCat").value=c.cat};
$("addForm").onsubmit=e=>{e.preventDefault();const a=num($("fAmt").value);if(!(a>0))return;
 addEntries([{date:$("fDate").value||today(),amount:a,payee:$("fNote").value.trim(),source:$("fSrc").value,category:$("fCat").value,ref:"t"+Date.now()}]);
 $("addNote").textContent="Added "+rupee2(a)+".";$("fAmt").value="";$("fNote").value="";$("fAmt").focus()};
$("logWrap").onclick=e=>{const id=e.target.dataset&&e.target.dataset.del;if(id)removeEntry(id)};
$("mPick").onchange=render;$("q").oninput=()=>renderLog($("mPick").value);
setItems(load());
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").then(()=>navigator.serviceWorker.ready).then(readInbox).catch(()=>{});
}
