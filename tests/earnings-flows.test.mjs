import test from 'node:test';
import assert from 'node:assert/strict';
import {configureEarnings,earningsSubmit,earningsClick,earningsView} from '../public/earnings.mjs';
import {getVideo} from '../public/video-store.mjs';
import {defaults,weekStart,addDays,fmtDate} from '../public/core.mjs';
import {totals} from '../public/earnings-core.mjs';
const videoData=new Map();let abortNextWrite=false;
// Exercise the actual attachment adapter using the documented IndexedDB contract.
const db={objectStoreNames:{contains:()=>true},close(){},transaction(_name,mode){let staged=[];const abort=mode==='readwrite'&&abortNextWrite;if(mode==='readwrite')abortNextWrite=false;const tx={objectStore(){return {put(item){staged.push(()=>videoData.set(item.id,item));},delete(id){staged.push(()=>videoData.delete(id));},get(id){const request={};queueMicrotask(()=>{request.result=videoData.get(id);request.onsuccess?.();});return request;}};}};setTimeout(()=>{if(abort)tx.onabort?.();else{for(const f of staged)f();tx.oncomplete?.();}},0);return tx;}};
globalThis.indexedDB={open(){const req={};queueMicrotask(()=>{req.result=db;req.onsuccess?.();});return req;}};
let state=defaults(),failCommit=false,messages=[],downloadBlob,downloadName;
const nodes=new Map();function node(s){if(!nodes.has(s))nodes.set(s,{textContent:'',innerHTML:'',disabled:false,isConnected:true,close(){},addEventListener(){}});return nodes.get(s);}
globalThis.document={querySelector:node,createElement:()=>({click(){downloadName=this.download;}})};
globalThis.FormData=class{constructor(form){this.data=form.data;}get(k){return this.data[k]??'';}getAll(k){return this.data[k]||[];}};
const originalURL=URL.createObjectURL;URL.createObjectURL=blob=>{downloadBlob=blob;return originalURL(blob);};
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
configureEarnings({getState:()=>state,commit:next=>{if(failCommit)return false;state=next;return true;},today:()=> '2026-10-18',weekStart,addDays,fmtDate,render(){},toast:m=>messages.push(m),showModal:html=>{node('#modal').innerHTML=html;},modalHead:(a,b)=>a+b,esc:escape,icon:()=>'',header:(a,b,c,d)=>a+b+c+d});
const data=overrides=>({recordId:'',files:[],type:'Reel',title:'',date:'2026-10-18',rate:'500',payment:'Pending',client:'Client A',link:'',notes:'',...overrides});
const submit=async overrides=>earningsSubmit({id:'earnings-entry-form',data:data(overrides)});
test('a two-file upload stores both actual files and adds exactly ₹1,000',async()=>{
 const first=new File(['video-one'],'first-reel.mp4',{type:'video/mp4',lastModified:10}),second=new File(['video-two'],'second-reel.mp4',{type:'video/mp4',lastModified:11});
 await submit({files:[first,second]});assert.equal(state.earnings.length,2);assert.equal(totals(state.earnings).earned,100000);assert.equal(await (await getVideo(state.earnings[0].id)).text(),'video-one');assert.equal(videoData.size,2);
 await submit({files:[first]});assert.equal(state.earnings.length,2);assert(node('#earning-form-error').textContent.includes('already in the tracker'));
});
test('manual video records, editing, received status and deleting recalculate without duplication',async()=>{
 await submit({title:'Long video',type:'Video',rate:'1250.50'});assert.equal(state.earnings.length,3);let r=state.earnings[2];
 await submit({recordId:r.id,title:'Updated long video',type:'Video',rate:'1400'});assert.equal(state.earnings.length,3);assert.equal(totals(state.earnings).earned,240000);
 earningsClick({dataset:{earningsPay:r.id}});assert.equal(totals(state.earnings).received,140000);assert.equal(totals(state.earnings).earned,240000);
 earningsClick({dataset:{earningsConfirmDelete:r.id}});await new Promise(r=>setTimeout(r,5));assert.equal(state.earnings.length,2);assert.equal(totals(state.earnings).earned,100000);
});
test('file-storage failure adds no record and a metadata failure rolls back the new file',async()=>{
 const baseline=state.earnings.length,filesBefore=videoData.size;
 abortNextWrite=true;await submit({files:[new File(['x'],'failure-one.mp4',{type:'video/mp4',lastModified:100})]});assert.equal(state.earnings.length,baseline);assert.equal(videoData.size,filesBefore);assert(node('#earning-form-error').textContent.includes('could not be saved'));
 failCommit=true;await submit({files:[new File(['x'],'failure-two.mp4',{type:'video/mp4',lastModified:101})]});failCommit=false;assert.equal(state.earnings.length,baseline);assert.equal(videoData.size,filesBefore);
});
test('editing-file rollback preserves the previous blob and amount if record saving fails',async()=>{
 const old=state.earnings[0],oldContent=await (await getVideo(old.id)).text();failCommit=true;
 await submit({recordId:old.id,title:'Changed',files:[new File(['replacement'],'replacement.mp4',{type:'video/mp4',lastModified:200})],rate:'900'});failCommit=false;
 assert.equal(state.earnings[0].ratePaise,50000);assert.equal(await (await getVideo(old.id)).text(),oldContent);
});
test('download contains the current records and correct count and earnings summary',async()=>{
 earningsClick({dataset:{earningsAction:'download-all'}});const csv=await downloadBlob.text();assert(csv.includes('"Total reels","2"'));assert(csv.includes('"Total earnings (INR)","1000"'));assert(csv.includes('first-reel'));assert(csv.includes('second-reel'));
 const html=earningsView(state);assert(html.includes('₹1,000'));assert(html.includes('Open file'));assert(html.includes('Your files stay on this device'));
});
test('deleting an uploaded edit removes its local blob and its earning once',async()=>{
 const id=state.earnings[0].id;earningsClick({dataset:{earningsConfirmDelete:id}});await new Promise(r=>setTimeout(r,5));assert.equal(await getVideo(id),null);assert.equal(totals(state.earnings).earned,50000);assert.equal(state.earnings.length,1);
});
test('default website report and CSV share the inclusive 14 October–14 November period',async()=>{
 const fixture=(id,date)=>({id,date,title:id,type:'Reel',ratePaise:50000,payment:'Pending',client:'Scalebucks',notes:'',fileName:'',fileSize:0,link:'',fingerprint:''});
 state.earnings.push(fixture('before-window','2026-10-13'),fixture('first-day','2026-10-14'),fixture('last-day','2026-11-14'),fixture('after-window','2026-11-15'));
 const html=earningsView(state);assert(html.includes('value="2026-10-14"'));assert(html.includes('value="2026-11-14"'));assert(html.includes('14 Oct 2026 to 14 Nov 2026'));
 earningsClick({dataset:{earningsAction:'download'}});const csv=await downloadBlob.text();assert(csv.includes('14 Oct 2026 to 14 Nov 2026'));assert(csv.includes('first-day'));assert(csv.includes('last-day'));assert(!csv.includes('before-window'));assert(!csv.includes('after-window'));assert(csv.includes('"Total earnings (INR)","1500"'));assert.equal(downloadName,'Satya-Editing-Earnings-2026-10-14-to-2026-11-14.csv');
 await earningsSubmit({id:'earnings-filter-form',data:{query:'',from:'2026-10-20',to:'2026-11-20'}});assert.deepEqual(state.earningsReport,{period:'custom',from:'2026-10-20',to:'2026-11-20'});
});
