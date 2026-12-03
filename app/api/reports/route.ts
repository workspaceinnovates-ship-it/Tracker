import {env} from 'cloudflare:workers';
import {createReportsApi} from '../../../shared/reports-api.mjs';
import {createPinAuth} from '../../../shared/pin-auth.mjs';
export const dynamic='force-dynamic';
export async function GET(request:Request){return createReportsApi(env.DB,{identify:createPinAuth(env).identify}).get(request);}
