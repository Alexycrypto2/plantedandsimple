/**
 * Client-side analytics tracker.
 * Writes into public.analytics_events (anon insert is allowed) so the admin
 * Analytics dashboard, the learning engine and AI recommendations all read
 * from one connected source of truth.
 */
import { supabase } from "@/integrations/supabase/client";

export type TrackKind =
  | "page_view"
  | "recipe_view"
  | "product_view"
  | "blog_view"
  | "cta_click"
  | "internal_link_click"
  | "homepage_click"
  | "checkout_start"
  | "pinterest_click"
  | "download"
  | "free_cookbook_view"
  | "free_cookbook_download"
  | "free_cookbook_signup"
  | "upsell_click"
  | "client_error"
  | "performance";

const SESSION_KEY = "ps_session_id";
const CHANNEL_KEY = "ps_channel";

export function sessionId(): string {
  if (typeof window === "undefined") return "ssr";
  let id = window.localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

/** pinterest / affiliate / search / direct — sticky for the whole session. */
export function currentChannel(): string {
  if (typeof window === "undefined") return "direct";
  const url = new URL(window.location.href);
  const utm = url.searchParams.get("utm_source");
  const ref = document.referrer || "";
  let channel = window.sessionStorage.getItem(CHANNEL_KEY) ?? "";
  const detected =
    utm?.toLowerCase() ||
    (/pinterest\./i.test(ref) ? "pinterest" : "") ||
    (url.searchParams.get("ref") ? "affiliate" : "") ||
    (/google\.|bing\.|duckduckgo\./i.test(ref) ? "search" : "") ||
    (ref ? "referral" : "direct");
  if (detected && detected !== "direct") channel = detected;
  if (!channel) channel = detected || "direct";
  window.sessionStorage.setItem(CHANNEL_KEY, channel);
  return channel;
}

export async function trackEvent(
  kind: TrackKind,
  opts: { refId?: string | null; refSlug?: string | null; metadata?: Record<string, unknown> } = {},
) {
  if (typeof window === "undefined") return;
  try {
    await supabase.from("analytics_events").insert({
      kind,
      ref_id: opts.refId ?? null,
      ref_slug: opts.refSlug ?? null,
      session_id: sessionId(),
      metadata: {
        path: window.location.pathname,
        channel: currentChannel(),
        ...(opts.metadata ?? {}),
      },
    });
  } catch {
    /* analytics must never break the page */
  }
}

let healthInstalled=false;
export function installLightweightHealthCapture(){
  if(typeof window==="undefined"||healthInstalled)return; healthInstalled=true;
  const device=window.innerWidth<768?"mobile":window.innerWidth<1200?"tablet":"desktop";
  window.addEventListener("error",(e)=>{void trackEvent("client_error",{metadata:{message:String(e.message||"Client error").slice(0,180),device}});});
  window.addEventListener("unhandledrejection",(e)=>{void trackEvent("client_error",{metadata:{message:String((e.reason as any)?.message||"Unhandled rejection").slice(0,180),device}});});
  try{
    let lcp=0,cls=0,inp=0;
    new PerformanceObserver((l)=>{for(const e of l.getEntries())lcp=Math.round(e.startTime);}).observe({type:"largest-contentful-paint",buffered:true} as any);
    new PerformanceObserver((l)=>{for(const e of l.getEntries() as any[])if(!e.hadRecentInput)cls+=e.value;}).observe({type:"layout-shift",buffered:true} as any);
    new PerformanceObserver((l)=>{for(const e of l.getEntries() as any[])inp=Math.max(inp,Math.round(e.duration||0));}).observe({type:"event",buffered:true,durationThreshold:40} as any);
    window.setTimeout(()=>{if(lcp||cls||inp)void trackEvent("performance",{metadata:{lcp_ms:lcp||null,inp_ms:inp||null,cls_x1000:Math.round(cls*1000),device}});},8000);
  }catch{/* performance capture must never break page */}
}
