// Daily Spending: a phone app that keeps everything on this phone.
// No network calls: screenshots and PDFs are read here with bundled Tesseract and pdf.js.
{
'use strict';
const APP_VERSION="7";
const SOURCES=[["Google Pay","--s-gpay"],["Milk Basket","--s-mb"],["UPI","--s-upi"],["Card","--s-card"],["Cash","--s-cash"],["Bank transfer","--s-bank"],["Auto-debit","--s-bank"],["Other","--s-oth"]];
// Buckets: spend (gone), invest (comes back), emi and prepay (home loan), in (money in), transfer (between your own accounts, never counted)
const BUCKETS={spend:"Spent",invest:"Invested",emi:"Loan EMI",prepay:"Loan prepayment",in:"Received",transfer:"Transfer"};
// [category, bucket, need|want|"", group]
const OUT_CATS=[
 ["Groceries","spend","need","Food & drink"],["Milk & dairy","spend","need","Food & drink"],["Fruits & vegetables","spend","need","Food & drink"],
 ["Snacks & cold drinks","spend","want","Food & drink"],["Eating out & delivery","spend","want","Food & drink"],
 ["Rent & home","spend","need","Home & bills"],["Bills & utilities","spend","need","Home & bills"],["Mobile & internet","spend","need","Home & bills"],["Household supplies","spend","need","Home & bills"],
 ["Fuel","spend","need","Getting around"],["Transport","spend","need","Getting around"],["Travel","spend","want","Getting around"],
 ["Health & medicine","spend","need","Health & care"],["Insurance","spend","need","Health & care"],["Personal care","spend","need","Health & care"],["Education","spend","need","Health & care"],
 ["Subscriptions","spend","want","Fun & lifestyle"],["Entertainment","spend","want","Fun & lifestyle"],["Shopping","spend","want","Fun & lifestyle"],["Gifts & donations","spend","want","Fun & lifestyle"],
 ["Fees & charges","spend","need","Other"],["Other","spend","","Other"],
 ["Investment","invest","","Investment"],["Lent to someone","invest","","Investment"],
 ["Home loan EMI","emi","need","Loans"],["Other loan EMI","emi","need","Loans"],["Loan prepayment","prepay","","Loans"]];
const IN_CATS=["Salary","Received from someone","Refund & cashback","Interest & dividends","Investment returned","Other income"];
const CAT=Object.fromEntries(OUT_CATS.map(c=>[c[0],{kind:c[1],need:c[2],group:c[3]}]));
const KIND=Object.fromEntries(OUT_CATS.map(c=>[c[0],c[1]]));
const OLD_CATS={"Bills & recharges":"Bills & utilities","Home":"Rent & home","Food & eating out":"Eating out & delivery","Health":"Health & medicine","Loan EMI":"Home loan EMI",
 "Mutual funds & SIP":"Investment","Stocks":"Investment","FD & RD":"Investment","PPF, NPS & EPF":"Investment","Gold":"Investment"};
const kindOf=e=>e.type==="transfer"?"transfer":e.type==="in"?"in":KIND[e.category]||"spend";
const needOf=e=>e.need||(CAT[e.category]||{}).need||"";
const RULES=[
 [/claude|anthropic|chatgpt|openai|netflix|spotify|prime video|amazon prime|hotstar|jiocinema|youtube premium|google one|icloud|apple\.com|sonyliv|zee5|subscription/i,"Subscriptions"],
 [/milk ?bask|milkbask/i,"Groceries","Milk Basket"],
 [/pre-?pay|part[- ]?pay|principal (?:pre)?payment|foreclos/i,"Loan prepayment"],
 [/home ?loan|housing (?:loan|fin)|\bhl ?emi\b|lic housing|pnb housing|hdfc ltd|bajaj housing/i,"Home loan EMI"],
 [/\bemi\b|\bloan\b|bajaj finserv/i,"Other loan EMI"],
 [/\bsip\b|mutual ?funds?|\bmf\b|groww|kuvera|paytm money|indmoney|et money|nippon|mirae|parag parikh|bse star|\bcams\b|kfin|\bamc\b|zerodha|upstox|angel ?one|\bdhan\b|5paisa|icici ?direct|hdfc ?sec|kotak ?sec|\bstocks?\b|\bshares?\b|demat|broking|fixed deposit|recurring deposit|\bfd\b|\brd\b|\bppf\b|\bnps\b|\bepf\b|sukanya|digital gold|safegold|augmont|sovereign gold|\bsgb\b|\bgold\b/i,"Investment"],
 [/\blent\b|\bloan to\b/i,"Lent to someone"],
 [/coca|\bcoke\b|pepsi|sprite|thums|fanta|cold drink|soft drink|\bsoda\b|ice ?cream|chips|namkeen|haldiram|kurkure|\blays\b|chocolate|cadbury/i,"Snacks & cold drinks"],
 [/\bmilk\b|dairy|amul|curd|dahi|paneer|ghee|butter/i,"Milk & dairy"],
 [/vegetable|sabzi|\bfruits?\b|fresh ?to ?home/i,"Fruits & vegetables"],
 [/reliance (?:smart|fresh)|supermarket|star bazaar|more retail|bigbasket|blinkit|zepto|instamart|grocer|kirana|\bmart\b|dmart/i,"Groceries"],
 [/swiggy|zomato|restaurant|\bcafe\b|hotel|\bfood\b|bakery|\btea\b|chai|pizza|domino|mcdonald|\bkfc\b|starbucks/i,"Eating out & delivery"],
 [/petrol|diesel|\bfuel\b|indian oil|iocl|bharat petroleum|bpcl|hpcl|\bcng\b/i,"Fuel"],
 [/\buber\b|\bola\b|rapido|\bmetro\b|irctc|railway|fastag|parking|\bauto\b|redbus|\bbus\b|\bcab\b/i,"Transport"],
 [/airtel|\bjio\b|\bvi\b|vodafone|bsnl|recharge|broadband|wifi|fibernet|\bdth\b|tata play/i,"Mobile & internet"],
 [/ugvcl|pgvcl|mgvcl|dgvcl|torrent|bescom|msedcl|tneb|electric|\bpower\b|\bgas\b|adani|\bwater\b|\bbill\b|municipal|property tax|maintenance/i,"Bills & utilities"],
 [/\brent\b|nobroker|society/i,"Rent & home"],
 [/insurance|\blic\b|policybazaar|acko|star health|hdfc ergo/i,"Insurance"],
 [/amazon|flipkart|myntra|meesho|ajio|nykaa|croma|reliance digital|decathlon/i,"Shopping"],
 [/pharma|medical|chemist|apollo|hospital|clinic|\b1mg\b|netmeds|doctor|\blab\b|diagnostic/i,"Health & medicine"],
 [/school|college|tuition|course|udemy|coursera|\bbooks?\b/i,"Education"],
 [/youtube|bookmyshow|\bpvr\b|inox|movie|game/i,"Entertainment"],
 [/makemytrip|goibibo|airline|indigo|air india|vistara|akasa|spicejet|\boyo\b|airbnb|flight/i,"Travel"],
 [/salon|parlour|barber|\bspa\b|urban company/i,"Personal care"],
 [/detergent|surf excel|\bvim\b|harpic|lizol|tissue|cleaner|dishwash/i,"Household supplies"],
 [/donation|temple|charity|\bgift\b/i,"Gifts & donations"],
 [/\bfee\b|charges?\b|penalty/i,"Fees & charges"]];
// item names on a Milkbasket order
const ITEM_RULES=[[/coca|\bcoke\b|pepsi|sprite|thums|fanta|limca|cold drink|soft drink|\bsoda\b|juice|frooti|maaza|ice ?cream|chips|namkeen|bhujia|kurkure|\blays\b|chocolate|cadbury|biscuit|cookie|\bcake\b|noodles|maggi/i,"Snacks & cold drinks"],
 [/\bmilk\b|curd|dahi|paneer|ghee|butter|cheese|yogh?urt|lassi|chaas|buttermilk|cream/i,"Milk & dairy"],
 [/banana|apple|orange|mango|grapes|papaya|onion|potato|tomato|carrot|cucumber|lemon|ginger|garlic|chilli|coriander|spinach|palak|vegetable|fruit|capsicum|cabbage|cauliflower/i,"Fruits & vegetables"],
 [/detergent|surf|\bvim\b|harpic|lizol|tissue|cleaner|dishwash|garbage bag|foil/i,"Household supplies"],
 [/shampoo|soap|toothpaste|colgate|face ?wash|lotion|deo/i,"Personal care"]];
const IN_RULES=[[/salary|payroll|stipend|wages/i,"Salary"],[/refund|cashback|cash back|reversal|reversed/i,"Refund & cashback"],[/interest|dividend/i,"Interest & dividends"],[/redemption|redeemed|maturity|zerodha|groww|upstox/i,"Investment returned"]];
// Your accounts. Names are yours to change in the Accounts tab.
const DEFAULT_ACCOUNTS=[{id:"kotak",name:"Kotak",kind:"bank"},{id:"hdfc",name:"HDFC",kind:"bank"},{id:"bob",name:"Bank of Baroda",kind:"bank"},{id:"cash",name:"Cash",kind:"cash"},{id:"mbw",name:"Milkbasket wallet",kind:"wallet"}];
const BANK_ALIASES=[["kotak",/kotak/i],["hdfc",/\bhdfc\b/i],["bob",/bank of baroda|\bbaroda\b|\bbarb0|\bbob\b/i],["pnb",/punjab national|\bpnb\b/i],["sbi",/state bank|\bsbi\b/i],["icici",/icici/i],["axis",/axis bank/i],["idfc",/idfc/i],["yes",/yes bank/i]];
// which of your accounts a statement, receipt or SMS is from: the bank named first in the text
const bankIn=t=>{let best=null;for(const [id,re] of BANK_ALIASES){const m=re.exec(t||"");if(m&&(!best||m.index<best.i))best={id,i:m.index}}return best?best.id:""};
// money moving between your own accounts: paying your credit card bill, or sending to yourself
const CARD_PAY=/credit ?card|\bcc\b[^a-z]{0,3}(?:payment|pay|bill|autopay)|card ?(?:bill ?)?payment|cred ?club|\bcred\b|payment received.{0,20}thank|thank you for (?:your )?payment/i;
const SELF_PAY=/\bself\b|own a\/?c|own account|to self|sweep|\bmy account\b/i;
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
 if(type==="transfer")return{cat:"Transfer",src};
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
   out.push({type:"in",date:h.d,amount:num(am[1]),payee,source:"Google Pay",category:c.cat,ref,account:bankIn((chunk.match(/(?:paid to|credited to)\s+(.{0,60})/i)||[])[1]||""),raw:chunk});return}
  const pm=chunk.match(/(?:paid to|sent to|money sent to|paid)\s+(.+?)(?=\s+(?:upi|transaction|paid by|from|₹|rs\.?\s|inr)|$)/i);
  if(!pm)return;
  const payee=pm[1].trim().slice(0,60),c=classify(payee,"Google Pay","out");
  out.push({type:"out",date:h.d,amount:num(am[1]),payee,source:c.src,category:c.cat,ref,account:bankIn((chunk.match(/paid by\s+(.{0,60})/i)||[])[1]||""),raw:chunk})});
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
  out.push({type,date:findDate(p)||today(),amount:num(am[1]),payee:payee||p.slice(0,40),source:c.src,category:c.cat,ref,account:bankIn(p),raw:p})}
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
 const base={type,date,payee,source:src,account:bankIn(lines.filter(l=>/paid (?:from|via|using|by)|debited/i.test(l)).join(" ")),ref:oid?"o:"+oid:""};
 // split a grocery order by what was in it: milk, snacks and cold drinks, vegetables...
 const its=type==="out"?orderItems(lines,itl):[];
 if(its.length){const g={};for(const x of its){const k=(ITEM_RULES.find(r=>r[0].test(x.name))||[0,"Groceries"])[1];(g[k]=g[k]||{v:0,n:[]}).v+=x.v;g[k].n.push(x.name)}
  const keys=Object.keys(g),tot=its.reduce((a,x)=>a+x.v,0);
  if(keys.length===1)return[{...base,amount:am.v,category:keys[0],payee:payee+": "+short(g[keys[0]].n)}];
  let left=am.v;return keys.map((k,i)=>{const v=i===keys.length-1?Math.round(left*100)/100:Math.round(am.v*g[k].v/tot*100)/100;left-=v;
   return{...base,amount:v,category:k,payee:payee+": "+short(g[k].n),ref:base.ref?base.ref+"#"+k:""}})}
 return[{...base,amount:am.v,category:src==="Milk Basket"?"Groceries":c.cat}]}
