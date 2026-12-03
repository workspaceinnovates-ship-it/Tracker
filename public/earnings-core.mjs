export const DEFAULT_REEL_RATE = 50000; // Paise. Integer arithmetic keeps totals exact.
export const DEFAULT_REPORT = {period:'custom',from:'2026-10-14',to:'2026-11-14'};
export function normalizeReport(report){if(!report||!['custom','month','week','today','all'].includes(report.period))return {...DEFAULT_REPORT};const from=report.from??DEFAULT_REPORT.from,to=report.to??DEFAULT_REPORT.to;if(typeof from!=='string'||typeof to!=='string'||(from&&!validDate(from))||(to&&!validDate(to))||(from&&to&&to<from))return {...DEFAULT_REPORT};return {period:report.period,from,to};}
export const MAX_FILE_BYTES = 500 * 1024 * 1024;
export function validDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(new Date(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;}
export function toPaise(value){const s=String(value).trim();if(!/^\d+(?:\.\d{1,2})?$/.test(s))throw Error('Enter a non-negative rate with at most two decimal places.');const [whole,fraction='']=s.split('.');const n=Number(whole)*100+Number(fraction.padEnd(2,'0'));if(!Number.isSafeInteger(n)||n>1000000000)throw Error('Enter a rate up to ₹1,00,00,000.');return n;}
export function money(paise){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:paise%100?2:0,maximumFractionDigits:2}).format(paise/100);}
export function normalizeRecord(r){
 if(!r||typeof r.id!=='string'||!r.id||typeof r.title!=='string'||!r.title.trim()||!validDate(r.date)||!['Reel','Video'].includes(r.type)||!Number.isSafeInteger(r.ratePaise)||r.ratePaise<0||r.ratePaise>1000000000)return null;
 const clean={id:r.id.slice(0,100),title:r.title.trim().slice(0,180),date:r.date,type:r.type,ratePaise:r.ratePaise,payment:r.payment==='Paid'?'Paid':'Pending',client:typeof r.client==='string'?r.client.slice(0,120):'',notes:typeof r.notes==='string'?r.notes.slice(0,1000):'',fileName:typeof r.fileName==='string'?r.fileName.slice(0,255):'',fileSize:Number.isSafeInteger(r.fileSize)&&r.fileSize>=0?r.fileSize:0,fingerprint:typeof r.fingerprint==='string'?r.fingerprint.slice(0,400):'',link:''};
 if(typeof r.link==='string'&&r.link.length<=2048){try{const u=new URL(r.link);if(['http:','https:'].includes(u.protocol))clean.link=u.href;}catch{}}
 return clean;
}
export function normalizeRecords(rows){const ids=new Set();return (Array.isArray(rows)?rows:[]).map(normalizeRecord).filter(r=>{if(!r||ids.has(r.id))return false;ids.add(r.id);return true;});}
export function totals(rows){return rows.reduce((n,r)=>{n.items++;if(r.type==='Reel')n.reels++;else n.videos++;n.earned+=r.ratePaise;if(r.payment==='Paid')n.received+=r.ratePaise;else n.pending+=r.ratePaise;return n;},{items:0,reels:0,videos:0,earned:0,received:0,pending:0});}
export function fingerprint(file){return `${file.name}|${file.size}|${file.lastModified}`;}
export function assertVideo(file){if(file.size>MAX_FILE_BYTES)throw Error(`${file.name}: maximum attachment size is 500 MB. Add a record with a file link for larger videos.`);if(!file.size)throw Error(`${file.name}: the file is empty.`);if(!file.type?.startsWith('video/')&&!/\.(mp4|mov|m4v|webm|mkv|avi|mpeg|mpg)$/i.test(file.name))throw Error(`${file.name}: choose a video file.`);}
export function filterRecords(rows,{from='',to='',type='all',query=''}={}){const q=query.trim().toLowerCase();return rows.filter(r=>(!from||r.date>=from)&&(!to||r.date<=to)&&(type==='all'||r.type===type)&&(!q||[r.title,r.client,r.notes,r.fileName].some(s=>s.toLowerCase().includes(q)))).sort((a,b)=>b.date.localeCompare(a.date));}
function csvCell(value){let s=String(value??'');if(typeof value==='string'&&/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
export function makeCSV(rows,{period='All time',generated=''}={}){
 const t=totals(rows),table=[['Satya editing earnings report'],['Period',period],['Generated',generated],['Total reels',t.reels],['Total other videos',t.videos],['Total edited items',t.items],['Total earnings (INR)',t.earned/100],['Received (INR)',t.received/100],['Pending (INR)',t.pending/100],[],['Date','Title','Client','Type','Quantity','Rate (INR)','Earnings (INR)','Payment','File name','Video link','Notes']];
 for(const r of [...rows].sort((a,b)=>a.date.localeCompare(b.date)))table.push([r.date,r.title,r.client,r.type,1,r.ratePaise/100,r.ratePaise/100,r.payment,r.fileName,r.link,r.notes]);
 table.push([],['TOTAL','','','',t.items,'',t.earned/100],['Reels','','','',t.reels],['Other videos','','','',t.videos],['Received (INR)','','','','','',t.received/100],['Pending (INR)','','','','','',t.pending/100]);
 return '\uFEFF'+table.map(row=>row.map(csvCell).join(',')).join('\r\n');
}
