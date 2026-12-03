import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {defaults,validateState,dateKey,fmtDate,addDays} from '../public/core.mjs';
import {checkDailyTask} from '../public/todos-core.mjs';
import {reportWeek,reportLockMessage,buildWeeklyReport,weeklyChartSvg,weeklyEditingChartSvg,weeklyReportSvg} from '../public/weekly-core.mjs';
import {weeklyReportCard,createReportDownloader,rasterizeReport} from '../public/reports.mjs';
import {createReportsApi} from '../shared/reports-api.mjs';
import {createSyncApi} from '../shared/sync-api.mjs';
const start='2026-10-19';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const h={esc,fmtDate,addDays,icon:name=>`<svg data-icon="${name}"></svg>`};
function fixture(){
 const sql=new DatabaseSync(':memory:');sql.exec('CREATE TABLE workspaces(user_id TEXT PRIMARY KEY,state_json TEXT NOT NULL,revision INTEGER NOT NULL,updated_at TEXT NOT NULL)');
 const db={prepare(query){return {bind(...args){return {async first(){return sql.prepare(query).get(...args)||null;},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};}};}};
 let current=new Date('2026-10-20T12:00:00Z');
 const identify=async request=>request.headers.get('test-owner');
 const api=createReportsApi(db,{identify,now:()=>current});
 const state=defaults();
 const setState=(value=state)=>sql.prepare('INSERT OR REPLACE INTO workspaces VALUES (?, ?, 1, ?)').run('owner',JSON.stringify(value),'2026-10-20');setState();
 const request=(query='',owner='owner')=>new Request('https://raiko.test/api/reports'+query,{headers:owner?{'test-owner':owner}:{}});
 return {api,db,state,setState,request,setNow:value=>current=new Date(value),now:()=>current,identify};
}
test('report periods start at the tracker start date and unlock after seven whole India dates',()=>{
 const week=reportWeek(start,'2026-10-20');assert.equal(week.start,start);assert.equal(week.end,'2026-10-25');assert.equal(week.unlockDate,'2026-10-26');assert(week.locked);
 assert(reportLockMessage(week).includes('Tracker Update Sheet can be downloaded on 26 October 2026 at 12:00 AM IST'));
 const other=reportWeek('2026-10-20','2026-10-20');assert.equal(other.end,'2026-10-26');assert.equal(other.unlockDate,'2026-10-27');
});
test('the first unlock rolls over to a new locked week while the finished week stays available',()=>{
 const current=reportWeek(start,'2026-10-26');assert.equal(current.index,1);assert.equal(current.start,'2026-10-26');assert.equal(current.unlockDate,'2026-11-02');assert(current.locked);
 assert.equal(reportWeek(start,'2026-10-26',0).locked,false);
});
test('future starts, year boundaries and leap days keep exact seven-day periods',()=>{
 assert(reportWeek('2026-11-01','2026-10-20').notStarted);
 const year=reportWeek('2026-12-28','2027-01-04',0);assert.equal(year.end,'2027-01-03');assert.equal(year.unlockDate,'2027-01-04');assert(!year.locked);
 const leap=reportWeek('2028-02-26','2028-03-04',0);assert.equal(leap.end,'2028-03-03');assert.equal(leap.unlockDate,'2028-03-04');
 assert.throws(()=>reportWeek(start,'2026-10-20',1));assert.throws(()=>reportWeek('2026-02-30','2026-10-20'));
});
test('weekly totals reconcile actual logs and edits, and checkbox ticks never invent income',()=>{
 let state=checkDailyTask(defaults(),{date:start,id:'reel-one',done:true},'2026-10-20');
 state.sessions=[{id:'a',date:start,minutes:30},{id:'b',date:start,minutes:45},{id:'outside',date:'2026-10-18',minutes:99}];
 state.earnings=[{date:start,type:'Reel',ratePaise:50000},{date:'2026-10-20',type:'Video',ratePaise:120000},{date:'2026-10-18',type:'Reel',ratePaise:900000}];
 const report=buildWeeklyReport(state,'2026-10-20');assert.equal(report.totals.done,1);assert.equal(report.totals.total,18);assert.equal(report.totals.studyMinutes,75);assert.equal(report.totals.reels,1);assert.equal(report.totals.videos,1);assert.equal(report.totals.earningsPaise,170000);
 assert.equal(report.rows.filter(row=>row.future).length,5);assert.equal(report.rows[0].studyMinutes,75);
 const tickOnly=buildWeeklyReport(checkDailyTask(defaults(),{date:start,id:'reel-one',done:true},start),start);assert.equal(tickOnly.totals.earningsPaise,0);
});
test('saved reels on yesterday and today appear in the live graph and export without checklist ticks',()=>{
 const state=defaults();state.settings.start=start;
 state.earnings=[{id:'one',date:'2026-10-21',type:'Reel',ratePaise:50000,payment:'Pending'},{id:'two',date:'2026-10-22',type:'Reel',ratePaise:50000,payment:'Paid'}];
 let report=buildWeeklyReport(state,'2026-10-22');
 assert.equal(report.totals.done,0);assert.equal(report.totals.reels,2);assert.equal(report.totals.earningsPaise,100000);
 for(const output of [weeklyEditingChartSvg(report),weeklyReportCard(state,'2026-10-22',null,h),weeklyReportSvg(report)]){
  assert(output.includes('data-editing-date="2026-10-21" data-reels="1"'));
  assert(output.includes('data-editing-date="2026-10-22" data-reels="1"'));
  assert(output.includes('₹500'));
 }
 state.earnings[1].date='2026-10-21';report=buildWeeklyReport(state,'2026-10-22');
 assert.equal(report.rows[2].reels,2);assert.equal(report.rows[3].reels,0);
 state.earnings.pop();report=buildWeeklyReport(state,'2026-10-22');assert.equal(report.totals.reels,1);
});
test('future dates are not shown as completed results even if imported data contains future rows',()=>{
 const state=defaults();state.daily.checks['2026-10-25/gym']=true;state.sessions=[{date:'2026-10-25',minutes:300}];state.earnings=[{date:'2026-10-25',type:'Reel',ratePaise:50000}];
 const report=buildWeeklyReport(state,'2026-10-20');assert.equal(report.totals.done,0);assert.equal(report.totals.studyMinutes,0);assert.equal(report.totals.earningsPaise,0);
});
test('the graph and export have labeled axes, readable daily values and no invalid numbers',()=>{
 const report=buildWeeklyReport(defaults(),'2026-10-26',0),chart=weeklyChartSvg(report),svg=weeklyReportSvg(report);
 assert(chart.includes('Tasks (%)'));assert(chart.includes('Study (min)'));assert(chart.includes('Checklist completion'));
 assert(svg.includes('Tracker Update Sheet · Week 1'));assert(svg.includes('19 October 2026'));assert(svg.includes('25 October 2026'));
 assert(svg.includes('width="1280" height="1390"'));assert(!svg.includes('NaN'));assert(!svg.includes('undefined'));
});
test('the white checklist and weekly card expose a visible lock notice and downloadable history',async()=>{
 const css=await readFile(new URL('../public/todos.css',import.meta.url),'utf8');assert(css.includes('.todo-card{background:#ffffff'));
 const live=weeklyReportCard(defaults(),'2026-10-20',null,h);assert(live.includes('aria-disabled="true"'));assert(live.includes('26 October 2026'));assert(live.includes('Download PNG'));assert(live.includes('View daily report data'));
 const history=weeklyReportCard(defaults(),'2026-10-26',0,h);assert(history.includes('aria-disabled="false"'));assert(history.includes('Ready to download'));
});
test('the API requires a PIN identity and isolates another account from the stored report',async()=>{
 const f=fixture();assert.equal((await f.api.get(f.request('',null))).status,401);assert.equal((await f.api.get(f.request('','other'))).status,409);
});
test('the server blocks downloads one millisecond before unlock and opens them exactly at India midnight',async()=>{
 const f=fixture();f.setNow('2026-10-25T18:29:59.999Z');
 let response=await f.api.get(f.request('?week=0&format=svg&today=2100-01-01'));assert.equal(response.status,423);
 const locked=await response.json();assert.equal(locked.unlockDate,'2026-10-26');assert(locked.message.includes('Tracker Update Sheet can be downloaded on'));
 f.setNow('2026-10-25T18:30:00.000Z');response=await f.api.get(f.request('?week=0&format=svg'));
 assert.equal(response.status,200);assert.equal(response.headers.get('X-Raiko-Report-Start'),start);assert(response.headers.get('content-type').startsWith('image/svg+xml'));
 assert(response.headers.get('content-disposition').includes('2026-10-19-to-2026-10-25.svg'));assert(response.headers.get('cache-control').includes('no-store'));
});
test('after rollover, the default report is locked and the completed previous report still downloads',async()=>{
 const f=fixture();f.setNow('2026-10-26T12:00:00Z');
 assert.equal((await f.api.get(f.request())).status,423);assert.equal((await f.api.get(f.request('?week=0'))).status,200);
 const meta=await (await f.api.get(f.request('?format=meta'))).json();assert.equal(meta.index,1);assert.equal(meta.unlockDate,'2026-11-02');
});
test('invalid week indexes and unsupported formats are rejected before producing a report',async()=>{
 const f=fixture();for(const query of ['?week=-1','?week=1.5','?week=abc','?week=999999','?format=html'])assert.equal((await f.api.get(f.request(query))).status,400);
});
test('downloads use saved cloud records after sync and ignore caller-supplied data',async()=>{
 const f=fixture();f.setNow('2026-10-26T12:00:00Z');f.state.sessions=[{id:'one',date:start,minutes:60,track:'dsa',note:''}];f.setState();
 const response=await f.api.get(f.request('?week=0&minutes=9999'));const svg=await response.text();assert(svg.includes('1.0 hours'));assert(!svg.includes('9999'));
});
test('the downloader respects server locks without creating an image or saving a file',async()=>{
 let rasterized=0,saved=0;
 const download=createReportDownloader({sync:async()=>{},fetcher:async()=>new Response(JSON.stringify({message:'Tracker Update Sheet can be downloaded on 26 October 2026.'}),{status:423,headers:{'content-type':'application/json'}}),rasterize:async()=>rasterized++,save:()=>saved++});
 await assert.rejects(download({index:0}),/26 October 2026/);assert.equal(rasterized,0);assert.equal(saved,0);
});
test('completed graph exports are verified, rasterized and saved with the correct week filename',async()=>{
 const f=fixture();f.setNow('2026-10-26T12:00:00Z');let synced=false,svgInput,saved;
 const download=createReportDownloader({sync:async()=>synced=true,isSynced:()=>synced,fetcher:async url=>f.api.get(f.request(url.slice(url.indexOf('?')))),rasterize:async svg=>{svgInput=svg;return new Blob(['png'],{type:'image/png'});},save:(blob,name)=>saved={blob,name}});
 await download({index:0,format:'png'});assert(svgInput.includes('Tracker Update Sheet'));assert.equal(saved.blob.type,'image/png');assert.equal(saved.name,'Satya-Tracker-Update-Sheet-2026-10-19-to-2026-10-25.png');
 await download({index:0,format:'svg'});assert.equal(saved.blob.type,'image/svg+xml');assert(saved.name.endsWith('.svg'));
});
test('offline or pending sync prevents a stale export without changing stored progress',async()=>{
 let fetched=false;const download=createReportDownloader({sync:async()=>{},isSynced:()=>false,fetcher:async()=>{fetched=true;}});
 await assert.rejects(download({index:0}),/wait for Synced/);assert(!fetched);
});
test('PNG conversion draws a white high-resolution image and releases the SVG URL',async()=>{
 let revoked=false,dimensions,drawn=false;
 class ImageMock{set src(value){this.url=value;queueMicrotask(()=>this.onload());}}
 const canvas={getContext:()=>({fillRect(){},drawImage(){drawn=true;}}),toBlob(callback,type){dimensions=[canvas.width,canvas.height];callback(new Blob(['png'],{type}));}};
 const blob=await rasterizeReport('<svg/>',{ImageClass:ImageMock,createCanvas:()=>canvas,urls:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>revoked=true}});
 assert.equal(blob.type,'image/png');assert.deepEqual(dimensions,[2560,2780]);assert(drawn&&revoked);
});
test('server and browser reports use the same aggregation and week rules',async()=>{
 assert.equal(await readFile(new URL('../public/weekly-core.mjs',import.meta.url),'utf8'),await readFile(new URL('../shared/weekly-core.mjs',import.meta.url),'utf8'));
});
test('sync responses supply the trusted India date without putting it into personal progress',async()=>{
 const f=fixture(),api=createSyncApi(f.db,{identify:f.identify,now:f.now});f.setNow('2026-10-25T18:30:00Z');
 const response=await api.get(f.request());const value=await response.json();assert.equal(value.serverDate,'2026-10-26');assert(!('serverDate' in value.state));
});
