(()=>{
 const input=document.querySelector('#pin'),form=document.querySelector('#pin-form'),button=document.querySelector('#unlock'),message=document.querySelector('#pin-message');
 let busy=false,lockedUntil=0;
 function paint(){input.value=input.value.replace(/\D/g,'').slice(0,4);document.querySelectorAll('.pin-dots span').forEach((dot,i)=>dot.classList.toggle('filled',i<input.value.length));button.disabled=busy||input.value.length!==4||Date.now()<lockedUntil;}
 function notice(text,neutral=false){message.textContent=text;message.classList.toggle('neutral',neutral);}
 function clear(){input.value='';paint();}
 input.addEventListener('input',()=>{notice('');paint();});
 document.querySelectorAll('[data-digit]').forEach(key=>key.addEventListener('click',()=>{if(busy||Date.now()<lockedUntil)return;input.value+=key.dataset.digit;notice('');paint();}));
 document.querySelector('#clear-pin').addEventListener('click',()=>{if(!busy){clear();notice('');}});
 document.querySelector('#delete-pin').addEventListener('click',()=>{if(!busy){input.value=input.value.slice(0,-1);notice('');paint();}});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy||input.value.length!==4||Date.now()<lockedUntil)return;
  busy=true;button.querySelector('span').textContent='Unlocking…';notice('Checking your PIN…',true);paint();
  try{
   const response=await fetch('/api/auth/login',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-Raiko-Auth':'1'},body:JSON.stringify({pin:input.value})});
   const data=await response.json();
   if(response.ok){try{localStorage.removeItem('raiko-lock-local');}catch{}notice('You’re in. Opening your workspace…',true);location.replace('/'+location.search+'#overview');return;}
   if(response.status===429){const seconds=Math.max(1,Number(data.retryAfter)||900);lockedUntil=Date.now()+seconds*1000;notice(`Too many attempts. Try again in ${Math.ceil(seconds/60)} minutes.`);setTimeout(paint,seconds*1000);}
   else if(response.status===401)notice('Incorrect PIN. Please try again.');
   else notice('Login is temporarily unavailable. Please try again shortly.');
   clear();const box=document.querySelector('.pin-input-area');box.classList.remove('shake');void box.offsetWidth;box.classList.add('shake');
  }catch{notice('Connect to the internet, then try again.');}
  finally{busy=false;button.querySelector('span').textContent='Unlock workspace';paint();}
 });
 // Remove only old static shell caches, never personal records or video attachments.
 if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister()))).catch(()=>{});}
 if('caches' in window)caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('raiko-shell-')).map(k=>caches.delete(k)))).catch(()=>{});
 let localLocked=false;try{localLocked=Boolean(localStorage.getItem('raiko-lock-local'));}catch{}
 if(!localLocked)fetch('/api/auth/session',{credentials:'same-origin',cache:'no-store'}).then(r=>{if(r.ok)location.replace('/'+location.search+'#overview');}).catch(()=>{});
 paint();
})();
