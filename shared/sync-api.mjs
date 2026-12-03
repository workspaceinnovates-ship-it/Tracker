import {validateState,dateKey} from './core.mjs';
const headers={'Cache-Control':'no-store, private','Vary':'Cookie','Content-Type':'application/json'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
export function createSyncApi(db,{identify=async()=>null,now=()=>new Date()}={}){
 async function read(id){const row=await db.prepare('SELECT state_json, revision, updated_at FROM workspaces WHERE user_id = ?').bind(id).first();return row?{state:JSON.parse(row.state_json),revision:row.revision,updatedAt:row.updated_at}:{state:null,revision:0,updatedAt:null};}
 return {
  async get(request){const id=await identify(request);if(!id)return json({error:'sign_in_required'},401);if(!db)return json({error:'storage_unavailable'},503);return json({...await read(id),serverDate:dateKey(now())});},
  async post(request){
   const id=await identify(request);if(!id)return json({error:'sign_in_required'},401);
   if(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('x-raiko-sync')!=='1'||!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'invalid_origin'},403);
   if(!db)return json({error:'storage_unavailable'},503);
   const text=await request.text();if(text.length>5*1024*1024)return json({error:'backup_too_large'},413);
   let revision,state,hasDaily;
   try{const body=JSON.parse(text);revision=body.revision;if(!Number.isSafeInteger(revision)||revision<0)throw Error();hasDaily=Object.hasOwn(body.state||{},'daily');state=validateState(body.state);}catch{return json({error:'invalid_state'},400);}
   if(!hasDaily&&revision>0){const current=await read(id);if(current.revision===revision&&current.state?.daily)state=validateState({...state,daily:current.state.daily});}
   const updatedAt=now().toISOString();let result;
   if(revision===0)result=await db.prepare('INSERT INTO workspaces (user_id,state_json,revision,updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(user_id) DO NOTHING').bind(id,JSON.stringify(state),updatedAt).run();
   else result=await db.prepare('UPDATE workspaces SET state_json = ?, revision = revision + 1, updated_at = ? WHERE user_id = ? AND revision = ?').bind(JSON.stringify(state),updatedAt,id,revision).run();
   if(!result.meta.changes)return json({error:'revision_conflict',...(await read(id))},409);
   return json({state,revision:revision+1,updatedAt,serverDate:dateKey(now())});
  }
 };
}
