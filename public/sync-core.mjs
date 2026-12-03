const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function mergeWorkspace(base,local,remote){
 if(equal(local,base))return copy(remote);
 if(Array.isArray(local)&&Array.isArray(remote)&&local.every(x=>x&&typeof x.id==='string')&&remote.every(x=>x&&typeof x.id==='string')){
  const b=new Map((base||[]).map(x=>[x.id,x])),l=new Map(local.map(x=>[x.id,x])),r=new Map(remote.map(x=>[x.id,x]));
  for(const [id,old] of b){if(!l.has(id)){r.delete(id);continue;}if(!r.has(id))continue;r.set(id,mergeWorkspace(old,l.get(id),r.get(id)));}
  for(const [id,row] of l)if(!b.has(id))r.set(id,copy(row));
  return [...r.values()];
 }
 if(object(local)&&object(remote)){
  const result=copy(remote);
  for(const key of new Set([...Object.keys(base||{}),...Object.keys(local)])){
   if(equal(local[key],base?.[key]))continue;
   if(!(key in local)){delete result[key];continue;}
   result[key]=mergeWorkspace(base?.[key],local[key],remote[key]);
  }
  return result;
 }
 return copy(local);
}
export {equal};
