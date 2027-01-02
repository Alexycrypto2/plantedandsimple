import { useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, Eye, Filter, FileText, Gauge, AlertTriangle, Server, ShieldCheck, Sparkles, RefreshCw, MousePointerClick, DollarSign, Users } from "lucide-react";
import { adminTechnicalOverview } from "@/lib/technical.functions";

const pages=[
 {id:"overview",label:"Overview",icon:BarChart3},{id:"traffic",label:"Traffic",icon:Eye},{id:"funnel",label:"Funnel",icon:Filter},
 {id:"content",label:"Content",icon:FileText},{id:"performance",label:"Performance",icon:Gauge},{id:"errors",label:"Errors",icon:AlertTriangle},
 {id:"system",label:"System",icon:Server},{id:"security",label:"Security",icon:ShieldCheck},{id:"ai",label:"AI Insights",icon:Sparkles},
] as const;
type Page=typeof pages[number]["id"];
const fmt=(n:any)=>Number(n??0).toLocaleString();
function Card({title,children,sub}:any){return <section className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm"><h3 className="font-serif text-xl text-forest-deep">{title}</h3>{sub&&<p className="mt-1 text-xs text-charcoal/50">{sub}</p>}<div className="mt-4">{children}</div></section>}
function Metric({label,value,delta,icon:Icon}:any){return <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm"><div className="flex justify-between text-xs font-semibold uppercase tracking-wider text-charcoal/50">{label}<Icon className="size-4 text-forest"/></div><div className="mt-2 font-serif text-4xl text-forest-deep">{value}</div>{delta!==undefined&&<div className={`mt-1 text-xs font-semibold ${delta>=0?"text-forest":"text-red-600"}`}>{delta>=0?"↑":"↓"} {Math.abs(delta)}% vs previous</div>}</div>}
function Chart({series,prev,compare}:any){
 const [hover,setHover]=useState<number|null>(null);
 const max=Math.max(1,...series.map((p:any)=>p.views),...(compare?prev.map((p:any)=>p.views):[]));
 const pts=(rows:any[])=>rows.map((p:any,i:number)=>`${(i/Math.max(1,rows.length-1))*760},${220-(p.views/max)*190}`).join(" ");
 return <div className="relative">
  <svg viewBox="0 0 760 240" className="h-64 w-full" onMouseLeave={()=>setHover(null)}>
   {[0,1,2,3].map(i=><line key={i} x1="0" x2="760" y1={30+i*60} y2={30+i*60} stroke="#2A5F3A" strokeOpacity=".08"/>)}
   <polygon points={`0,220 ${pts(series)} 760,220`} fill="#2A5F3A" opacity=".12"/>
   {compare&&<polyline points={pts(prev)} fill="none" stroke="#9a8f7a" strokeDasharray="6 6" strokeWidth="2"/>}
   <polyline points={pts(series)} fill="none" stroke="#2A5F3A" strokeWidth="3" strokeLinecap="round"/>
   {series.map((p:any,i:number)=><circle key={p.date} cx={(i/Math.max(1,series.length-1))*760} cy={220-(p.views/max)*190} r={hover===i?6:3} fill="#C9A227" onMouseEnter={()=>setHover(i)} className="cursor-pointer"/>)}
  </svg>
  {hover!==null&&series[hover]&&<div className="absolute right-3 top-3 rounded-2xl bg-forest px-4 py-3 text-xs text-cream shadow-lg"><b>{series[hover].date}</b><br/>{fmt(series[hover].views)} views · {fmt(series[hover].clicks)} clicks{compare&&prev[hover]&&<><br/>Previous: {fmt(prev[hover].views)} views</>}</div>}
  <div className="flex justify-between text-[11px] text-charcoal/45"><span>{series[0]?.date}</span><span>{series.at(-1)?.date}</span></div>
 </div>
}
function Donut({rows}:any){
 const total=Math.max(1,rows.reduce((s:any,r:any)=>s+r.views,0)); let acc=0; const colors=["#2A5F3A","#C9A227","#7BA889","#D8C7A3","#173F2C"];
 const grad=rows.map((r:any,i:number)=>{const a=acc/total*360;acc+=r.views;return `${colors[i%colors.length]} ${a}deg ${acc/total*360}deg`}).join(",");
 return <div className="flex items-center gap-6"><div className="size-36 shrink-0 rounded-full" style={{background:rows.length?`conic-gradient(${grad})`:"#eee"}}><div className="m-6 flex size-24 items-center justify-center rounded-full bg-white text-center text-xs font-bold text-forest">{fmt(total)}<br/>views</div></div>
 <ul className="space-y-2 text-sm">{rows.length?rows.map((r:any,i:number)=><li key={r.channel} className="flex gap-2"><span className="mt-1 size-3 rounded-full" style={{background:colors[i%colors.length]}}/><span className="capitalize">{r.channel}</span><b>{fmt(r.views)}</b><span className="text-charcoal/45">{Math.round(r.views/total*100)}%</span></li>):<li className="text-charcoal/50">No recorded traffic in this window yet.</li>}</ul></div>
}
export function TechnicalDashboard(){
 const [page,setPage]=useState<Page>("overview"); const [days,setDays]=useState(7); const [compare,setCompare]=useState(true);
 const [data,setData]=useState<any>(null); const [err,setErr]=useState(""); const [busy,setBusy]=useState(false);
 const load=()=>{setBusy(true);adminTechnicalOverview({data:{windowDays:days}}).then(setData).catch((e:any)=>setErr(e?.message??"Could not load")).finally(()=>setBusy(false))};
 useEffect(load,[days]);
 if(err)return <div className="rounded-3xl bg-red-50 p-6 text-red-700">Dashboard could not load: {err}</div>;
 if(!data)return <div className="rounded-3xl bg-white p-8 text-charcoal/60">Loading real dashboard data…</div>;
 const t=data.totals;
 return <div className="overflow-hidden rounded-[2rem] border border-forest/10 bg-[#FAF6EE] shadow-sm lg:grid lg:grid-cols-[220px_1fr]">
  <aside className="bg-forest-deep p-4 text-cream lg:min-h-[760px]">
   <div className="px-2 py-3"><div className="font-serif text-xl">PlantedAndSimple</div><div className="text-[10px] uppercase tracking-[.25em] text-cream/60">Admin Console</div></div>
   <nav className="flex gap-1 overflow-x-auto lg:block lg:space-y-1">{pages.map(p=><button key={p.id} onClick={()=>setPage(p.id)} className={`flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold ${page===p.id?"bg-cream text-forest-deep":"text-cream/80 hover:bg-white/10"}`}><p.icon className="size-4"/>{p.label}{p.id==="errors"&&t.errors>0&&<span className="ml-auto rounded-full bg-red-500 px-2 text-[10px] text-white">{t.errors}</span>}</button>)}</nav>
   <div className="mt-6 hidden rounded-3xl bg-white/10 p-4 text-xs leading-relaxed text-cream/80 lg:block">Safe by design<br/>Admin-only · first-party data · no personal tracking · no fake numbers.</div>
  </aside>
  <main className="space-y-5 p-4 sm:p-6">
   <header className="flex flex-wrap items-center justify-between gap-3">
    <div><h2 className="font-serif text-3xl capitalize text-forest-deep">{page==="ai"?"AI Insights":page}</h2><p className="text-xs text-charcoal/50">Source labelled · updated {new Date(data.generated_at).toLocaleString()}</p></div>
    <div className="flex flex-wrap items-center gap-2">
     {[1,7,30,90].map(d=><button key={d} onClick={()=>setDays(d)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${days===d?"bg-forest text-cream":"bg-white text-charcoal/60"}`}>{d===1?"Today":`${d} days`}</button>)}
     <label className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold"><input type="checkbox" checked={compare} onChange={e=>setCompare(e.target.checked)}/>Compare</label>
     <button onClick={load} className="rounded-full bg-white p-2"><RefreshCw className={`size-4 ${busy?"animate-spin":""}`}/></button>
    </div>
   </header>

   {page==="overview"&&<>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
     <Metric label="Page views" value={fmt(t.views)} delta={data.deltas.views} icon={Eye}/>
     <Metric label="Sessions" value={fmt(t.sessions)} delta={data.deltas.sessions} icon={Users}/>
     <Metric label="Clicks" value={fmt(t.clicks)} delta={data.deltas.clicks} icon={MousePointerClick}/>
     <Metric label="Revenue recorded" value={`$${Number(t.revenue).toFixed(2)}`} delta={data.deltas.revenue} icon={DollarSign}/>
    </div>
    <Card title="Visitors" sub="First-party analytics_events · hover any point"><Chart series={data.series} prev={data.prev_series} compare={compare}/></Card>
    <div className="grid gap-5 lg:grid-cols-2"><Card title="Traffic sources"><Donut rows={data.channels}/></Card>
    <Card title="Conversion funnel"><Funnel rows={data.funnel}/></Card></div>
    <Card title="Latest errors" sub="Internal Sentry-style capture"><ErrorList rows={data.errors.slice(0,5)}/></Card>
   </>}
   {page==="traffic"&&<><Card title="Traffic chart"><Chart series={data.series} prev={data.prev_series} compare={compare}/></Card>
    <div className="grid gap-5 lg:grid-cols-2"><Card title="Channels"><Donut rows={data.channels}/></Card>
    <Card title="Devices" sub="Recorded only when event carries device; otherwise empty, never guessed">{data.devices.length?data.devices.map((d:any)=><Row key={d.device} a={d.device} b={`${fmt(d.views)} views`}/>):<Empty/>}</Card></div>
    <Card title="Top pages">{data.top_pages.length?data.top_pages.map((p:any)=><Row key={p.slug} a={`/${String(p.slug).replace(/^\//,"")}`} b={`${fmt(p.views)} views · ${fmt(p.clicks)} clicks`}/>):<Empty/>}</Card></>}
   {page==="funnel"&&<Card title="Pin click → sale funnel" sub="Each stage from recorded events/orders; missing stage stays honest"><Funnel rows={data.funnel}/><p className="mt-4 text-sm text-charcoal/60">Conversion: <b>{t.conversion_pct}%</b> · Signups {fmt(t.signups)} · Checkout starts {fmt(t.checkout_starts)} · Sales {fmt(t.purchases)}</p></Card>}
   {page==="content"&&<><div className="grid gap-3 sm:grid-cols-4"><Metric label="Blogs published" value={data.content.blogs} icon={FileText}/><Metric label="Recipes published" value={data.content.recipes} icon={FileText}/><Metric label="Missing meta" value={data.content.missing_meta} icon={AlertTriangle}/><Metric label="Pins in studio" value={data.content.pins} icon={MousePointerClick}/></div>
    <Card title="SEO health sample">{data.content.seo.map((s:any)=><Row key={s.slug} a={s.title} b={s.has_meta?`${fmt(s.views)} views`:"Missing meta"}/>)}</Card></>}
   {page==="performance"&&<><div className="grid gap-3 sm:grid-cols-4">
     <Metric label="LCP avg" value={data.performance.lcp_ms?`${data.performance.lcp_ms}ms`:"Connect"} icon={Gauge}/>
     <Metric label="INP avg" value={data.performance.inp_ms?`${data.performance.inp_ms}ms`:"Connect"} icon={Gauge}/>
     <Metric label="CLS avg" value={data.performance.cls??"Connect"} icon={Gauge}/>
     <Metric label="Homepage response" value={`${data.performance.home_ms}ms`} icon={Server}/></div>
    <Card title="Performance capture" sub={`${data.performance.samples} real browser samples in window`}>Lightweight PerformanceObserver only; no heavy tracking script. Samples appear after real visits on the new build.</Card></>}
   {page==="errors"&&<Card title="Client errors" sub="Message + path only; no personal data, no stack secrets"><ErrorList rows={data.errors}/></Card>}
   {page==="system"&&<><div className="grid gap-3 sm:grid-cols-3">
     <Metric label="Homepage" value={`${data.system.home.status} · ${data.system.home.ms}ms`} icon={Server}/>
     <Metric label="Sitemap URLs" value={data.system.sitemap.urls} icon={FileText}/>
     <Metric label="Robots" value={`${data.system.robots.status} · ${data.system.robots.ms}ms`} icon={ShieldCheck}/></div>
    <Card title="Data sources">{data.sources.map((s:any)=><Row key={s.name} a={s.name} b={`${s.status} — ${s.note}`}/>)}</Card></>}
   {page==="security"&&<><Metric label="Security headers score" value={`${data.security.score}%`} icon={ShieldCheck}/>
    <Card title="Headers checked live" sub="Status only; secret values are never shown">{data.security.headers.map((h:any)=><Row key={h.name} a={h.name} b={h.present?"Present":"Missing"}/>)}</Card>
    <Card title="Safe tools">Gitleaks, OWASP ZAP and k6 stay manual on repo/staging. No production load test, no blackhat scanning, no exposed secrets in admin.</Card></>}
   {page==="ai"&&<><Card title="AI insights from real data" sub="Rules read recorded numbers; recommendations never invent traffic">
     {data.insights.map((r:any)=><div key={r.title} className="mb-3 rounded-2xl border border-forest/10 bg-[#FAF6EE] p-4"><b className="text-forest-deep">{r.title}</b><p className="mt-1 text-sm text-charcoal/60">{r.reason}</p><span className="text-[10px] font-bold uppercase tracking-wider text-[#7A5510]">Priority {r.priority}</span></div>)}
    </Card>
    <Card title="Saved recommendations">{data.recommendations.length?data.recommendations.map((r:any)=><Row key={r.id} a={r.title} b={r.reasoning}/>):<Empty/>}</Card>
    <Card title="Forecast">Connect Google Analytics/Search Console + Pinterest API for forecast. Until then, no fake forecast chart.</Card></>}
  </main>
 </div>
}
function Row({a,b}:any){return <div className="flex items-center justify-between gap-4 border-b border-forest/8 py-2.5 text-sm last:border-0"><span className="min-w-0 truncate font-semibold text-charcoal">{a}</span><span className="shrink-0 text-right text-charcoal/55">{b}</span></div>}
function Empty(){return <p className="text-sm text-charcoal/50">No recorded data in this window yet.</p>}
function Funnel({rows}:any){const max=Math.max(1,...rows.map((r:any)=>r.value));return <div className="space-y-2">{rows.map((r:any,i:number)=><div key={r.label}><div className="flex justify-between text-xs font-semibold"><span>{r.label}</span><span>{fmt(r.value)} · {Math.round(r.value/max*100)}%</span></div><div className="mt-1 h-8 overflow-hidden rounded-xl bg-forest/8"><div className="flex h-full items-center rounded-xl px-3 text-xs font-bold text-cream transition-all duration-700" style={{width:`${Math.max(4,r.value/max*100)}%`,background:i<2?"#2A5F3A":i<4?"#7BA889":"#C9A227"}}>{r.label}</div></div></div>)}</div>}
function ErrorList({rows}:any){return rows.length?<div className="space-y-2">{rows.map((e:any,i:number)=><div key={i} className="rounded-2xl bg-red-50 p-3 text-sm"><b className="text-red-700">{e.message}</b><div className="text-xs text-charcoal/55">{e.path} · {new Date(e.at).toLocaleString()}</div></div>)}</div>:<p className="text-sm text-charcoal/55">No client errors captured in this window. Good sign — capture is active on the new build.</p>}
