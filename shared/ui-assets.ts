// These assets are bundled only into the server, never copied to public hosting.
import text0 from '../public/index.html?raw';
import text1 from '../public/login.html?raw';
import text2 from '../public/boot.mjs?raw';
import text3 from '../public/app.js?raw';
import text4 from '../public/mobile.js?raw';
import text5 from '../public/native.js?raw';
import text6 from '../public/pin.js?raw';
import text7 from '../public/core.mjs?raw';
import text8 from '../public/earnings.mjs?raw';
import text9 from '../public/earnings-core.mjs?raw';
import text10 from '../public/video-store.mjs?raw';
import text11 from '../public/sync.mjs?raw';
import text12 from '../public/sync-core.mjs?raw';
import text13 from '../public/styles.css?raw';
import text14 from '../public/routine.css?raw';
import text15 from '../public/earnings.css?raw';
import text16 from '../public/mobile.css?raw';
import text17 from '../public/sync.css?raw';
import text18 from '../public/pin.css?raw';
import text19 from '../public/sw.js?raw';
import text20 from '../public/manifest.webmanifest?raw';
import text21 from '../public/robots.txt?raw';
import text22 from '../public/favicon.svg?raw';
import text23 from '../public/navigation.mjs?raw';
import text24 from '../public/todos-core.mjs?raw';
import text25 from '../public/todos.mjs?raw';
import text26 from '../public/todos.css?raw';
import text27 from '../public/weekly-core.mjs?raw';
import text28 from '../public/reports.mjs?raw';
import text29 from '../public/reports.css?raw';
import image0 from '../public/icons/icon-192.png?inline';
import image1 from '../public/icons/icon-512.png?inline';
import image2 from '../public/icons/maskable-512.png?inline';
import samsungLogo from '../public/logos/samsung.png?inline';
import googleLogo from '../public/logos/google.png?inline';
import nvidiaLogo from '../public/logos/nvidia.png?inline';
import microsoftLogo from '../public/logos/microsoft.png?inline';
import amazonLogo from '../public/logos/amazon.png?inline';
import zomatoLogo from '../public/logos/zomato.png?inline';
const textAssets:Record<string,string>={
  '/index.html':text0,
  '/login.html':text1,
  '/boot.mjs':text2,
  '/app.js':text3,
  '/mobile.js':text4,
  '/native.js':text5,
  '/pin.js':text6,
  '/core.mjs':text7,
  '/earnings.mjs':text8,
  '/earnings-core.mjs':text9,
  '/video-store.mjs':text10,
  '/sync.mjs':text11,
  '/sync-core.mjs':text12,
  '/styles.css':text13,
  '/routine.css':text14,
  '/earnings.css':text15,
  '/mobile.css':text16,
  '/sync.css':text17,
  '/pin.css':text18,
  '/sw.js':text19,
  '/manifest.webmanifest':text20,
  '/robots.txt':text21,
  '/favicon.svg':text22,
  '/navigation.mjs':text23,
  '/todos-core.mjs':text24,
  '/todos.mjs':text25,
  '/todos.css':text26,
  '/weekly-core.mjs':text27,
  '/reports.mjs':text28,
  '/reports.css':text29,
};
const imageAssets:Record<string,string>={
  '/icons/icon-192.png':image0,
  '/icons/icon-512.png':image1,
  '/icons/maskable-512.png':image2,
  '/logos/samsung.png':samsungLogo,
  '/logos/google.png':googleLogo,
  '/logos/nvidia.png':nvidiaLogo,
  '/logos/microsoft.png':microsoftLogo,
  '/logos/amazon.png':amazonLogo,
  '/logos/zomato.png':zomatoLogo,
};
export function uiAsset(path:string){
  const key=path==='/'?'/index.html':path==='/login'?'/login.html':path;
  const text=textAssets[key];
  if(typeof text==='string')return {body:text,type:key.endsWith('.html')?'text/html;charset=utf-8':key.endsWith('.css')?'text/css;charset=utf-8':/\.(mjs|js)$/.test(key)?'text/javascript;charset=utf-8':key.endsWith('.svg')?'image/svg+xml':key.endsWith('.webmanifest')?'application/manifest+json':'text/plain;charset=utf-8'};
  const encoded=imageAssets[key];if(encoded){const data=encoded.slice(encoded.indexOf(',')+1);return {body:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),type:'image/png'};}
  return null;
}
