import {env} from 'cloudflare:workers';
import {createPinAuth} from '../../../shared/pin-auth.mjs';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 if(!await createPinAuth(env).identify(request))return Response.json({error:'unlock_required'},{status:401,headers:{'Cache-Control':'no-store'}});
 try{if(!env.DB)throw Error();await env.DB.prepare('SELECT 1 FROM workspaces LIMIT 1').first();return Response.json({ok:true,storage:'ready',syncVersion:2},{headers:{'Cache-Control':'no-store'}});}
 catch{return Response.json({ok:false},{status:503,headers:{'Cache-Control':'no-store'}});}
}
