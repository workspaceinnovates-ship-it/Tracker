import test from 'node:test';
import assert from 'node:assert/strict';
import {KEY,dateKey,addDays,defaults} from '../public/core.mjs';
import {makeCSV} from '../public/earnings-core.mjs';
// DOM-free smoke tests exercise the actual app event handlers and rendered views.
const events={},windowEvents={},items=new Map();
function element(){return {innerHTML:'',textContent:'',listeners:{},classList:{add(){},remove(){},toggle(){}},addEventListener(n,f){this.listeners[n]=f;},showModal(){this.open=true;},close(){this.open=false;this.listeners.close?.();}};}
const elements={'#app':element(),'#modal':element(),'#toast':element()};
globalThis.document={querySelector:s=>elements[s]||null,addEventListener:(n,f)=>events[n]=f};
globalThis.localStorage={getItem:k=>items.get(k)||null,setItem:(k,v)=>items.set(k,v)};
globalThis.location={hash:'#overview'};
globalThis.window={addEventListener:(n,f)=>windowEvents[n]=f,scrollTo(){}};
globalThis.FormData=class{constructor(form){this.data=form.data;}get(k){return this.data[k]??'';}getAll(k){return this.data[k]||[];}};
await import('../public/app.js');
function change(dataset,value,checked){events.change({target:{dataset,value,checked}});}
function click(dataset){events.click({target:{closest:()=>({dataset})}});}
function submit(id,data){events.submit({preventDefault(){},target:{id,data}});}
test('rollover deferred by an open form refreshes on close and preserves past ticks',()=>{
 const RealDate=globalThis.Date;let clock='2026-10-20T18:29:59Z';
 globalThis.Date=class extends RealDate{constructor(...args){super(...(args.length?args:[clock]));}static now(){return new RealDate(clock).getTime();}};
 try{
  elements['#modal'].close();location.hash='#todos';windowEvents.focus();windowEvents.hashchange();
  change({todoCheck:'gym',todoDate:'2026-10-20'},'',true);
  elements['#modal'].showModal();clock='2026-10-20T18:30:00Z';windowEvents.focus();
  assert(elements['#app'].innerHTML.includes('value="2026-10-20"'));
  elements['#modal'].close();
  assert(elements['#app'].innerHTML.includes('value="2026-10-21"'));
  assert.equal(JSON.parse(items.get(KEY)).daily.checks['2026-10-20/gym'],true);
  assert(!JSON.parse(items.get(KEY)).daily.checks['2026-10-21/gym']);
  clock='2026-10-22T05:00:00Z';windowEvents.focus();
  assert(elements['#app'].innerHTML.includes('Thursday, 22 October 2026'));
  click({todoDay:'2026-10-20'});assert(elements['#app'].innerHTML.includes('Viewing a past day'));
  location.hash='#overview';windowEvents.hashchange();location.hash='#todos';windowEvents.hashchange();
  assert(elements['#app'].innerHTML.includes('value="2026-10-22"'));
 }finally{globalThis.Date=RealDate;windowEvents.focus();}
});
test('all nine views and six company detail views render without exceptions',()=>{
 for(const route of ['overview','planner','todos','reports','dsa','projects','companies','readiness','earnings',...['samsung','google','nvidia','microsoft','amazon','zomato'].map(c=>'companies/'+c)]){
  location.hash='#'+route;windowEvents.hashchange();const html=elements['#app'].innerHTML;
  assert(html.includes('id="main"'));assert(!html.includes('undefined'));assert(!html.includes('NaN'));
 }
});
test('daily checklist ticks save and uncheck through the real event handler without booking income',()=>{
 const day=dateKey(new Date());location.hash='#todos';windowEvents.hashchange();
 const before=JSON.parse(items.get(KEY)||JSON.stringify(defaults()));
 change({todoCheck:'reel-one',todoDate:day},'',true);
 let saved=JSON.parse(items.get(KEY));assert.equal(saved.daily.checks[day+'/reel-one'],true);
 assert.deepEqual(saved.earnings,before.earnings);assert.deepEqual(saved.sessions,before.sessions);
 change({todoCheck:'reel-one',todoDate:day},'',false);saved=JSON.parse(items.get(KEY));
 assert.equal(saved.daily.checks[day+'/reel-one'],false);
});
test('daily history, custom task submission, completion, deletion and habit preferences persist',()=>{
 const day=dateKey(new Date()),past=addDays(day,-1);
 click({todoDay:past});assert(elements['#app'].innerHTML.includes('value="'+past+'"'));
 submit('todo-task-form',{date:past,title:'Send <client> revision',time:'18:00'});
 let saved=JSON.parse(items.get(KEY)),task=saved.daily.tasks.at(-1);assert.equal(task.date,past);
 assert(elements['#app'].innerHTML.includes('Send &lt;client&gt; revision'));
 change({todoCheck:task.id,todoDate:past,todoCustom:'true'},'',true);
 assert.equal(JSON.parse(items.get(KEY)).daily.tasks.at(-1).done,true);
 click({todoDelete:task.id});assert(!JSON.parse(items.get(KEY)).daily.tasks.some(t=>t.id===task.id));
 submit('todo-routine-form',{routine:['gym','editing','reel-one','reel-two','study','phone','sleep','wake']});
 saved=JSON.parse(items.get(KEY));assert.equal(saved.daily.disabled.morning,true);
 click({todoDay:day});assert(elements['#app'].innerHTML.includes('max="'+day+'"'));
});
test('topic, project, checklist and company task controls persist their changes',()=>{
 location.hash='#dsa';change({topic:'syntax'},'confident');
 change({step:'clip-scope'},'',true);change({check:'sql'},'',true);change({companyCheck:'google-0'},'',true);
 const s=JSON.parse(items.get(KEY));assert.equal(s.topics.syntax,'confident');assert.equal(s.steps['clip-scope'],true);assert.equal(s.checks.sql,true);assert.equal(s.companyChecks['google-0'],true);
});
test('actual study and problem forms add records; delete and review actions work',()=>{
 submit('session-form',{date:'2026-10-17',minutes:'45',track:'dsa',note:'Reviewed arrays'});
 submit('problem-form',{date:'2026-10-17',title:'Two sum',difficulty:'Easy',pattern:'Hash map'});
 let s=JSON.parse(items.get(KEY));assert.equal(s.sessions.length,1);assert.equal(s.sessions[0].minutes,45);assert.equal(s.problems.length,1);
 click({review:s.problems[0].id});s=JSON.parse(items.get(KEY));assert.equal(s.problems[0].reviews,1);
 click({deleteSession:s.sessions[0].id});click({deleteProblem:s.problems[0].id});
 s=JSON.parse(items.get(KEY));assert.equal(s.sessions.length,0);assert.equal(s.problems.length,0);
});
test('plan changes save, recalculate and keep prior progress',()=>{
 submit('settings-form',{start:'2026-10-19',target:'2027-03-31',h0:'1',h1:'1',h2:'1',h3:'1',h4:'1',h5:'2',h6:'1',buffer:'15'});
 const s=JSON.parse(items.get(KEY));assert.equal(s.settings.hours.reduce((a,b)=>a+b,0),8);assert.equal(s.topics.syntax,'confident');
 location.hash='#overview';windowEvents.hashchange();assert(elements['#app'].innerHTML.includes('days beyond your target'));
});
test('planner renders protected work, gym and study windows with reminder guidance',()=>{
 location.hash='#planner';windowEvents.hashchange();const html=elements['#app'].innerHTML;
 for(const value of ['8:00–10:30 AM','11:00 AM–7:00 PM','6:30–7:30 AM','8:00–9:15 PM','2 reels × ₹500','around 8 PM IST','25 minutes'])assert(html.includes(value));
 assert(!html.includes('6-hour workday'));
});
test('applying the daily routine resets only the hour budget and preserves progress',()=>{
 click({action:'apply-routine'});const s=JSON.parse(items.get(KEY));
 assert.equal(s.settings.hours.reduce((a,b)=>a+b,0),15.75);assert.equal(s.topics.syntax,'confident');assert.equal(s.steps['clip-scope'],true);
});

