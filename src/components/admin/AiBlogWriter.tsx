import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Sparkles, ArrowLeft, Globe, HelpCircle, TrendingUp, ListChecks, Image as ImageIcon, Search, Wand2, Target, Loader2, Check, ShieldCheck, AlertTriangle, RefreshCw } from "lucide-react";
import {
  generateStudioBlog,
  researchTopic,
  suggestTitles,
  getGenerationDraft,
  rewriteGeneration,
  TONES,
} from "@/lib/ai/blog-studio.functions";
import { BLOG_FORMATS, BLOG_TYPE_LIST, detectBlogFormat, type BlogFormatId } from "@/lib/ai/blog-formats";

export type AiBlogDraft = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string;
  featured_image_url: string;
  seo_title: string;
  seo_description: string;
};

const STAGES = [
  "Researching search intent and top-ranking angles",
  "Planning the outline and key takeaways",
  "Writing the article in your brand voice",
  "Deciding which sections truly need a photo",
  "Shooting the editorial photography",
  "Running the editor's quality check",
] as const;

function StageTrack({ active }: { active: number }) {
  return (
    <ol className="mt-5 space-y-2.5">
      {STAGES.map((label, i) => {
        const done = i < active;
        const now = i === active;
        return (
          <li
            key={label}
            className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs transition-all duration-500 ${
              now ? "bg-forest/10 font-semibold text-forest-deep" : done ? "text-charcoal/50" : "text-charcoal/30"
            }`}
            style={{ animation: now ? "pulse 2s ease-in-out infinite" : undefined }}
          >
            <span
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${
                done ? "border-forest bg-forest text-cream" : now ? "border-forest text-forest" : "border-charcoal/20"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : now ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <span className="text-[10px]">{i + 1}</span>}
            </span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}

function ScoreRing({ label, value }: { label: string; value: number }) {
  const tone = value >= 78 ? "text-forest" : value >= 60 ? "text-amber-600" : "text-red-600";
  return (
    <div className="rounded-2xl bg-white px-3 py-3 text-center">
      <p className={`font-display text-2xl ${tone}`}>{value}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-wide text-charcoal/50">{label}</p>
    </div>
  );
}

const INCLUDED = [
  { icon: Globe, label: "Competitor research" },
  { icon: ListChecks, label: "Table of Contents" },
  { icon: HelpCircle, label: "FAQ schema (5–6 Q&As)" },
  { icon: ImageIcon, label: "Auto-placed AI images" },
  { icon: TrendingUp, label: "Recipe card + product link" },
  { icon: Search, label: "SEO title, meta & schema" },
];

export function AiBlogWriterModal({
  open,
  onClose,
  onDraft,
  categories = [],
  initialTopic = "",
  initialKeywords = "",
}: {
  open: boolean;
  onClose: () => void;
  onDraft: (draft: AiBlogDraft) => void;
  categories?: string[];
  initialTopic?: string;
  initialKeywords?: string;
}) {
  const [topic, setTopic] = useState("");
  const [category, setCategory] = useState("");
  const [keywords, setKeywords] = useState("");
  const [tone, setTone] = useState<string>("Editorial");
  const [formatPick, setFormatPick] = useState<BlogFormatId | "auto">("auto");
  const format = BLOG_FORMATS[formatPick === "auto" ? detectBlogFormat(topic) : formatPick];
  const [wordCount, setWordCount] = useState(1500);
  const [bulkTopics, setBulkTopics] = useState("");
  const [batchResults, setBatchResults] = useState<Array<{ title: string; status: "waiting" | "working" | "queued" | "failed"; note?: string }>>([]);
  const [restored, setRestored] = useState(false);
  const [titles, setTitles] = useState<string[]>([]);
  const [busy, setBusy] = useState<null | "titles" | "generate" | "rewrite" | "batch">(null);
  const [stage, setStage] = useState(-1);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    if (!open) return;
    setRestored(false);
    try {
      const saved = window.localStorage.getItem("ps_ai_blog_workspace_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.topic === "string") setTopic(parsed.topic);
        if (typeof parsed.category === "string") setCategory(parsed.category);
        if (typeof parsed.keywords === "string") setKeywords(parsed.keywords);
        if (typeof parsed.tone === "string") setTone(parsed.tone);
        if (typeof parsed.wordCount === "number") setWordCount(parsed.wordCount);
        if (typeof parsed.bulkTopics === "string") setBulkTopics(parsed.bulkTopics);
        if (typeof parsed.formatPick === "string" && (parsed.formatPick === "auto" || parsed.formatPick in BLOG_FORMATS)) setFormatPick(parsed.formatPick as BlogFormatId | "auto");
      }
    } catch { /* ignore malformed local drafts */ }
    if (initialTopic) setTopic(initialTopic);
    if (initialKeywords) setKeywords(initialKeywords);
    setRestored(true);
  }, [open, initialTopic, initialKeywords]);

  useEffect(() => {
    if (!open || !restored) return;
    try {
      window.localStorage.setItem("ps_ai_blog_workspace_v1", JSON.stringify({ topic, category, keywords, tone, wordCount, bulkTopics, formatPick }));
    } catch { /* storage may be unavailable */ }
  }, [open, restored, topic, category, keywords, tone, wordCount, bulkTopics, formatPick]);

  useEffect(() => {
    if (!open || !busy) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [open, busy]);

  if (!open) return null;

  const doTitles = async () => {
    setBusy("titles");
    setErr(null);
    try {
      setTitles(await suggestTitles({ data: { topic, keywords } }));
    } catch (e: any) {
      setErr(e?.message ?? "Failed");
    } finally {
      setBusy(null);
    }
  };

  const openDraft = async (id: string) => {
    const draft = await getGenerationDraft({ data: { id } });
    onDraft(draft as AiBlogDraft);
    setResult(null);
    onClose();
  };

  const doGenerate = async () => {
    if (busy) return;
    setBusy("generate");
    setErr(null);
    setResult(null);
    setStage(0);
    try {
      let research: unknown = null;
      try {
        research = await researchTopic({ data: { topic, primaryKeyword: keywords.split(",")[0]?.trim() || undefined } });
      } catch {
        research = null;
      }
      setStage(1);
      const tick = setInterval(() => setStage((v) => (v < 4 ? v + 1 : v)), 12000);
      let res: any;
      try {
        res = await generateStudioBlog({
          data: {
            topic,
            category: category || undefined,
            primaryKeyword: keywords.split(",")[0]?.trim() || undefined,
            secondaryKeywords: keywords || undefined,
            tone,
            wordCount,
            format: format.id,
            research,
            includeRecipe: format.includeRecipe,
            includeFaq: true,
            includeToc: true,
            includeInternalLinks: true,
            includeProduct: true,
            includeCta: true,
          },
        });
      } finally {
        clearInterval(tick);
      }
      setStage(5);
      setResult(res);
      if (!res.blocked) await openDraft(res.id);
    } catch (e: any) {
      setErr(e?.message ?? "Generation failed");
    } finally {
      setBusy(null);
      setStage(-1);
    }
  };

  const doGenerateBatch = async () => {
    const topics = Array.from(new Set(bulkTopics.split("\n").map((title) => title.trim()).filter(Boolean))).slice(0, 20);
    if (!topics.length || busy) return;
    const { parseBlogQueueLine } = await import("@/lib/ai/bulk-briefs");
    const blogBriefs = topics.map((line) => parseBlogQueueLine(line, { category, keywords, wordCount }, categories));
    setBatchResults(blogBriefs.map(({ topic: title }) => ({ title, status: "waiting" })));
    setErr(null);
    setBusy("batch");
    for (let index = 0; index < topics.length; index += 1) {
      const blogBrief = blogBriefs[index];
      if (!blogBrief) continue;
      const title = blogBrief.topic;
      setBatchResults((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, status: "working" } : item));
      try {
        let research: unknown = null;
        try {
          research = await researchTopic({ data: { topic: title, primaryKeyword: blogBrief.primaryKeyword } });
        } catch { research = null; }
        const generated: any = await generateStudioBlog({
          data: {
            ...blogBrief,
            tone,
            format: formatPick === "auto" ? detectBlogFormat(title) : formatPick,
            includeRecipe: BLOG_FORMATS[formatPick === "auto" ? detectBlogFormat(title) : formatPick].includeRecipe,
            includeFaq: true,
            includeToc: true,
            includeInternalLinks: true,
            includeProduct: true,
            includeCta: true,
            research,
          },
        });
        setBatchResults((items) => items.map((item, itemIndex) => itemIndex === index ? {
          ...item,
          status: "queued",
          note: generated.blocked ? "Saved for review; quality check needs attention." : "Saved to the approval queue.",
        } : item));
      } catch (error) {
        setBatchResults((items) => items.map((item, itemIndex) => itemIndex === index ? {
          ...item,
          status: "failed",
          note: error instanceof Error ? error.message : "Generation failed.",
        } : item));
      }
    }
    setBusy(null);
  };

  const doRewrite = async () => {
    if (!result?.id) return;
    setBusy("rewrite");
    setErr(null);
    try {
      const res: any = await rewriteGeneration({ data: { id: result.id } });
      setResult(res);
      if (!res.blocked) await openDraft(res.id);
    } catch (e: any) {
      setErr(e?.message ?? "Rewrite failed");
    } finally {
      setBusy(null);
    }
  };

  const workspace = (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-cream">
      <div className="min-h-[100dvh] w-full bg-cream p-4 sm:p-8">
        <div className="mx-auto max-w-5xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-forest text-cream">
              <Sparkles className="h-6 w-6" />
            </span>
            <h2 className="font-display text-3xl italic text-forest-deep">AI Blog Writer</h2>
          </div>
          <button type="button" onClick={onClose} disabled={busy !== null} className="inline-flex items-center gap-2 rounded-xl border border-forest/15 px-3 py-2 text-xs font-semibold text-forest hover:bg-forest/5 disabled:opacity-50" title={busy ? "Wait for generation to finish" : "Back to posts"}>
            <ArrowLeft className="h-4 w-4" /> Back to posts
          </button>
        </div>

        <p className="mt-4 text-center text-sm leading-relaxed text-charcoal/70">
          Generate a professional, SEO-optimized blog post with FAQ schema, Table of Contents, competitor research and
          auto-placed AI photography — all in your brand voice.
        </p>

        <div className="mt-5 flex gap-3 rounded-2xl bg-forest/5 p-4">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
          <div>
            <p className="text-sm font-semibold text-forest-deep">Brand Voice: Active</p>
            <p className="mt-0.5 text-xs text-charcoal/60">
              Warm, editorial & expert · PlantedAndSimple palette · Learned brand rules applied automatically
            </p>
          </div>
        </div>

        {err && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}

        <div className="mt-6 space-y-5">
          <section className="rounded-2xl border border-forest/10 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-forest-deep">Bulk blog queue</h3>
                <p className="mt-1 text-xs text-charcoal/55">Up to 20 titles. Each gets its own keyword research, category, format, and length. Optional: Title | Primary keyword | Category | Words.</p>
              </div>
              <button type="button" onClick={doGenerateBatch} disabled={busy !== null || !bulkTopics.trim()} className="rounded-full bg-forest px-4 py-2.5 text-xs font-semibold text-cream hover:bg-forest-deep disabled:opacity-50">
                {busy === "batch" ? "Generating queue…" : "Start blog queue"}
              </button>
            </div>
            <textarea value={bulkTopics} onChange={(e) => setBulkTopics(e.target.value)} rows={4} placeholder={"Vegan Soup Recipes: 12 Cozy High-Protein Ideas\nBreakfast Ideas: 15 High-Protein Vegan Recipes"} className="mt-3 w-full rounded-xl border border-forest/20 bg-cream/40 px-4 py-3 text-sm outline-none focus:border-forest" />
            {batchResults.length > 0 && <ul aria-live="polite" className="mt-3 divide-y divide-forest/10">
              {batchResults.map((item, index) => <li key={`${item.title}-${index}`} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="font-medium text-charcoal">{index + 1}. {item.title}</span>
                <span className={`text-xs ${item.status === "failed" ? "text-destructive" : item.status === "queued" ? "text-forest" : "text-charcoal/55"}`}>
                  {item.status === "working" ? "In progress" : item.status === "queued" ? "In approval queue" : item.status === "failed" ? "Could not generate" : "Waiting"}{item.note ? ` · ${item.note}` : ""}
                </span>
              </li>)}
            </ul>}
          </section>
          <div>
            <label className="text-sm font-semibold text-forest-deep">Article title (kept exactly as typed) *</label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={3}
              placeholder="e.g., 10 high-protein vegan breakfast bowls, how to meal-prep plant-based lunches for a week…"
              className="mt-2 w-full rounded-2xl border-2 border-forest/40 bg-white px-4 py-3 text-sm outline-none focus:border-forest"
            />
          </div>

          <div className="rounded-2xl border border-forest/10 bg-white p-4">
            <label className="text-sm font-semibold text-forest-deep">Blog type</label>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => setFormatPick("auto")} className={`rounded-full px-3 py-2 text-xs font-semibold ${formatPick === "auto" ? "bg-forest text-cream" : "border border-forest/20 text-charcoal/70"}`}>Auto from title</button>
              {BLOG_TYPE_LIST.map((f) => (
                <button key={f.id} type="button" onClick={() => setFormatPick(f.id)} className={`rounded-full px-3 py-2 text-xs font-semibold ${formatPick === f.id ? "bg-forest text-cream" : "border border-forest/20 text-charcoal/70"}`}>{f.label}</button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-charcoal/60">
              <strong className="text-forest-deep">{format.label}:</strong> {format.description} {format.intent}
            </p>
            <p className="mt-1 text-[11px] text-charcoal/50">Writer checks exact count, real value, swaps/storage/timing, exact recipe links, no AI slop, no protein gram claims, realistic photos before returning the draft.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-semibold text-forest-deep">Category</label>
              <input
                list="ai-blog-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Select or type category"
                className="mt-2 w-full rounded-xl border border-forest/20 bg-white px-4 py-3 text-sm outline-none focus:border-forest"
              />
              <datalist id="ai-blog-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="text-sm font-semibold text-forest-deep">Target keywords</label>
              <input
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="e.g., vegan protein breakfast, tofu scramble"
                className="mt-2 w-full rounded-xl border border-forest/20 bg-white px-4 py-3 text-sm outline-none focus:border-forest"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-forest-deep">Tone</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {TONES.map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    tone === t ? "bg-forest text-cream" : "border border-forest/20 text-charcoal/70 hover:bg-forest/5"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-forest-deep">
                <Target className="h-4 w-4" /> Target word count
              </span>
              <span className="font-semibold text-forest">{wordCount} words</span>
            </div>
            <input
              type="range"
              min={800}
              max={3000}
              step={100}
              value={wordCount}
              onChange={(e) => setWordCount(Number(e.target.value))}
              className="mt-3 w-full accent-forest"
            />
            <div className="mt-1 flex justify-between text-[11px] text-charcoal/50">
              <span>800 (Quick)</span>
              <span>1500 (Standard)</span>
              <span>2500 (In-depth)</span>
              <span>3000</span>
            </div>
          </div>

          <div className="flex gap-3 rounded-2xl bg-white p-4">
            <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
            <div>
              <p className="text-sm font-semibold text-forest-deep">Photography: automatic</p>
              <p className="mt-0.5 text-[11px] text-charcoal/60">
                The AI decides how many photos the article needs and where they genuinely help, then writes a unique
                brief and alt text for each.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4">
            <p className="text-sm font-semibold text-forest-deep">What's included:</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {INCLUDED.map(({ icon: Icon, label }) => (
                <p key={label} className="flex items-center gap-2 text-xs text-charcoal/70">
                  <Icon className="h-4 w-4 text-forest/70" /> {label}
                </p>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-forest-deep">
                <Target className="h-4 w-4" /> AI title ideas
              </p>
              <button
                onClick={doTitles}
                disabled={!topic.trim() || busy !== null}
                className="rounded-full border border-forest/25 px-4 py-2 text-xs font-semibold text-forest hover:bg-forest/5 disabled:opacity-40"
              >
                {busy === "titles" ? "Thinking…" : "Generate title ideas"}
              </button>
            </div>
            {titles.length > 0 && (
              <ul className="mt-3 space-y-2">
                {titles.map((t) => (
                  <li key={t}>
                    <button
                      onClick={() => setTopic(t)}
                      className="w-full rounded-xl bg-cream px-3 py-2 text-left text-sm text-charcoal hover:bg-forest/10"
                    >
                      {t}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

              {busy === "generate" || busy === "rewrite" ? (
            <div className="rounded-2xl border border-forest/15 bg-white p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-forest-deep">
                <Sparkles className="h-4 w-4 animate-pulse" />
                {busy === "rewrite" ? "Rewriting to editorial standard…" : "Your AI editor is working…"}
              </p>
              <StageTrack active={busy === "rewrite" ? 2 : Math.max(0, stage)} />
              <p className="mt-4 text-[11px] text-charcoal/50">
                This takes a couple of minutes because every photo is shot individually. Keep this open.
              </p>
            </div>
          ) : (
            <button
              onClick={doGenerate}
              disabled={!topic.trim()}
              className="flex w-full items-center justify-center gap-3 rounded-full bg-forest px-6 py-4 text-sm font-bold text-cream transition hover:bg-forest-deep disabled:opacity-50"
            >
              <Wand2 className="h-5 w-5" /> Generate blog post
            </button>
          )}

          {result?.quality && (
            <div className="rounded-2xl border border-forest/15 bg-white p-5 duration-500 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-2">
                {result.blocked ? (
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-forest" />
                )}
                <p className="text-sm font-semibold text-forest-deep">
                  Quality check: {result.quality.overall}/100 {result.blocked ? "— below your standard" : "— approved"}
                </p>
              </div>
              <p className="mt-1 text-xs text-charcoal/60">{result.quality.verdict}</p>
              {result.draft_recipes?.length > 0 && (
                <p className="mt-2 rounded-lg bg-sage/10 p-2 text-xs text-forest-deep">
                  {result.draft_recipes.length} new recipe{result.draft_recipes.length === 1 ? "" : "s"} saved as drafts for you to review and publish:{" "}
                  {result.draft_recipes.map((r: any) => r.title).join(", ")}
                </p>
              )}
              <div className="mt-3 grid grid-cols-4 gap-2">
                <ScoreRing label="Clarity" value={result.quality.clarity} />
                <ScoreRing label="SEO" value={result.quality.seo} />
                <ScoreRing label="Original" value={result.quality.originality} />
                <ScoreRing label="Readable" value={result.quality.readability} />
              </div>
              {result.quality.problems?.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {result.quality.problems.slice(0, 5).map((p: any, i: number) => (
                    <li key={i} className="text-[11px] leading-relaxed text-charcoal/70">
                      <strong className="text-forest-deep">{p.area}:</strong> {p.issue} <em>{p.fix}</em>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={doRewrite}
                  className="flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest-deep"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Rewrite with these fixes
                </button>
                <button
                  onClick={() => openDraft(result.id)}
                  className="rounded-full border border-forest/25 px-4 py-2 text-xs font-semibold text-forest hover:bg-forest/5"
                >
                  Open in editor anyway
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(workspace, document.body) : workspace;
}
