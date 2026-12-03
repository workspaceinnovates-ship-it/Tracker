import test from 'node:test';
import assert from 'node:assert/strict';
import {createNavigation} from '../public/navigation.mjs';
function fixture(){
 const events={},changes={};
 const classes=()=>{const set=new Set();return {toggle:(name,value)=>value?set.add(name):set.delete(name),contains:name=>set.has(name)};};
 const document={body:{classList:classes()},addEventListener:(name,fn)=>events[name]=fn};
 function node(){return {isConnected:true,classList:classes(),attributes:{},setAttribute(name,value){this.attributes[name]=value;},focus(){document.activeElement=this;}};}
 const trigger=node(),brand=node(),close=node(),last=node(),shell=node(),dock=node();
 const makeDrawer=()=>Object.assign(node(),{contains:el=>[brand,close,last].includes(el),querySelector:()=>close,querySelectorAll:()=>[brand,close,last]});
 let drawer=makeDrawer();
 document.querySelector=selector=>({'.sidebar':drawer,'[data-action="menu"]':trigger,'.shell':shell,'.phone-dock':dock})[selector]??null;
 document.activeElement=trigger;
 const media={matches:true,addEventListener:(name,fn)=>changes[name]=fn};
 const navigation=createNavigation(document,{matchMedia:()=>media});navigation.sync();
 function key(key,shiftKey=false){let prevented=false;events.keydown({key,shiftKey,preventDefault(){prevented=true;}});return prevented;}
 return {document,navigation,trigger,brand,close,last,shell,dock,media,key,changes,drawer:()=>drawer,replace(){drawer=makeDrawer();return drawer;}};
}
test('opening the drawer exposes its controls and disables the page and bottom dock',()=>{
 const f=fixture();assert(f.drawer().inert);f.navigation.toggle();
 assert(f.drawer().classList.contains('open'));assert(!f.drawer().inert);assert(f.shell.inert&&f.dock.inert);
 assert(f.document.body.classList.contains('navigation-open'));assert.equal(f.trigger.attributes['aria-expanded'],'true');assert.equal(f.document.activeElement,f.close);
});
test('Escape closes the drawer and returns focus to its opener',()=>{
 const f=fixture();f.navigation.toggle();assert(f.key('Escape'));
 assert(!f.drawer().classList.contains('open'));assert(!f.shell.inert&&!f.dock.inert);assert(f.drawer().inert);
 assert.equal(f.document.activeElement,f.trigger);assert.equal(f.trigger.attributes['aria-expanded'],'false');
});
test('keyboard focus wraps inside the open drawer in both directions',()=>{
 const f=fixture();f.navigation.toggle();f.last.focus();assert(f.key('Tab'));assert.equal(f.document.activeElement,f.brand);
 assert(f.key('Tab',true));assert.equal(f.document.activeElement,f.last);
});
test('returning to desktop releases scroll and input while keeping desktop navigation visible',()=>{
 const f=fixture();f.navigation.toggle();f.media.matches=false;f.changes.change();
 assert(!f.document.body.classList.contains('navigation-open'));assert(!f.drawer().inert);assert(!f.shell.inert);assert.equal(f.drawer().attributes['aria-hidden'],'false');
 f.media.matches=true;f.changes.change();assert(f.drawer().inert);
});
test('a background sync refresh preserves the open drawer and route selection closes it without stealing focus',()=>{
 const f=fixture();f.navigation.toggle();const next=f.replace();f.document.activeElement=f.document.body;f.navigation.sync();
 assert(next.classList.contains('open'));assert.equal(f.document.activeElement,f.close);
 f.navigation.close({focus:false});assert(!f.document.body.classList.contains('navigation-open'));assert(!f.shell.inert);assert.notEqual(f.document.activeElement,f.trigger);
});
