// Daily Spending: a phone app that keeps everything on this phone.
// No network calls: screenshots and PDFs are read here with bundled Tesseract and pdf.js.
{
'use strict';
const APP_VERSION="3";
const SOURCES=[["Google Pay","--s-gpay"],["Milk Basket","--s-mb"],["Cash","--s-cash"],["Card","--s-card"],["UPI","--s-upi"],["Bank transfer","--s-bank"],["Other","--s-oth"]];
// Money out: "spend" is gone, "invest" comes back to you.
const OUT_CATS=[["Groceries","spend"],["Food & eating out","spend"],["Transport","spend"],["Fuel","spend"],["Bills & utilities","spend"],["Mobile & internet","spend"],["Rent & home","spend"],["Shopping","spend"],["Health","spend"],["Education","spend"],["Entertainment","spend"],["Travel","spend"],["Personal care","spend"],["Gifts & donations","spend"],["Insurance","spend"],["Loan EMI","spend"],["Fees & charges","spend"],["Other","spend"],
 ["Mutual funds & SIP","invest"],["Stocks","invest"],["FD & RD","invest"],["PPF, NPS & EPF","invest"],["Gold","invest"],["Lent to someone","invest"]];
const IN_CATS=["Salary","Received from someone","Refund & cashback","Interest & dividends","Investment returned","Other income"];
const KIND=Object.fromEntries(OUT_CATS);
const OLD_CATS={"Bills & recharges":"Bills & utilities","Home":"Rent & home"};
const kindOf=e=>e.type==="in"?"in":KIND[e.category]||"spend";
const RULES=[[/milk ?bask|milkbask/i,"Groceries","Milk Basket"],
 [/\bsip\b|mutual ?funds?|\bmf\b|groww|kuvera|paytm money|indmoney|et money|nippon|mirae|parag parikh|bse star|\bcams\b|kfin|\bamc\b/i,"Mutual funds & SIP"],
 [/zerodha|upstox|angel ?one|\bdhan\b|5paisa|icici ?direct|hdfc ?sec|kotak ?sec|\bstocks?\b|\bshares?\b|demat|broking/i,"Stocks"],
 [/fixed deposit|recurring deposit|\bfd\b|\brd\b/i,"FD & RD"],
 [/\bppf\b|\bnps\b|\bepf\b|sukanya|pension/i,"PPF, NPS & EPF"],
 [/digital gold|safegold|augmont|sovereign gold|\bsgb\b|\bgold\b/i,"Gold"],
 [/\blent\b|\bloan to\b/i,"Lent to someone"],
 [/milk|dairy|amul|reliance (?:smart|fresh)|supermarket|star bazaar|more retail|bigbasket|blinkit|zepto|instamart|grocer|kirana|\bmart\b|dmart|vegetable|sabzi|\bfruits?\b/i,"Groceries"],
 [/swiggy|zomato|restaurant|\bcafe\b|hotel|\bfood\b|bakery|\btea\b|chai|pizza|domino|mcdonald|\bkfc\b/i,"Food & eating out"],
 [/petrol|diesel|\bfuel\b|indian oil|iocl|bharat petroleum|bpcl|hpcl|\bcng\b/i,"Fuel"],
 [/\buber\b|\bola\b|rapido|\bmetro\b|irctc|railway|fastag|parking|\bauto\b|redbus|\bbus\b|\bcab\b/i,"Transport"],
 [/airtel|\bjio\b|\bvi\b|vodafone|bsnl|recharge|broadband|wifi|fibernet|\bdth\b|tata play/i,"Mobile & internet"],
 [/ugvcl|pgvcl|mgvcl|dgvcl|torrent|bescom|msedcl|tneb|electric|\bpower\b|\bgas\b|adani|\bwater\b|\bbill\b|municipal|property tax|maintenance/i,"Bills & utilities"],
 [/\brent\b|nobroker|society/i,"Rent & home"],
 [/insurance|\blic\b|policybazaar|acko|star health|hdfc ergo/i,"Insurance"],
 [/\bemi\b|\bloan\b|bajaj finserv/i,"Loan EMI"],
 [/amazon|flipkart|myntra|meesho|ajio|nykaa|croma|reliance digital|decathlon/i,"Shopping"],
 [/pharma|medical|chemist|apollo|hospital|clinic|\b1mg\b|netmeds|doctor|\blab\b|diagnostic/i,"Health"],
 [/school|college|tuition|course|udemy|coursera|\bbooks?\b/i,"Education"],
 [/netflix|hotstar|prime video|spotify|youtube|bookmyshow|\bpvr\b|inox|movie/i,"Entertainment"],
 [/makemytrip|goibibo|airline|indigo|air india|vistara|akasa|spicejet|\boyo\b|airbnb|flight/i,"Travel"],
 [/salon|parlour|barber|\bspa\b|urban company/i,"Personal care"],
 [/donation|temple|charity|\bgift\b/i,"Gifts & donations"],
 [/\bfee\b|charges?\b|penalty/i,"Fees & charges"]];
const IN_RULES=[[/salary|payroll|stipend|wages/i,"Salary"],[/refund|cashback|cash back|reversal|reversed/i,"Refund & cashback"],[/interest|dividend/i,"Interest & dividends"],[/redemption|redeemed|maturity|zerodha|groww|upstox/i,"Investment returned"]];
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today=()=>ymd(new Date());
const rupee=n=>"₹"+Math.round(n).toLocaleString("en-IN");
const rupee2=n=>"₹"+Number(n).toLocaleString("en-IN",{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const srcVar=s=>(SOURCES.find(x=>x[0]===s)||SOURCES[SOURCES.length-1])[1];
const fullYear=y=>{y=+y;return y<100?2000+y:y};
const okDate=(y,m,d)=>{y=fullYear(y);m=+m;d=+d;if(!(m>=1&&m<=12&&d>=1&&d<=31&&y>2000&&y<2100))return null;return y+"-"+pad(m)+"-"+pad(d)};
const deOrd=t=>t.replace(/\b(\d{1,2})(?:st|nd|rd|th)\b/gi,"$1");
function findDate(t){let m;t=deOrd(t);
 if(m=t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/))return okDate(m[1],m[2],m[3]);
 if(m=t.match(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})\b/))return okDate(m[3],m[2],m[1]);
 if(m=t.match(/\b(\d{1,2})[- ]?([A-Za-z]{3})[a-z]*[-, ]*'?(\d{2,4})\b/)){const mo=MON[m[2].toLowerCase()];if(mo)return okDate(m[3],mo,m[1])}
 if(m=t.match(/\b([A-Za-z]{3})[a-z]* (\d{1,2}),? (\d{4})\b/)){const mo=MON[m[1].toLowerCase()];if(mo)return okDate(m[3],mo,m[2])}
 return null}
function shortDate(line){const t=today(),now=new Date();let m;line=deOrd(line);
 if(/\btoday\b/i.test(line))return t;
 if(/\byesterday\b/i.test(line)){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1);return ymd(d)}
 const mk=(d,mo)=>{let y=now.getFullYear(),r=okDate(y,mo,d);if(r&&r>t)r=okDate(y-1,mo,d);return r};
 if(m=line.match(/\b(\d{1,2})\s+([A-Za-z]{3})[a-z]*\b/)){const mo=MON[m[2].toLowerCase()];if(mo)return mk(m[1],mo)}
 if(m=line.match(/\b([A-Za-z]{3})[a-z]*\s+(\d{1,2})\b/)){const mo=MON[m[1].toLowerCase()];if(mo)return mk(m[2],mo)}
 return null}
const dateIn=l=>findDate(l)||shortDate(l);
const AMT=/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i;
const num=s=>parseFloat(String(s).replace(/,/g,""));
function classify(text,src,type,fallback){
 if(type==="in"){for(const r of IN_RULES)if(r[0].test(text)||(fallback&&r[0].test(fallback)))return{cat:r[1],src};return{cat:"Received from someone",src}}
 for(const r of RULES)if(r[0].test(text))return{cat:r[1],src:r[2]||src};
 if(fallback)return classify(fallback,src,type);
 return{cat:"Other",src}}
const isMb=t=>/milk ?bask|milkbask|milkb[a-z]{0,2}sk/i.test(t);

// ---------- Google Pay statement PDF
function parseStatement(text){
 const t=text.replace(/\s+/g," "),re=/\b(\d{1,2}) ([A-Za-z]{3})[a-z]*,? (\d{4})\b/g,hits=[];let m;
 while(m=re.exec(t))if(MON[m[2].toLowerCase()])hits.push({i:m.index,d:okDate(m[3],MON[m[2].toLowerCase()],m[1])});
 const out=[];
 hits.forEach((h,k)=>{const chunk=t.slice(h.i,k+1<hits.length?hits[k+1].i:t.length);
  const am=chunk.match(AMT);if(!am||!h.d)return;
  const ref=(chunk.match(/upi transaction id:?\s*(\d{6,})/i)||[])[1]||"";
  const rec=chunk.match(/received from\s+(.+?)(?=\s+(?:upi|transaction|credited|paid by|₹|rs\.?\s|inr)|$)/i);
  if(rec||/refund|cashback/i.test(chunk)){const payee=(rec?rec[1]:(chunk.match(/refund|cashback/i)||["Refund"])[0]).trim().slice(0,60),c=classify(payee+" "+chunk,"Google Pay","in");
   out.push({type:"in",date:h.d,amount:num(am[1]),payee,source:"Google Pay",category:c.cat,ref});return}
  const pm=chunk.match(/(?:paid to|sent to|money sent to|paid)\s+(.+?)(?=\s+(?:upi|transaction|paid by|from|₹|rs\.?\s|inr)|$)/i);
  if(!pm)return;
  const payee=pm[1].trim().slice(0,60),c=classify(payee,"Google Pay","out");
  out.push({type:"out",date:h.d,amount:num(am[1]),payee,source:c.src,category:c.cat,ref})});
 return out}
// ---------- bank SMS
function parseTexts(text,src){
 const parts=text.split(/\n\s*\n|\r?\n(?=.*(?:₹|rs\.?|inr)\s*\d)/i).map(s=>s.replace(/\s+/g," ").trim()).filter(Boolean),out=[];
 for(const p of parts){const am=p.match(AMT);if(!am)continue;
  const debit=/debited|spent|paid|sent|withdrawn|\bdr\b|purchase|deducted/i.test(p),credit=/credited|received|refund|\bcr\b|deposited/i.test(p);
  if(!debit&&!credit)continue;
  const type=debit&&!(credit&&!/debited|spent|sent|paid|withdrawn|deducted/i.test(p))?"out":"in";
  const pm=type==="out"?p.match(/(?:\bto\b|\bat\b|vpa|trf to|towards|info:?)\s*:?\s*([A-Za-z0-9@._&' -]{2,50}?)(?=\s+(?:on|ref|upi|via|avl|avbl|from|not you|if not)\b|[.;]|$)/i)
   :p.match(/(?:\bfrom\b|\bby\b|vpa)\s*:?\s*([A-Za-z0-9@._&' -]{2,50}?)(?=\s+(?:on|ref|upi|via|avl|avbl|to|not you|if not)\b|[.;]|$)/i);
  const payee=pm?pm[1].replace(/^vpa\s+/i,"").replace(/^(?:neft|imps|rtgs|upi)\s+(?:from|by)\s+/i,"").trim():"",c=classify(payee+" "+p,/\b(neft|imps|rtgs)\b/i.test(p)?"Bank transfer":src,type);
  const ref=(p.match(/(?:upi ref(?:erence)?(?: no)?|ref(?: no)?|rrn|txn(?: id)?)[:.\s#-]*(\d{6,})/i)||[])[1]||"";
  out.push({type,date:findDate(p)||today(),amount:num(am[1]),payee:payee||p.slice(0,40),source:c.src,category:c.cat,ref})}
 return out}
// ---------- CSV: date, amount, source, category, note, [type]
function splitCsv(line){const r=[];let cur="",q=false;for(const ch of line){if(ch=='"')q=!q;else if(ch==","&&!q){r.push(cur);cur=""}else cur+=ch}r.push(cur);return r.map(s=>s.trim())}
function parseCsv(text){const out=[];
 for(const line of text.split(/\r?\n/)){if(!line.trim())continue;const c=splitCsv(line);const d=findDate(c[0]||"");const a=num((c[1]||"").replace(/[₹rs]/gi,""));if(!d||!(a>0))continue;
  const type=/^(in|received|credit)/i.test(c[5]||"")?"in":"out";
  const src=SOURCES.some(s=>s[0]===c[2])?c[2]:"Other",cats=type==="in"?IN_CATS:Object.keys(KIND),cat=cats.includes(OLD_CATS[c[3]]||c[3])?(OLD_CATS[c[3]]||c[3]):classify(c[4]||"",src,type).cat;
  out.push({type,date:d,amount:a,payee:c[4]||"",source:src,category:cat,ref:""})}
 return out}

// ---------- screenshot text (OCR) reader
// A screenshot is one of three things, and each is read its own way:
//   an order page (Milkbasket, Swiggy...): one spend, the bill total;
//   a payment receipt (Google Pay "Paid to", a bill payment): one payment, the paid amount;
//   a payment history list: one row per payment.
const CUR=/^(?:₹|rs\.?|inr|%|¥|=)$/i;
const GUARD=/\b(id|ref|reference|approval|utr|consumer|customer|account|a\/c|acc|phone|mobile|txn|transaction|order|invoice|ca|k|service|ending|bank|upi|vpa|gstin|pin|otp|no\.?|number)\b|xx\d|\d{1,2}:\d{2}|@/i;
const STOP=/^(google ?pay|g ?pay|payment|payments|bill payment|bill paid|paid|completed|successful|success|transaction|details|share|done|back|help|receipt|split|view|more|pay again|upi|powered|bhim|electricity|recharge|your|order|orders|delivered|today|yesterday)\b/i;
function amountsIn(line){
 const toks=line.replace(/(₹|%|¥)/g," $1 ").replace(/\b(rs\.?|inr)(?=\d)/gi,"$1 ").replace(/([+\-])\s+(?=[₹%¥])/g,"$1").split(/\s+/).filter(Boolean),out=[];
 for(let i=0;i<toks.length;i++){let t=toks[i],sign="";
  if(/^[+\-]\d/.test(t)){sign=t[0];t=t.slice(1)}
  t=t.replace(/[)\]:;,.]+$/,"").replace(/^[(\[]/,"");
  if(!/^(\d{1,3}(,\d{2,3})+|\d+)(\.\d{1,2})?$/.test(t))continue;
  const prev=toks[i-1]||"",pp=toks[i-2]||"",cur=CUR.test(prev)||/^[+\-][₹%¥]$/.test(prev);
  if(!sign){if(/^[+\-]/.test(prev))sign=prev[0];else if(CUR.test(prev)&&/^[+\-]$/.test(pp))sign=pp}
  const digits=t.replace(/\D/g,""),v=num(t);
  if(digits.length>8||!(v>0))continue;
  if(!cur&&!/[.,]/.test(t)&&digits.length>=6)continue;
  out.push({v,cur,sign,money:cur||/[.,]/.test(t)})}
 return out}
function cleanPayee(s){return s.replace(/(?:₹|rs\.?|inr|%|¥)\s*[\d,]+(?:\.\d{1,2})?/ig,"").replace(/^\s*(?:[O0o@]|\(\)|\[\])\s+/,"").replace(/[-–+]\s*$/,"").replace(/^(?:paid to|sent to|payment to|paying|received from|to|from|paid)\s*:?\s*/i,"").replace(/\b(completed|successful|pending|failed)\b/ig,"").replace(/\s{2,}/g," ").replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9.)]+$/g,"").trim().slice(0,60)}
const letters=s=>(s.match(/[A-Za-z]/g)||[]).length;
function pickAmount(lines){
 // Score every money-looking number; ids, refs, account numbers, dates and times never count.
 const cands=[];
 lines.forEach((line,i)=>{if(GUARD.test(line)||dateIn(line))return;
  for(const a of amountsIn(line)){const rest=line.replace(/[+\-]?\s*(?:₹|rs\.?|inr|%|¥|=)?\s*[\d,]+(?:\.\d{1,2})?/i,"").replace(/\b(paid|amount|debited|sent|rs)\b/ig,"").trim();
   let s=(a.cur?3:0)+(a.money?1:0)+(letters(rest)<2?3:0)+(/paid|amount|total|debited|sent|\bpay\b/i.test(line)?2:0)+(i<lines.length/3?1:0);
   cands.push({...a,s,i})}});
 for(const c of cands)c.s+=2*(cands.filter(x=>x.v===c.v).length-1);
 cands.sort((a,b)=>b.s-a.s||a.i-b.i);
 return cands[0]&&cands[0].s>=3?cands[0]:null}
const APPS=[[/instamart/i,"Swiggy Instamart"],[/swiggy/i,"Swiggy"],[/zomato/i,"Zomato"],[/blinkit/i,"Blinkit"],[/zepto/i,"Zepto"],[/bigbasket|bb ?now/i,"BigBasket"],[/jiomart/i,"JioMart"],[/dmart/i,"DMart"],[/country ?delight/i,"Country Delight"],[/amazon/i,"Amazon"],[/flipkart/i,"Flipkart"],[/myntra/i,"Myntra"]];
const DAIRY=/\bmilk\b|curd|dahi|paneer|amul|mother dairy|nandini|toned|\bghee\b|butter|bread|\beggs?\b|buttermilk|chaas/i;
const ORDER_TOTAL=/grand total|order total|total amount|amount paid|total paid|paid amount|net payable|net amount|to pay|bill total|total payable|amount payable|total bill|final amount/i;
function isOrder(flat){return(/\btotal\b|to pay/i.test(flat)&&/order|deliver|item total|bill details|bill summary|to pay|cart|savings|\bqty\b|quantity|subscription|items?\b/i.test(flat))||(isMb(flat)&&/total|order|deliver/i.test(flat))}
function parseOrder(lines,flat){
 let hit=null,weak=null;
 lines.forEach((line,i)=>{const lab=ORDER_TOTAL.test(line)?1:/\btotal\b/i.test(line)&&!/item|sub ?total|mrp|sav|discount|qty|quantity|items?\b|before|tax/i.test(line)?2:0;if(!lab)return;
  let am=amountsIn(line.replace(/\b\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]{3}[a-z]*\b/g,"")).pop();
  if(!am&&lines[i+1]&&letters(lines[i+1])<3)am=amountsIn(lines[i+1]).pop();
  if(!am)return;if(lab===1)hit=am;else weak=am});
 let am=hit||weak||pickAmount(lines);if(!am)return[];
 // a ₹ read as a leading 2, 3 or 7 makes the total bigger than the items; check it against the item total
 const itl=lines.find(l=>/item total|sub ?total|items? total/i.test(l)),it=itl&&amountsIn(itl).pop();
 if(it&&am.v>it.v*1.5){const s=String(am.v);if(/^[237]/.test(s)&&s.length>1&&+s.slice(1)<=it.v)am={...am,v:+s.slice(1)}}
 let payee="Order",src="Other";const named=APPS.find(a=>a[0].test(flat));
 if(isMb(flat)||(!named&&DAIRY.test(flat))){payee="Milkbasket";src="Milk Basket"}else if(named)payee=named[1];
 const dl=lines.find(l=>/deliver/i.test(l)&&dateIn(l)),date=(dl&&dateIn(dl))||lines.map(dateIn).find(Boolean)||null;
 const oid=(flat.match(/order (?:id|no\.?|number|#)\s*:?\s*#?\s*([A-Z0-9-]{5,})/i)||[])[1];
 const type=/refund|cancelled/i.test(flat)&&!/total/i.test(flat)?"in":"out",c=classify(payee,src,type,flat);
 return[{type,date,amount:am.v,payee,source:src,category:src==="Milk Basket"?"Groceries":c.cat,ref:oid?"o:"+oid:""}]}
const STRONG=/transaction id|reference no|ref(?:erence)?\.? ?(?:no|number|id)|approval|\butr\b|upi ref|consumer (?:no|number)/i;
const WEAK=/paid to|sent to|received from|biller|payment successful|paid successfully|\bcompleted\b|payment to/i;
function parseReceipt(lines,flat){
 const am=pickAmount(lines);if(!am)return[];
 const type=/received from|money received|credited to you|\breceived\b|refund|cashback/i.test(flat)&&!/paid to|sent to/i.test(flat)?"in":"out";
 const lab=type==="in"?/^(?:received from|from)\b\s*:?\s*(.*)$/i:/^(?:paid to|sent to|payment to|paying|to)\b\s*:?\s*(.*)$/i;
 let payee="";
 for(let i=0;i<lines.length&&!payee;i++){const m=lines[i].match(lab);if(!m)continue;let p=cleanPayee(m[1]||"");if(p.length<2&&lines[i+1])p=cleanPayee(lines[i+1]);if(p.length>=2&&!/^(you|your)\b/i.test(p))payee=p}
 if(!payee)for(let i=0;i<lines.length;i++){const l=lines[i];if(i>am.i&&payee)break;if(STOP.test(l)||GUARD.test(l)||dateIn(l))continue;const p=cleanPayee(l);if(letters(p)>=3&&letters(p)>=p.replace(/\s/g,"").length*0.6){payee=p;break}}
 const date=lines.map(dateIn).find(Boolean)||null;
 const ref=[/upi transaction id\s*:?\s*(\d{10,})/i,/(?:utr|upi ref(?:erence)?)(?: no\.?)?\s*:?\s*(\d{10,})/i,/transaction id\s*:?\s*([A-Z0-9]{8,})/i,/reference no\.?\s*:?\s*([A-Z0-9]{8,})/i].map(r=>(flat.match(r)||[])[1]).find(Boolean)||"";
 const src=/phonepe|paytm/i.test(flat)&&!/google/i.test(flat)?"Other":"Google Pay",c=classify(payee,src,type,flat);
 return[{type,date,amount:am.v,payee:payee||"Payment",source:c.src,category:c.cat,ref}]}
const AMT2=/(?:₹|rs\.?|inr|%|¥|=)\s*([\d,]+(?:\.\d{1,2})?)/i;
function parseList(lines){
 // A date line belongs to the payment just above it if that payment has no date yet (Google Pay rows),
 // otherwise it labels the payments that follow (date headers). "+₹" rows are money received.
 const out=[];let ctx=null,saw=false,last=null,prev="";
 for(const line of lines){const d=dateIn(line);
  const am=line.match(AMT2),isAmt=am&&num(am[1])>0&&!/\d%/.test(line.replace(am[0],""))&&!GUARD.test(line)&&am[1].replace(/\D/g,"").length<=8;
  if(d&&!isAmt){if(last&&!last.date)last.date=d;else{ctx=d;saw=true}continue}
  if(isAmt){
   if(/balance|limit|reward|offer|scratch|earn/i.test(line)){last={date:d||null};prev="";continue}
   const type=/received|credited|refund|cashback|^\s*\+/i.test(line)||/^\+/.test(line.trim().split(/\s+/).pop())||/\+\s*(?:₹|rs|%)/i.test(line)?"in":"out";
   let payee=cleanPayee(line.replace(/\b\d{1,2}\s+[A-Za-z]{3}[a-z]*(,?\s*\d{4})?\b/,"").replace(/\breceived( from)?\b/i,""));if(payee.length<2)payee=cleanPayee(prev);
   last={type,date:d||(saw?ctx:null),amount:num(am[1]),payee,raw:line};saw=false;out.push(last);prev="";continue}
  if(!/^(upi|transaction|google|from|paid by|bank|completed|successful)/i.test(line))prev=line}
 return out.map(e=>{const c=classify(e.payee,"Google Pay",e.type,e.raw);return{type:e.type,date:e.date,amount:e.amount,payee:e.payee,source:c.src,category:c.cat,ref:""}})}
function parseOcr(text){
 const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),flat=lines.join(" ");
 let out;
 if(isOrder(flat))out=parseOrder(lines,flat);
 else{const curLines=lines.filter(l=>!GUARD.test(l)&&amountsIn(l).some(a=>a.cur)).length;
  out=STRONG.test(flat)||(WEAK.test(flat)&&curLines<=2)?parseReceipt(lines,flat):parseList(lines)}
 const first=lines.map(dateIn).find(Boolean)||today();
 return out.map(e=>({...e,date:e.date||first}))}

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
  const guard=/\b(id|ref|upi|bank|a\/c|ac|xx|card|ending|no\.?|phone|mobile|\d{1,2}:\d{2})\b/i.test(plain)||/\d{8,}/.test(lw.text)||/[A-Za-z]{3,}/.test(lw.text.replace(/^(rs|inr)/i,""))||(lw.text.match(/[A-Za-z]/g)||[]).length>lw.text.replace(/\D/g,"").length;
  if(!guard&&/\d/.test(lw.text)&&lw.text.replace(/\D/g,"").length<=7&&!(findDate(plain)||shortDate(plain))){const f=fixAmount(lw);if(f)txt[txt.length-1]=f}
  out.push(txt.join(" "))}
 return out.join("\n")}


// ---------- bank statement PDF (any bank): rows are rebuilt from where each word sits on the page
const DATE_TOK=/^(\d{1,2}[-\/. ](\d{1,2}|[A-Za-z]{3,9})[-\/. ,]{1,2}\d{2,4}|\d{4}-\d{2}-\d{2})$/;
const MONEY_TOK=/^(\d{1,3}(,\d{2,3})+|\d+)\.\d{2}(\s?(cr|dr))?$/i;
function pdfLines(pages){
 // pages: [[{s,x,w,y}]] -> lines of words, top to bottom
 const out=[];
 for(const items of pages){const rows=[];
  for(const it of items){const s=it.s.trim();if(!s)continue;let r=rows.find(r=>Math.abs(r.y-it.y)<3);if(!r){r={y:it.y,w:[]};rows.push(r)}r.w.push({s,x:it.x,r:it.x+it.w})}
  rows.sort((a,b)=>b.y-a.y);for(const r of rows){r.w.sort((a,b)=>a.x-b.x);out.push(r.w)}}
 return out}
const titleCase=s=>s.replace(/[A-Za-z]+/g,w=>w===w.toUpperCase()&&(w.match(/[AEIOU]/gi)||[]).length<=1&&w.length>=3?w:w[0].toUpperCase()+w.slice(1).toLowerCase());
function readNarration(n,type){
 const t=n.replace(/\s+/g," ").trim();let payee="",src="Bank transfer",cat=null,m;
 const vpa=(t.match(/[a-z0-9.\-_]{2,}@[a-z]{2,}/i)||[""])[0];
 const ref=/\bUPI\b/i.test(t)?((t.match(/(?<!\d)(\d{12})(?!\d)/)||[])[1]||""):"";
 if(/\bUPI\b/i.test(t)){src="UPI"; // a bank statement shows the other side's UPI ID, not which app you paid with
  m=t.match(/^UPI-([^-]{2,40})-/i)||t.match(/UPI\/(?:DR|CR)\/\d+\/([^\/]{2,40})\//i)||t.match(/UPI[\/-](?:(?:P2M|P2A|DR|CR)[\/-])?(?:\d{6,}[\/-])?([A-Za-z][A-Za-z .&']{1,40})(?=[\/-]|$)/i);
  payee=m?m[1]:"";if(!payee||/^(payment|upi|pay|sent|paid|collect)/i.test(payee))payee=vpa?vpa.split("@")[0].replace(/[._\-]+/g," ").replace(/\d{4,}/g,"").trim():""}
 else if(/\bATM\b|cash wdl|cash withdrawal|\bNWD\b|\bATW\b/i.test(t)){src="Cash";payee="Cash withdrawal (ATM)";cat=type==="in"?null:"Other"}
 else if(/\bPOS\b|\bECOM\b|\bVPS\b|debit card|\bcard\b/i.test(t)){src="Card";m=t.match(/(?:POS|ECOM|VPS|CARD)[\s\/\-:]*(?:[0-9X*]{6,}[\s\/\-]*)?(?:[A-Z]{0,3}\d+[\s\/\-]*)?([A-Za-z][A-Za-z .&']{2,40})/i);payee=m?m[1]:""}
 else if(m=t.match(/(?:NEFT|IMPS|RTGS|NACH|ACH|ECS)[\s\/\-:]*(?:(?:DR|CR|D|C)\b[\s\/\-]*)?(?:[A-Z]{0,4}\d[A-Z0-9]*[\s\/\-]*)*([A-Za-z][A-Za-z .&']{2,40})/i)){payee=m[1]}
 if(/charges?|chrg|\bfee\b|\bgst\b|sms alert|annual|min bal/i.test(t)&&type==="out"){cat="Fees & charges";payee=payee||"Bank charges"}
 if(type==="in"&&/\bint(?:\.|erest)?\s*(?:pd|paid|cr|credit)|interest/i.test(t)){cat="Interest & dividends";payee=payee||"Interest"}
 payee=titleCase((payee||t.slice(0,40)).replace(/[\/\-_]+/g," ").replace(/\s{2,}/g," ").trim()).slice(0,60);
 const c=classify(payee+" "+vpa,src,type,t);
 return{payee,source:c.src,category:cat||c.cat,ref}}
function parseBank(pages){
 const lines=pdfLines(pages),out=[];let cols=null,prevBal=null,cur=null;
 const findCol=(ws,re)=>{const w=ws.find(w=>re.test(w.s));return w?(w.x+w.r)/2:null};
 const flush=()=>{if(!cur)return;const r=cur;cur=null;
  let amt=null,type=null,bal=r.bal;
  if(r.dr!=null&&r.cr==null){amt=r.dr;type="out"}else if(r.cr!=null&&r.dr==null){amt=r.cr;type="in"}
  else if(r.amts.length){amt=r.amts[0].v;type=r.amts[0].t||(prevBal!=null&&bal!=null?(bal<prevBal?"out":"in"):/\b(cr|credit|by)\b|\/CR\//i.test(r.text)?"in":"out")}
  if(bal!=null)prevBal=bal;
  if(!(amt>0)||!type||/opening balance|closing balance|brought forward|carried forward|^total/i.test(r.text))return;
  const n=readNarration(r.text,type);out.push({type,date:r.date,amount:amt,...n})};
 for(const ws of lines){const joined=ws.map(w=>w.s).join(" ");
  if(!cols&&/withdrawal|debit|\bdr\b/i.test(joined)&&/deposit|credit|\bcr\b/i.test(joined)&&/balance/i.test(joined)){
   cols={dr:findCol(ws,/withdrawal|debit|^dr\.?$/i),cr:findCol(ws,/deposit|credit|^cr\.?$/i),bal:findCol(ws,/balance/i)};continue}
  const first=ws[0].s,j3=ws.slice(0,3).map(w=>w.s).join(" "),d=DATE_TOK.test(first)?findDate(first):/^\d{1,2} [A-Za-z]{3,9},? \d{2,4}\b/.test(j3)?findDate(j3):null;
  const money=ws.filter(w=>MONEY_TOK.test(w.s)),words=ws.filter(w=>!MONEY_TOK.test(w.s)&&!DATE_TOK.test(w.s));
  if(d){flush();cur={date:d,text:"",dr:null,cr:null,bal:null,amts:[]};
   words.forEach(w=>{if(!/^\d{1,2}$|^[A-Za-z]{3}$|^\d{4}$/.test(w.s)||cur.text)cur.text+=" "+w.s});
   const vals=money.map(w=>({v:num(w.s.replace(/\s?(cr|dr)$/i,"")),t:/cr$/i.test(w.s)?"in":/dr$/i.test(w.s)?"out":null,c:(w.x+w.r)/2}));
   if(cols&&cols.bal!=null&&vals.length){for(const v of vals){const opts=[["dr",cols.dr],["cr",cols.cr],["bal",cols.bal]].filter(o=>o[1]!=null).sort((a,b)=>Math.abs(a[1]-v.c)-Math.abs(b[1]-v.c));cur[opts[0][0]]=v.v}}
   else if(vals.length){cur.bal=vals.length>1?vals[vals.length-1].v:null;cur.amts=vals.length>1?vals.slice(0,-1):vals}
   cur.text=cur.text.replace(/\s+\d{6,}\s*$/,"").trim()}
  else if(cur&&!money.length&&words.length&&!/page \d|statement|balance|^date\b/i.test(joined))cur.text+=" "+words.map(w=>w.s).join(" ")}
 flush();
 return out}
const isGpayStatement=t=>/google pay/i.test(t)&&/upi transaction id/i.test(t);
// ---------- state & storage (this phone only)
let items=[],pending=null,lastDeleted=null,undoTimer=null;
const LS="spend.v2",LS_OLD="spend.v1";
const keyOf=e=>e.ref?"r:"+e.ref:"k:"+(e.type||"out")+"|"+e.date+"|"+e.amount+"|"+(e.payee||"").toLowerCase();
function setItems(list){items=list.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0));render()}
function save(){try{localStorage.setItem(LS,JSON.stringify({v:2,items}))}catch(e){$("store").textContent="This phone's storage is full, so the last change was not saved."}}
function load(){
 try{const j=JSON.parse(localStorage.getItem(LS)||"null");if(j){const l=Array.isArray(j)?j:j.items;if(Array.isArray(l))return l.filter(valid).map(norm)}}catch(e){}
 // first run of version 3: bring over everything saved by the earlier version (that copy is left untouched)
 try{const l=JSON.parse(localStorage.getItem(LS_OLD)||"[]");if(Array.isArray(l)&&l.length){const m=l.filter(valid).map(norm);items=m;save();return m}}catch(e){}
 return[]}
const valid=e=>e&&typeof e.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&+e.amount>0;
function norm(e){const type=e.type==="in"?"in":"out";let cat=OLD_CATS[e.category]||e.category;
 if(type==="in"?!IN_CATS.includes(cat):!KIND[cat])cat=type==="in"?"Other income":"Other";
 return{id:String(e.id||Math.random().toString(36).slice(2)),ts:+e.ts||0,type,date:e.date,amount:Math.round(+e.amount*100)/100,payee:String(e.payee||"").slice(0,80),source:SOURCES.some(s=>s[0]===e.source)?e.source:"Other",category:cat,ref:String(e.ref||"")}}
function addEntries(list){const seen=new Set(items.map(keyOf));let added=0;const now=Date.now();
 for(const e of list){if(!valid(e))continue;const k=keyOf(e);
  // the same UPI payment from a bank statement and from Google Pay: keep one, and mark it Google Pay
  if(seen.has(k)){if(e.ref&&e.source==="Google Pay"){const x=items.find(x=>x.ref===e.ref);if(x&&x.source==="UPI")x.source="Google Pay"}continue}seen.add(k);items.push(norm({...e,id:now.toString(36)+Math.random().toString(36).slice(2,7),ts:now+added}));added++}
 setItems(items);save();return{added,skipped:list.length-added}}
function updateEntry(id,patch){items=items.map(x=>x.id===id?norm({...x,...patch,id:x.id,ts:x.ts}):x);setItems(items);save()}
function removeEntry(id){const e=items.find(x=>x.id===id);if(!e)return;items=items.filter(x=>x.id!==id);setItems(items);save();lastDeleted=e;
 $("toastMsg").textContent=`Deleted ${e.payee||e.category} ${rupee2(e.amount)}.`;$("toast").hidden=false;clearTimeout(undoTimer);undoTimer=setTimeout(()=>{$("toast").hidden=true;lastDeleted=null},10000)}
$("undo").onclick=()=>{if(lastDeleted){items.push(lastDeleted);setItems(items);save();lastDeleted=null}$("toast").hidden=true};

// ---------- figures
const sum=l=>l.reduce((s,e)=>s+e.amount,0);
const ofKind=(l,k)=>l.filter(e=>kindOf(e)===k);
function render(){
 const t=today(),mk=$("mPick").value||t.slice(0,7),mItems=items.filter(e=>e.date.slice(0,7)===mk),tItems=items.filter(e=>e.date===t);
 const tSpend=sum(ofKind(tItems,"spend")),mSpend=sum(ofKind(mItems,"spend")),mInv=sum(ofKind(mItems,"invest")),mIn=sum(ofKind(mItems,"in"));
 const isNow=mk===t.slice(0,7),[y,m]=mk.split("-").map(Number),mName=new Date(y,m-1,1).toLocaleString("en-IN",{month:"long",year:"numeric"});
 $("kToday").textContent=rupee(tSpend);$("kMonth").textContent=rupee(mSpend);$("kInv").textContent=rupee(mInv);$("kIn").textContent=rupee(mIn);
 for(const id of["kMonthL","kInvL","kInL"])$(id).textContent=(id==="kMonthL"?"Spent":id==="kInvL"?"Invested":"Received")+(isNow?" this month":", "+mName);
 $("headline").textContent=items.length?(tSpend?"You've spent "+rupee(tSpend)+" today":"Nothing spent today yet"):"Your daily spending";
 $("catH").textContent="Where it went, "+mName;$("inH").textContent="Money in, "+mName;
 const out=mSpend+mInv;
 $("split").innerHTML=out?`<div class="splitbar"><span style="width:${(mSpend/out*100).toFixed(1)}%;background:var(--k-spend)"></span><span style="width:${(mInv/out*100).toFixed(1)}%;background:var(--k-inv)"></span></div>
  <div class="splitkey"><span><i style="background:var(--k-spend)"></i>Spent (gone) <b>${rupee(mSpend)}</b></span><span><i style="background:var(--k-inv)"></i>Investment (comes back) <b>${rupee(mInv)}</b></span></div>`:"";
 bars("byCat",group(mItems.filter(e=>e.type!=="in"),"category"),k=>KIND[k]==="invest"?"var(--k-inv)":"var(--k-spend)");
 bars("byIn",group(ofKind(mItems,"in"),"category"),()=>"var(--k-in)","No money in recorded this month.");
 bars("bySrc",group(mItems.filter(e=>e.type!=="in"),"source"),k=>"var("+srcVar(k)+")");
 drawChart();renderLog(mk)}
function group(l,f){const g={};for(const e of l)g[e[f]]=(g[e[f]]||0)+e.amount;return Object.entries(g).sort((a,b)=>b[1]-a[1])}
function bars(id,rows,col,empty){const max=rows[0]?rows[0][1]:1;$(id).innerHTML=rows.length?rows.map(([k,v])=>`<div><span>${esc(k)}</span><span class="track"><span class="fill" style="display:block;width:${(v/max*100).toFixed(1)}%;background:${col(k)}"></span></span><span class="amt">${rupee(v)}</span></div>`).join(""):`<p class="hint">${esc(empty||"Nothing yet for this month.")}</p>`}
function renderLog(mk){
 const q=$("q").value.trim().toLowerCase(),f=$("fKind").value;
 const l=items.filter(e=>e.date.slice(0,7)===mk&&(f==="all"||kindOf(e)===f||(f==="out"&&e.type==="out"))&&(!q||(e.payee+" "+e.category+" "+e.source).toLowerCase().includes(q)));
 if(!l.length){$("logWrap").innerHTML=`<div class="empty">${items.length?"Nothing matches for this month.":"Nothing yet. Share a Google Pay screenshot to this app, or add one above."}</div>`;return}
 const byDay={};for(const e of l)(byDay[e.date]=byDay[e.date]||[]).push(e);
 const rows=Object.keys(byDay).sort().reverse().map(d=>{const dt=new Date(d+"T00:00"),de=byDay[d],dIn=sum(ofKind(de,"in")),dOut=sum(de.filter(e=>e.type!=="in"));
  return`<tr class="day"><td colspan="5"><span>${esc(dt.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"}))}</span><span class="dsum">${dIn?`<span class="pos">In ${rupee(dIn)}</span>`:""}${dOut?`<span>Out ${rupee(dOut)}</span>`:""}</span></td></tr>`+
  de.map(e=>`<tr class="it" data-id="${esc(e.id)}" tabindex="0"><td data-l="What">${esc(e.payee||"—")}</td><td data-l="Source"><span class="dot" style="background:var(${srcVar(e.source)})"></span>${esc(e.source)}</td><td data-l="Category">${esc(e.category)}${kindOf(e)==="invest"?' <span class="tag">Investment</span>':""}</td><td data-l="Amount" class="amt${e.type==="in"?" pos":""}">${e.type==="in"?"+":""}${rupee2(e.amount)}</td><td class="act"><button class="ghost" type="button" data-edit="${esc(e.id)}">Edit</button></td></tr>`).join("")}).join("");
 $("logWrap").innerHTML=`<div class="scroll"><table class="stack"><thead><tr><th>What for</th><th>Source</th><th>Category</th><th style="text-align:right">Amount</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`}
const svg=$("chart");
function drawChart(){
 const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
 const days=[],base=new Date();for(let i=29;i>=0;i--){const d=new Date(base.getFullYear(),base.getMonth(),base.getDate()-i);days.push(ymd(d))}
 const per=days.map(d=>{const de=items.filter(e=>e.date===d);return{s:sum(ofKind(de,"spend")),v:sum(ofKind(de,"invest")),i:sum(ofKind(de,"in"))}});
 const max=Math.max(100,...per.map(p=>Math.max(p.s+p.v,p.i))),narrow=W<520;
 const L=narrow?8:56,R=8,T=14,B=28,cw=(W-L-R)/30,bw=Math.max(2,cw*0.36),sc=v=>(H-T-B)*v/max;
 const step=Math.pow(10,Math.floor(Math.log10(max))),tick=max/step>5?step*2:max/step>2.5?step:step/2;let g="";
 if(!narrow)for(let v=0;v<=max;v+=tick){const y=H-B-sc(v);g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${L-8}" y="${y+4}" text-anchor="end" font-size="12" fill="var(--mut)">${v>=1000?(v/1000)+"k":v}</text>`}
 const r=(x,y,h,c,tt)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1,h).toFixed(1)}" fill="var(${c})" rx="1.5"><title>${esc(tt)}</title></rect>`;
 per.forEach((p,i)=>{const x=L+i*cw+cw*0.12,yb=H-B;
  if(p.s){const h=sc(p.s);g+=r(x,yb-h,h,"--k-spend",days[i]+": spent "+rupee(p.s))}
  if(p.v){const h=sc(p.v),y0=yb-sc(p.s);g+=r(x,y0-h,h,"--k-inv",days[i]+": invested "+rupee(p.v))}
  if(p.i){const h=sc(p.i);g+=r(x+bw+1,yb-h,h,"--k-in",days[i]+": received "+rupee(p.i))}
  if(i%(narrow?7:5)===4||i===29){const d=new Date(days[i]+"T00:00");g+=`<text x="${(x+bw).toFixed(1)}" y="${H-8}" text-anchor="middle" font-size="12" fill="var(--mut)">${i===29?"Today":d.getDate()+" "+d.toLocaleString("en-IN",{month:"short"})}</text>`}});
 if(!items.length)g+=`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="15" fill="var(--mut)">Your days will fill in here</text>`;
 svg.innerHTML=g}
const ro=new ResizeObserver(drawChart);ro.observe(svg);

// ---------- category and type pickers
function catOptions(type,v){
 if(type==="in")return IN_CATS.map(c=>`<option${c===v?" selected":""}>${esc(c)}</option>`).join("");
 const o=k=>OUT_CATS.filter(c=>c[1]===k).map(([c])=>`<option${c===v?" selected":""}>${esc(c)}</option>`).join("");
 return`<optgroup label="Spent (gone)">${o("spend")}</optgroup><optgroup label="Investment (comes back)">${o("invest")}</optgroup>`}
const typeOptions=v=>`<option value="out"${v!=="in"?" selected":""}>Spent</option><option value="in"${v==="in"?" selected":""}>Received</option>`;
const srcOptions=v=>SOURCES.map(([s])=>`<option${s===v?" selected":""}>${esc(s)}</option>`).join("");

// ---------- preview (every field editable)
const sameAs=(a,b)=>a.type===b.type&&a.date===b.date&&Math.abs(a.amount-b.amount)<0.01;
function showPreview(list,note){pending=list;
 // something with the same date, amount and direction is probably already in the app (say, from a screenshot and a statement)
 list.forEach((e,i)=>{e.dup=(e.ref&&items.some(x=>x.ref===e.ref))||items.some(x=>sameAs(x,e))||list.slice(0,i).some(x=>sameAs(x,e)&&(x.ref===e.ref||!x.ref||!e.ref))});
 if(!list.length){$("preview").hidden=true;$("impNote").textContent=note||"Couldn't find any payments in that.";return}
 $("pvBody").innerHTML=list.map((e,i)=>`<tr data-i="${i}"${e.dup?' class="dup"':""}><td class="k"><input type="checkbox" class="chk"${e.dup?"":" checked"} aria-label="Include"></td><td class="c"><select class="pt" aria-label="Spent or received">${typeOptions(e.type)}</select></td><td class="c"><input type="date" value="${esc(e.date)}" aria-label="Date"></td><td class="p"><input value="${esc(e.payee)}" aria-label="Paid to or from"></td><td class="c"><select class="pc" aria-label="Category">${catOptions(e.type,e.category)}</select></td><td class="c"><input type="number" inputmode="decimal" step="0.01" min="0" value="${esc(e.amount)}" aria-label="Amount" style="text-align:right"></td></tr>`).join("");
 const nIn=list.filter(e=>e.type==="in").length,nOut=list.length-nIn;
 const nDup=list.filter(e=>e.dup).length;$("pvAll").checked=!nDup;
 $("preview").hidden=false;$("impNote").textContent=`Found ${[nOut?nOut+" payment"+(nOut>1?"s":""):"",nIn?nIn+" received":""].filter(Boolean).join(" and ")}. Check each one, fix anything misread, then add.`+(nDup?` ${nDup} look${nDup>1?"":"s"} already added, so I left ${nDup>1?"them":"it"} unticked.`:"")}
$("pvBody").onchange=e=>{if(e.target.classList.contains("pt")){const c=e.target.closest("tr").querySelector(".pc");c.innerHTML=catOptions(e.target.value,e.target.value==="in"?"Received from someone":"Other")}};
$("pvAdd").onclick=()=>{const keep=[];
 let marked=0;
 for(const tr of $("pvBody").rows){const f=tr.querySelectorAll("input,select"),e=pending[+tr.dataset.i];
  if(!f[0].checked){const x=e.ref&&e.source==="Google Pay"&&items.find(x=>x.ref===e.ref&&x.source==="UPI");if(x){x.source="Google Pay";marked++}continue}
  const payee=f[3].value.trim();const {dup,...rest}=e;keep.push({...rest,type:f[1].value,date:f[2].value||e.date,payee,category:f[4].value,amount:num(f[5].value),source:isMb(payee)?"Milk Basket":e.source})}
 if(marked)save();const r=addEntries(keep);$("preview").hidden=true;pending=null;$("impNote").textContent=`Added ${r.added}.`+(r.skipped?` ${r.skipped} were already here or had no amount, so I skipped them.`:"")};
$("pvCancel").onclick=()=>{$("preview").hidden=true;pending=null;$("impNote").textContent=""};
$("txtGo").onclick=()=>showPreview(parseTexts($("txtIn").value,"UPI"));
$("csvGo").onclick=()=>showPreview(parseCsv($("txtIn").value),"No rows had a date and an amount.");

// ---------- edit and delete
let editing=null;
function openEdit(id){const e=items.find(x=>x.id===id);if(!e)return;editing=id;
 $("eType").innerHTML=typeOptions(e.type);$("eAmt").value=e.amount;$("eDate").value=e.date;$("eSrc").innerHTML=srcOptions(e.source);$("eCat").innerHTML=catOptions(e.type,e.category);$("eNote").value=e.payee;
 $("edit").showModal()}
$("eType").onchange=()=>{$("eCat").innerHTML=catOptions($("eType").value,$("eType").value==="in"?"Received from someone":"Other")};
$("eSave").onclick=ev=>{ev.preventDefault();const a=num($("eAmt").value);if(!(a>0)){$("eAmt").focus();return}
 updateEntry(editing,{type:$("eType").value,amount:a,date:$("eDate").value||today(),source:$("eSrc").value,category:$("eCat").value,payee:$("eNote").value.trim()});$("edit").close()};
$("eDel").onclick=ev=>{ev.preventDefault();$("edit").close();removeEntry(editing)};
$("eCancel").onclick=ev=>{ev.preventDefault();$("edit").close()};
$("logWrap").onclick=e=>{const tr=e.target.closest("tr.it");if(tr)openEdit(tr.dataset.id)};
$("logWrap").onkeydown=e=>{if(e.key==="Enter"){const tr=e.target.closest("tr.it");if(tr)openEdit(tr.dataset.id)}};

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
 prog(null);$("raw").value=raw;$("rawBox").hidden=!raw;showPreview(found,"I read the screenshot but couldn't spot an amount. The text I read is below.")}
let pdfBuf=null;
async function readPdf(pw){prog(0.1,"Reading the statement…");
 try{if(!window.pdfjsLib){await loadScript(V+"pdf.min.js");pdfjsLib.GlobalWorkerOptions.workerSrc=V+"pdf.worker.min.js"}
  const doc=await pdfjsLib.getDocument({data:pdfBuf.slice(0),password:pw||undefined,isEvalSupported:false}).promise;let text="";const pages=[];
  for(let p=1;p<=doc.numPages;p++){const c=await(await doc.getPage(p)).getTextContent();text+=c.items.map(i=>i.str).join(" ")+"\n";pages.push(c.items.map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width||0})));prog(p/doc.numPages)}
  prog(null);$("pwBox").hidden=true;$("raw").value=text;$("rawBox").hidden=false;
  if(isGpayStatement(text))showPreview(parseStatement(text),"I read the PDF but couldn't find Google Pay payments in it.");
  else showPreview(parseBank(pages),"I read the PDF but couldn't find a table of transactions in it.")}
 catch(e){prog(null);if(e&&e.name==="PasswordException"){$("pwBox").hidden=false;$("impNote").textContent=pw?"That password didn't work.":"This statement has a password. Type the password your bank gave you for statements.";$("pw").focus()}else $("impNote").textContent="Couldn't read that PDF."}}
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
 if(files.length)await handleFiles(files);else if(text.trim()){$("txtIn").value=text.trim();showPreview(parseTexts(text,"UPI"),"I couldn't spot a payment in what you shared.")}}

// ---------- backup
function download(name,type,body){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
$("bkSave").onclick=()=>{download(`spending-backup-${today()}.json`,"application/json",backupJson());$("bkNote").textContent=`Saved ${items.length} entries to your Downloads.`};
$("csvSave").onclick=()=>download(`spending-${today()}.csv`,"text/csv",csvText());
$("bkIn").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
 try{const j=JSON.parse(await f.text()),l=Array.isArray(j)?j:j.items;if(!Array.isArray(l))throw 0;const r=addEntries(l.filter(valid));$("bkNote").textContent=`Restored ${r.added}. ${r.skipped?r.skipped+" were already here.":""}`}
 catch(_){$("bkNote").textContent="That file isn't a Daily Spending backup."}};

// ---------- reset: always saves a backup file and a CSV first, and keeps a copy here to bring back
const RESET_KEY="spend.lastReset";
const backupJson=()=>JSON.stringify({app:"daily-spending",version:2,items},null,1);
function csvText(){const q=s=>/[",]/.test(s)?'"'+String(s).replace(/"/g,'""')+'"':s;return"date,amount,source,category,note,type,kind\n"+items.slice().reverse().map(e=>[e.date,e.amount,e.source,q(e.category),q(e.payee||""),e.type==="in"?"received":"spent",kindOf(e)==="invest"?"investment":kindOf(e)==="in"?"money in":"spend"].join(",")).join("\n")}
function showRestore(){let r=null;try{r=JSON.parse(localStorage.getItem(RESET_KEY)||"null")}catch(e){}
 const ok=r&&Array.isArray(r.items)&&r.items.length;$("unreset").hidden=!ok;if(ok)$("unreset").textContent=`Bring back the ${r.items.length} entries from the reset on ${new Date(r.at).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`}
$("resetBtn").onclick=()=>{if(!items.length){$("bkNote").textContent="There's nothing to reset.";return}$("rCount").textContent=items.length;$("reset").showModal()};
$("rCancel").onclick=ev=>{ev.preventDefault();$("reset").close()};
$("rGo").onclick=ev=>{ev.preventDefault();$("reset").close();const n=items.length,d=today();
 try{localStorage.setItem(RESET_KEY,JSON.stringify({at:Date.now(),items}))}catch(e){}
 download(`spending-backup-${d}-before-reset.json`,"application/json",backupJson());
 const csv=csvText();setTimeout(()=>download(`spending-${d}-before-reset.csv`,"text/csv",csv),700);
 setTimeout(()=>{items=[];setItems(items);save();showRestore();$("bkNote").textContent=`Saved a backup and a CSV of ${n} entries to your Downloads, then cleared the app.`},1400)};
$("unreset").onclick=()=>{let r=null;try{r=JSON.parse(localStorage.getItem(RESET_KEY)||"null")}catch(e){}if(!r)return;const x=addEntries(r.items.filter(valid));localStorage.removeItem(RESET_KEY);showRestore();$("bkNote").textContent=`Brought back ${x.added} entries.`};

// ---------- install
let deferred=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;$("installBtn").hidden=false});
$("installBtn").onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$("installBtn").hidden=true};

// ---------- wiring
const setAddType=()=>{const t=$("fType").value;$("fCat").innerHTML=catOptions(t,t==="in"?"Received from someone":"Groceries");$("fSrcL").textContent=t==="in"?"Received in":"Paid with";$("fNoteL").textContent=t==="in"?"From":"What for";$("fNote").placeholder=t==="in"?"Salary, Ramesh, refund":"Milk, bread, auto fare"};
$("fType").innerHTML=typeOptions("out");$("fType").onchange=setAddType;$("fSrc").innerHTML=srcOptions("Google Pay");setAddType();
$("fDate").value=today();$("mPick").value=today().slice(0,7);
$("legend").innerHTML=[["Spent","--k-spend"],["Invested","--k-inv"],["Received","--k-in"]].map(([s,c])=>`<span><i style="background:var(${c})"></i>${esc(s)}</span>`).join("");
$("fNote").oninput=()=>{const c=classify($("fNote").value,$("fSrc").value,$("fType").value);if(c.cat!=="Other"&&c.cat!=="Received from someone")$("fCat").value=c.cat};
$("addForm").onsubmit=e=>{e.preventDefault();const a=num($("fAmt").value);if(!(a>0))return;
 addEntries([{type:$("fType").value,date:$("fDate").value||today(),amount:a,payee:$("fNote").value.trim(),source:$("fSrc").value,category:$("fCat").value,ref:"t"+Date.now()}]);
 $("addNote").textContent="Added "+rupee2(a)+".";$("fAmt").value="";$("fNote").value="";$("fAmt").focus()};
$("mPick").onchange=render;$("q").oninput=()=>renderLog($("mPick").value);$("fKind").onchange=()=>renderLog($("mPick").value);
$("ver").textContent="Version "+APP_VERSION;showRestore();
$("pvAll").onchange=e=>{for(const c of $("pvBody").querySelectorAll(".chk"))c.checked=e.target.checked};
setItems(load());
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});

// ---------- updates: a new version waits until you tap Refresh, then the app reloads with your data as it was
if("serviceWorker" in navigator){const hadController=!!navigator.serviceWorker.controller;let reloading=false;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!hadController||reloading)return;reloading=true;location.reload()});
 navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(reg=>{
  const offer=w=>{if(!w)return;$("upd").hidden=false;$("updGo").disabled=false;$("updGo").onclick=()=>{$("updGo").disabled=true;w.postMessage("skipWaiting")}};
  if(reg.waiting&&navigator.serviceWorker.controller)offer(reg.waiting);
  reg.addEventListener("updatefound",()=>{const w=reg.installing;if(w)w.addEventListener("statechange",()=>{if(w.state==="installed"&&navigator.serviceWorker.controller)offer(w)})});
  const check=()=>reg.update().catch(()=>{});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")check()});setInterval(check,3600000);
  return navigator.serviceWorker.ready}).then(readInbox).catch(()=>{})}
}
