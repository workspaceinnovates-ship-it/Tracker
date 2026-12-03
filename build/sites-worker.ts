import {guardAsset} from '../shared/pin-auth.mjs';
import {uiAsset} from '../shared/ui-assets';
import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

export default {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const blocked=await guardAsset(request,env);if(blocked)return blocked;
    const path=new URL(request.url).pathname;
    if(!path.startsWith('/api/')){
      const asset=uiAsset(path);
      const response=asset?new Response(request.method==='HEAD'?null:asset.body,{headers:{'Content-Type':asset.type}}):env.ASSETS?await env.ASSETS.fetch(request):new Response('Not found',{status:404});
      const protectedHeaders=new Headers(response.headers);
      protectedHeaders.set('Cache-Control','no-store, private');protectedHeaders.set('X-Frame-Options','DENY');protectedHeaders.set('X-Robots-Tag','noindex, nofollow');protectedHeaders.set('Referrer-Policy','no-referrer');protectedHeaders.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src blob:; connect-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'");
      return new Response(response.body,{status:response.status,statusText:response.statusText,headers:protectedHeaders});
    }
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
  },
};