const short=n=>{const s=n.map(x=>x.replace(/\s+\d+(?:\.\d+)?\s*(?:ml|l|ltr|g|gm|kg|pcs?|pack)\b.*$/i,"").trim()).join(", ");return s.length>60?s.slice(0,57)+"…":s};
function orderItems(lines,itl){const end=itl?lines.indexOf(itl):lines.findIndex(l=>/\btotal\b/i.test(l));const out=[];
 for(let i=0;i<(end<0?lines.length:end);i++){const l=lines[i];
  if(/total|fee|discount|saving|deliver|order|wallet|paid|mrp|\btax|\btip\b|packag|handling|gst|coupon|refund|summary|details/i.test(l)||dateIn(l))continue;
  const a=amountsIn(l).pop();if(!a)continue;
  const name=l.replace(/(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d{1,2})?\s*$/i,"").replace(/\s+(?:x|qty:?)\s*\d+\s*$/i,"").replace(/\s+\d+\s*$/,"").trim();
  if(letters(name)>=4)out.push({name,v:a.v})}
 return out}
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
 const acct=bankIn(lines.filter(l=>(/[•·*x]{2,}\s*\d{4}|\bbank\b|debited from|paid from|credited to/i.test(l))&&!lab.test(l)&&!/^(?:paid to|sent to|to)\b/i.test(l)).join(" "));
 return[{type,date,amount:am.v,payee:payee||"Payment",source:c.src,category:c.cat,ref,account:acct,raw:flat}]}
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
 else if(type==="out"&&CARD_PAY.test(t)){payee="Credit card bill";cat="Other"}
 else if(/\bATM\b|cash wdl|cash withdrawal|\bNWD\b|\bATW\b/i.test(t)){src="Cash";payee="Cash withdrawal (ATM)";cat=type==="in"?null:"Other"}
 else if(/\bPOS\b|\bECOM\b|\bVPS\b|debit card|\bcard\b/i.test(t)){src="Card";m=t.match(/(?:POS|ECOM|VPS|CARD)[\s\/\-:]*(?:[0-9X*]{6,}[\s\/\-]*)?(?:[A-Z]{0,3}\d+[\s\/\-]*)?([A-Za-z][A-Za-z .&']{2,40})/i);payee=m?m[1]:""}
 else if(m=t.match(/(?:NEFT|IMPS|RTGS|NACH|ACH|ECS)[\s\/\-:]*(?:(?:DR|CR|D|C)\b[\s\/\-]*)?(?:[A-Z]{0,4}\d[A-Z0-9]*[\s\/\-]*)*([A-Za-z][A-Za-z .&']{2,40})/i)){payee=m[1]}
 if(/charges?|chrg|\bfee\b|\bgst\b|sms alert|annual|min bal/i.test(t)&&type==="out"){cat="Fees & charges";payee=payee||"Bank charges"}
 if(type==="in"&&/\bint(?:\.|erest)?\s*(?:pd|paid|cr|credit)|interest/i.test(t)){cat="Interest & dividends";payee=payee||"Interest"}
 payee=titleCase((payee||t.slice(0,40)).replace(/[\/\-_]+/g," ").replace(/\s{2,}/g," ").trim()).slice(0,60);
 const c=classify(payee+" "+vpa,src,type,t);
 return{payee,source:/\b(?:NACH|ACH|ECS|SI)\b|auto ?debit|standing instruction/i.test(t)&&c.src==="Bank transfer"?"Auto-debit":c.src,category:cat||c.cat,ref,raw:t}}
function parseBank(pages){
 const lines=pdfLines(pages),out=[];let cols=null,prevBal=null,cur=null;
 const findCol=(ws,re)=>{const w=ws.find(w=>re.test(w.s));return w?(w.x+w.r)/2:null};
 const flush=()=>{if(!cur)return;const r=cur;cur=null;
  let amt=null,type=null,bal=r.bal;
  if(r.dr!=null&&r.cr==null){amt=r.dr;type="out"}else if(r.cr!=null&&r.dr==null){amt=r.cr;type="in"}
  else if(r.amts.length){amt=r.amts[0].v;type=r.amts[0].t||(prevBal!=null&&bal!=null?(bal<prevBal?"out":"in"):/\b(cr|credit|by)\b|\/CR\//i.test(r.text)?"in":"out")}
  if(bal!=null)prevBal=bal;
  if(!(amt>0)||!type||/opening balance|closing balance|brought forward|carried forward|^total/i.test(r.text))return;
  const n=readNarration(r.text,type);out.push({type,date:r.date,amount:amt,...n,bal:bal??null})};
 for(const ws of lines){const joined=ws.map(w=>w.s).join(" ");
  if(!cols&&/withdrawal|debit|\bdr\b/i.test(joined)&&/deposit|credit|\bcr\b/i.test(joined)&&(/balance/i.test(joined)||/\bdate\b/i.test(joined)&&/description|narration|particulars|details/i.test(joined))){
   cols={dr:findCol(ws,/withdrawal|debit|^dr\.?$/i),cr:findCol(ws,/deposit|credit|^cr\.?$/i),bal:findCol(ws,/balance/i)};continue}
  const first=ws[0].s,j3=ws.slice(0,3).map(w=>w.s).join(" "),d=DATE_TOK.test(first)?findDate(first):/^\d{1,2} [A-Za-z]{3,9},? \d{2,4}\b/.test(j3)?findDate(j3):null;
  const money=ws.filter(w=>MONEY_TOK.test(w.s)),words=ws.filter(w=>!MONEY_TOK.test(w.s)&&!DATE_TOK.test(w.s));
  if(d){flush();cur={date:d,text:"",dr:null,cr:null,bal:null,amts:[]};
   words.forEach(w=>{if(!/^\d{1,2}$|^[A-Za-z]{3}$|^\d{4}$/.test(w.s)||cur.text)cur.text+=" "+w.s});
   const vals=money.map(w=>({v:num(w.s.replace(/\s?(cr|dr)$/i,"")),t:/cr$/i.test(w.s)?"in":/dr$/i.test(w.s)?"out":null,c:(w.x+w.r)/2}));
   if(cols&&(cols.bal!=null||cols.dr!=null&&cols.cr!=null)&&vals.length){for(const v of vals){const opts=[["dr",cols.dr],["cr",cols.cr],["bal",cols.bal]].filter(o=>o[1]!=null).sort((a,b)=>Math.abs(a[1]-v.c)-Math.abs(b[1]-v.c));cur[opts[0][0]]=v.v}}
   else if(vals.length){cur.bal=vals.length>1?vals[vals.length-1].v:null;cur.amts=vals.length>1?vals.slice(0,-1):vals}
   cur.text=cur.text.replace(/\s+\d{6,}\s*$/,"").trim()}
  else if(cur&&!money.length&&words.length&&!/page \d|statement|balance|^date\b/i.test(joined))cur.text+=" "+words.map(w=>w.s).join(" ")}
 flush();
 // what the statement itself says: whose account, the dates it covers, and the balance before and after
 const head=lines.slice(0,25).map(ws=>ws.map(w=>w.s).join(" ")).join(" ");
 const all=lines.map(ws=>ws.map(w=>w.s).join(" ")).join("\n");
 const card=/credit card/i.test(head)&&/(?:total|minimum) (?:amount )?due|payment due/i.test(all);
 const meta={bank:bankIn(head),card,from:null,to:null,open:null,close:null,breaks:[]};
 if(out.length){const ds=out.map(e=>e.date).sort();meta.from=ds[0];meta.to=ds[ds.length-1]}
 const pm=all.match(/(?:period|from)\s*:?\s*(\d{1,2}[-\/. ][A-Za-z0-9]{2,9}[-\/. ,]{1,2}\d{2,4})\s*(?:to|-|–)\s*(\d{1,2}[-\/. ][A-Za-z0-9]{2,9}[-\/. ,]{1,2}\d{2,4})/i);
 if(pm){const a=findDate(pm[1]),b=findDate(pm[2]);if(a&&b&&a<=b){meta.from=a;meta.to=b}}
 const withBal=out.filter(e=>e.bal!=null);
 if(withBal.length){const f=withBal[0];meta.open=Math.round((f.bal+(f.type==="out"?f.amount:-f.amount))*100)/100;meta.close=withBal[withBal.length-1].bal;
  // each row's balance should be the one before plus or minus its amount; a jump means a row I didn't read
  for(let i=1;i<withBal.length;i++){const a=withBal[i-1],b=withBal[i],exp=a.bal+(b.type==="out"?-b.amount:b.amount);if(Math.abs(exp-b.bal)>0.009)meta.breaks.push({date:b.date,gap:Math.round((b.bal-exp)*100)/100})}}
 const om=all.match(/opening balance[^\d\n]{0,20}([\d,]+\.\d{2})/i);if(om&&meta.open==null)meta.open=num(om[1]);
 const cm=all.match(/closing balance[^\d\n]{0,20}([\d,]+\.\d{2})/i);if(cm&&meta.close==null)meta.close=num(cm[1]);
 // a card statement says what you owed before and what you owe now
 if(card){const pb=all.match(/(?:previous|opening|last statement)(?: statement)? (?:balance|dues?)[^\d\n]{0,20}([\d,]+\.\d{2})/i),td=all.match(/total (?:amount )?(?:due|outstanding)[^\d\n]{0,20}([\d,]+\.\d{2})/i);
  if(pb&&td){meta.open=num(pb[1]);meta.close=num(td[1])}}
 out.meta=meta;
 return out}
const isGpayStatement=t=>/google pay/i.test(t)&&/upi transaction id/i.test(t);
// ---------- state & storage (this phone only)
// One record: {v:3, items, accounts, tags, statements}. Earlier versions' copies are left untouched.
let items=[],accounts=[],tags=[],statements=[],pending=null,lastDeleted=null,undoTimer=null;
const LS="spend.v3",LS_V2="spend.v2",LS_V1="spend.v1";
const DEFAULT_TAGS=["Need","Want","Family","Work","One-off"];
const acc=id=>accounts.find(a=>a.id===id);
const accName=id=>id?(acc(id)||{name:"Removed account"}).name:"Not set";
const cards=()=>accounts.filter(a=>a.kind==="card");
// a bank found in a file -> one of your accounts
function acctFor(bankId){if(!bankId)return"";if(acc(bankId))return bankId;const al=BANK_ALIASES.find(b=>b[0]===bankId);const a=al&&accounts.find(a=>al[1].test(a.name));return a?a.id:""}
const keyOf=e=>e.ref?"r:"+e.ref:"k:"+e.type+"|"+e.date+"|"+e.amount+"|"+(e.account||"")+"|"+(e.payee||"").toLowerCase();
function setItems(list){items=list.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0));render()}
// The phone's own database (IndexedDB) holds everything. localStorage only holds a fallback copy if the database can't open.
const DB_NAME="daily-spending",STORE="kv",MIG_KEY="spend.migrated";
let idb=null,useLS=false,saving=Promise.resolve(),storeMsg="";
function openDb(){return new Promise((ok,no)=>{if(!window.indexedDB)return no(new Error("no indexedDB"));const r=indexedDB.open(DB_NAME,1);
 r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE)};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error("blocked"))})}
const idbGet=k=>new Promise((ok,no)=>{const q=idb.transaction(STORE,"readonly").objectStore(STORE).get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const idbPut=(k,v)=>new Promise((ok,no)=>{const tx=idb.transaction(STORE,"readwrite");tx.objectStore(STORE).put(v,k);tx.oncomplete=()=>ok();tx.onerror=tx.onabort=()=>no(tx.error||new Error("aborted"))});
const idbDel=k=>new Promise((ok,no)=>{const tx=idb.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(k);tx.oncomplete=()=>ok();tx.onerror=tx.onabort=()=>no(tx.error)});
const snapshot=()=>({v:3,items,accounts,tags,statements,saved:Date.now()});
function save(){const snap=snapshot();
 saving=saving.then(()=>useLS?localStorage.setItem(LS,JSON.stringify(snap)):idbPut("state",snap)).catch(e=>{toast("This phone couldn't save the last change. Save a backup from Accounts.")});return saving}
async function kvGet(k){if(useLS){try{return JSON.parse(localStorage.getItem("spend."+k)||"null")}catch(e){return null}}return idbGet(k)}
async function kvPut(k,v){if(useLS){localStorage.setItem("spend."+k,JSON.stringify(v));return}return idbPut(k,v)}
async function kvDel(k){if(useLS){localStorage.removeItem("spend."+k);return}return idbDel(k)}
const valid=e=>e&&typeof e.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&+e.amount>0;
function norm(e){
 let type=e.type==="in"?"in":e.type==="transfer"?"transfer":"out",cat=OLD_CATS[e.category]||e.category,account=e.account||"",to=e.to||"";
 // version 5 and earlier: an ATM withdrawal moves money to your cash, it isn't spending
 if(type==="out"&&/^cash withdrawal/i.test(e.payee||"")){type="transfer";to="cash";cat="Transfer"}
 if(type==="transfer")cat=cat==="Credit card bill"?cat:"Transfer";
 else if(type==="in"?!IN_CATS.includes(cat):!KIND[cat])cat=type==="in"?"Other income":"Other";
 if(!account&&e.source==="Cash"&&type==="out")account="cash";
 let tg=Array.isArray(e.tags)?e.tags.filter(t=>typeof t==="string").slice(0,6):null;
 if(!tg){tg=[];const n=type==="out"&&(CAT[cat]||{}).need;if(n)tg.push(n==="need"?"Need":"Want")}
 return{id:String(e.id||Math.random().toString(36).slice(2)),ts:+e.ts||0,type,date:e.date,amount:Math.round(+e.amount*100)/100,payee:String(e.payee||"").slice(0,80),
  source:SOURCES.some(s=>s[0]===e.source)?e.source:"Other",account:String(account),to:type==="transfer"?String(to):"",category:cat,tags:tg,ref:String(e.ref||"")}}
function useState(j){accounts=Array.isArray(j.accounts)&&j.accounts.length?j.accounts:DEFAULT_ACCOUNTS.map(a=>({...a}));tags=Array.isArray(j.tags)?j.tags:DEFAULT_TAGS.slice();statements=Array.isArray(j.statements)?j.statements:[];return(j.items||[]).filter(valid).map(norm)}
function oldItems(){let old=[];try{const v2=JSON.parse(localStorage.getItem(LS_V2)||"null");if(v2)old=Array.isArray(v2)?v2:v2.items||[]}catch(e){}
 if(!old.length)try{const v1=JSON.parse(localStorage.getItem(LS_V1)||"[]");if(Array.isArray(v1))old=v1}catch(e){}return old}
async function load(){
 try{idb=await openDb()}catch(e){useLS=true}
 if(!useLS){let j=null;try{j=await idbGet("state")}catch(e){}
  if(j&&Array.isArray(j.items))return useState(j);
  // first run on this version: copy what the earlier versions kept in localStorage into the database, read it back, and only then use it.
  // The old copy stays where it was, untouched, so nothing can be lost.
  let fb=null;try{fb=JSON.parse(localStorage.getItem(LS)||"null")}catch(e){}
  const l=fb&&Array.isArray(fb.items)?useState(fb):(useState({}),oldItems().filter(valid).map(norm));
  items=l;const snap=snapshot();
  try{await idbPut("state",snap);const back=await idbGet("state");
   if(!back||!Array.isArray(back.items)||back.items.length!==l.length)throw new Error("read-back mismatch");
   try{localStorage.setItem(MIG_KEY,JSON.stringify({at:Date.now(),count:l.length}))}catch(e){}
   if(l.length)storeMsg=`Moved your ${l.length} entries into the phone's database. The old copy is still kept too.`;return l}
  catch(e){useLS=true;storeMsg="The phone's database didn't take the move, so your entries stay where they were."}}
 let j=null;try{j=JSON.parse(localStorage.getItem(LS)||"null")}catch(e){}
 if(j&&Array.isArray(j.items))return useState(j);
 const m=(useState({}),oldItems().filter(valid).map(norm));items=m;save();return m}

// ---------- turning what a file says into entries: your accounts, transfers, card bills
function finalize(list,ctx){ctx=ctx||{};
 return list.map(e0=>{const e={...e0};const raw=(e.raw||"")+" "+(e.payee||"");
  e.account=acctFor(e.account)||ctx.account||"";e.tags=e.tags||null;
  if(e.source==="Milk Basket"&&/^o:/.test(e.ref||""))e.account=e.account||"mbw";
  const onCard=(acc(e.account)||{}).kind==="card";if(onCard&&e.type==="out"&&/Bank transfer|Other/.test(e.source))e.source="Card";
  if(e.type==="out"&&!onCard&&/\bATM\b|cash wdl|cash withdrawal|\bNWD\b|\bATW\b/i.test(raw)){e.type="transfer";e.to="cash";e.category="Transfer";e.payee="Cash withdrawal (ATM)"}
  else if(e.type==="out"&&!onCard&&CARD_PAY.test(raw)){e.type="transfer";e.to=cards().length===1?cards()[0].id:"";e.category="Credit card bill";e.payee=e.payee||"Credit card bill"}
  else if(e.type==="in"&&onCard&&/payment|thank you|autopay|neft|imps|upi/i.test(raw)&&!/refund|reversal|cashback/i.test(raw)){e.type="transfer";e.to=e.account;e.account="";e.category="Credit card bill"}
  else if(e.type==="out"&&!onCard&&isMb(raw)&&!/^o:/.test(e.ref||"")&&e.source!=="Milk Basket"){e.type="transfer";e.to="mbw";e.category="Transfer";e.payee="Milkbasket wallet top-up"}
  else if(e.type==="out"&&isMb(raw)&&e.source==="Milk Basket"&&!/^o:/.test(e.ref||"")&&ctx.bank){e.type="transfer";e.to="mbw";e.category="Transfer";e.payee="Milkbasket wallet top-up"}
  else if(SELF_PAY.test(raw)&&e.type!=="transfer"){const out=e.type==="out";e.type="transfer";e.category="Transfer";if(out)e.to="";else{e.to=e.account;e.account=""}}
  return e})}
// one side of a move between your own accounts: an out from A and an in to B, same amount, within 2 days
const loose=e=>e.type==="transfer"||(e.type==="out"?(e.category==="Other"&&/UPI|Bank transfer|Auto-debit/.test(e.source)):(e.category==="Received from someone"||e.category==="Other income"));
const days=(a,b)=>Math.abs((new Date(a)-new Date(b))/864e5);
const sideFrom=e=>e.type==="transfer"||e.type==="out"?e.account||"":"";
const sideTo=e=>e.type==="transfer"?e.to||"":e.type==="in"?e.account||"":"";
const fits=(p,q)=>!p||!q||p===q;
const nearest=(l,d)=>l.sort((a,b)=>days(a.date,d)-days(b.date,d))[0];
// a move between your own accounts seen from both ends: same amount, within 3 days (card payments take a day or two to post),
// one end says where it left and the other where it arrived, and neither says something different
function canPair(a,b){if(!loose(a)||!loose(b)||Math.abs(a.amount-b.amount)>0.005||days(a.date,b.date)>3)return false;
 const fa=sideFrom(a),ta=sideTo(a),fb=sideFrom(b),tb=sideTo(b),from=fa||fb,to=ta||tb;
 if(!(fa||ta)||!(fb||tb)||!fits(fa,fb)||!fits(ta,tb)||!from||!to||from===to)return false;
 if(a.type!=="transfer"&&b.type!=="transfer"&&a.type===b.type)return false;
 return!(fa&&ta&&fb&&tb)}
// a transfer already in the app that says everything this one says
const sameTransfer=(x,e)=>x.type==="transfer"&&e.type==="transfer"&&Math.abs(x.amount-e.amount)<0.01&&days(x.date,e.date)<=3&&(!e.account||x.account===e.account)&&(!e.to||x.to===e.to);
const halfOf=(x,e)=>x.type==="transfer"&&x.account&&x.to&&e.type!=="transfer"&&loose(e)&&Math.abs(x.amount-e.amount)<0.01&&days(x.date,e.date)<=3&&(e.type==="out"?e.account===x.account:e.account===x.to);
const merged=(a,b)=>{const from=sideFrom(a)||sideFrom(b),to=sideTo(a)||sideTo(b),cat=a.category==="Credit card bill"||b.category==="Credit card bill"||(acc(to)||{}).kind==="card"?"Credit card bill":"Transfer";
 return{...a,type:"transfer",account:from,to,category:cat,payee:cat==="Credit card bill"?"Credit card bill":`${accName(from)} to ${accName(to)}`,date:a.date<b.date?a.date:b.date}};

function addEntries(list){const seen=new Set(items.map(keyOf));let added=0,paired=0;const now=Date.now();
 for(const e of list){if(!valid(e))continue;const k=keyOf(e);
  // the same UPI payment from a bank statement and from Google Pay: keep one, and mark it Google Pay
  if(seen.has(k)){if(e.ref&&e.source==="Google Pay"){const x=items.find(x=>x.ref===e.ref);if(x&&x.source==="UPI")x.source="Google Pay"}continue}
  const ne=norm({...e,id:now.toString(36)+Math.random().toString(36).slice(2,7),ts:now+added});
  const mate=e.pairWith&&items.find(x=>x.id===e.pairWith);
  if(mate){Object.assign(mate,norm({...merged(mate,ne),id:mate.id,ts:mate.ts,tags:[]}));if(ne.ref&&!mate.ref)mate.ref=ne.ref;paired++;seen.add(k);continue}
  seen.add(k);items.push(ne);added++}
 setItems(items);save();return{added,paired,skipped:list.length-added-paired}}
function updateEntry(id,patch){items=items.map(x=>x.id===id?norm({...x,...patch,id:x.id,ts:x.ts}):x);setItems(items);save()}
function removeEntry(id){const e=items.find(x=>x.id===id);if(!e)return;items=items.filter(x=>x.id!==id);setItems(items);save();lastDeleted=[e];
 toast(`Deleted ${e.payee||e.category} ${rupee2(e.amount)}.`,true)}
function toast(msg,undo){$("toastMsg").textContent=msg;$("undo").hidden=!undo;$("toast").hidden=false;clearTimeout(undoTimer);undoTimer=setTimeout(()=>{$("toast").hidden=true;lastDeleted=null},undo?10000:5000)}
$("undo").onclick=()=>{if(lastDeleted){const have=new Set(items.map(x=>x.id));items.push(...lastDeleted.filter(x=>!have.has(x.id)));setItems(items);save();lastDeleted=null}$("toast").hidden=true};
// select many entries in Transactions and delete them together
let selMode=false;const sel=new Set();let shownIds=[];
function selUi(){$("selBar").hidden=!selMode;$("selMode").textContent=selMode?"Done":"Select";$("selMode").setAttribute("aria-pressed",selMode);
 const n=[...sel].filter(id=>shownIds.includes(id)).length;$("selCount").textContent=n?`${n} selected`:"Tap entries to select";$("selDel").disabled=!n;$("selDel").textContent=n?`Delete ${n}`:"Delete";
 $("selAll").textContent=shownIds.length&&shownIds.every(id=>sel.has(id))?"Clear all":"Select all shown";$("logWrap").classList.toggle("selecting",selMode);document.body.classList.toggle("selecting",selMode)}
$("selMode").onclick=()=>{selMode=!selMode;sel.clear();renderLog()};
$("selAll").onclick=()=>{const all=shownIds.every(id=>sel.has(id));if(all)shownIds.forEach(id=>sel.delete(id));else shownIds.forEach(id=>sel.add(id));renderLog()};
$("selDel").onclick=()=>{const ids=[...sel].filter(id=>shownIds.includes(id));if(!ids.length)return;
 if(!confirm(`Delete ${ids.length} entr${ids.length>1?"ies":"y"}? You can undo this for a few seconds.`))return;
 const gone=items.filter(x=>ids.includes(x.id)),tot=sum(gone.filter(x=>x.type==="out"));items=items.filter(x=>!ids.includes(x.id));sel.clear();selMode=false;setItems(items);save();lastDeleted=gone;
 toast(`Deleted ${gone.length} entr${gone.length>1?"ies":"y"}${tot?`, ${rupee2(tot)} spent`:""}.`,true)};

// ---------- figures
const sum=l=>l.reduce((s,e)=>s+e.amount,0);
const ofKind=(l,k)=>l.filter(e=>kindOf(e)===k);
const hasTag=(e,t)=>(e.tags||[]).includes(t);
let month=today().slice(0,7),tab="home";
const monthName=mk=>{const [y,m]=mk.split("-").map(Number);return new Date(y,m-1,1).toLocaleString("en-IN",{month:"long",year:"numeric"})};
const shiftMonth=(mk,n)=>{const [y,m]=mk.split("-").map(Number);const d=new Date(y,m-1+n,1);return d.getFullYear()+"-"+pad(d.getMonth()+1)};
function render(){
 const t=today(),mItems=items.filter(e=>e.date.slice(0,7)===month),tItems=items.filter(e=>e.date===t);
 $("mLabel").textContent=monthName(month);$("mNext").disabled=month>=t.slice(0,7);
 const sp=ofKind(mItems,"spend"),mSpend=sum(sp),mInv=sum(ofKind(mItems,"invest")),mEmi=sum(ofKind(mItems,"emi")),mPre=sum(ofKind(mItems,"prepay")),mIn=sum(ofKind(mItems,"in"));
 const need=sum(sp.filter(e=>hasTag(e,"Need"))),want=sum(sp.filter(e=>hasTag(e,"Want"))),tSpend=sum(ofKind(tItems,"spend"));
 $("kSpend").textContent=rupee(mSpend);$("kInv").textContent=rupee(mInv);$("kLoan").textContent=rupee(mEmi+mPre);$("kIn").textContent=rupee(mIn);
 $("kLoanS").textContent=mEmi||mPre?`EMI ${rupee(mEmi)} · prepaid ${rupee(mPre)}`:"EMI and prepayment";
 $("kSpendS").textContent=month===t.slice(0,7)?`Today ${rupee(tSpend)}`:"Everyday spending";
 $("kInS").textContent="Transfers between your accounts not counted";
 // need vs want
 const rest=Math.max(0,mSpend-need-want);
 $("nw").innerHTML=mSpend?`<div class="splitbar"><span style="width:${(need/mSpend*100).toFixed(1)}%;background:var(--k-need)"></span><span style="width:${(want/mSpend*100).toFixed(1)}%;background:var(--k-want)"></span><span style="width:${(rest/mSpend*100).toFixed(1)}%;background:var(--line)"></span></div>
  <div class="splitkey"><span><i style="background:var(--k-need)"></i>Need <b>${rupee(need)}</b></span><span><i style="background:var(--k-want)"></i>Want <b>${rupee(want)}</b></span>${rest?`<span><i style="background:var(--line)"></i>Not tagged <b>${rupee(rest)}</b></span>`:""}</div>`:`<p class="hint">Nothing spent in ${esc(monthName(month))} yet.</p>`;
 renderGroups(sp);
 bars("byIn",group(ofKind(mItems,"in"),"category"),()=>"var(--k-in)","No money in recorded this month.");
 bars("byAcc",group(mItems.filter(e=>e.type==="out").map(e=>({...e,acct:accName(e.account)})),"acct"),k=>(accounts.find(a=>a.name===k)||{}).kind==="card"?"var(--k-card)":"var(--k-spend)","Nothing yet for this month.");
 drawChart();drawMonths();renderLog();renderAccounts();renderChecks();
 $("hdr").textContent=tab==="home"?(items.length?(tSpend?"You've spent "+rupee(tSpend)+" today":"Nothing spent today yet"):"Your daily spending"):tab==="tx"?"Transactions":"Accounts"}
function group(l,f){const g={};for(const e of l)g[e[f]]=(g[e[f]]||0)+e.amount;return Object.entries(g).sort((a,b)=>b[1]-a[1])}
function bars(id,rows,col,empty){const max=rows[0]?rows[0][1]:1;$(id).innerHTML=rows.length?rows.map(([k,v])=>`<div><span>${esc(k)}</span><span class="track"><span class="fill" style="width:${(v/max*100).toFixed(1)}%;background:${col(k)}"></span></span><span class="amt">${rupee(v)}</span></div>`).join(""):`<p class="hint">${esc(empty||"Nothing yet for this month.")}</p>`}
function renderGroups(sp){const g={};for(const e of sp){const gr=(CAT[e.category]||{}).group||"Other";(g[gr]=g[gr]||{v:0,c:{}}).v+=e.amount;g[gr].c[e.category]=(g[gr].c[e.category]||0)+e.amount}
 const rows=Object.entries(g).sort((a,b)=>b[1].v-a[1].v),max=rows[0]?rows[0][1].v:1;
 $("byGroup").innerHTML=rows.length?rows.map(([k,x])=>`<details class="grp"><summary><span>${esc(k)}</span><span class="track"><span class="fill" style="width:${(x.v/max*100).toFixed(1)}%;background:var(--k-spend)"></span></span><span class="amt">${rupee(x.v)}</span></summary>${Object.entries(x.c).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<button type="button" class="sub" data-cat="${esc(c)}"><span>${esc(c)}</span><span class="amt">${rupee(v)}</span></button>`).join("")}</details>`).join(""):`<p class="hint">Nothing spent in ${esc(monthName(month))} yet.</p>`}
$("byGroup").onclick=e=>{const b=e.target.closest("button.sub");if(!b)return;$("q").value=b.dataset.cat;$("fKind").value="all";$("fAccF").value="";go("tx")};

// ---------- transactions
function matchesKind(e,f){const k=kindOf(e);
 return f==="all"||(f==="spend"&&k==="spend")||(f==="need"&&k==="spend"&&hasTag(e,"Need"))||(f==="want"&&k==="spend"&&hasTag(e,"Want"))||(f==="invest"&&k==="invest")||(f==="loan"&&(k==="emi"||k==="prepay"))||(f==="in"&&k==="in")||(f==="transfer"&&k==="transfer")||(f.startsWith("tag:")&&hasTag(e,f.slice(4)))}
function renderLog(){
 const q=$("q").value.trim().toLowerCase(),f=$("fKind").value,a=$("fAccF").value;
 const l=items.filter(e=>e.date.slice(0,7)===month&&matchesKind(e,f)&&(!a||(a==="__none"?e.type!=="transfer"&&!e.account:e.account===a||e.to===a))&&(!q||(e.payee+" "+e.category+" "+e.source+" "+(e.tags||[]).join(" ")+" "+accName(e.account)).toLowerCase().includes(q)));
 shownIds=l.map(e=>e.id);for(const id of [...sel])if(!items.some(x=>x.id===id))sel.delete(id);selUi();
 $("txSum").textContent=l.length?`${l.length} entr${l.length>1?"ies":"y"}`+(f!=="transfer"?` · out ${rupee(sum(l.filter(e=>e.type==="out")))} · in ${rupee(sum(l.filter(e=>e.type==="in")))}`:""):"";
 if(!l.length){$("logWrap").innerHTML=`<div class="empty">${items.length?"Nothing matches in "+esc(monthName(month))+".":"Nothing yet. Tap + to bring in a Google Pay screenshot, a Milkbasket order or a bank statement."}</div>`;return}
 const byDay={};for(const e of l)(byDay[e.date]=byDay[e.date]||[]).push(e);
 $("logWrap").innerHTML=Object.keys(byDay).sort().reverse().map(d=>{const dt=new Date(d+"T00:00"),de=byDay[d],dIn=sum(ofKind(de,"in")),dOut=sum(de.filter(e=>e.type==="out"));
  return`<div class="day"><span>${esc(dt.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"}))}</span><span class="dsum">${dIn?`<span class="pos">In ${rupee(dIn)}</span>`:""}${dOut?`<span>Out ${rupee(dOut)}</span>`:""}</span></div>`+
  de.map(e=>{const k=kindOf(e),sub=e.type==="transfer"?`${esc(accName(e.account))} → ${esc(accName(e.to))}`:`${esc(e.category)} · ${esc(accName(e.account))}${e.source!=="Other"?" · "+esc(e.source):""}`;
   const tg=(e.tags||[]).map(t=>`<span class="tag t-${t==="Need"?"need":t==="Want"?"want":"x"}">${esc(t)}</span>`).join("")+(k!=="spend"&&k!=="in"?`<span class="tag t-k">${esc(BUCKETS[k])}</span>`:"");
   const on=selMode&&sel.has(e.id);
   return`<button type="button" class="it${on?" on":""}" data-id="${esc(e.id)}"${selMode?` aria-pressed="${on}"`:""}>${selMode?`<span class="ck" aria-hidden="true">${on?"✓":""}</span>`:""}<span class="w"><b>${esc(e.payee||e.category)}</b><small>${sub}</small><span class="tags">${tg}</span></span><span class="amt${e.type==="in"?" pos":e.type==="transfer"?" mut":""}">${e.type==="in"?"+":e.type==="transfer"?"⇄ ":""}${rupee2(e.amount)}</span></button>`}).join("")}).join("")}
$("logWrap").onclick=e=>{const b=e.target.closest("button.it");if(!b)return;const id=b.dataset.id;
 if(selMode){if(sel.has(id))sel.delete(id);else sel.add(id);renderLog()}else openEdit(id)};

// ---------- charts
const svg=$("chart");
function drawChart(){
 const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
 const ds=[],base=new Date();for(let i=29;i>=0;i--){const d=new Date(base.getFullYear(),base.getMonth(),base.getDate()-i);ds.push(ymd(d))}
 const per=ds.map(d=>{const de=items.filter(e=>e.date===d);return{s:sum(ofKind(de,"spend")),i:sum(ofKind(de,"in"))}});
 const max=Math.max(100,...per.map(p=>p.s)),L=8,R=8,T=10,B=24,cw=(W-L-R)/30,bw=Math.max(2,cw*0.6),sc=v=>(H-T-B)*v/max;let g="";
 per.forEach((p,i)=>{const x=L+i*cw+cw*0.2,yb=H-B;
  if(p.s){const h=Math.max(1,sc(p.s));g+=`<rect x="${x.toFixed(1)}" y="${(yb-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="var(--k-spend)" rx="1.5"><title>${esc(ds[i])}: spent ${rupee(p.s)}</title></rect>`}
  if(i%7===1||i===29){const d=new Date(ds[i]+"T00:00");g+=`<text x="${(x+bw/2).toFixed(1)}" y="${H-6}" text-anchor="middle" font-size="12" fill="var(--mut)">${i===29?"Today":d.getDate()+" "+d.toLocaleString("en-IN",{month:"short"})}</text>`}});
 g+=`<text x="${W-R}" y="${T+8}" text-anchor="end" font-size="12" fill="var(--mut)">top ${rupee(max)}</text>`;
 if(!items.length)g+=`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="15" fill="var(--mut)">Your days will fill in here</text>`;
 svg.innerHTML=g}
const msvg=$("mchart");
function drawMonths(){
 const W=msvg.clientWidth,H=msvg.clientHeight;if(!W||!H)return;
 const ms=[];for(let i=5;i>=0;i--)ms.push(shiftMonth(today().slice(0,7),-i));
 const per=ms.map(m=>{const l=items.filter(e=>e.date.slice(0,7)===m),sp=ofKind(l,"spend");return{need:sum(sp.filter(e=>hasTag(e,"Need"))),want:sum(sp.filter(e=>!hasTag(e,"Need"))),inv:sum(ofKind(l,"invest")),loan:sum(ofKind(l,"emi"))+sum(ofKind(l,"prepay")),inc:sum(ofKind(l,"in"))}});
 const max=Math.max(1000,...per.map(p=>Math.max(p.need+p.want+p.inv+p.loan,p.inc))),L=8,R=8,T=10,B=40,cw=(W-L-R)/6,bw=cw*0.42,sc=v=>(H-T-B)*v/max;let g="";
 per.forEach((p,i)=>{const x=L+i*cw+cw*0.08,yb=H-B;let y=yb;
  for(const [v,c,n] of[[p.need,"--k-need","need"],[p.want,"--k-want","want or not tagged"],[p.loan,"--k-loan","home loan"],[p.inv,"--k-inv","invested"]]){if(!v)continue;const h=sc(v);y-=h;g+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="var(${c})"><title>${esc(monthName(ms[i]))}: ${n} ${rupee(v)}</title></rect>`}
  if(p.inc){const h=sc(p.inc);g+=`<rect x="${(x+bw+2).toFixed(1)}" y="${(yb-h).toFixed(1)}" width="${(bw*0.6).toFixed(1)}" height="${h.toFixed(1)}" fill="var(--k-in)"><title>${esc(monthName(ms[i]))}: received ${rupee(p.inc)}</title></rect>`}
  const tot=p.need+p.want+p.inv+p.loan,lab=new Date(ms[i]+"-01T00:00").toLocaleString("en-IN",{month:"short"});
  g+=`<text x="${(x+bw/2).toFixed(1)}" y="${H-22}" text-anchor="middle" font-size="12" fill="var(--mut)">${lab}</text><text x="${(x+bw/2).toFixed(1)}" y="${H-6}" text-anchor="middle" font-size="11" fill="var(--ink)">${tot?(tot>=1e5?(tot/1e5).toFixed(1)+"L":tot>=1000?Math.round(tot/1000)+"k":Math.round(tot)):""}</text>`});
 msvg.innerHTML=g}
const ro=new ResizeObserver(()=>{drawChart();drawMonths()});ro.observe(svg);ro.observe(msvg);

// ---------- pickers
function catOptions(type,v){
 if(type==="in")return IN_CATS.map(c=>`<option${c===v?" selected":""}>${esc(c)}</option>`).join("");
 if(type==="transfer")return["Transfer","Credit card bill"].map(c=>`<option${c===v?" selected":""}>${esc(c)}</option>`).join("");
 const gs=[...new Set(OUT_CATS.map(c=>c[3]))];
 return gs.map(g=>`<optgroup label="${esc(g)}">${OUT_CATS.filter(c=>c[3]===g).map(([c])=>`<option${c===v?" selected":""}>${esc(c)}</option>`).join("")}</optgroup>`).join("")}
const typeOptions=v=>[["out","Spent"],["in","Received"],["transfer","Transfer"]].map(([k,l])=>`<option value="${k}"${k===v?" selected":""}>${l}</option>`).join("");
const srcOptions=v=>SOURCES.map(([s])=>`<option${s===v?" selected":""}>${esc(s)}</option>`).join("");
const accOptions=(v,none)=>`<option value=""${!v?" selected":""}>${esc(none||"Not set")}</option>`+accounts.map(a=>`<option value="${esc(a.id)}"${a.id===v?" selected":""}>${esc(a.name)}${a.kind==="card"?" (card)":""}</option>`).join("");

// ---------- preview (every field editable)
const sameAs=(a,b)=>a.type!=="transfer"&&a.type===b.type&&a.date===b.date&&Math.abs(a.amount-b.amount)<0.01&&(!a.account||!b.account||a.account===b.account);
const sameOrder=(a,b)=>a&&b&&/^o:/.test(a)&&a.split("#")[0]===b.split("#")[0];
let pvCtx={};
function showPreview(list,note,ctx){pvCtx=ctx||{};list.forEach(e=>{e.dir0=e.type==="in"?1:-1});list=finalize(list,pvCtx);pending=list;

 list.forEach((e,i)=>{
  e.dup=(e.ref&&items.some(x=>x.ref===e.ref||sameOrder(x.ref,e.ref)&&x.amount===e.amount))||items.some(x=>sameAs(x,e)||sameTransfer(x,e)||halfOf(x,e))||list.slice(0,i).some(x=>sameAs(x,e)&&(x.ref&&x.ref===e.ref||(!x.ref||!e.ref)&&x.payee.toLowerCase()===e.payee.toLowerCase()));
  // the other half of a transfer between your own accounts that is already in the app
  if(!e.dup){const m=items.find(x=>canPair(x,e));if(m){e.pairWith=m.id;e.pairNote=`Other side of ${rupee2(m.amount)} on ${m.date.slice(8)}/${m.date.slice(5,7)} (${m.type==="transfer"?accName(m.account)+" to "+accName(m.to):accName(m.account)}): saved as one transfer`}}});
 // pairs inside the same file (a card bill paid from the statement you're reading, say)
 list.forEach((e,i)=>{if(e.dup||e.pairWith||e.pairIn!=null)return;const j=list.findIndex((x,k)=>k>i&&!x.dup&&!x.pairWith&&x.pairIn==null&&canPair(e,x));if(j>0){list[j].pairIn=i}});
 if(!list.length){closePv();setBusy(null,note||"Couldn't find any payments in that.");return}
 const meta=pvCtx.meta;
 $("pvAcc").innerHTML=accOptions(pvCtx.account||"","Not set (pick one)");$("pvAccRow").hidden=false;
 $("pvMeta").innerHTML=meta&&meta.open!=null?`${meta.card?"Card statement":"Statement"} ${esc(meta.from||"")} to ${esc(meta.to||"")}: ${meta.card?"owed":"balance"} ${rupee2(meta.open)} → ${rupee2(meta.close)}.`+(meta.breaks.length?` <b class="warn">The balance jumps on ${meta.breaks.map(b=>esc(b.date)).join(", ")}, so I may have missed ${meta.breaks.length>1?"rows":"a row"}. Check those dates in the PDF.</b>`:meta.card?"":" Every row adds up."):"";
 $("pvBody").innerHTML=list.map((e,i)=>pvRow(e,i)).join("");
 const n={out:0,in:0,transfer:0};list.forEach(e=>n[e.type]++);const nDup=list.filter(e=>e.dup).length;
 $("pvAll").checked=!nDup;
 $("pvNote").textContent=(pvCtx.head||"")+`Found ${[n.out?n.out+" spent":"",n.in?n.in+" received":"",n.transfer?n.transfer+" transfer"+(n.transfer>1?"s":""):""].filter(Boolean).join(", ")}. Check each one, then add.`+(nDup?` ${nDup} look${nDup>1?"":"s"} already added, so I left ${nDup>1?"them":"it"} unticked.`:"");
 setBusy(null,"");$("pv").showModal()}
function pvRow(e,i){const tr=e.type==="transfer";
 return`<div class="pvr${e.dup?" dup":""}" data-i="${i}">${pvCtx.batch&&e.shot?`<small class="shot">Screenshot ${e.shot}</small>`:""}<label class="k"><input type="checkbox" class="chk"${e.dup?"":" checked"} aria-label="Include"></label>
 <div class="g"><select class="pt" aria-label="Type">${typeOptions(e.type)}</select><input type="date" class="pd" value="${esc(e.date||today())}" aria-label="Date"><input type="number" class="pa" inputmode="decimal" step="0.01" min="0" value="${esc(e.amount)}" aria-label="Amount"></div>
 <input class="pp" value="${esc(e.payee)}" aria-label="Paid to or from">
 <div class="g2">${tr?`<select class="pf" aria-label="From">${accOptions(e.account,"From: not set")}</select><select class="pto" aria-label="To">${accOptions(e.to,"To: not set")}</select>`:`<select class="pc" aria-label="Category">${catOptions(e.type,e.category)}</select><select class="pacc" aria-label="Account">${accOptions(e.account)}</select>`}</div>
 ${e.pairNote||e.pairIn!=null?`<label class="pn"><input type="checkbox" class="pairok" checked> ${esc(e.pairNote||`Other side of row ${e.pairIn+1}: saved as one transfer`)}. Untick if it's a separate payment.</label>`:""}</div>`}
function pvRead(){return[...$("pvBody").querySelectorAll(".pvr")].map(r=>{const e={...pending[+r.dataset.i]};const v=c=>{const x=r.querySelector(c);return x?x.value:undefined};
 e.keep=r.querySelector(".chk").checked;const po=r.querySelector(".pairok");e.pairOk=po?po.checked:true;if(!e.pairOk)delete e.pairWith;e.type=v(".pt");e.date=v(".pd")||e.date;e.amount=num(v(".pa"));e.payee=v(".pp").trim();
 if(e.type==="transfer"){e.account=v(".pf")??e.account;e.to=v(".pto")??e.to;if(!["Transfer","Credit card bill"].includes(e.category))e.category="Transfer"}else{e.category=v(".pc")??e.category;e.account=v(".pacc")??e.account}
 return e})}
$("pvBody").onchange=ev=>{const r=ev.target.closest(".pvr");if(!r)return;
 if(ev.target.classList.contains("pt")){const cur=pvRead()[+r.dataset.i];cur.category=cur.type==="in"?"Received from someone":cur.type==="transfer"?"Transfer":"Other";pending[+r.dataset.i]={...pending[+r.dataset.i],...cur};r.outerHTML=pvRow(pending[+r.dataset.i],+r.dataset.i)}};
$("pvAcc").onchange=()=>{const a=$("pvAcc").value;for(const r of $("pvBody").querySelectorAll(".pvr")){const s=r.querySelector(".pacc")||r.querySelector(".pf");if(s&&!s.value)s.value=a}};
$("pvAll").onchange=e=>{for(const c of $("pvBody").querySelectorAll(".chk"))c.checked=e.target.checked};
$("pvAdd").onclick=()=>{const rows=pvRead();const keep=[];let marked=0;
 const stAcc=pvCtx.meta?($("pvAcc").value||pvCtx.account||""):"";
 rows.forEach((e,i)=>{if(!e.keep){const x=e.ref&&e.source==="Google Pay"&&items.find(x=>x.ref===e.ref&&x.source==="UPI");if(x){x.source="Google Pay";marked++}
   // already in the app from a screenshot that didn't say which account paid: the statement does
   if(stAcc&&e.dup&&e.type!=="transfer"){const y=nearest(items.filter(y=>!y.account&&y.type===e.type&&(e.ref&&y.ref===e.ref||Math.abs(y.amount-e.amount)<0.01&&days(y.date,e.date)<=3)),e.date);if(y){y.account=stAcc;marked++}}
   return}
  if(e.pairIn!=null&&e.pairOk&&rows[e.pairIn]&&rows[e.pairIn].keep)return; // folded into its other half below
  const mate=rows.findIndex(x=>x.pairIn===i&&x.keep&&x.pairOk);let out=e;if(mate>=0)out=merged(e,rows[mate]);
  const {dup,pairNote,pairIn,pairOk,keep:_,raw,bal,dir0,shot,...rest}=out;keep.push({...rest,source:isMb(rest.payee)&&rest.type==="out"?"Milk Basket":rest.source})});
 if(marked)save();const r=addEntries(keep);
 if(pvCtx.meta&&pvCtx.meta.open!=null){const st=pvCtx.meta,a=keep.find(e=>e.account)?.account||$("pvAcc").value;
  if(a){statements=statements.filter(s=>!(s.account===a&&s.from===st.from&&s.to===st.to));
   statements.push({id:"s"+Date.now().toString(36),account:a,from:st.from,to:st.to,open:st.open,close:st.close,breaks:st.breaks,card:!!st.card,rows:pending.map(e=>({date:e.date,amount:e.amount,dir:e.dir0||0,payee:e.payee,ref:e.ref||""})),at:Date.now()});save();render()}}
 closePv();toast(`Added ${r.added}.`+(r.paired?` Matched ${r.paired} with the other side of a transfer.`:"")+(r.skipped?` Skipped ${r.skipped} already here.`:""))};
// which way money moved on the statement's own account
$("pvCancel").onclick=()=>closePv();
function closePv(){if($("pv").open)$("pv").close();pending=null;if(pdfQueue.length)setTimeout(nextPdf,300)}

// ---------- statement check: does the app cover every row of each bank statement you've read?
function movements(a,from,to){return items.filter(e=>e.date>=from&&e.date<=to&&(e.account===a||e.to===a)).map(e=>({id:e.id,date:e.date,amount:e.amount,ref:e.ref,payee:e.payee,
 sign:e.type==="in"?(e.account===a?1:0):e.type==="out"?(e.account===a?-1:0):e.account===a?-1:1})).filter(m=>m.sign)}
function checkStatement(st){
 const app=movements(st.account,st.from,st.to),rows=st.rows.map(r=>({...r,sign:r.dir||0})).filter(r=>r.sign),used=new Set(),missing=[];
 for(const r of rows){let m=r.ref&&app.find(x=>!used.has(x.id)&&x.ref===r.ref&&x.sign===r.sign);
  if(!m)m=nearest(app.filter(x=>!used.has(x.id)&&x.sign===r.sign&&Math.abs(x.amount-r.amount)<0.01&&days(x.date,r.date)<=3),r.date);
  if(m)used.add(m.id);else missing.push(r)}
 const extra=app.filter(x=>!used.has(x.id));
 const appNet=Math.round(app.reduce((s,x)=>s+x.sign*x.amount,0)*100)/100,stNet=Math.round((st.card?st.open-st.close:st.close-st.open)*100)/100;
 return{missing,extra,appNet,stNet,gap:Math.round((stNet-appNet)*100)/100,ok:!missing.length&&!extra.length&&Math.abs(stNet-appNet)<0.01&&!(st.breaks||[]).length}}
function renderChecks(){
 const sts=statements.slice().sort((a,b)=>a.to<b.to?1:-1);let issues=0;
 $("checks").innerHTML=sts.length?sts.map(st=>{const c=checkStatement(st);if(!c.ok)issues++;
  return`<div class="chk-card${c.ok?" ok":""}" data-st="${esc(st.id)}"><div class="ch"><b>${esc(accName(st.account))}</b><span>${esc(st.from)} to ${esc(st.to)}</span></div>
  <p>${st.card?`You owed ${rupee2(st.open)}, now ${rupee2(st.close)}`:`Balance ${rupee2(st.open)} → ${rupee2(st.close)}`}, so ${c.stNet>=0?"in":"out"} ${rupee2(Math.abs(c.stNet))} overall. The app has ${c.appNet>=0?"in":"out"} ${rupee2(Math.abs(c.appNet))}.</p>
  ${c.ok?`<p class="okm">Everything on this statement is in the app.</p>`:""}
  ${(st.breaks||[]).length?`<p class="warn">The PDF's balance jumps on ${st.breaks.map(b=>esc(b.date)+" by "+rupee2(Math.abs(b.gap))).join(", ")}: a row there wasn't read. Add it by hand.</p>`:""}
  ${c.missing.length?`<p class="warn">${c.missing.length} row${c.missing.length>1?"s":""} on the statement ${c.missing.length>1?"aren't":"isn't"} in the app:</p><ul>${c.missing.slice(0,8).map(r=>`<li>${esc(r.date)} ${esc(r.payee||"")} <b>${r.sign<0?"−":"+"}${rupee2(r.amount)}</b></li>`).join("")}</ul><button type="button" class="pri" data-fix="${esc(st.id)}">Add the missing rows</button>`:""}
  ${c.extra.length?`<p class="warn">${c.extra.length} entr${c.extra.length>1?"ies":"y"} in the app for ${esc(accName(st.account))} ${c.extra.length>1?"aren't":"isn't"} on the statement. Wrong account, or added twice?</p><ul>${c.extra.slice(0,8).map(x=>`<li><button type="button" class="link" data-edit="${esc(x.id)}">${esc(x.date)} ${esc(x.payee||"")} ${x.sign<0?"−":"+"}${rupee2(x.amount)}</button></li>`).join("")}</ul>`:""}
  <button type="button" class="ghost" data-del="${esc(st.id)}">Forget this statement</button></div>`}).join(""):`<p class="hint">Bring in a bank statement PDF and I'll check its opening and closing balance against what's in the app, and list anything missing.</p>`;
 $("chkBadge").hidden=!issues;$("chkBadge").textContent=issues;
 $("homeCheck").hidden=!issues;$("homeCheckT").textContent=`${issues} statement${issues>1?"s don't":" doesn't"} match the app yet.`}
$("checks").onclick=e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.edit)openEdit(b.dataset.edit);
 else if(b.dataset.del){statements=statements.filter(s=>s.id!==b.dataset.del);save();render()}
 else if(b.dataset.fix){const st=statements.find(s=>s.id===b.dataset.fix);if(!st)return;const c=checkStatement(st);
  showPreview(c.missing.map(r=>{const type=r.sign<0?"out":"in",cl=classify(r.payee||"",type==="out"?"UPI":"Bank transfer",type);return{type,date:r.date,amount:r.amount,payee:r.payee,source:cl.src,category:cl.cat,ref:r.ref,account:st.account,raw:r.payee}}),"",{account:st.account})}};
$("homeCheckGo").onclick=()=>go("acc");

// ---------- accounts tab
function renderAccounts(){
 $("accList").innerHTML=accounts.map(a=>{const l=items.filter(e=>e.date.slice(0,7)===month);
  const out=sum(l.filter(e=>e.type==="out"&&e.account===a.id)),inn=sum(l.filter(e=>e.type==="in"&&e.account===a.id)),tIn=sum(l.filter(e=>e.type==="transfer"&&e.to===a.id)),tOut=sum(l.filter(e=>e.type==="transfer"&&e.account===a.id));
  return`<div class="acc" data-acc="${esc(a.id)}"><div class="ah"><b>${esc(a.name)}</b><span class="tag t-x">${a.kind==="card"?"Credit card":a.kind==="cash"?"Cash":a.kind==="wallet"?"Wallet":"Bank"}</span><button type="button" class="ghost" data-ren="${esc(a.id)}">Edit</button></div>
  <div class="af"><span>${a.kind==="card"?"Spent on card":"Spent"} <b>${rupee(out)}</b></span><span>Received <b class="pos">${rupee(inn)}</b></span><span>Moved in <b>${rupee(tIn)}</b></span><span>Moved out <b>${rupee(tOut)}</b></span></div>
  <button type="button" class="link" data-show="${esc(a.id)}">See entries</button></div>`}).join("")+
  (items.some(e=>e.date.slice(0,7)===month&&e.type!=="transfer"&&!e.account)?`<div class="acc"><div class="ah"><b>Account not set</b></div><p class="hint">Some entries this month don't say which account paid. Tap one to set it.</p><button type="button" class="link" data-show="__none">See entries</button></div>`:"");
 const tr=items.filter(e=>e.date.slice(0,7)===month&&e.type==="transfer");
 $("trList").innerHTML=tr.length?tr.map(e=>`<button type="button" class="it" data-id="${esc(e.id)}"><span class="w"><b>${esc(accName(e.account))} → ${esc(accName(e.to))}</b><small>${esc(e.date)} · ${esc(e.category)}</small></span><span class="amt mut">⇄ ${rupee2(e.amount)}</span></button>`).join(""):`<p class="hint">No transfers between your accounts in ${esc(monthName(month))}.</p>`;
 $("tagList").innerHTML=tags.map(t=>`<span class="tag t-x">${esc(t)} <button type="button" class="x" data-untag="${esc(t)}" aria-label="Remove tag ${esc(t)}">×</button></span>`).join("")}
$("accList").onclick=e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.show){$("fAccF").value=b.dataset.show==="__none"?"__none":b.dataset.show;$("fKind").value="all";$("q").value="";go("tx")}
 if(b.dataset.ren)openAcc(b.dataset.ren)};
$("trList").onclick=e=>{const b=e.target.closest("button.it");if(b)openEdit(b.dataset.id)};
let editingAcc=null;
function openAcc(id){const a=id&&acc(id);editingAcc=id||null;$("aTitle").textContent=a?"Change account":"Add an account";$("aName").value=a?a.name:"";$("aKind").value=a?a.kind:"card";
 $("aDel").hidden=!a;$("aNote").textContent=a&&items.some(e=>e.account===a.id||e.to===a.id)?"Removing it keeps its entries; they'll show as Removed account.":"";$("accDlg").showModal();$("aName").focus()}
$("addAcc").onclick=()=>openAcc(null);
$("aSave").onclick=ev=>{ev.preventDefault();const n=$("aName").value.trim();if(!n){$("aName").focus();return}
 if(editingAcc){const a=acc(editingAcc);a.name=n;a.kind=$("aKind").value}else accounts.push({id:"a"+Date.now().toString(36),name:n,kind:$("aKind").value});
 save();fillAccSelects();render();$("accDlg").close()};
$("aDel").onclick=ev=>{ev.preventDefault();accounts=accounts.filter(a=>a.id!==editingAcc);save();fillAccSelects();render();$("accDlg").close()};
$("aCancel").onclick=ev=>{ev.preventDefault();$("accDlg").close()};
$("tagList").onclick=e=>{const b=e.target.closest("button[data-untag]");if(!b)return;tags=tags.filter(t=>t!==b.dataset.untag);save();render()};
$("tagAdd").onclick=()=>{const t=$("tagNew").value.trim().slice(0,20);if(t&&!tags.includes(t)){tags.push(t);save();render()}$("tagNew").value=""};

// ---------- edit and delete
let editing=null,eTags=[];
function setEditType(t,cat){$("eCat").innerHTML=catOptions(t,cat);$("eCatW").hidden=false;$("eToW").hidden=t!=="transfer";$("eAccL").textContent=t==="transfer"?"From":t==="in"?"Received in":"Paid from"}
function drawTags(box,sel){$(box).innerHTML=tags.concat(sel.filter(t=>!tags.includes(t))).map(t=>`<button type="button" class="chip${sel.includes(t)?" on":""}" data-t="${esc(t)}" aria-pressed="${sel.includes(t)}">${esc(t)}</button>`).join("")}
function openEdit(id){const e=items.find(x=>x.id===id);if(!e)return;editing=id;eTags=(e.tags||[]).slice();
 $("eType").innerHTML=typeOptions(e.type);$("eAmt").value=e.amount;$("eDate").value=e.date;$("eSrc").innerHTML=srcOptions(e.source);setEditType(e.type,e.category);
 $("eAcc").innerHTML=accOptions(e.account);$("eTo").innerHTML=accOptions(e.to);$("eNote").value=e.payee;drawTags("eTags",eTags);$("edit").showModal()}
$("eType").onchange=()=>{const t=$("eType").value;setEditType(t,t==="in"?"Received from someone":t==="transfer"?"Transfer":"Other")};
$("eCat").onchange=()=>{const n=(CAT[$("eCat").value]||{}).need;eTags=eTags.filter(t=>t!=="Need"&&t!=="Want");if(n)eTags.push(n==="need"?"Need":"Want");drawTags("eTags",eTags)};
$("eTags").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;const t=b.dataset.t;eTags=eTags.includes(t)?eTags.filter(x=>x!==t):eTags.concat(t);if(t==="Need")eTags=eTags.filter(x=>x!=="Want"||!eTags.includes("Need"));if(t==="Want")eTags=eTags.filter(x=>x!=="Need"||!eTags.includes("Want"));drawTags("eTags",eTags)};
$("eSave").onclick=ev=>{ev.preventDefault();const a=num($("eAmt").value);if(!(a>0)){$("eAmt").focus();return}const t=$("eType").value;
 updateEntry(editing,{type:t,amount:a,date:$("eDate").value||today(),source:$("eSrc").value,category:$("eCat").value,payee:$("eNote").value.trim(),account:$("eAcc").value,to:t==="transfer"?$("eTo").value:"",tags:t==="transfer"?[]:eTags});$("edit").close()};
$("eDel").onclick=ev=>{ev.preventDefault();$("edit").close();removeEntry(editing)};
$("eCancel").onclick=ev=>{ev.preventDefault();$("edit").close()};

// ---------- add by hand
let fTags=[];
function setAddType(){const t=$("fType").value;$("fCat").innerHTML=catOptions(t,t==="in"?"Received from someone":t==="transfer"?"Transfer":"Groceries");$("fToW").hidden=t!=="transfer";$("fAccL").textContent=t==="transfer"?"From":t==="in"?"Received in":"Paid from";
 $("fNote").placeholder=t==="in"?"Salary, Ramesh, refund":t==="transfer"?"Card bill, moving savings":"Milk, Claude subscription, auto fare";fTags=[];$("fCat").onchange();}
$("fCat").onchange=()=>{const n=(CAT[$("fCat").value]||{}).need;fTags=fTags.filter(t=>t!=="Need"&&t!=="Want");if(n&&$("fType").value==="out")fTags.push(n==="need"?"Need":"Want");drawTags("fTags",fTags)};
$("fTags").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;const t=b.dataset.t;fTags=fTags.includes(t)?fTags.filter(x=>x!==t):fTags.concat(t);drawTags("fTags",fTags)};
$("fNote").oninput=()=>{const c=classify($("fNote").value,$("fSrc").value,$("fType").value);if(c.cat!=="Other"&&c.cat!=="Received from someone"&&c.cat!=="Transfer"){$("fCat").value=c.cat;$("fCat").onchange()}};
$("addForm").onsubmit=e=>{e.preventDefault();const a=num($("fAmt").value);if(!(a>0))return;const t=$("fType").value;
 addEntries([{type:t,date:$("fDate").value||today(),amount:a,payee:$("fNote").value.trim(),source:$("fSrc").value,category:$("fCat").value,account:$("fAcc").value,to:t==="transfer"?$("fTo").value:"",tags:t==="transfer"?[]:fTags,ref:"t"+Date.now()}]);
 toast("Added "+rupee2(a)+".");$("fAmt").value="";$("fNote").value="";$("add").close()};

// ---------- reading files on the phone
const V=new URL("vendor/",location.href).href;
function setBusy(p,label){$("busy").hidden=p==null&&!label;$("progBar").style.width=Math.round((p||0)*100)+"%";$("prog").hidden=p==null;if(label!=null)$("busyT").textContent=label}
const prog=(p,label)=>setBusy(p,label);
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
let ocrWorker=null;
async function getOcr(){if(ocrWorker)return ocrWorker;if(!window.Tesseract)await loadScript(V+"tesseract.min.js");
 ocrWorker=await Tesseract.createWorker("eng",1,{workerPath:V+"worker.min.js",corePath:V,langPath:V,gzip:false,workerBlobURL:false,
  logger:m=>{if(m.status==="recognizing text")prog(m.progress,"Reading the screenshot…");else prog(0.05,"Getting the reader ready…")}});
 return ocrWorker}
// Screenshot reading, all on the phone. Three fixes over a plain read:
// 1) any text colour on any background (dark mode, coloured cards) becomes dark on white;
// 2) the reader has no ₹ sign and misreads it as 2, 3, 7 or 1, so each ₹ is found by its shape and swapped for "$", which it reads well;
// 3) the reader skips very large text, so the page is read at about 540 px wide and each big amount is read again on its own line.
function bgGray(p,W,H){const cnt=new Map();for(let i=0;i<W*H;i+=7){const k=((p[i*4]>>3)<<10)|((p[i*4+1]>>3)<<5)|(p[i*4+2]>>3);cnt.set(k,(cnt.get(k)||0)+1)}
 let bk=0,bn=-1;for(const [k,n] of cnt)if(n>bn){bn=n;bk=k}const br=((bk>>10)&31)*8+4,bgc=((bk>>5)&31)*8+4,bb=(bk&31)*8+4;
 const g=new Uint8Array(W*H);for(let i=0;i<W*H;i++){const dr=p[i*4]-br,dg=p[i*4+1]-bgc,db=p[i*4+2]-bb;const d=Math.sqrt(dr*dr+dg*dg+db*db);g[i]=255-Math.min(255,d*1.4)}return g}
function otsuG(g){const h=new Array(256).fill(0);for(const v of g)h[v]++;const n=g.length;let sum=0;for(let i=0;i<256;i++)sum+=i*h[i];let sB=0,wB=0,best=0,th=128;
 for(let i=0;i<256;i++){wB+=h[i];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=i*h[i];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)**2;if(v>best){best=v;th=i}}return th}
function findRupees(gray,W,H,th){
 const ink=new Uint8Array(W*H);for(let i=0;i<W*H;i++)ink[i]=gray[i]<th?1:0;
 const lab=new Int32Array(W*H),stack=new Int32Array(W*H);let n=0;const found=[];
 for(let s=0;s<W*H;s++){if(!ink[s]||lab[s])continue;n++;let sp=0;stack[sp++]=s;lab[s]=n;let x0=W,y0=H,x1=0,y1=0,cnt=0;
  while(sp){const p=stack[--sp],x=p%W,y=(p/W)|0;cnt++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   const nb=[p-1,p+1,p-W,p+W,p-W-1,p-W+1,p+W-1,p+W+1];for(const q of nb){if(q<0||q>=W*H)continue;const qx=q%W;if(Math.abs(qx-x)>1)continue;if(ink[q]&&!lab[q]){lab[q]=n;stack[sp++]=q}}}
  const w=x1-x0+1,h=y1-y0+1;if(h<14||h>420||w<7||w/h<0.42||w/h>0.95||cnt<h*1.5)continue;
  // row coverage of this component only
  const cov=r=>{let c=0;const y=y0+r;for(let x=x0;x<=x1;x++)if(lab[y*W+x]===n)c++;return c/w};
  const top=Math.ceil(h*0.5);let bars=0,inBar=false,lastBarEnd=-1;const barRows=[];
  for(let r=0;r<top;r++){const c=cov(r);if(c>=0.72){if(!inBar){bars++;inBar=true;barRows.push(r)}}else if(c<0.5){if(inBar)lastBarEnd=r;inBar=false}}
  if(bars!==2||barRows[0]>h*0.12)continue;
  // the leg: bottom rows hold ink only on the right, the bottom-left corner is empty
  let bl=0,br=0;for(let y=y1-Math.ceil(h*0.18);y<=y1;y++)for(let x=x0;x<=x1;x++)if(lab[y*W+x]===n){if(x<x0+w*0.4)bl++;else br++}
  if(br===0||bl>br*0.55)continue;
  // no full bar in the lower half (that would be a 2, Z or similar)
  let lowBar=false;for(let r=Math.ceil(h*0.55);r<h;r++)if(cov(r)>=0.72){lowBar=true;break}
  if(lowBar)continue;
  found.push({x0,y0,x1,y1,w,h})}
 return found}
async function prepImage(blob){const bmp=await createImageBitmap(blob);const W=bmp.width,H=bmp.height;const c=document.createElement("canvas");c.width=W;c.height=H;
 const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(bmp,0,0);const im=x.getImageData(0,0,W,H),p=im.data;const g=bgGray(p,W,H);
 let rs=[];try{rs=findRupees(g,W,H,otsuG(g)).filter(r=>r.y0>H*0.05)}catch(e){}
 for(let i=0;i<W*H;i++){p[i*4]=p[i*4+1]=p[i*4+2]=g[i];p[i*4+3]=255}x.putImageData(im,0,0);
 for(const r of rs){x.fillStyle="#fff";x.fillRect(r.x0-1,r.y0-1,r.w+2,r.h+2);x.fillStyle="#000";x.font=`${Math.round(r.h*1.08)}px sans-serif`;x.textBaseline="bottom";x.textAlign="left";x.fillText("$",r.x0,r.y1+Math.round(r.h*0.12))}
 const sc=Math.min(2,Math.max(0.4,540/W));let out=c;if(sc!==1){out=document.createElement("canvas");out.width=Math.round(W*sc);out.height=Math.round(H*sc);const x2=out.getContext("2d");x2.imageSmoothingQuality="high";x2.drawImage(c,0,0,out.width,out.height)}
 return{canvas:out,full:c,rs,sc}}
async function readAmountAt(w,full,r){const W=full.width,H=full.height;const x0=Math.max(0,Math.round(r.x0-r.h*0.6)),x1=Math.min(W,Math.round(r.x1+r.h*9)),y0=Math.max(0,Math.round(r.y0-r.h*0.2)),y1=Math.min(H,Math.round(r.y1+r.h*0.35));
 const k=Math.min(1,52/r.h),c=document.createElement("canvas");c.width=Math.round((x1-x0)*k)+40;c.height=Math.round((y1-y0)*k)+40;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality="high";x.drawImage(full,x0,y0,x1-x0,y1-y0,20,20,c.width-40,c.height-40);
 await w.setParameters({tessedit_pageseg_mode:"7"});const {data}=await w.recognize(c);await w.setParameters({tessedit_pageseg_mode:"3"});
 const m=data.text.replace(/\s+/g," ").match(/([+\-]?)\s*\$\s*([\d,]+(?:\.\d{1,2})?)/);return m?m[1]+"₹"+m[2]:null}
async function readShot(w,blob){const P=await prepImage(blob);const {data}=await w.recognize(P.canvas,{},{text:true,blocks:true});const lines=[];
 for(const b of data.blocks||[])for(const pp of b.paragraphs||[])for(const l of pp.lines||[]){for(const ww of l.words||[])ww.text=ww.text.replace(/\$/g,"₹");const t1=linesFromBlocks({blocks:[{paragraphs:[{lines:[l]}]}]});if(t1)lines.push({y0:l.bbox.y0/P.sc,y1:l.bbox.y1/P.sc,t:t1.replace(/\$/g,"₹")})}
 const dig=t=>(t.match(/\d/g)||[]).length,big=P.rs.filter(r=>r.h>=24&&r.y0>P.full.height*0.06);
 for(const r of big){let a=null;try{a=await readAmountAt(w,P.full,r)}catch(e){try{await w.setParameters({tessedit_pageseg_mode:"3"})}catch(_){}}if(!a)continue;
  const same=lines.filter(L=>L.y1>r.y0&&L.y0<r.y1),hit=same.find(L=>/₹\s*[\d,.]+/.test(L.t));
  if(hit){const m=hit.t.match(/[+\-]?\s*₹\s*[\d,.]+/);if(dig(a)>dig(m[0]))hit.t=hit.t.replace(m[0],a)}else if(same[0])same[0].t+=" "+a;else lines.push({y0:r.y0,y1:r.y1,t:a})}
 lines.sort((a,b)=>a.y0-b.y0);
 // one big amount on the page: a stray ₹ in a line with no words (an icon misread) is not a payment
 if(big.length===1){const r=big[0];for(const L of lines){if(L.y1>r.y0&&L.y0<r.y1)continue;if(!/[a-z]{2}/i.test(L.t.replace(/₹\s*[\d,.]+/g,"")))L.t=L.t.replace(/[+\-]?\s*₹\s*[\d,.]+/g,"")}}
 return lines.map(L=>L.t).join("\n")||data.text}
// many screenshots at once: each is read on the phone in turn, then they all come to one list to check
let stopRead=false;
async function readImages(blobs){const found=[];let raw="",failed=0,done=0;stopRead=false;
 let w;try{w=await getOcr()}catch(e){setBusy(null,"Couldn't start the screenshot reader. Check your connection once, then try again.");return}
 for(const [i,b] of blobs.entries()){if(stopRead)break;prog(i/blobs.length,blobs.length>1?`Reading screenshot ${i+1} of ${blobs.length}…`:"Reading the screenshot…");
  try{const t=await readShot(w,b);raw+=(raw?"\n\n":"")+`[Screenshot ${i+1}]\n`+t;
   const got=parseOcr(t);if(!got.length)failed++;got.forEach(e=>{e.shot=i+1});found.push(...got)}catch(e){failed++}done++}
 $("raw").value=raw;const n=blobs.length;
 const head=n>1?`Read ${done} of ${n} screenshots${failed?`; ${failed} had no payment I could spot, so add ${failed>1?"those":"that one"} by hand`:""}. `:"";
 showPreview(found,n>1?head:"I read the screenshot but couldn't spot an amount. Tap + and open \"Text read from the last file\" to see what I read.",{batch:n>1,head})}
let pdfBuf=null;
async function readPdf(pw){prog(0.1,"Reading the statement…");
 try{if(!window.pdfjsLib){await loadScript(V+"pdf.min.js");pdfjsLib.GlobalWorkerOptions.workerSrc=V+"pdf.worker.min.js"}
  const doc=await pdfjsLib.getDocument({data:pdfBuf.slice(0),password:pw||undefined,isEvalSupported:false}).promise;let text="";const pages=[];
  for(let p=1;p<=doc.numPages;p++){const c=await(await doc.getPage(p)).getTextContent();text+=c.items.map(i=>i.str).join(" ")+"\n";pages.push(c.items.map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width||0})));prog(p/doc.numPages)}
  $("pwDlg").open&&$("pwDlg").close();$("raw").value=text;
  if(isGpayStatement(text))showPreview(parseStatement(text),"I read the PDF but couldn't find Google Pay payments in it.");
  else{const rows=parseBank(pages),meta=rows.meta||{};let a=acctFor(meta.bank);
   if(meta.card&&(acc(a)||{}).kind!=="card"){const al=BANK_ALIASES.find(b=>b[0]===meta.bank);a=(al&&cards().find(c=>al[1].test(c.name))||{}).id||(cards().length===1?cards()[0].id:"");
    if(!a&&al){a="card-"+meta.bank;if(!acc(a)){accounts.push({id:a,name:(acc(meta.bank)||{name:meta.bank.toUpperCase()}).name+" credit card",kind:"card"});save();fillAccSelects()}}}
   rows.forEach(e=>{e.account=a});showPreview(rows,"I read the PDF but couldn't find a table of transactions in it.",{account:a,meta,bank:true})}}
 catch(e){setBusy(null,"");if(e&&e.name==="PasswordException"){$("pwMsg").textContent=pw?"That password didn't work. Try again.":"This statement has a password. Type the password your bank gave you for statements.";$("pwDlg").showModal();$("pw").focus()}else setBusy(null,"Couldn't read that PDF.")}}
