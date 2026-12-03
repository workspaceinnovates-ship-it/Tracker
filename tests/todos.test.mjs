import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {defaults,validateState,dateKey,addDays,fmtDate} from '../public/core.mjs';
import {DAILY_ROUTINE,normalizeDaily,checkDailyTask,addDailyTask,tasksForDay,dailyProgress} from '../public/todos-core.mjs';
import {dailyCard,todosView} from '../public/todos.mjs';
const day='2026-10-20';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const helpers={esc,icon:name=>`<svg data-icon="${name}"></svg>`,fmtDate,addDays,header:(a,b,c)=>`<h1>${b}</h1><p>${c}</p>`};
test('a fresh checklist follows the agreed gym, editing, study and sleep routine',()=>{
 const tasks=tasksForDay(defaults(),day);
 assert.equal(tasks.length,9);assert(tasks.every(task=>!task.done));
 assert.equal(tasks.find(task=>task.id==='gym').time,'8:00–10:30 AM');
 assert.equal(tasks.find(task=>task.id==='editing').time,'11:00 AM–7:00 PM');
 assert.equal(tasks.find(task=>task.id==='study').time,'8:00–9:15 PM');
 assert.equal(tasks.find(task=>task.id==='sleep').time,'10:30 PM');
});
test('checking and undoing a task survives serialization without creating earnings or study minutes',()=>{
 let state=defaults();state=checkDailyTask(state,{date:day,id:'reel-one',done:true},day);
 const restored=validateState(JSON.parse(JSON.stringify(state)));
 assert.equal(dailyProgress(restored,day).done,1);assert.equal(restored.earnings.length,0);assert.equal(restored.sessions.length,0);
 state=checkDailyTask(restored,{date:day,id:'reel-one',done:false},day);
 assert.equal(dailyProgress(state,day).done,0);assert.equal(state.daily.checks[day+'/reel-one'],false);
});
test('India midnight starts an unchecked day while preserving the previous day',()=>{
 const before=dateKey(new Date('2026-10-20T18:29:59Z')),after=dateKey(new Date('2026-10-20T18:30:00Z'));
 assert.equal(before,day);assert.equal(after,'2026-10-21');
 const state=checkDailyTask(defaults(),{date:before,id:'gym',done:true},before);
 assert.equal(dailyProgress(state,before).done,1);assert.equal(dailyProgress(state,after).done,0);
});
test('custom tasks belong to their selected day and retain independent completion',()=>{
 let state=addDailyTask(defaults(),{id:'revision-one',date:day,title:'Send Scalebucks revision',time:'17:30'});
 state=checkDailyTask(state,{date:day,id:'revision-one',done:true,custom:true},day);
 const restored=validateState(JSON.parse(JSON.stringify(state)));
 assert.equal(tasksForDay(restored,day).at(-1).title,'Send Scalebucks revision');
 assert.equal(dailyProgress(restored,day).done,1);assert.equal(tasksForDay(restored,addDays(day,1)).length,9);
 assert.throws(()=>addDailyTask(restored,{id:'revision-one',date:day,title:'Duplicate'}));
});
test('future completion, invalid dates, empty titles and invalid task times are rejected',()=>{
 assert.throws(()=>checkDailyTask(defaults(),{date:'2026-10-21',id:'gym',done:true},day));
 assert.throws(()=>checkDailyTask(defaults(),{date:'2026-02-30',id:'gym',done:true},day));
 assert.throws(()=>checkDailyTask(defaults(),{date:day,id:'unknown',done:true},day));
 for(const task of [{title:' '},{title:'Task',time:'25:00'},{title:'Task',date:'2026-02-30'}])assert.throws(()=>addDailyTask(defaults(),{id:'one',date:day,...task}));
});
test('old backups receive an empty daily checklist and retain all existing data',()=>{
 const old=defaults();delete old.daily;old.note='Keep my reflection';old.steps['clip-scope']=true;
 const state=validateState(old);assert.deepEqual(state.daily,{checks:{},tasks:[],disabled:{}});
 assert.equal(state.note,old.note);assert.equal(state.steps['clip-scope'],true);
});
test('habit selection preserves stored ticks and changes only checklist visibility',()=>{
 const state=checkDailyTask(defaults(),{date:day,id:'morning',done:true},day);
 state.daily.disabled.morning=true;
 const restored=validateState(state);assert.equal(tasksForDay(restored,day).length,8);
 assert.equal(restored.daily.checks[day+'/morning'],true);assert.equal(restored.settings.hours[0],2.25);
 restored.daily.disabled.morning=false;assert.equal(tasksForDay(restored,day).find(t=>t.id==='morning').done,true);
});
test('task names are rendered as text, and actual earnings are distinct from daily goals',()=>{
 const state=addDailyTask(defaults(),{id:'custom',date:day,title:'<img src=x onerror=alert(1)>'});
 state.earnings=[{id:'one',date:day,type:'Reel',ratePaise:50000}];
 const html=todosView(state,day,day,helpers);
 assert(html.includes('&lt;img src=x onerror=alert(1)&gt;'));assert(!html.includes('<img src=x'));
 assert(html.includes('₹500'));assert(html.includes('₹1,000 planned'));assert(html.includes('Record a reel / edit'));
 assert(html.includes('Log actual minutes'));assert(html.includes('25-minute minimum'));
});
test('all tasks disabled yields an accessible empty state; malformed persisted tasks are ignored',()=>{
 const state=defaults();state.daily.disabled=Object.fromEntries(DAILY_ROUTINE.map(t=>[t.id,true]));
 assert.deepEqual(dailyProgress(state,day),{done:0,total:0,percent:0});assert(dailyCard(state,day,day,helpers).includes('Add a task'));
 const clean=normalizeDaily({checks:{'2026-02-30/gym':true,[day+'/gym']:true,[day+'/unknown']:true},tasks:[{id:'bad',date:day,title:''}],disabled:{unknown:true}});
 assert.deepEqual(clean.checks,{[day+'/gym']:true});assert.equal(clean.tasks.length,0);assert.deepEqual(clean.disabled,{});
});
test('server and browser validators use identical daily schemas',async()=>{
 assert.equal(await readFile(new URL('../public/todos-core.mjs',import.meta.url),'utf8'),await readFile(new URL('../shared/todos-core.mjs',import.meta.url),'utf8'));
});
