import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {pbkdf2Sync,randomBytes} from 'node:crypto';
import {createPinAuth,guardAsset} from '../shared/pin-auth.mjs';
import {createSyncApi} from '../shared/sync-api.mjs';
import {defaults} from '../public/core.mjs';
function fixture(){
 const sql=new DatabaseSync(':memory:');sql.exec('CREATE TABLE pin_sessions(token_hash TEXT PRIMARY KEY,expires_at INTEGER NOT NULL,created_at INTEGER NOT NULL);CREATE TABLE pin_attempts(bucket TEXT PRIMARY KEY,failures INTEGER NOT NULL,expires_at INTEGER NOT NULL);CREATE TABLE workspaces(user_id TEXT PRIMARY KEY,state_json TEXT NOT NULL,revision INTEGER NOT NULL,updated_at TEXT NOT NULL);');
 const DB={prepare(query){return {bind(...args){return {async first(){return sql.prepare(query).get(...args)||null;},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};}};}};
 const salt=randomBytes(16),pin='4279';const env={DB,RAIKO_WORKSPACE_ID:'existing-owner-key',RAIKO_PIN_VERIFIER:JSON.stringify({salt:salt.toString('hex'),hash:pbkdf2Sync(pin,salt,100000,32,'sha256').toString('hex'),iterations:100000})};
 let time=1000;const auth=createPinAuth(env,{now:()=>time});
 const request=(path,{cookie='',pin:code=pin,origin='https://raiko.test',method='POST',ip='test-ip'}={})=>new Request('https://raiko.test'+path,{method,headers:{Origin:origin,'Content-Type':'application/json','X-Raiko-Auth':'1',Cookie:cookie,'CF-Connecting-IP':ip},...(method==='POST'?{body:JSON.stringify({pin:code})}:{})});
 return {sql,env,auth,request,advance:seconds=>time+=seconds};
}
const sessionCookie=response=>response.headers.get('set-cookie').split(';')[0];
test('correct PIN creates an opaque HttpOnly session; shared records stay under the original workspace key',async()=>{
 const f=fixture(),response=await f.auth.login(f.request('/api/auth/login'));
 assert.equal(response.status,200);const header=response.headers.get('set-cookie');assert(header.includes('HttpOnly'));assert(header.includes('Secure'));assert(header.includes('SameSite=Lax'));assert(!header.includes('4279'));
 const cookie=sessionCookie(response);assert.equal(await f.auth.identify(f.request('/',{cookie,method:'GET'})),'existing-owner-key');
 const stored=f.sql.prepare('SELECT token_hash FROM pin_sessions').get();assert(!cookie.includes(stored.token_hash));
});
test('wrong PIN and spoofed ChatGPT identity cannot read or write the workspace',async()=>{
 const f=fixture();assert.equal((await f.auth.login(f.request('/api/auth/login',{pin:'0000'}))).status,401);
 const spoof=new Request('https://raiko.test/api/sync',{headers:{'oai-authenticated-user-id':'existing-owner-key'}});
 const api=createSyncApi(f.env.DB,{identify:f.auth.identify});assert.equal((await api.get(spoof)).status,401);
 assert.equal((await f.auth.session(f.request('/api/auth/session',{method:'GET'}))).status,401);
});
test('parallel wrong guesses are limited and the time window eventually resets',async()=>{
 const f=fixture();const replies=await Promise.all(Array.from({length:8},()=>f.auth.login(f.request('/api/auth/login',{pin:'0000'}))));
 assert.equal(replies.filter(r=>r.status===401).length,5);assert.equal(replies.filter(r=>r.status===429).length,3);
 assert.equal((await f.auth.login(f.request('/api/auth/login'))).status,429);f.advance(901);assert.equal((await f.auth.login(f.request('/api/auth/login'))).status,200);
});
test('login rejects cross-origin requests and invalid PIN lengths',async()=>{
 const f=fixture();assert.equal((await f.auth.login(f.request('/api/auth/login',{origin:'https://other.test'}))).status,403);
 assert.equal((await f.auth.login(f.request('/api/auth/login',{pin:'42790'}))).status,401);
});
test('logout revokes the session server-side and sessions expire after twelve hours',async()=>{
 const f=fixture(),cookie=sessionCookie(await f.auth.login(f.request('/api/auth/login')));
 assert.equal((await f.auth.logout(f.request('/api/auth/logout',{cookie}))).status,200);assert.equal(await f.auth.identify(f.request('/',{cookie,method:'GET'})),null);
 const next=sessionCookie(await f.auth.login(f.request('/api/auth/login')));f.advance(12*3600+1);assert.equal(await f.auth.identify(f.request('/',{cookie:next,method:'GET'})),null);
});
test('direct dashboard assets require a session while the PIN page is reachable without one',async()=>{
 const f=fixture();const root=await guardAsset(f.request('/?source=android-synced',{method:'GET'}),f.env);assert.equal(root.status,303);assert.equal(root.headers.get('location'),'/login?source=android-synced');
 assert.equal(await guardAsset(f.request('/login',{method:'GET'}),f.env),null);assert.equal((await guardAsset(f.request('/app.js',{method:'GET'}),f.env)).status,401);
 const cookie=sessionCookie(await createPinAuth(f.env).login(f.request('/api/auth/login')));assert.equal(await guardAsset(f.request('/',{cookie,method:'GET'}),f.env),null);
});
test('two PIN sessions sync the same preserved workspace with no ChatGPT identity',async()=>{
 const f=fixture(),state=defaults();state.earnings=[{id:'existing-reel',date:'2026-10-14',title:'Existing edit',type:'Reel',ratePaise:50000,payment:'Pending',client:'Sample'}];
 f.sql.prepare('INSERT INTO workspaces VALUES (?, ?, 1, ?)').run(f.env.RAIKO_WORKSPACE_ID,JSON.stringify(state),'2026-10-18');
 const a=sessionCookie(await f.auth.login(f.request('/api/auth/login',{ip:'phone'}))),b=sessionCookie(await f.auth.login(f.request('/api/auth/login',{ip:'computer'})));
 const api=createSyncApi(f.env.DB,{identify:f.auth.identify});
 for(const cookie of [a,b]){const r=await api.get(f.request('/api/sync',{cookie,method:'GET'}));assert.equal(r.status,200);assert.equal((await r.json()).state.earnings[0].ratePaise,50000);}
});
