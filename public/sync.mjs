import {defaults,validateState} from './core.mjs?v=20261020-reports1';
import {mergeWorkspace,equal} from './sync-core.mjs?v=20261018-pin1';
const META_KEY='raiko-cloud-sync-v1';
export function createSyncClient({getState,applyState,onStatus,storage=localStorage,fetcher=fetch,pollMs=5000}){
 let base=defaults(),revision=0,lastSynced=null,serverDate=null,running=false,again=false,stopped=false,timer,interval;
 let status={phase:'connecting',lastSynced:null,detail:'Connecting to your private workspace.'};
 try{const m=JSON.parse(storage.getItem(META_KEY)||'null');if(m?.base){base=validateState(m.base);revision=m.revision||0;lastSynced=m.lastSynced||null;}}catch{}
 function emit(phase,detail){status={phase,detail,lastSynced,serverDate,pending:!equal(getState(),base)};onStatus(status);}
 function remember(){try{storage.setItem(META_KEY,JSON.stringify({base,revision,lastSynced}));}catch{}}
 async function request(method,body){
  const response=await fetcher('/api/sync',{method,credentials:'same-origin',cache:'no-store',headers:method==='POST'?{'Content-Type':'application/json','X-Raiko-Sync':'1'}:{},...(body?{body:JSON.stringify(body)}:{})});
  if([401,403].includes(response.status)||response.redirected||!response.headers.get('content-type')?.includes('application/json'))throw Error('AUTH');
  const data=await response.json();if(response.status===409)return {conflict:true,...data};if(!response.ok)throw Error('SERVER');return data;
 }
 async function sync(){
  if(stopped)return;if(running){again=true;return;}running=true;again=false;emit('syncing','Saving changes and checking other devices…');
  try{
   for(let attempt=0;attempt<4;attempt++){
    const remote=await request('GET');if(stopped)return;
    if(/^\d{4}-\d{2}-\d{2}$/.test(remote.serverDate||''))serverDate=remote.serverDate;
    const cloud=remote.state?validateState(remote.state):defaults();
    const merged=validateState(remote.state?mergeWorkspace(base,getState(),cloud):getState());
    if(!equal(merged,getState()))applyState(merged);
    if(remote.state&&equal(merged,cloud)){base=cloud;revision=remote.revision;lastSynced=new Date().toISOString();remember();emit('synced','Your records and progress match the shared workspace.');break;}
    const sent=JSON.parse(JSON.stringify(merged)),saved=await request('POST',{revision:remote.revision,state:sent});
    if(saved.conflict){if(attempt===3)throw Error('BUSY');continue;}
    base=validateState(saved.state);revision=saved.revision;lastSynced=new Date().toISOString();remember();
    const current=validateState(mergeWorkspace(sent,getState(),base));
    if(!equal(current,getState()))applyState(current);
    if(!equal(current,base))again=true;
    emit(again?'syncing':'synced',again?'Finishing your latest changes…':'Your records and progress match the shared workspace.');break;
   }
  }catch(error){emit(error.message==='AUTH'?'signin':'offline',error.message==='AUTH'?'Unlock with your PIN again to resume sync. Your local records are safe.':'Changes are saved on this device. Sync will retry when the connection is available.');}
  finally{running=false;if(again&&!stopped){again=false;timer=setTimeout(sync,150);}}
 }
 function notify(){emit('pending','Saved on this device. Sending changes…');clearTimeout(timer);timer=setTimeout(sync,250);}
 function start(){stopped=false;timer=setTimeout(sync,0);interval=setInterval(sync,pollMs);}
 function stop(){stopped=true;clearTimeout(timer);clearInterval(interval);}
 return {start,stop,notify,sync,get status(){return status;}};
}
