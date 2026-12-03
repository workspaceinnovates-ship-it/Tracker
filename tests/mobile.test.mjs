import test from 'node:test';
import assert from 'node:assert/strict';
const handlers={},swHandlers={},nodes=new Map(),routes=['overview','planner','earnings','more'];let registerArgs,updates=0,reloads=0,formOpen=false,prompted=0;
function classes(){const values=new Set();return {add:v=>values.add(v),remove:v=>values.delete(v),toggle:(v,b)=>b?values.add(v):values.delete(v),contains:v=>values.has(v)};}
function node(key){if(!nodes.has(key))nodes.set(key,{innerHTML:'',textContent:'',hidden:false,open:false,classList:classes(),dataset:{},addEventListener(){},setAttribute(){},removeAttribute(){},showModal(){this.open=true;},close(){this.open=false;}});return nodes.get(key);}
const dock=routes.map(v=>Object.assign(node('dock-'+v),{dataset:{phoneRoute:v}}));
globalThis.location={origin:'https://raiko-mnc-roadmap.workspaceinnovates.chatgpt.site',hash:'#overview',search:''};
const registration={active:{},waiting:null,installing:null,addEventListener(){}};
const navigatorMock={onLine:true,userAgent:'Android Chrome',serviceWorker:{controller:{},async register(...args){registerArgs=args;return registration;},addEventListener:(n,f)=>swHandlers[n]=f,ready:Promise.resolve()}};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:navigatorMock});
globalThis.window={matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener:(n,f)=>handlers[n]=f,location:{reload(){reloads++;}}};
globalThis.document={readyState:'loading',body:{insertAdjacentHTML(_where,html){node('inserted').innerHTML=html;}},documentElement:{classList:classes()},querySelector:s=>s==='#modal[open]'?(formOpen?{}:null):node(s),querySelectorAll:()=>dock,addEventListener:(n,f)=>handlers['document-'+n]=f};
await import('../public/mobile.js');
const click=action=>handlers['document-click']({target:{closest:()=>({dataset:{mobileAction:action}})}});
test('phone navigation renders and highlights the current section',()=>{assert(node('inserted').innerHTML.includes('Phone navigation'));assert(dock[0].classList.contains('active'));location.hash='#earnings';handlers.hashchange();assert(dock[2].classList.contains('active'));assert(!dock[0].classList.contains('active'));click('more');assert(node('#phone-panel').innerHTML.includes('Application readiness'));});
test('installation uses a captured browser prompt only after an explicit tap',async()=>{handlers.beforeinstallprompt({preventDefault(){},async prompt(){prompted++;},userChoice:Promise.resolve({outcome:'accepted'})});assert.equal(prompted,0);click('install');await new Promise(r=>setTimeout(r,0));assert.equal(prompted,1);});
test('transfer guidance explains moving records and retaining original video files',()=>{click('transfer');const html=node('#phone-panel').innerHTML;assert(html.includes('JSON'));assert(html.includes('Attached video files stay on the original device'));});
test('PIN mode does not register an offline worker and explains online unlocking',async()=>{handlers.load();await new Promise(r=>setTimeout(r,0));assert.equal(registerArgs,undefined);click('setup');assert(node('#phone-panel').innerHTML.includes('Internet needed to unlock'));});
test('manual refresh protects an open form before reloading',async()=>{formOpen=true;click('update');await new Promise(r=>setTimeout(r,0));assert.equal(reloads,0);formOpen=false;click('update');await new Promise(r=>setTimeout(r,0));assert.equal(reloads,1);});
test('offline status follows connectivity without deleting local data',()=>{navigatorMock.onLine=false;handlers.offline();assert.equal(node('#connection-status').hidden,false);navigatorMock.onLine=true;handlers.online();assert.equal(node('#connection-status').hidden,true);});
