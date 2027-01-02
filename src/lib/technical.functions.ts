import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function requireStaff(supabase: any, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const roles = (data ?? []).map((r: any) => r.role);
  if (!roles.includes("boss") && !roles.includes("admin")) throw new Error("Forbidden");
}
const day = (iso: string) => iso.slice(0, 10);
const pct = (a: number, b: number) => b ? Math.round((a / b) * 1000) / 10 : 0;
const delta = (a: number, b: number) => b ? Math.round(((a - b) / b) * 1000) / 10 : a ? 100 : 0;

export type TechnicalOverview = any;

async function checkUrl(url: string) {
  const started = Date.now();
  try {
    const r = await fetch(url, { redirect: "follow", headers: { "user-agent": "PlantedAndSimple-AdminHealth/1.0" } });
    const text = url.endsWith(".xml") || url.endsWith(".txt") ? await r.text() : "";
    return { url, status: r.status, ms: Date.now() - started, ok: r.ok, headers: Object.fromEntries(r.headers.entries()), text };
  } catch { return { url, status: 0, ms: Date.now() - started, ok: false, headers: {} as Record<string,string>, text: "" }; }
}

export const adminTechnicalOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { windowDays?: number } | undefined) => ({ windowDays: [1,7,30,90].includes(Number(d?.windowDays)) ? Number(d?.windowDays) : 7 }))
  .handler(async ({ data, context }): Promise<TechnicalOverview> => {
    await requireStaff(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const days = data.windowDays;
    const since = new Date(Date.now() - days * 864e5).toISOString();
    const prevSince = new Date(Date.now() - days * 2 * 864e5).toISOString();
    const [eventsRes, subsRes, downloadsRes, postsRes, recipesRes, pinsRes, recsRes, home, sitemap, robots] = await Promise.all([
      db.from("analytics_events").select("kind, ref_slug, session_id, metadata, occurred_at").gte("occurred_at", prevSince).limit(30000),
      db.from("subscribers").select("subscribed_at").gte("subscribed_at", prevSince).limit(10000),
      db.from("cookbook_downloads").select("amount, download_count, created_at").gte("created_at", prevSince).limit(10000),
      db.from("blog_posts").select("slug,title,status,seo_title,seo_description,updated_at").limit(500),
      db.from("recipes").select("slug,title,status,seo_title,seo_description,updated_at").limit(1000),
      db.from("pinterest_pins").select("id,title,status,link_url,created_at").order("created_at",{ascending:false}).limit(60),
      db.from("ai_recommendations").select("id,title,reasoning,priority,kind,status").eq("status","new").order("priority",{ascending:false}).limit(8),
      checkUrl("https://plantedandsimple.com/"),
      checkUrl("https://plantedandsimple.com/sitemap.xml"),
      checkUrl("https://plantedandsimple.com/robots.txt"),
    ]);
    const all = (eventsRes.data ?? []) as any[];
    const cur = all.filter(e => e.occurred_at >= since);
    const prev = all.filter(e => e.occurred_at < since);
    const agg = (rows:any[]) => {
      const sessions=new Set<string>(); let views=0,clicks=0,pin=0,cta=0,checkout=0,purchase=0,signup=0,errors=0;
      const channels=new Map<string,number>(), pages=new Map<string,{views:number,clicks:number}>(), devices=new Map<string,number>();
      for(const e of rows){ if(e.session_id)sessions.add(e.session_id);
        const ch=String(e.metadata?.channel??"direct"), slug=String(e.ref_slug??e.metadata?.path??"/");
        const pg=pages.get(slug)??{views:0,clicks:0};
        if(e.metadata?.device) devices.set(String(e.metadata.device), (devices.get(String(e.metadata.device))??0)+1);
        if(["page_view","recipe_view","product_view","blog_view","free_cookbook_view"].includes(e.kind)){views++;channels.set(ch,(channels.get(ch)??0)+1);pg.views++;}
        if(e.kind==="pinterest_click"){pin++;clicks++;pg.clicks++;}
        if(["cta_click","homepage_click","internal_link_click","upsell_click"].includes(e.kind)){cta++;clicks++;pg.clicks++;}
        if(e.kind==="checkout_start")checkout++;
        if(e.kind==="purchase")purchase++;
        if(e.kind==="free_cookbook_signup")signup++;
        if(String(e.kind).includes("error"))errors++;
        pages.set(slug,pg);
      }
      return {views,sessions:sessions.size,clicks,pin,cta,checkout,purchase,signup,errors,channels,pages,devices};
    };
    const a=agg(cur), b=agg(prev);
    const series=[]; const prevSeries=[];
    for(let i=days-1;i>=0;i--){const d=day(new Date(Date.now()-i*864e5).toISOString());const pd=day(new Date(Date.now()-(i+days)*864e5).toISOString());
      const count=(rows:any[],dd:string)=>rows.filter(e=>day(e.occurred_at)===dd&&["page_view","recipe_view","product_view","blog_view"].includes(e.kind)).length;
      series.push({date:d,views:count(cur,d),clicks:cur.filter(e=>day(e.occurred_at)===d&&String(e.kind).includes("click")).length});
      prevSeries.push({date:pd,views:count(prev,pd)});
    }
    const subs=(subsRes.data??[]) as any[], dls=(downloadsRes.data??[]) as any[];
    const curSubs=subs.filter(s=>s.subscribed_at>=since).length, prevSubs=subs.length-curSubs;
    const curDls=dls.filter(s=>s.created_at>=since), prevDls=dls.filter(s=>s.created_at<since);
    const revenue=(rows:any[])=>Math.round(rows.reduce((s,r)=>s+(Number(r.amount??0)||0),0)*100)/100;
    const posts=(postsRes.data??[]) as any[], recipes=(recipesRes.data??[]) as any[];
    const pubPosts=posts.filter(p=>p.status==="published"), pubRecipes=recipes.filter(p=>p.status==="published");
    const missingMeta=[...pubPosts,...pubRecipes].filter(p=>!p.seo_title||!p.seo_description).length;
    const perf=cur.filter(e=>e.kind==="performance").map(e=>e.metadata??{});
    const avg=(k:string)=>{const v=perf.map(p=>Number(p[k])).filter(n=>Number.isFinite(n)&&n>0);return v.length?Math.round(v.reduce((s,n)=>s+n,0)/v.length):null;};
    const errorRows=cur.filter(e=>String(e.kind).includes("error")).slice(-30).reverse().map(e=>({kind:e.kind,path:String(e.metadata?.path??e.ref_slug??"/"),message:String(e.metadata?.message??"Client error").slice(0,180),at:e.occurred_at}));
    const secHeaders=["strict-transport-security","content-security-policy","x-content-type-options","referrer-policy","permissions-policy","x-frame-options"];
    const security=secHeaders.map(h=>({name:h,present:Boolean(home.headers[h])}));
    const sitemapUrls=(sitemap.text.match(/<url>/g)??[]).length;
    const insights:any[]=[];
    if(a.views&&delta(a.views,b.views)<-10)insights.push({title:`Traffic down ${Math.abs(delta(a.views,b.views))}% vs previous ${days} days`,reason:"Check top pages and Pinterest outbound clicks first; do not change many things at once.",priority:90});
    if(a.views&&!a.pin)insights.push({title:"No Pinterest clicks recorded in this window",reason:"Either Pins are not sending clicks yet or UTM/channel capture needs checking on the next Pin batch.",priority:80});
    if(missingMeta)insights.push({title:`${missingMeta} published pages missing SEO title or description`,reason:"Fix meta on winner pages first; this is real content data, not a guess.",priority:70});
    if(errorRows.length)insights.push({title:`${errorRows.length} client errors captured`,reason:"Open Errors page, fix the most repeated path first.",priority:85});
    if(!insights.length)insights.push({title:"No urgent anomaly in recorded data",reason:"Keep publishing and Pinning winners; judge again after the next full window.",priority:40});
    return {
      window_days:days, generated_at:new Date().toISOString(),
      totals:{views:a.views,sessions:a.sessions,clicks:a.clicks,pin_clicks:a.pin,cta_clicks:a.cta,checkout_starts:a.checkout,purchases:Math.max(a.purchase,curDls.length),signups:Math.max(a.signup,curSubs),subscribers:curSubs,revenue:revenue(curDls),errors:a.errors,conversion_pct:pct(Math.max(a.purchase,curDls.length),a.views)},
      deltas:{views:delta(a.views,b.views),sessions:delta(a.sessions,b.sessions),clicks:delta(a.clicks,b.clicks),signups:delta(curSubs,prevSubs),revenue:delta(revenue(curDls),revenue(prevDls))},
      series,prev_series:prevSeries,
      channels:[...a.channels].map(([channel,views])=>({channel,views})).sort((x,y)=>y.views-x.views),
      devices:[...a.devices].map(([device,views])=>({device,views})).sort((x,y)=>y.views-x.views),
      top_pages:[...a.pages].map(([slug,v])=>({slug,...v})).sort((x,y)=>y.views-x.views).slice(0,12),
      funnel:[{label:"Page view",value:a.views},{label:"CTA / Pin click",value:a.clicks},{label:"Free signup",value:Math.max(a.signup,curSubs)},{label:"Checkout start",value:a.checkout},{label:"Sale",value:Math.max(a.purchase,curDls.length)}],
      content:{blogs:pubPosts.length,recipes:pubRecipes.length,missing_meta:missingMeta,pins:(pinsRes.data??[]).length,seo:[...pubPosts].slice(0,10).map(p=>({title:p.title,slug:p.slug,has_meta:Boolean(p.seo_title&&p.seo_description),views:a.pages.get(p.slug)?.views??0}))},
      performance:{lcp_ms:avg("lcp_ms"),inp_ms:avg("inp_ms"),cls:avg("cls_x1000")!==null?avg("cls_x1000")!/1000:null,samples:perf.length,home_ms:home.ms,home_status:home.status},
      errors:errorRows,
      system:{home:{status:home.status,ms:home.ms,ok:home.ok},sitemap:{status:sitemap.status,ms:sitemap.ms,urls:sitemapUrls},robots:{status:robots.status,ms:robots.ms,ok:robots.ok}},
      security:{headers:security,score:Math.round(security.filter(s=>s.present).length/security.length*100)},
      sources:[
        {name:"Site analytics_events",status:"connected",note:"First-party page/click/error/performance events"},
        {name:"Subscribers + orders",status:"connected",note:"Supabase tables, revenue from recorded amount only"},
        {name:"Google Analytics / Search Console",status:"connect",note:"Not read by this dashboard yet"},
        {name:"Pinterest API",status:"connect",note:"SolMarrow remains Pin source; UTM clicks recorded on site"},
        {name:"Sentry / Grafana",status:"connect",note:"Internal lightweight capture active; external account not connected"},
        {name:"Gitleaks / OWASP ZAP / k6",status:"manual",note:"Run manually on staging/repo; never load-test production"},
      ],
      recommendations:recsRes.data??[], insights,
    };
  });
