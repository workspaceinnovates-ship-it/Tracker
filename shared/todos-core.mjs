// Stable task IDs keep each day's history independent of labels and device.
export const DAILY_ROUTINE = [
 {id:'wake',title:'Wake up by 6 AM',time:'6:00 AM',group:'Morning',icon:'sun',tone:'gold',note:'A calm start before your morning routine.'},
 {id:'morning',title:'C++ / DSA revision',time:'6:30–7:30 AM',group:'Morning',icon:'code',tone:'violet',note:'Use your Apna College notes, then write a small program.'},
 {id:'gym',title:'Gym done',time:'8:00–10:30 AM',group:'Morning',icon:'gym',tone:'green',note:'Your protected gym and travel window.'},
 {id:'editing',title:'Video-editing work block',time:'11:00 AM–7:00 PM',group:'Editing',icon:'video',tone:'amber',note:'Client work, revisions and delivery. Take your usual breaks.'},
 {id:'reel-one',title:'Finish and deliver reel 1',time:'During your editing block',group:'Editing',icon:'video',tone:'amber',note:'Planned rate: ₹500. Record the actual edit in Reels & earnings.'},
 {id:'reel-two',title:'Finish and deliver reel 2',time:'During your editing block',group:'Editing',icon:'video',tone:'amber',note:'Planned rate: ₹500. Daily goal: two reels.'},
 {id:'study',title:'Evening study session',time:'8:00–9:15 PM',group:'Evening',icon:'code',tone:'violet',note:'Next project task, a CS concept or C++ / DSA revision. A 25-minute minimum counts.'},
 {id:'phone',title:'No phone in bedroom',time:'Wind down after study',group:'Evening',icon:'phone',tone:'rose',note:'Put the phone away before bed.'},
 {id:'sleep',title:'Sleep by 10:30 PM',time:'10:30 PM',group:'Evening',icon:'moon',tone:'violet',note:'Protect your sleep for the next day.'}
];
const taskIds=new Set(DAILY_ROUTINE.map(t=>t.id));
const object=v=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v);
export function validTodoDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+'T12:00:00Z');
 return !isNaN(date)&&date.toISOString().slice(0,10)===value;
}
export function normalizeDaily(value){
 if(value===undefined)return {checks:{},tasks:[],disabled:{}};
 if(!object(value))throw Error('Daily checklist data is invalid.');
 const checks={},disabled={},tasks=[],seen=new Set();
 for(const [key,done] of Object.entries(object(value.checks)?value.checks:{})){
  const [date,id,...extra]=key.split('/');
  if(!extra.length&&validTodoDate(date)&&taskIds.has(id)&&typeof done==='boolean')checks[key]=done;
 }
 for(const id of taskIds)if(typeof value.disabled?.[id]==='boolean')disabled[id]=value.disabled[id];
 for(const task of Array.isArray(value.tasks)?value.tasks:[]){
  if(!object(task)||typeof task.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(task.id)||seen.has(task.id)||!validTodoDate(task.date)||typeof task.title!=='string'||!task.title.trim())continue;
  seen.add(task.id);tasks.push({id:task.id,date:task.date,title:task.title.trim().slice(0,160),time:/^([01]\d|2[0-3]):[0-5]\d$/.test(task.time||'')?task.time:'',done:task.done===true});
 }
 return {checks,tasks,disabled};
}
export function tasksForDay(state,date){
 const daily=normalizeDaily(state.daily);
 return [...DAILY_ROUTINE.filter(task=>!daily.disabled[task.id]).map(task=>({...task,done:daily.checks[date+'/'+task.id]===true,custom:false})),...daily.tasks.filter(task=>task.date===date).map(task=>({...task,custom:true,group:'Extra tasks',icon:'checklist',tone:'blue',note:''}))];
}
export function dailyProgress(state,date){
 const tasks=tasksForDay(state,date),done=tasks.filter(t=>t.done).length;
 return {done,total:tasks.length,percent:tasks.length?Math.round(done/tasks.length*100):0};
}
export function checkDailyTask(state,{date,id,done,custom=false},today){
 if(!validTodoDate(date)||date>today)throw Error('Complete tasks for today or a past day.');
 const daily=normalizeDaily(state.daily);
 if(custom){
  if(!daily.tasks.some(task=>task.id===id&&task.date===date))throw Error('This task is no longer available.');
  daily.tasks=daily.tasks.map(task=>task.id===id?{...task,done:Boolean(done)}:task);
 }else{
  if(!taskIds.has(id))throw Error('Unknown routine task.');
  daily.checks[date+'/'+id]=Boolean(done);
 }
 return {...state,daily};
}
export function addDailyTask(state,{id,date,title,time=''}){
 if(!validTodoDate(date)||typeof title!=='string'||!title.trim()||title.trim().length>160||! /^[a-zA-Z0-9_-]{1,80}$/.test(id||''))throw Error('Add a task name of 1–160 characters and a valid date.');
 if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Choose a valid task time.');
 const daily=normalizeDaily(state.daily);
 if(daily.tasks.some(task=>task.id===id))throw Error('This task already exists.');
 daily.tasks.push({id,date,title:title.trim(),time,done:false});return {...state,daily};
}
