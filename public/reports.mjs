import {buildWeeklyReport,weeklyChartSvg,weeklyEditingChartSvg,reportLockMessage,reportDate} from './weekly-core.mjs?v=20261022-satya1';
const money=paise=>'₹'+(paise/100).toLocaleString('en-IN',{maximumFractionDigits:2});
export function weeklyReportCard(state,today,index,h){
 const {esc,icon,fmtDate}=h,report=buildWeeklyReport(state,today,index),t=report.totals;
 const note=report.locked?reportLockMessage(report):'This seven-day week is complete. Your graph is ready to download.';
 return `<section class="card weekly-report" id="weekly-report"><div class="weekly-heading"><div><div class="eyebrow">YOUR WEEK, IN VIEW</div><h2>Tracker Update Sheet <span>· Week ${report.index+1}</span></h2><p>${esc(fmtDate(report.start,true))} – ${esc(fmtDate(report.end,true))} · ${report.locked?'Live progress':'Completed week'}</p></div><span class="weekly-status ${report.locked?'locked':'ready'}">${icon(report.locked?'lock':'check')} ${report.locked?'Download locked':'Ready to download'}</span></div><div class="weekly-controls"><div class="button-group"><button class="icon-button" data-report-shift="-1" ${report.index===0?'disabled':''} aria-label="Previous report week">${icon('back')}</button><span>Week ${report.index+1}</span><button class="icon-button" data-report-shift="1" ${report.index>=report.currentIndex?'disabled':''} aria-label="Next report week">${icon('chevron')}</button><button class="btn small" data-report-current="true">Current week</button></div><span class="weekly-anchor">Seven-day periods from ${esc(fmtDate(state.settings.start,true))}</span></div><div class="weekly-totals"><div><small>Checklist ${report.locked?'so far':'completion'}</small><b>${t.completion}<span>%</span></b><em>${t.done}/${t.total} tasks through ${esc(fmtDate(today<report.end?today:report.end))}</em></div><div><small>Study logged</small><b>${(t.studyMinutes/60).toFixed(1)}<span>h</span></b><em>${t.studyDays} days with a study log</em></div><div><small>Editing recorded</small><b>${t.reels}<span> reels</span></b><em>${t.videos} other edited videos</em></div><div><small>Earnings recorded</small><b class="weekly-money">${money(t.earningsPaise)}</b><em>Payment status stays in Earnings</em></div></div><div class="weekly-chart-wrap">${weeklyChartSvg(report)}</div><p class="weekly-chart-help">Purple bars: tasks completed (%) · Green line: actual study minutes. Open daily report data below for exact values.</p><h3>Reels, videos & earnings by day</h3><div class="weekly-chart-wrap">${weeklyEditingChartSvg(report)}</div><p class="weekly-chart-help">Saved edits appear on their edited date, regardless of payment status. Checklist ticks and study minutes are tracked separately. Use Current week to see recent uploads.</p><details open class="weekly-table-details"><summary>View daily report data</summary><div class="weekly-table-wrap"><table><thead><tr><th>Day</th><th>Tasks</th><th>Study</th><th>Reels</th><th>Earnings</th></tr></thead><tbody>${report.rows.map(row=>`<tr><th scope="row">${esc(fmtDate(row.date))}</th><td>${row.future?'Upcoming':row.done+'/'+row.total}</td><td>${row.future?'—':row.studyMinutes+' min'}</td><td>${row.future?'—':row.reels}</td><td>${row.future?'—':money(row.earningsPaise)}</td></tr>`).join('')}</tbody></table></div></details><div class="weekly-download-area ${report.locked?'is-locked':''}"><div><strong>${report.locked?icon('lock')+' Available '+esc(reportDate(report.unlockDate)):'Your weekly graph is ready.'}</strong><p id="report-download-message" role="status">${esc(note)}</p></div><div class="weekly-download-buttons"><button class="btn ${report.locked?'':'primary'}" data-report-download="png" data-report-week="${report.index}" aria-disabled="${report.locked}">${icon(report.locked?'lock':'download')} Download PNG</button><button class="btn" data-report-download="svg" data-report-week="${report.index}" aria-disabled="${report.locked}">SVG</button></div></div><p class="weekly-footnote">A new week starts a fresh graph and locks its downloads until all seven days have passed. Finished weeks remain in history. Dates use India time. Percentages use your currently selected habits; income and study totals use saved records.</p></section>`;
}
export function weeklyReportsView(state,today,index,h){return h.header('CONSISTENCY YOU CAN SEE','Your weekly progress.','A live view of your habits, software study and editing work.','<a class="btn" href="#todos">'+h.icon('checklist')+' Daily to-do list</a>')+weeklyReportCard(state,today,index,h);}
export async function rasterizeReport(svg,{ImageClass=globalThis.Image,createCanvas=()=>document.createElement('canvas'),urls=URL}={}){
 const url=urls.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
 try{
  const image=new ImageClass();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('PNG export is unavailable. Try Download SVG.'));image.src=url;});
  const canvas=createCanvas();canvas.width=2560;canvas.height=2780;
  const context=canvas.getContext('2d');if(!context)throw Error('PNG export is unavailable. Try Download SVG.');
  context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
  return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG export is unavailable. Try Download SVG.')),'image/png'));
 }finally{urls.revokeObjectURL(url);}
}
export function saveReportBlob(blob,filename){
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
export function createReportDownloader({fetcher=fetch,save=saveReportBlob,rasterize=rasterizeReport,sync=async()=>{},isSynced=()=>true}={}){
 let busy=false;
 return async function download({index,format='png'}){
  if(busy)throw Error('A report is already being prepared.');busy=true;
  try{
   if(!Number.isSafeInteger(index)||index<0||!['png','svg'].includes(format))throw Error('Choose a valid report and image format.');
   await sync();if(!isSynced())throw Error('Connect and wait for Synced before downloading your weekly report.');
   const response=await fetcher('/api/reports?week='+index+'&format=svg',{credentials:'same-origin',cache:'no-store'});
   if(!response.ok){let data;try{data=await response.json();}catch{}throw Error(data?.message||([401,403].includes(response.status)?'Unlock with your PIN to download the report.':'Could not download the report. Try again.'));}
   if(!response.headers.get('content-type')?.startsWith('image/svg+xml'))throw Error('The report could not be verified. Unlock your tracker and try again.');
   const start=response.headers.get('X-Raiko-Report-Start'),end=response.headers.get('X-Raiko-Report-End');
   if(!/^\d{4}-\d{2}-\d{2}$/.test(start||'')||!/^\d{4}-\d{2}-\d{2}$/.test(end||''))throw Error('The report dates could not be verified.');
   const svg=await response.text(),blob=format==='png'?await rasterize(svg):new Blob([svg],{type:'image/svg+xml'});
   await save(blob,`Satya-Tracker-Update-Sheet-${start}-to-${end}.${format}`);return true;
  }finally{busy=false;}
 };
}
