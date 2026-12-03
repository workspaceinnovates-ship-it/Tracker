import {validateState,dateKey} from './core.mjs';
import {buildWeeklyReport,weeklyReportSvg,reportLockMessage} from './weekly-core.mjs';
const headers={'Cache-Control':'no-store, private','Vary':'Cookie','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...headers,'Content-Type':'application/json'}});
export function createReportsApi(db,{identify=async()=>null,now=()=>new Date()}={}){
 return {async get(request){
  const id=await identify(request);if(!id)return json({error:'unlock_required'},401);
  if(!db)return json({error:'storage_unavailable'},503);
  const url=new URL(request.url),raw=url.searchParams.get('week'),index=raw===null?null:Number(raw);
  if(raw!==null&&(!/^\d+$/.test(raw)||!Number.isSafeInteger(index)))return json({error:'invalid_week'},400);
  const format=url.searchParams.get('format')||'svg';if(!['svg','meta'].includes(format))return json({error:'invalid_format'},400);
  try{
   const row=await db.prepare('SELECT state_json FROM workspaces WHERE user_id = ?').bind(id).first();
   if(!row)return json({error:'sync_required',message:'Wait for Synced before downloading your weekly report.'},409);
   const state=validateState(JSON.parse(row.state_json)),serverDate=dateKey(now());let report;
   try{report=buildWeeklyReport(state,serverDate,index);}catch{return json({error:'invalid_week'},400);}
   const meta={serverDate,index:report.index,currentIndex:report.currentIndex,start:report.start,end:report.end,unlockDate:report.unlockDate,locked:report.locked,message:reportLockMessage(report)};
   if(format==='meta')return json(meta);
   if(report.locked)return json({error:'report_locked',...meta},423);
   return new Response(weeklyReportSvg(report),{headers:{...headers,'Content-Type':'image/svg+xml;charset=utf-8','Content-Disposition':`attachment; filename="Satya-Tracker-Update-Sheet-${report.start}-to-${report.end}.svg"`,'X-Raiko-Report-Start':report.start,'X-Raiko-Report-End':report.end}});
  }catch{return json({error:'report_unavailable',message:'Your report could not be prepared. Please try again.'},503);}
 }};
}