let pdfQueue=[];
async function nextPdf(){const f=pdfQueue.shift();if(!f)return;pdfBuf=new Uint8Array(await f.arrayBuffer());await readPdf()}
async function handleFiles(files){const imgs=[],pdfs=[];for(const f of files){if(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name||""))pdfs.push(f);else if(/^image\//.test(f.type))imgs.push(f)}
 if($("add").open)$("add").close();pdfQueue=pdfs;
 if(imgs.length)await readImages(imgs);else if(pdfs.length)await nextPdf();else setBusy(null,"That isn't a picture or a PDF.")}
$("fileIn").onchange=e=>{const f=[...e.target.files];e.target.value="";if(f.length)handleFiles(f)};
$("pwGo").onclick=ev=>{ev.preventDefault();if(pdfBuf)readPdf($("pw").value)};
$("pwCancel").onclick=ev=>{ev.preventDefault();$("pwDlg").close()};
$("busyX").onclick=()=>{stopRead=true;setBusy(null,"")};
$("txtGo").onclick=()=>showPreview(parseTexts($("txtIn").value,"UPI"),"I couldn't spot a payment in that text.");
$("csvGo").onclick=()=>showPreview(parseCsv($("txtIn").value),"No rows had a date and an amount.");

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
const backupJson=()=>JSON.stringify({app:"daily-spending",version:3,items,accounts,tags,statements},null,1);
$("bkSave").onclick=()=>{download(`spending-backup-${today()}.json`,"application/json",backupJson());$("bkNote").textContent=`Saved ${items.length} entries to your Downloads.`};
$("csvSave").onclick=()=>download(`spending-${today()}.csv`,"text/csv",csvText());
$("bkIn").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
 try{const j=JSON.parse(await f.text()),l=Array.isArray(j)?j:j.items;if(!Array.isArray(l))throw 0;
  if(Array.isArray(j.accounts))for(const a of j.accounts)if(a&&a.id&&a.name&&!acc(a.id))accounts.push({id:String(a.id),name:String(a.name).slice(0,40),kind:["bank","card","cash","wallet"].includes(a.kind)?a.kind:"bank"});
  if(Array.isArray(j.tags))for(const t of j.tags)if(typeof t==="string"&&!tags.includes(t))tags.push(t.slice(0,20));
  if(Array.isArray(j.statements))for(const s of j.statements)if(s&&s.id&&!statements.some(x=>x.id===s.id))statements.push(s);
  const r=addEntries(l.filter(valid));fillAccSelects();$("bkNote").textContent=`Restored ${r.added}. ${r.skipped?r.skipped+" were already here.":""}`}
 catch(_){$("bkNote").textContent="That file isn't a Daily Spending backup."}};

