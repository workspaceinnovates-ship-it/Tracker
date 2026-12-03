import {addDays,daysBetween} from './core.mjs?v=20261020-reports1';
import {dailyProgress,validTodoDate} from './todos-core.mjs?v=20261020-reports1';
export const xml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export const reportDate=date=>new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'long',year:'numeric'});
export function reportWeek(anchor,today,index=null){
 if(!validTodoDate(anchor)||!validTodoDate(today))throw Error('A valid tracker start date is needed.');
 const currentIndex=Math.max(0,Math.floor(daysBetween(anchor,today)/7));
 index=index===null?currentIndex:index;
 if(!Number.isSafeInteger(index)||index<0||index>currentIndex)throw Error('Choose a current or previous tracking week.');
 const start=addDays(anchor,index*7),end=addDays(start,6),unlockDate=addDays(start,7);
 return {anchor,index,currentIndex,start,end,unlockDate,locked:today<unlockDate,daysRemaining:Math.max(0,daysBetween(today,unlockDate)),notStarted:today<start};
}
export function reportLockMessage(week){return `Tracker Update Sheet can be downloaded on ${reportDate(week.unlockDate)} at 12:00 AM IST, after this seven-day week is complete.`;}
export function buildWeeklyReport(state,today,index=null){
 const week=reportWeek(state.settings.start,today,index);
 const rows=Array.from({length:7},(_,i)=>{
  const date=addDays(week.start,i),future=date>today,progress=dailyProgress(state,date);
  const edits=future?[]:state.earnings.filter(record=>record.date===date);
  return {date,future,done:future?0:progress.done,total:progress.total,percent:future?0:progress.percent,
   studyMinutes:future?0:state.sessions.filter(session=>session.date===date).reduce((sum,session)=>sum+session.minutes,0),
   reels:edits.filter(record=>record.type==='Reel').length,videos:edits.filter(record=>record.type!=='Reel').length,
   earningsPaise:edits.reduce((sum,record)=>sum+record.ratePaise,0)};
 });
 const past=rows.filter(row=>!row.future),done=past.reduce((sum,row)=>sum+row.done,0),total=past.reduce((sum,row)=>sum+row.total,0);
 const totals={done,total,completion:total?Math.round(done/total*100):0,studyMinutes:rows.reduce((sum,row)=>sum+row.studyMinutes,0),reels:rows.reduce((sum,row)=>sum+row.reels,0),videos:rows.reduce((sum,row)=>sum+row.videos,0),earningsPaise:rows.reduce((sum,row)=>sum+row.earningsPaise,0),studyDays:rows.filter(row=>row.studyMinutes>0).length};
 return {...week,rows,totals,asOf:today};
}
export function weeklyChartSvg(report,{className='weekly-chart'}={}){
 const left=56,top=64,height=170,bottom=top+height,step=104;
 const minutesMax=Math.max(90,Math.ceil(Math.max(...report.rows.map(row=>row.studyMinutes))/30)*30);
 const x=i=>left+step*(i+.5),y=percent=>bottom-height*percent/100,minuteY=minutes=>bottom-height*minutes/minutesMax;
 const grid=[0,25,50,75,100].map(n=>`<line x1="${left}" y1="${y(n)}" x2="784" y2="${y(n)}" stroke="#e9edf5"/><text x="44" y="${y(n)+4}" text-anchor="end">${n}%</text><text x="800" y="${y(n)+4}">${Math.round(minutesMax*n/100)}</text>`).join('');
 const points=report.rows.flatMap((row,i)=>row.future?[]:[`${x(i)},${minuteY(row.studyMinutes)}`]).join(' ');
 const marks=report.rows.map((row,i)=>{
  const d=new Date(row.date+'T12:00:00Z'),label=d.toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'}),weekday=d.toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',weekday:'short'});
  const details=`${reportDate(row.date)}: ${row.future?'upcoming':`${row.done}/${row.total} tasks, ${row.studyMinutes} study minutes, ${row.reels} reels`}`;
  return `<g><title>${xml(details)}</title>${row.future?`<rect x="${x(i)-19}" y="${bottom-2}" width="38" height="2" rx="1" fill="#d7deea"/>`:`<rect x="${x(i)-19}" y="${y(row.percent)}" width="38" height="${height*row.percent/100}" rx="5" fill="#6978e7"/>`}<text x="${x(i)}" y="${bottom+29}" text-anchor="middle" fill="${row.future?'#a3acba':'#52617b'}">${weekday}</text><text x="${x(i)}" y="${bottom+48}" text-anchor="middle" fill="#8a95a8">${label}</text>${row.future?`<text x="${x(i)}" y="${bottom-14}" text-anchor="middle" fill="#929db1" font-size="11">Upcoming</text>`:''}</g>`;
 }).join('');
 const dots=report.rows.map((row,i)=>row.future?'':`<circle cx="${x(i)}" cy="${minuteY(row.studyMinutes)}" r="4.5" fill="#3b987e" stroke="white" stroke-width="2"><title>${row.studyMinutes} study minutes on ${xml(reportDate(row.date))}</title></circle>`).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" class="${className}" viewBox="0 0 840 310" role="img" aria-labelledby="weekly-chart-title weekly-chart-desc" style="font-family:Arial,sans-serif;stroke:none;fill:#6e7b91;font-size:12px"><title id="weekly-chart-title">Weekly checklist completion and study minutes</title><desc id="weekly-chart-desc">${xml(reportDate(report.start)+' to '+reportDate(report.end))}. Purple bars use the left percentage axis. Green study minutes use the right axis. Upcoming days have no recorded results.</desc><rect x="56" y="15" width="12" height="12" rx="3" fill="#6978e7"/><text x="77" y="26" font-size="13" fill="#56637d">Checklist completion</text><line x1="292" y1="21" x2="314" y2="21" stroke="#3b987e" stroke-width="3"/><circle cx="303" cy="21" r="3" fill="#3b987e"/><text x="324" y="26" font-size="13" fill="#56637d">Study minutes</text><text x="56" y="49" fill="#909bb0" font-size="11">Tasks (%)</text><text x="784" y="49" text-anchor="end" fill="#909bb0" font-size="11">Study (min)</text>${grid}${marks}${points?`<polyline points="${points}" fill="none" stroke="#3b987e" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`:''}${dots}</svg>`;
}
export function weeklyEditingChartSvg(report){
 const bottom=234,height=170,left=56,step=104;
 const max=Math.max(2,...report.rows.map(r=>r.reels+r.videos));
 const x=i=>left+step*(i+.5),y=n=>bottom-height*n/max;
 const marks=report.rows.map((r,i)=>{
  const label=new Date(r.date+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',weekday:'short',day:'numeric'});
  const money='₹'+(r.earningsPaise/100).toLocaleString('en-IN',{maximumFractionDigits:2});
  return `<g data-editing-date="${r.date}" data-reels="${r.reels}" data-videos="${r.videos}"><title>${xml(reportDate(r.date))}: ${r.future?'upcoming':`${r.reels} reels, ${r.videos} videos, ${money} earned`}</title>${r.future?'':`<rect x="${x(i)-19}" y="${y(r.reels)}" width="38" height="${height*r.reels/max}" rx="3" fill="#e3a044"/><rect x="${x(i)-19}" y="${y(r.reels+r.videos)}" width="38" height="${height*r.videos/max}" rx="3" fill="#6978e7"/><text x="${x(i)}" y="${y(r.reels+r.videos)-9}" text-anchor="middle" fill="#334155">${r.reels+r.videos}</text>`}<text x="${x(i)}" y="263" text-anchor="middle">${xml(label)}</text><text x="${x(i)}" y="287" text-anchor="middle" fill="#3b876e">${r.future?'Upcoming':xml(money)}</text></g>`;
 }).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" class="weekly-chart" viewBox="0 0 840 310" role="img" aria-label="Daily reels, other videos and earnings" style="font-family:Arial,sans-serif;fill:#6e7b91;font-size:12px"><title>Daily editing deliveries and earnings</title><rect x="56" y="15" width="12" height="12" rx="3" fill="#e3a044"/><text x="77" y="26">Reels</text><rect x="175" y="15" width="12" height="12" rx="3" fill="#6978e7"/><text x="196" y="26">Other videos</text><text x="56" y="49">Edits saved (count)</text><text x="784" y="26" text-anchor="end">Daily earnings below each date</text>${[0,max].map(n=>`<line x1="56" x2="784" y1="${y(n)}" y2="${y(n)}" stroke="#e9edf5"/><text x="44" y="${y(n)+4}" text-anchor="end">${n}</text>`).join('')}${marks}</svg>`;
}
export function weeklyReportSvg(report){
 const t=report.totals,money=n=>'₹'+(n/100).toLocaleString('en-IN',{maximumFractionDigits:2});
 const stats=[['CHECKLIST COMPLETION',t.completion+'%',t.done+' of '+t.total+' tasks'],['STUDY TIME',(t.studyMinutes/60).toFixed(1)+' hours',t.studyDays+' days with study'],['EDITING DELIVERIES',String(t.reels)+' reels',t.videos+' other videos'],['EARNINGS RECORDED',money(t.earningsPaise),'From your editing records']];
 const boxes=stats.map(([label,value,note],i)=>`<rect x="${48+i*300}" y="141" width="284" height="112" rx="12" fill="#f6f8fc"/><text x="${66+i*300}" y="168" font-size="11" letter-spacing="1" fill="#7d89a0">${label}</text><text x="${66+i*300}" y="206" font-size="27" font-weight="600" fill="#4d5fbd">${xml(value)}</text><text x="${66+i*300}" y="232" font-size="12" fill="#7d89a0">${xml(note)}</text>`).join('');
 const chart=weeklyChartSvg(report).replace('viewBox="0 0 840 310"','x="42" y="276" width="1196" height="410" viewBox="0 0 840 310"');
 const table=report.rows.map((row,i)=>{const y=754+i*31;return `<rect x="48" y="${y-20}" width="1184" height="31" fill="${i%2?'#f7f9fc':'white'}"/><text x="68" y="${y}" fill="#53627d">${xml(new Date(row.date+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',weekday:'short',day:'numeric',month:'short'}))}</text><text x="373" y="${y}">${row.done}/${row.total}</text><text x="598" y="${y}">${row.studyMinutes} min</text><text x="823" y="${y}">${row.reels}</text><text x="1048" y="${y}">${xml(money(row.earningsPaise))}</text>`;}).join('');
 return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="1280" height="1390" viewBox="0 0 1280 1390" style="font-family:Arial,sans-serif;fill:#69768c;stroke:none;font-size:14px"><title>Satya Tracker Update Sheet — Week ${report.index+1}</title><rect width="1280" height="1390" fill="white"/><rect x="0" y="0" width="1280" height="8" fill="#6978e7"/><text x="48" y="52" fill="#7b879c" font-size="12" letter-spacing="2">Satya · YOUR WEEK IN REVIEW</text><text x="48" y="92" fill="#293449" font-size="31" font-weight="600">Tracker Update Sheet · Week ${report.index+1}</text><text x="48" y="119" fill="#7e8ba0" font-size="14">${xml(reportDate(report.start)+' – '+reportDate(report.end))} · India time</text>${boxes}${chart}<line x1="48" y1="702" x2="1232" y2="702" stroke="#e3e9f3"/><text x="68" y="725" font-size="11" fill="#8b97aa">DAY</text><text x="373" y="725" font-size="11" fill="#8b97aa">TASKS COMPLETED</text><text x="598" y="725" font-size="11" fill="#8b97aa">STUDY LOGGED</text><text x="823" y="725" font-size="11" fill="#8b97aa">REELS</text><text x="1048" y="725" font-size="11" fill="#8b97aa">EARNINGS</text>${table}${weeklyEditingChartSvg(report).replace('viewBox="0 0 840 310"','x="42" y="970" width="1196" height="350" viewBox="0 0 840 310"')}<text x="48" y="1350" font-size="11" fill="#8a96a9">Based on saved checklist ticks, actual study logs and editing records. Earnings are recorded work, not payment received.</text><text x="48" y="1370" font-size="11" fill="#8a96a9">Generated ${xml(reportDate(report.asOf))}. Checklist percentages use the habits currently selected in your tracker.</text></svg>`;
}
