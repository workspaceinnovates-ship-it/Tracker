import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
const sw=await fs.readFile(new URL('../public/sw.js',import.meta.url),'utf8');
test('security transition clears only old shell caches and unregisters the worker',async()=>{
 const handlers={},deleted=[];let skipped=false,claimed=false,unregistered=false;
 vm.runInNewContext(sw,{caches:{keys:async()=>['raiko-shell-old','unrelated-cache'],delete:async key=>deleted.push(key)},self:{addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>skipped=true,clients:{claim:async()=>claimed=true},registration:{unregister:async()=>unregistered=true}}});
 for(const phase of ['install','activate']){let promise;handlers[phase]({waitUntil:p=>promise=p});await promise;}
 assert.deepEqual(deleted,['raiko-shell-old']);assert(skipped&&claimed&&unregistered);assert(!handlers.fetch);
});
test('dashboard boots only after a server session check, with no app script loaded directly',async()=>{
 const html=await fs.readFile(new URL('../public/index.html',import.meta.url),'utf8'),boot=await fs.readFile(new URL('../public/boot.mjs',import.meta.url),'utf8');
 assert(html.includes('/boot.mjs'));assert(!html.includes('src="/app.js'));assert(boot.includes('/api/auth/session'));assert(boot.includes('if(await allowed())'));
});