test('earnings submission routes by the form attribute when a named id control shadows form.id',async()=>{
 elements['#earning-save']=element();elements['#earning-form-error']=element();
 const form={id:{value:''},getAttribute:k=>k==='id'?'earnings-entry-form':null,data:{recordId:'',files:[],type:'Reel',title:'',date:'2026-10-14',rate:'500',payment:'Pending',client:'Scalebucks',link:'https://drive.google.com/file/d/1dB1tey6S8LkmkMK8mYOuEueKupd3cMB3/view?usp=drive_link',notes:''}};
 await events.submit({preventDefault(){},target:form});
 const s=JSON.parse(items.get(KEY));assert.equal(s.earnings.length,1);assert.equal(s.earnings[0].client,'Scalebucks');assert.equal(s.earnings[0].date,'2026-10-14');assert.equal(s.earnings[0].ratePaise,50000);
 form.data.recordId=s.earnings[0].id;form.data.title='Scalebucks reel updated';
 await events.submit({preventDefault(){},target:form});
 const edited=JSON.parse(items.get(KEY));assert.equal(edited.earnings.length,1);assert.equal(edited.earnings[0].title,'Scalebucks reel updated');
 const csv=makeCSV(edited.earnings);assert(csv.includes('Scalebucks'));assert(csv.includes('2026-10-14'));assert(csv.includes('"Total earnings (INR)","500"'));assert(csv.includes('"Total reels","1"'));
});
test('prefilled links use safe recordId fields and reopen an existing video without duplicates',()=>{
 const query=new URLSearchParams({client:'Scalebucks',date:'2026-10-14',type:'Reel',rate:'500',link:'https://drive.google.com/file/d/1dB1tey6S8LkmkMK8mYOuEueKupd3cMB3/view?usp=drive_link'});
 location.hash='#earnings/new?'+query;windowEvents.hashchange();const html=elements['#modal'].innerHTML;
 assert(html.includes('name="recordId"'));assert(!html.includes('name="id"'));assert(html.includes('Scalebucks'));assert(html.includes('2026-10-14'));assert(html.includes('Save changes'));assert.equal(JSON.parse(items.get(KEY)).earnings.length,1);
});
test('weekly report controls show the exact early-download date and preserve completed-week history',()=>{
 const day=dateKey(new Date());
 submit('settings-form',{start:day,target:addDays(day,42),h0:'1',h1:'1',h2:'1',h3:'1',h4:'1',h5:'1',h6:'1',buffer:'15'});
 location.hash='#reports';windowEvents.hashchange();click({reportDownload:'png',reportWeek:'0'});
 assert(elements['#toast'].textContent.includes('Tracker Update Sheet can be downloaded on'));
 assert(elements['#toast'].textContent.includes(new Date(addDays(day,7)+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})));
 submit('settings-form',{start:addDays(day,-14),target:addDays(day,42),h0:'1',h1:'1',h2:'1',h3:'1',h4:'1',h5:'1',h6:'1',buffer:'15'});
 click({reportShift:'-1'});assert(elements['#app'].innerHTML.includes('Ready to download'));
 click({reportCurrent:'true'});assert(elements['#app'].innerHTML.includes('Download locked'));
});
