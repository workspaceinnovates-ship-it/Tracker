/* Android-only bridge. No network service, analytics or remote code. */
(()=>{
 'use strict';
 const native=window.RaikoAndroid;
 if(!native)return;
 document.documentElement.classList.add('native-app');
 const exports=new Map();
 let sequence=0;
 function notice(text){
  const element=document.querySelector('#toast');
  if(element){element.textContent=text;element.classList.add('show');setTimeout(()=>element.classList.remove('show'),4500);}
 }
 async function saveLink(link){
  try{
   const url=new URL(link.href,location.href);
   if(!['blob:','data:'].includes(url.protocol)){notice('Only files created by this app can be saved here.');return;}
   const response=await fetch(url.href);if(!response.ok)throw Error('The file could not be read.');
   const blob=await response.blob();
   const id='export-'+Date.now()+'-'+(++sequence);
   exports.set(id,blob);
   if(!native.beginExport(id,link.download||'Satya-export',blob.type.split(';')[0]||'application/octet-stream',blob.size)){
    exports.delete(id);notice('Finish the current save dialog before exporting another file.');
   }
  }catch(error){notice(error.message||'Could not prepare this file.');}
 }
 function encode(blob){return new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('Could not read this part of the file.'));reader.readAsDataURL(blob);
 });}
 window.raikoNativeExportStart=async id=>{
  const blob=exports.get(id);if(!blob)return;
  try{
   for(let offset=0;offset<blob.size;offset+=65536){
    const data=await encode(blob.slice(offset,offset+65536));
    if(!native.writeExportChunk(id,data))throw Error('The file could not be saved completely. Try another folder.');
   }
   if(!native.finishExport(id))throw Error('The file could not be saved completely.');
   notice('File saved.');
  }catch(error){native.cancelExport(id);notice(error.message);}finally{exports.delete(id);}
 };
 window.raikoNativeExportCancel=id=>{exports.delete(id);notice('File saving cancelled.');};
 const click=HTMLAnchorElement.prototype.click;
 HTMLAnchorElement.prototype.click=function(){if(this.hasAttribute('download')){void saveLink(this);return;}return click.call(this);};
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[download]');
  if(link){event.preventDefault();void saveLink(link);return;}
  const action=event.target.closest?.('[data-native-action]')?.dataset.nativeAction;
  if(action==='reminder')showReminder();
  if(action==='reminder-test')native.testReminder();
  if(action==='reminder-off'){const s=settings();native.configureReminder(false,s.hour,s.minute);document.querySelector('#phone-panel').close();}
  if(action==='reminder-save'){
   const time=document.querySelector('#native-reminder-time').value;
   if(!/^\d{2}:\d{2}$/.test(time)){notice('Choose a valid reminder time.');return;}
   const [hour,minute]=time.split(':').map(Number);
   if(hour>23||minute>59){notice('Choose a valid reminder time.');return;}
   native.configureReminder(true,hour,minute);document.querySelector('#phone-panel').close();
  }
 });
 function settings(){try{return JSON.parse(native.reminderSettings());}catch{return {enabled:false,hour:20,minute:0,permission:false};}}
 function showReminder(){
  const s=settings(),time=String(s.hour).padStart(2,'0')+':'+String(s.minute).padStart(2,'0');
  const panel=document.querySelector('#phone-panel');
  panel.innerHTML=`<div class="phone-panel-head"><div><span class="eyebrow">YOUR DAILY ROUTINE</span><h2>A little study, every day.</h2></div><button class="icon-button" data-mobile-action="close" aria-label="Close">×</button></div><div class="native-reminder"><p>Gym 8:00–10:30 AM. Editing 11:00 AM–7:00 PM. Your evening study window begins at 8:00 PM.</p><label for="native-reminder-time">Study reminder · this phone’s local time</label><input type="time" id="native-reminder-time" value="${time}" required><p>${s.enabled?'Daily reminder is enabled.':'Daily reminder is off.'} ${s.permission?'':'Android will ask for notification permission when you enable it.'}</p><div class="native-reminder-actions"><button class="btn primary" data-native-action="reminder-save">Enable / save time</button><button class="btn" data-native-action="reminder-test">Test notification</button><button class="btn text" data-native-action="reminder-off">Turn off</button></div><p>Reminders work after you close the app. Android battery restrictions may delay delivery; force-stopping the app stops reminders until you open it again. Your ChatGPT reminder is separate, so you may receive both.</p></div>`;
  if(!panel.open)panel.showModal();
 }
})();
