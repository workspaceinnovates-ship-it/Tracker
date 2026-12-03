import {env} from 'cloudflare:workers';
import {createPinAuth} from '../../../../shared/pin-auth.mjs';
export const dynamic='force-dynamic';
export async function GET(request:Request){return createPinAuth(env).session(request);}
