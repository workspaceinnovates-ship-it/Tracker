import {normalizeDaily} from './todos-core.mjs?v=20261020-reports1';
import {normalizeRecords,DEFAULT_REPORT,normalizeReport} from './earnings-core.mjs?v=20261018-pin1';
export const KEY = 'raiko-roadmap-v1';
export const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
export const TRACKS = {dsa:{name:'C++ & DSA',share:.5,color:'#4f63e6'},projects:{name:'Projects',share:.3,color:'#c18045'},readiness:{name:'CS & career',share:.2,color:'#46917d'}};
export const TOPICS = [
 ['cpp','C++ foundations',28,[['syntax','Syntax, loops & functions',6],['refs','Pointers, references & memory',8],['oop','Classes, OOP & RAII basics',7],['stl','STL containers & complexity',7]]],
 ['arrays','Core problem patterns',32,[['arrays','Arrays & strings',8],['hash','Hashing & frequency maps',7],['pointers','Two pointers & sliding window',8],['search','Sorting & binary search',9]]],
 ['linear','Recursive & linear structures',24,[['recursion','Recursion & backtracking',9],['linked','Linked lists',7],['stack','Stacks & queues',8]]],
 ['nonlinear','Trees, heaps & graphs',36,[['tree','Binary trees & BSTs',12],['heap','Heaps & greedy patterns',9],['graph','Graph traversal & shortest paths',15]]],
 ['revision','Interview problem solving',28,[['dp','Dynamic programming basics',12],['revision','Spaced revision & error notebook',8],['timed','Timed coding & explanation',8]]]
];
export const PROJECTS = [
 {id:'clip',name:'ClipIndex',subtitle:'A C++ search tool for a real editing problem',type:'01 / C++ SYSTEMS',hours:36,desc:'Index clip metadata from CSV, search by tags and duration, and save an index. Use your editing experience to explain the problem and the engineering choices.',stack:['C++17','STL','CMake','CSV'],steps:[['scope','Scope, sample data & CLI commands',4],['schema','Design clip model & CSV parser',6],['index','Implement tag index & search',9],['persist','Save, reload & validate input',6],['test','Tests, edge cases & benchmark',7],['demo','README, demo & trade-off notes',4]],proof:'Evidence: reproducible tests, sample dataset, a measured search benchmark, and a 2-minute demo. Report only measurements you actually ran.',links:true},
 {id:'flow',name:'EditFlow',subtitle:'A focused full-stack revision tracker',type:'02 / PRODUCT ENGINEERING',hours:52,desc:'Build one complete workflow: client creates a brief, editor updates a revision, and the client tracks status. Keep the scope to a small, dependable product.',stack:['React','Node.js','PostgreSQL','REST'],steps:[['learn','JavaScript, HTTP & SQL foundations',12],['design','Wireframe, schema & API contract',5],['crud','Briefs, revision CRUD & filters',10],['auth','Authentication & per-user authorization',8],['quality','Validation, API tests & error states',7],['ship','Deploy, CI, demo & architecture notes',10]],proof:'Evidence: working deployment, demo credentials with sample data, API tests, schema diagram, and a README explaining authorization and trade-offs.'}
];
export const CHECKS = [
 ['cs','CS foundations',[['sql','Write joins, GROUP BY and explain indexes'],['os','Explain processes, threads and memory'],['network','Explain HTTP, TCP and request lifecycle'],['design','Explain OOP and a simple API design']]],
 ['proof','Resume & project evidence',[['resume','One-page resume with truthful impact bullets'],['github','Two pinned repos with clear setup steps'],['demo','Working demos and reproducible tests'],['deepdive','Explain architecture and one hard bug per project']]],
 ['interview','Interview readiness',[['medium','Solve and explain unseen core-pattern problems'],['mocks','Complete 3 timed mock interviews with feedback'],['stories','Prepare 5 STAR stories from editing and projects'],['intro','Practice a 60-second career-transition introduction']]],
 ['apply','Application preparation',[['eligibility','Check degree, batch, score, backlog and experience per job'],['profile','Update LinkedIn, GitHub and resume links'],['pipeline','Create a target list across product firms, MNCs and startups'],['followup','Track applications and review outcomes each week']]]
];
export const COMPANIES = [
 {id:'samsung',name:'Samsung',logo:'/logos/samsung.png',color:'#2d57a1',lane:'Core target · role dependent',role:'Entry-level software / R&D roles',focus:'Strengthen C++ fluency, DSA and CS fundamentals. Add Linux and systems practice only when the role asks for it.',caveat:'Samsung entities and hiring drives can use different batch, branch, percentage and backlog rules. A 2025 graduate with 70–79% must check the actual drive; no blanket eligibility is assumed.',tasks:['Explain C++ memory, STL and OOP trade-offs','Practice arrays, trees and graph problems under time','Match your resume to one specific Samsung entity'],url:'https://research.samsung.com/careers',source:'Samsung Research careers',note:'Official careers directory; preparation priorities are planning recommendations.'},
 {id:'google',name:'Google',logo:'/logos/google.png',color:'#4285f4',lane:'Stretch target',role:'Early-career software engineering',focus:'Prioritize clear problem solving, DSA, correctness and communication. Show depth through a small project you can explain end to end.',caveat:'An early-career label is not a promise of 2025-batch eligibility. Check degree, experience, location and any graduation-year window on each listing. Do not substitute PhD-specific roles for bachelor-level roles.',tasks:['Practice medium DSA problems and explain complexity','Run two live coding mocks without hints','Find a role whose minimum qualifications you meet'],url:'https://www.google.com/about/careers/applications/early-career',source:'Google early-career careers',note:'Official entry point; the tasks are suggested preparation, not a published interview syllabus.'},
 {id:'nvidia',name:'NVIDIA',logo:'/logos/nvidia.png',color:'#648b28',lane:'Specialist stretch',role:'C++ / systems software, where qualified',focus:'After the common foundation, study Linux, debugging, memory and concurrency for systems roles. CUDA is an optional extension only when required by a posting.',caveat:'Many teams expect specialist knowledge. Student internships may require current enrollment, so do not assume a 2025 graduate qualifies. Check new-graduate windows, location and domain requirements.',tasks:['Debug and profile a C++ program on Linux','Explain memory ownership and a concurrency example','Map one job description to specific evidence'],url:'https://www.nvidia.com/en-us/about-nvidia/careers/how-we-hire/',source:'NVIDIA how we hire',note:'Official hiring guidance recommends matching your background to the position; role-specific study here is a recommendation.'},
 {id:'microsoft',name:'Microsoft',logo:'/logos/microsoft.png',color:'#c37b31',lane:'Stretch target',role:'Entry-level software engineering',focus:'Practice coding, testing edge cases, explaining complexity and discussing design decisions. Keep C++ as your interview language if it is your strongest.',caveat:'Read the qualifications on each opening. Degree-equivalent experience options, university-program rules and experience expectations differ by position; a score range alone does not establish eligibility.',tasks:['Code, compile and test solutions under time','Explain data structure choices and edge cases','Practice a project design and customer scenario'],url:'https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing',source:'Microsoft technical interviewing',note:'Official guidance covers problem solving, coding, testing, algorithms and data structures; coverage depends on role.'},
 {id:'amazon',name:'Amazon',logo:'/logos/amazon.png',color:'#bc8035',lane:'Core target · role dependent',role:'SDE I / eligible university openings',focus:'Practice DSA and an online coding assessment. Prepare customer-focused STAR examples and project design discussions alongside coding.',caveat:'University SDE programs can impose specific graduation windows. Check the India listing, required experience and degree criteria. Do not assume a program in another country applies to you.',tasks:['Complete a timed online-assessment practice set','Write STAR stories linked to Leadership Principles','Review OOP, databases and project trade-offs'],url:'https://www.amazon.jobs/content/en-gb/how-we-hire/interview-prep/software-development-topics',source:'Amazon software development interview topics',note:'Official guidance includes coding assessments, CS topics and behavioral preparation.'},
 {id:'zomato',name:'Zomato',logo:'/logos/zomato.png',color:'#c24f5c',lane:'Product target · role dependent',role:'Entry-level product / backend roles',focus:'Use EditFlow to demonstrate APIs, SQL, authorization, debugging and product thinking. Combine this evidence with your DSA foundation.',caveat:'Use Eternal’s careers page to find the relevant Zomato team and actual requirements. Team, experience and location constraints vary. No current fresher opening or fixed interview pattern is assumed.',tasks:['Explain an API, SQL schema and authorization flow','Debug a failing request and discuss reliability','Read an engineering post and relate it to your project'],url:'https://www.eternal.com/careers/',source:'Eternal careers',note:'Official careers entry point for the group; preparation tasks are recommendations, not confirmed hiring criteria.'}
];
export const ROUTINE_HOURS = [2.25,2.25,2.25,2.25,2.25,2.25,2.25];
export function defaults(){return {version:1,routineRevision:2,settings:{start:'2026-10-19',target:'2027-03-31',hours:[...ROUTINE_HOURS],buffer:15},topics:{},steps:{},checks:{},companyChecks:{},links:{},sessions:[],problems:[],earnings:[],earningsReport:{...DEFAULT_REPORT},daily:normalizeDaily(),note:''};}
export function migrateRoutine(o){
 // Update the newly authorized work/gym schedule once, without removing progress.
 const state=validateState(o);
 if(o.routineRevision!==2)state.settings.hours=[...ROUTINE_HOURS];
 return state;
}
export function dateKey(d){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}
export function parseDate(s){return new Date(s+'T12:00:00Z');}
export function addDays(s,n){let d=parseDate(s);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function dayIndex(s){return (parseDate(s).getUTCDay()+6)%7;}
export function weekStart(s){return addDays(s,-dayIndex(s));}
export function daysBetween(a,b){return Math.round((parseDate(b)-parseDate(a))/86400000);}
export function fmtDate(s,year=false){if(!s)return 'Not scheduled';return parseDate(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',...(year?{year:'numeric'}:{})});}
export function weekly(s){return s.settings.hours.reduce((a,b)=>a+b,0);}
export function topicFraction(v){return v==='confident'?1:v==='practicing'?.5:0;}
export function completedHours(s,track){if(track==='dsa')return TOPICS.flatMap(g=>g[3]).reduce((n,t)=>n+t[2]*topicFraction(s.topics[t[0]]),0);if(track==='projects')return PROJECTS.reduce((n,p)=>n+p.steps.reduce((a,t)=>a+(s.steps[p.id+'-'+t[0]]?t[2]:0),0),0);return CHECKS.flatMap(g=>g[2]).filter(c=>s.checks[c[0]]).length*2.5;}
export const TOTALS = {dsa:148,projects:88,readiness:40};
export function forecast(s,today=dateKey(new Date())){
 const start=today>s.settings.start?today:s.settings.start;
 const needs={};const milestones=[];
 let c=0;for(const g of TOPICS){const r=g[3].reduce((n,t)=>n+t[2]*(1-topicFraction(s.topics[t[0]])),0);c+=r;milestones.push({id:g[0],label:g[1],track:'dsa',remaining:c,done:r===0,hours:g[2]});}
 c=0;for(const p of PROJECTS){const r=p.steps.reduce((n,t)=>n+(s.steps[p.id+'-'+t[0]]?0:t[2]),0);c+=r;milestones.push({id:p.id,label:p.name+' shipped',track:'projects',remaining:c,done:r===0,hours:p.hours});}
 needs.readiness=TOTALS.readiness-completedHours(s,'readiness');
 milestones.push({id:'ready',label:'CS & application checklist',track:'readiness',remaining:needs.readiness,done:needs.readiness===0,hours:40});
 const spent={dsa:0,projects:0,readiness:0};
 for(const m of milestones)if(m.remaining===0)m.date=start;
 // Simulate each calendar day using the actual weekly pattern and buffer.
 for(let i=0;i<3653&&milestones.some(m=>!m.date);i++){
  const day=addDays(start,i);const cap=s.settings.hours[dayIndex(day)]*(1-s.settings.buffer/100);
  for(const t of Object.keys(TRACKS))spent[t]+=cap*TRACKS[t].share;
  for(const m of milestones)if(!m.date&&spent[m.track]+1e-8>=m.remaining)m.date=day;
 }
 const dates=milestones.map(m=>m.date);const finish=dates.every(Boolean)?dates.sort().at(-1):null;
 let capacity=0;for(let i=0,n=daysBetween(start,s.settings.target);i<=n&&i<3653;i++)capacity+=s.settings.hours[dayIndex(addDays(start,i))]*(1-s.settings.buffer/100);
 const remaining=Object.keys(TOTALS).reduce((n,t)=>n+TOTALS[t]-completedHours(s,t),0);
 return {start,milestones,finish,capacity,remaining,delta:finish?daysBetween(finish,s.settings.target):null};
}
export function validateState(o){
 if(!o||o.version!==1||!o.settings)throw Error('Choose a valid Roadmap backup (version 1).');
 const s=o.settings;const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(parseDate(v))&&parseDate(v).toISOString().slice(0,10)===v;
 if(!validDate(s.start)||!validDate(s.target)||s.target<s.start||daysBetween(s.start,s.target)>3652)throw Error('Check the start and target dates (maximum 10 years).');
 if(!Array.isArray(s.hours)||s.hours.length!==7||s.hours.some(h=>!Number.isFinite(h)||h<0||h>8)||!Number.isFinite(s.buffer)||s.buffer<0||s.buffer>50)throw Error('Hours must be 0–8 per day and buffer 0–50%.');
 const n=defaults();n.settings={start:s.start,target:s.target,hours:[...s.hours],buffer:s.buffer};
 for(const t of TOPICS.flatMap(g=>g[3]))if(['new','practicing','confident'].includes(o.topics?.[t[0]]))n.topics[t[0]]=o.topics[t[0]];
 for(const p of PROJECTS)for(const t of p.steps){const k=p.id+'-'+t[0];n.steps[k]=o.steps?.[k]===true;}
 for(const t of CHECKS.flatMap(g=>g[2]))n.checks[t[0]]=o.checks?.[t[0]]===true;
 for(const c of COMPANIES)for(let i=0;i<3;i++){const k=c.id+'-'+i;n.companyChecks[k]=o.companyChecks?.[k]===true;}
 for(const k of [...PROJECTS.map(p=>p.id),...COMPANIES.map(c=>'job-'+c.id)]){const v=o.links?.[k];if(typeof v==='string'&&v.length<=2048){try{const u=new URL(v);if(['https:','http:'].includes(u.protocol))n.links[k]=u.href;}catch{}}}
 n.sessions=Array.isArray(o.sessions)?o.sessions.filter(x=>x&&typeof x.id==='string'&&validDate(x.date)&&Number.isFinite(x.minutes)&&x.minutes>0&&x.minutes<=1440&&TRACKS[x.track]&&typeof x.note==='string').slice(-3000):[];
 n.problems=Array.isArray(o.problems)?o.problems.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&validDate(x.date)&&['Easy','Medium','Hard'].includes(x.difficulty)).slice(-3000).map(x=>({id:x.id.slice(0,100),title:x.title.slice(0,140),date:x.date,difficulty:x.difficulty,pattern:typeof x.pattern==='string'?x.pattern.slice(0,240):'',reviews:Number.isInteger(x.reviews)?Math.min(100,Math.max(0,x.reviews)):0,...(validDate(x.lastReviewed)?{lastReviewed:x.lastReviewed}:{})})):[];
 n.earningsReport=normalizeReport(o.earningsReport);
 n.earnings=normalizeRecords(o.earnings);if(o.earnings!==undefined&&(!Array.isArray(o.earnings)||n.earnings.length!==o.earnings.length))throw Error('Backup contains invalid or duplicate editing records. It was not restored.');
 n.daily=normalizeDaily(o.daily);
 n.note=typeof o.note==='string'?o.note.slice(0,4000):'';return n;
}

// Preserve progress; offer an explicit schedule preset for the March deadline.
export const MARCH_HOURS = [2.75,2.75,2.75,2.75,2.75,3.75,3.75];
export function marchPlan(s,today=dateKey(new Date())){
 const candidate={...s,settings:{...s.settings,target:'2027-03-31',hours:[...MARCH_HOURS]}};
 if(candidate.settings.start>'2027-03-31')candidate.settings.start=today;
 const start=today>s.settings.start?today:s.settings.start;
 const count=daysBetween(start,'2027-03-31')+1;
 const need=Math.max(...Object.keys(TRACKS).map(t=>(TOTALS[t]-completedHours(s,t))/TRACKS[t].share));
 const required=count>0?Math.ceil(need/(1-s.settings.buffer/100)/count*7*10)/10:null;
 return {candidate,required,forecast:count>0?forecast(candidate,today):null};
}
