const COOKIE='__Host-raiko_session',LIFETIME=12*60*60,WINDOW=15*60;
const encoder=new TextEncoder();
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const unhex=value=>Uint8Array.from(value.match(/../g)||[],x=>parseInt(x,16));
const digest=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))));
const headers={'Cache-Control':'no-store, private','Vary':'Cookie','Content-Type':'application/json','X-Content-Type-Options':'nosniff'};
const json=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{...headers,...extra}});
const clearCookie=()=>`${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`;
function cookie(request){const values=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));if(values.length!==1)return null;const value=values[0].slice(COOKIE.length+1);return /^[a-f0-9]{64}$/.test(value)?value:null;}
function originOK(request){return request.headers.get('origin')===new URL(request.url).origin&&request.headers.get('x-raiko-auth')==='1'&&request.headers.get('content-type')?.startsWith('application/json');}
export function createPinAuth(env,{now=()=>Math.floor(Date.now()/1000)}={}){
 const db=env.DB;
 async function identify(request){
  if(!db||!env.RAIKO_PIN_VERIFIER||!env.RAIKO_WORKSPACE_ID)return null;
  const token=cookie(request);if(!token)return null;
  const row=await db.prepare('SELECT expires_at FROM pin_sessions WHERE token_hash = ?').bind(await digest(token)).first();
  return row&&row.expires_at>now()?env.RAIKO_WORKSPACE_ID:null;
 }
 async function reserve(bucket,limit){
  const t=now();
  const row=await db.prepare('INSERT INTO pin_attempts (bucket,failures,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET failures = CASE WHEN pin_attempts.expires_at <= ? THEN 1 ELSE pin_attempts.failures + 1 END, expires_at = CASE WHEN pin_attempts.expires_at <= ? THEN excluded.expires_at ELSE pin_attempts.expires_at END RETURNING failures, expires_at').bind(bucket,t+WINDOW,t,t).first();
  return row.failures>limit?Math.max(1,row.expires_at-t):0;
 }
 async function verify(pin){
  if(typeof pin!=='string'||!/^\d{4}$/.test(pin))return false;
  const stored=JSON.parse(env.RAIKO_PIN_VERIFIER);
  if(!/^[a-f0-9]{32}$/.test(stored.salt)||!/^[a-f0-9]{64}$/.test(stored.hash)||stored.iterations!==100000)throw Error('Invalid PIN configuration');
  const key=await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveBits']);
  const actual=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:unhex(stored.salt),iterations:stored.iterations,hash:'SHA-256'},key,256));
  const expected=unhex(stored.hash);let different=0;for(let i=0;i<expected.length;i++)different|=actual[i]^expected[i];return different===0;
 }
 return {
  identify,
  async session(request){const id=await identify(request);return json({authenticated:Boolean(id)},id?200:401);},
  async login(request){
   if(!originOK(request))return json({error:'invalid_origin'},403);
   if(!db||!env.RAIKO_PIN_VERIFIER||!env.RAIKO_WORKSPACE_ID)return json({error:'login_unavailable'},503);
   if(Number(request.headers.get('content-length')||0)>2048)return json({error:'invalid_pin'},400);
   let body='';if(request.body){const reader=request.body.getReader();const decoder=new TextDecoder();let size=0;while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>2048){await reader.cancel();return json({error:'invalid_pin'},400);}body+=decoder.decode(part.value,{stream:true});}body+=decoder.decode();}
   const ip=request.headers.get('cf-connecting-ip')||'unavailable';const bucket='ip:'+await digest(env.RAIKO_PIN_VERIFIER+':'+ip);
   let wait=await reserve(bucket,5);if(!wait)wait=await reserve('global',30);
   if(wait)return json({error:'too_many_attempts',retryAfter:wait},429,{'Retry-After':String(wait)});
   let pin;try{pin=JSON.parse(body).pin;}catch{return json({error:'invalid_pin'},400);}
   if(!await verify(pin))return json({error:'incorrect_pin'},401);
   const t=now(),token=hex(crypto.getRandomValues(new Uint8Array(32)));
   await db.prepare('INSERT INTO pin_sessions (token_hash,expires_at,created_at) VALUES (?, ?, ?)').bind(await digest(token),t+LIFETIME,t).run();
   await db.prepare('DELETE FROM pin_attempts WHERE bucket = ?').bind(bucket).run();
   // Bounded tables retain only current sessions and active rate windows.
   await db.prepare('DELETE FROM pin_sessions WHERE expires_at <= ?').bind(t).run();
   await db.prepare('DELETE FROM pin_attempts WHERE expires_at <= ?').bind(t).run();
   return json({ok:true},200,{'Set-Cookie':`${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${LIFETIME}`});
  },
  async logout(request){
   if(!originOK(request))return json({error:'invalid_origin'},403);
   const token=cookie(request);if(token&&db)await db.prepare('DELETE FROM pin_sessions WHERE token_hash = ?').bind(await digest(token)).run();
   return json({ok:true},200,{'Set-Cookie':clearCookie()});
  }
 };
}
export async function guardAsset(request,env){
 const path=new URL(request.url).pathname;
 if(path.startsWith('/api/'))return null;
 const open=new Set(['/login','/login.html','/pin.css','/pin.js','/sw.js','/icons/icon-192.png','/icons/icon-512.png','/icons/maskable-512.png','/robots.txt']);
 if(open.has(path))return null;
 if(await createPinAuth(env).identify(request))return null;
 if(request.headers.get('sec-fetch-dest')==='document'||path==='/'||path==='/index.html')return new Response(null,{status:303,headers:{Location:'/login'+new URL(request.url).search,'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
 return new Response('Unlock your workspace first.',{status:401,headers:{'Cache-Control':'no-store','Content-Type':'text/plain;charset=utf-8'}});
}
