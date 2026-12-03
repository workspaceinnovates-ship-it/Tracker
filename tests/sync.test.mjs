import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createSyncApi} from '../shared/sync-api.mjs';
import {createSyncClient} from '../public/sync.mjs';
import {mergeWorkspace} from '../public/sync-core.mjs';
import {defaults,validateState} from '../public/core.mjs';
import {checkDailyTask,addDailyTask} from '../public/todos-core.mjs';
const clone=v=>JSON.parse(JSON.stringify(v));
const row=(id,rate=50000)=>({id,date:'2026-10-14',title:id,type:'Reel',ratePaise:rate,payment:'Pending',client:'Sample',notes:'',fileName:'',fileSize:0,fingerprint:'',link:''});
function server(){
 const sql=new DatabaseSync(':memory:');sql.exec('CREATE TABLE workspaces(user_id TEXT PRIMARY KEY,state_json TEXT NOT NULL,revision INTEGER NOT NULL,updated_at TEXT NOT NULL)');
 const db={prepare(query){return {bind(...args){return {async first(){return sql.prepare(query).get(...args)||null;},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};}};}};
 const api=createSyncApi(db,{identify:async r=>r.headers.get('oai-authenticated-user-id')});
 const request=(method,user='owner',body,origin='https://raiko.test')=>new Request('https://raiko.test/api/sync',{method,headers:{...(user?{'oai-authenticated-user-id':user}:{}),...(method==='POST'?{'Origin':origin,'Content-Type':'application/json','X-Raiko-Sync':'1'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 return {api,request,async fetch(_url,options){const r=request(options.method,'owner',options.body?JSON.parse(options.body):undefined);return options.method==='POST'?api.post(r):api.get(r);},async state(){return (await (await api.get(request('GET'))).json()).state;}};
}
function device(srv,{initial=defaults(),meta}={}){
 let state=clone(initial),statuses=[];const saved=new Map(meta||[]);
 const client=createSyncClient({getState:()=>state,applyState:v=>state=clone(v),storage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},onStatus:s=>statuses.push(s),fetcher:srv.fetch});
 return {client,saved,statuses,get state(){return state;},edit:fn=>fn(state)};
}
test('sync API requires identity, isolates accounts and rejects cross-origin writes',async()=>{
 const s=server();assert.equal((await s.api.get(s.request('GET',null))).status,401);
 assert.equal((await s.api.post(s.request('POST','owner',{revision:0,state:defaults()},'https://evil.test'))).status,403);
 assert.equal((await s.api.post(s.request('POST','owner',{revision:0,state:defaults()}))).status,200);
 assert.equal((await (await s.api.get(s.request('GET','someone-else'))).json()).state,null);
 assert.equal((await s.api.post(s.request('POST','owner',{revision:1,state:{}}))).status,400);
});
test('compare-and-swap rejects stale writes and returns the current revision',async()=>{
 const s=server();await s.api.post(s.request('POST','owner',{revision:0,state:defaults()}));
 const stale=await s.api.post(s.request('POST','owner',{revision:0,state:defaults()}));assert.equal(stale.status,409);assert.equal((await stale.json()).revision,1);
});
test('existing website reels migrate automatically, appear on the phone, then sync back without duplication',async()=>{
 const s=server(),initial=defaults();initial.earnings=[row('website-reel')];const desktop=device(s,{initial}),phone=device(s);
 await desktop.client.sync();await phone.client.sync();assert.equal(phone.state.earnings[0].ratePaise,50000);
 phone.edit(st=>st.earnings.push(row('phone-reel')));await phone.client.sync();await desktop.client.sync();
 assert.equal(desktop.state.earnings.length,2);assert.equal(desktop.state.earnings.reduce((n,r)=>n+r.ratePaise,0),100000);
 await phone.client.sync();await desktop.client.sync();assert.equal((await s.state()).earnings.length,2);
});
test('two devices editing different records retain both changes',async()=>{
 const s=server(),a=device(s),b=device(s);await a.client.sync();await b.client.sync();
 a.edit(st=>st.earnings.push(row('desktop')));b.edit(st=>st.earnings.push(row('phone',75000)));
 await a.client.sync();await b.client.sync();await a.client.sync();assert.deepEqual(new Set(a.state.earnings.map(r=>r.id)),new Set(['desktop','phone']));
});
test('deleting a reel on one device does not resurrect it when the other device saves an unrelated change',async()=>{
 const s=server(),initial=defaults();initial.earnings=[row('delete-me')];const a=device(s,{initial}),b=device(s);await a.client.sync();await b.client.sync();
 a.edit(st=>st.earnings=[]);await a.client.sync();b.edit(st=>st.note='Phone reflection');await b.client.sync();
 assert.equal(b.state.earnings.length,0);assert.equal((await s.state()).note,'Phone reflection');
});
test('offline records survive reopening and merge with new changes from the other device',async()=>{
 const s=server(),phone=device(s),desktop=device(s);await phone.client.sync();await desktop.client.sync();
 phone.edit(st=>st.earnings.push(row('offline-phone')));desktop.edit(st=>st.earnings.push(row('online-desktop')));await desktop.client.sync();
 const reopened=device(s,{initial:phone.state,meta:[...phone.saved]});await reopened.client.sync();
 assert.deepEqual(new Set(reopened.state.earnings.map(r=>r.id)),new Set(['offline-phone','online-desktop']));
});
test('failed sync keeps local records and reports the offline state instead of claiming success',async()=>{
 const initial=defaults();initial.earnings=[row('unsent')];let state=initial,status;
 const c=createSyncClient({getState:()=>state,applyState:s=>state=s,onStatus:s=>status=s,storage:{getItem:()=>null,setItem(){}},fetcher:async()=>{throw Error('offline');}});
 await c.sync();assert.equal(state.earnings.length,1);assert.equal(status.phase,'offline');assert.equal(status.pending,true);c.stop();
});
test('three-way merges preserve unrelated payment, rate and study updates',()=>{
 const base=validateState({...defaults(),earnings:[row('one')]});const local=clone(base),remote=clone(base);
 local.earnings[0].payment='Paid';remote.earnings[0].ratePaise=60000;remote.topics.syntax='confident';
 const merged=mergeWorkspace(base,local,remote);assert.equal(merged.earnings[0].payment,'Paid');assert.equal(merged.earnings[0].ratePaise,60000);assert.equal(merged.topics.syntax,'confident');
});
test('simultaneous writes retry a revision conflict and preserve both newly added reels',async()=>{
 const s=server(),a=device(s),b=device(s);await a.client.sync();await b.client.sync();
 a.edit(st=>st.earnings.push(row('simultaneous-desktop')));b.edit(st=>st.earnings.push(row('simultaneous-phone')));
 await Promise.all([a.client.sync(),b.client.sync()]);await a.client.sync();await b.client.sync();
 assert.deepEqual(new Set((await s.state()).earnings.map(r=>r.id)),new Set(['simultaneous-desktop','simultaneous-phone']));
});
test('edits made during an upload remain pending and reach the cloud on the next pass',async()=>{
 const s=server(),d=device(s);await d.client.sync();
 let state=clone(d.state),changed=false;
 const client=createSyncClient({getState:()=>state,applyState:v=>state=clone(v),onStatus(){},storage:{getItem:k=>d.saved.get(k),setItem(){}},fetcher:async(url,options)=>{
  if(options.method==='POST'&&!changed){changed=true;state.earnings.push(row('added-during-upload'));}
  return s.fetch(url,options);
 }});
 state.earnings.push(row('first-upload'));await client.sync();await client.sync();client.stop();
 assert.deepEqual(new Set((await s.state()).earnings.map(r=>r.id)),new Set(['first-upload','added-during-upload']));
});
test('website and phone sync independent daily ticks, custom tasks and undo across reconnects',async()=>{
 const s=server(),a=device(s),b=device(s),date='2026-10-20';await a.client.sync();await b.client.sync();
 a.edit(state=>Object.assign(state,checkDailyTask(state,{date,id:'gym',done:true},date)));
 b.edit(state=>Object.assign(state,checkDailyTask(state,{date,id:'study',done:true},date)));
 b.edit(state=>Object.assign(state,addDailyTask(state,{id:'phone-task',date,title:'Deliver revision'})));
 await a.client.sync();await b.client.sync();await a.client.sync();
 for(const d of [a,b]){assert.equal(d.state.daily.checks[date+'/gym'],true);assert.equal(d.state.daily.checks[date+'/study'],true);assert.equal(d.state.daily.tasks[0].title,'Deliver revision');}
 b.edit(state=>Object.assign(state,checkDailyTask(state,{date,id:'gym',done:false},date)));
 const reopened=device(s,{initial:b.state,meta:[...b.saved]});await reopened.client.sync();await a.client.sync();
 assert.equal(a.state.daily.checks[date+'/gym'],false);assert.equal(a.state.daily.checks[date+'/study'],true);
});
test('a still-open old client preserves checklist data while updating other fields',async()=>{
 const s=server(),state=checkDailyTask(defaults(),{date:'2026-10-20',id:'editing',done:true},'2026-10-20');
 await s.api.post(s.request('POST','owner',{revision:0,state}));
 const old=clone(state);delete old.daily;old.note='Changed on an old app tab';
 const response=await s.api.post(s.request('POST','owner',{revision:1,state:old}));
 assert.equal(response.status,200);const saved=await s.state();
 assert.equal(saved.daily.checks['2026-10-20/editing'],true);assert.equal(saved.note,old.note);
});