// ---------- reset: always saves a backup file and a CSV first, and keeps a copy here to bring back
function csvText(){const q=s=>/[",\n]/.test(s)?'"'+String(s).replace(/"/g,'""')+'"':s;
 return"date,amount,type,bucket,category,account,to_account,source,tags,note\n"+items.slice().reverse().map(e=>[e.date,e.amount,e.type==="in"?"received":e.type==="transfer"?"transfer":"spent",BUCKETS[kindOf(e)],q(e.category),q(accName(e.account)),e.type==="transfer"?q(accName(e.to)):"",e.source,q((e.tags||[]).join(" ")),q(e.payee||"")].join(",")).join("\n")}
async function showRestore(){let r=null;try{r=await kvGet("lastReset")}catch(e){}
 const ok=r&&Array.isArray(r.items)&&r.items.length;$("unreset").hidden=!ok;if(ok)$("unreset").textContent=`Bring back the ${r.items.length} entries from the reset on ${new Date(r.at).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`}
$("resetBtn").onclick=()=>{if(!items.length){$("bkNote").textContent="There's nothing to reset.";return}$("rCount").textContent=items.length;$("reset").showModal()};
$("rCancel").onclick=ev=>{ev.preventDefault();$("reset").close()};
$("rGo").onclick=ev=>{ev.preventDefault();$("reset").close();const n=items.length,d=today();
 kvPut("lastReset",{at:Date.now(),items,accounts,statements}).catch(()=>{});
 download(`spending-backup-${d}-before-reset.json`,"application/json",backupJson());
 const csv=csvText();setTimeout(()=>download(`spending-${d}-before-reset.csv`,"text/csv",csv),700);
 setTimeout(()=>{items=[];statements=[];setItems(items);save();showRestore();$("bkNote").textContent=`Saved a backup and a CSV of ${n} entries to your Downloads, then cleared the app.`},1400)};
$("unreset").onclick=async()=>{let r=null;try{r=await kvGet("lastReset")}catch(e){}if(!r)return;if(Array.isArray(r.statements))statements=statements.concat(r.statements);const x=addEntries(r.items.filter(valid));await kvDel("lastReset").catch(()=>{});showRestore();$("bkNote").textContent=`Brought back ${x.added} entries.`};

// ---------- install
let deferred=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;$("installBtn").hidden=false});
$("installBtn").onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$("installBtn").hidden=true};

