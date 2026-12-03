export function createNavigation(document,window){
 const mobile=window.matchMedia?.('(max-width:700px)')??{matches:false};
 let opened=false,opener=null;
 const sidebar=()=>document.querySelector('.sidebar');
 const trigger=()=>document.querySelector('[data-action="menu"]');
 function sync(){
  const drawer=sidebar();if(!drawer)return;
  const active=opened&&mobile.matches;
  drawer.classList.toggle('open',active);
  document.body.classList.toggle('navigation-open',active);
  drawer.inert=mobile.matches&&!active;
  drawer.setAttribute('aria-hidden',String(mobile.matches&&!active));
  trigger()?.setAttribute('aria-expanded',String(active));
  for(const selector of ['.shell','.phone-dock']){const node=document.querySelector(selector);if(node)node.inert=active;}
  // Keep focus inside the drawer if a sync refresh replaces its markup.
  if(active&&!drawer.contains(document.activeElement))drawer.querySelector('.sidebar-close')?.focus();
 }
 function set(open,{focus=true}={}){
  const wasOpen=opened;opened=Boolean(open&&mobile.matches);
  if(opened&&!wasOpen)opener=document.activeElement;
  sync();
  if(!opened&&wasOpen&&focus)(opener?.isConnected?opener:trigger())?.focus();
 }
 document.addEventListener('keydown',event=>{
  if(!opened)return;
  if(event.key==='Escape'){event.preventDefault();set(false);return;}
  if(event.key!=='Tab')return;
  const drawer=sidebar(),nodes=Array.from(drawer?.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')??[]);
  if(!nodes.length)return;
  const first=nodes[0],last=nodes.at(-1);
  if(event.shiftKey&&(document.activeElement===first||!drawer.contains(document.activeElement))){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&(document.activeElement===last||!drawer.contains(document.activeElement))){event.preventDefault();first.focus();}
 });
 mobile.addEventListener?.('change',()=>{if(!mobile.matches)set(false,{focus:false});else sync();});
 return {sync,toggle:()=>set(!opened),close:options=>set(false,options)};
}
