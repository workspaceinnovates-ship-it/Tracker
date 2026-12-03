import { redirect } from 'next/navigation';
export const dynamic='force-dynamic';
export default async function Home({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const query=new URLSearchParams();
 for(const [key,value] of Object.entries(await searchParams||{}))if(typeof value==='string')query.set(key,value);
 redirect('/index.html'+(query.size?'?'+query.toString():''));
}