// ---------- tabs and wiring
function go(t){if(t!=="tx"&&selMode){selMode=false;sel.clear()}tab=t;for(const p of["home","tx","acc"]){$("t-"+p).hidden=p!==t;const b=document.querySelector(`.nav [data-tab="${p}"]`);b.setAttribute("aria-current",p===t?"page":"false")}scrollTo(0,0);render()}
document.querySelector(".nav").onclick=e=>{const b=e.target.closest("[data-tab]");if(b)go(b.dataset.tab)};
$("fab").onclick=()=>{$("fDate").value=today();$("add").showModal()};
$("addClose").onclick=()=>$("add").close();
$("mPrev").onclick=()=>{month=shiftMonth(month,-1);render()};$("mNext").onclick=()=>{month=shiftMonth(month,1);render()};
function fillAccSelects(){$("fAcc").innerHTML=accOptions($("fAcc").value||"");$("fTo").innerHTML=accOptions($("fTo").value||"");
 const fa=$("fAccF").value;$("fAccF").innerHTML=`<option value="">All accounts</option>`+accounts.map(a=>`<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("")+`<option value="__none">Account not set</option>`;$("fAccF").value=fa;if($("fAccF").value!==fa)$("fAccF").value="";
 const fk=$("fKind").value;$("fKind").innerHTML=[["all","Everything"],["spend","Spent"],["need","Need"],["want","Want"],["invest","Investment"],["loan","Home loan EMI & prepayment"],["in","Money in"],["transfer","Transfers"]].map(([v,l])=>`<option value="${v}">${l}</option>`).join("")+tags.filter(t=>t!=="Need"&&t!=="Want").map(t=>`<option value="tag:${esc(t)}">Tag: ${esc(t)}</option>`).join("");$("fKind").value=fk||"all";if(!$("fKind").value)$("fKind").value="all"}
$("fType").innerHTML=typeOptions("out");$("fType").onchange=setAddType;$("fSrc").innerHTML=srcOptions("Google Pay");
fillAccSelects();
$("q").oninput=renderLog;$("fKind").onchange=renderLog;$("fAccF").onchange=renderLog;
$("ver").textContent="Version "+APP_VERSION;
fillAccSelects();setAddType();
async function storeStatus(){let p=false;try{p=navigator.storage&&navigator.storage.persist?await navigator.storage.persist():false}catch(e){}
 let est="";try{const q=await navigator.storage.estimate();if(q&&q.usage)est=` It uses ${(q.usage/1048576).toFixed(1)} MB.`}catch(e){}
 $("storeNote").textContent=(useLS?"Saved in Chrome's small storage on this phone.":"Saved in this phone's own database. Nothing leaves the phone.")+(p?" Chrome won't clear it on its own.":"")+est+" Clearing Chrome's data for this site, or uninstalling the app, erases it, so keep a backup."}
const ready=load().then(l=>{setItems(l);fillAccSelects();showRestore();storeStatus();if(storeMsg)toast(storeMsg)}).catch(e=>{toast("Couldn't open your saved entries.")});

// ---------- updates: opening the app always loads the newest version (the service worker fetches the page fresh).
// If a newer version goes live while the app sits open in the background, a bar offers Refresh when you come back to it.
if("serviceWorker" in navigator){let reg=null;
 navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>{reg=r;return navigator.serviceWorker.ready}).then(()=>ready).then(readInbox).catch(()=>{});
 const offer=()=>{if(!$("upd").hidden)return;$("upd").hidden=false;$("updGo").disabled=false;$("updGo").onclick=()=>{$("updGo").disabled=true;location.reload()}};
 const check=async()=>{if(reg)reg.update().catch(()=>{});
  try{const j=await(await fetch("version.json?t="+Date.now(),{cache:"no-store"})).json();if(+j.v>+APP_VERSION)offer()}catch(_){}};
 check();document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")check()});setInterval(check,1800000);
}
}
