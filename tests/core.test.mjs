import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,forecast,weekly,dayIndex,addDays,dateKey,validateState,TOPICS,PROJECTS,CHECKS,completedHours,migrateRoutine} from '../public/core.mjs';
test('default plan fits March with correct total effort and actual day pattern',()=>{
 const s=defaults(),f=forecast(s,'2026-10-18');
 assert.equal(weekly(s),15.75);assert.equal(f.start,'2026-10-19');assert.equal(f.remaining,276);
 assert.equal(f.finish,'2027-03-22');assert.equal(f.delta,9);assert.equal(f.milestones.length,8);
 assert.equal(f.milestones.find(m=>m.id==='clip').date,'2026-12-20');
 assert.equal(TOPICS.reduce((n,g)=>n+g[3].reduce((n,t)=>n+t[2],0),0),148);
 assert.equal(PROJECTS.reduce((n,p)=>n+p.steps.reduce((n,t)=>n+t[2],0),0),88);
});
test('fewer hours or higher buffer delay the forecast',()=>{
 const s=defaults(),base=forecast(s,'2026-10-18').finish;
 s.settings.hours=s.settings.hours.map(h=>h/2);assert(forecast(s,'2026-10-18').finish>base);
 s.settings=defaults().settings;s.settings.buffer=40;assert(forecast(s,'2026-10-18').finish>base);
});
test('zero availability produces no false dates and all-complete needs no hours',()=>{
 const s=defaults();s.settings.hours.fill(0);let f=forecast(s,'2026-10-18');assert.equal(f.finish,null);assert.equal(f.capacity,0);
 for(const t of TOPICS.flatMap(g=>g[3]))s.topics[t[0]]='confident';
 for(const p of PROJECTS)for(const t of p.steps)s.steps[p.id+'-'+t[0]]=true;
 for(const c of CHECKS.flatMap(g=>g[2]))s.checks[c[0]]=true;
 f=forecast(s,'2026-10-18');assert.equal(f.remaining,0);assert.equal(f.finish,'2026-10-19');
});
test('mastery and project completion reduce remaining work; time logs do not',()=>{
 const s=defaults(),base=forecast(s,'2026-10-18');
 s.topics.syntax='practicing';assert.equal(completedHours(s,'dsa'),3);
 s.topics.syntax='confident';assert.equal(completedHours(s,'dsa'),6);
 s.steps['flow-learn']=true;const f=forecast(s,'2026-10-18');assert(f.finish<=base.finish);assert.equal(f.remaining,258);
 s.sessions.push({id:'1',date:'2026-10-18',minutes:120,track:'dsa',note:'practice'});assert.equal(forecast(s,'2026-10-18').remaining,258);
});
test('actual weekday capacity and the later of start/today determine milestones',()=>{
 const s=defaults();s.settings.hours=[0,0,0,0,0,8,0];s.settings.buffer=0;
 const f=forecast(s,'2026-12-01');assert.equal(f.start,'2026-12-01');
 for(const m of f.milestones)assert.equal(dayIndex(m.date),5);
});
test('target changes alter slack without moving work; past target is flagged',()=>{
 const s=defaults(),f=forecast(s,'2026-10-18');s.settings.target='2027-02-01';const shorter=forecast(s,'2026-10-18');
 assert.equal(shorter.finish,f.finish);assert(shorter.delta<0);
 const past=forecast(s,'2027-04-01');assert.equal(past.capacity,0);assert(past.delta<0);
});
test('calendar arithmetic handles year, leap day and India timezone boundary',()=>{
 assert.equal(addDays('2026-12-31',1),'2027-01-01');assert.equal(addDays('2028-02-28',1),'2028-02-29');
 assert.equal(dateKey(new Date('2026-10-18T19:00:00Z')),'2026-10-19');
});
test('work and gym routine updates old hours once and preserves all study progress',()=>{
 const old=defaults();delete old.routineRevision;old.settings.hours=[2,2,2,2,2,4,2];
 old.topics.syntax='confident';old.steps['clip-scope']=true;old.checks.sql=true;
 old.sessions=[{id:'saved-session',date:'2026-10-18',minutes:45,track:'dsa',note:'Keep me'}];
 const updated=migrateRoutine(old);assert.equal(weekly(updated),15.75);assert.equal(updated.routineRevision,2);
 assert.equal(updated.topics.syntax,'confident');assert.equal(updated.steps['clip-scope'],true);assert.equal(updated.checks.sql,true);assert.equal(updated.sessions[0].note,'Keep me');
 updated.settings.hours.fill(1);assert.equal(weekly(migrateRoutine(updated)),7);
});
test('backup validation preserves valid work and removes malformed or executable inputs',()=>{
 const s=defaults();s.topics.syntax='confident';s.steps['clip-scope']=true;s.checks.sql=true;
 s.sessions=[{id:'x',date:'2026-10-18',minutes:45,track:'dsa',note:'hello'}];
 s.problems=[{id:'p',title:'Two sum',date:'2026-10-18',difficulty:'Easy',reviews:'bad',lastReviewed:'not-a-date'}];
 s.links.clip='javascript:alert(1)';s.topics.refs='bad';const clean=validateState(JSON.parse(JSON.stringify(s)));
 assert.equal(clean.topics.syntax,'confident');assert.equal(clean.topics.refs,undefined);assert.equal(clean.links.clip,undefined);
 assert.equal(clean.problems[0].reviews,0);assert.equal(clean.problems[0].lastReviewed,undefined);assert.equal(clean.sessions.length,1);
 assert.equal(clean.steps['clip-scope'],true);assert.equal(clean.checks.sql,true);
 for(const bad of [{...s,version:99},{...s,settings:{...s.settings,hours:[-1,2,2,2,2,2,2]}},{...s,settings:{...s.settings,target:'2026-01-01'}},{...s,settings:{...s.settings,start:'2026-02-31'}}])assert.throws(()=>validateState(bad));
});
