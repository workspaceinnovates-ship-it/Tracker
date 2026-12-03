import { env } from 'cloudflare:workers';
import {createSyncApi} from '../../../shared/sync-api.mjs';
import {createPinAuth} from '../../../shared/pin-auth.mjs';
export const dynamic='force-dynamic';
export async function GET(request:Request){return createSyncApi(env.DB,{identify:createPinAuth(env).identify}).get(request);}
export async function POST(request:Request){return createSyncApi(env.DB,{identify:createPinAuth(env).identify}).post(request);}
