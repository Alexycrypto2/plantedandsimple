import { createPortal } from "react-dom";
import { ConnectionsCard, type ConnLink } from "./ConnectionsCard";
import { BLOG_FORMATS, detectBlogFormat, findBannedPhrases } from "@/lib/ai/blog-formats";

/** Read-only standard check for existing posts: blog type, photo count, AI-sounding phrases, long paragraphs. Never rewrites. */
function WritingCheck({ title, html }: { title: string; html: string }) {
  const format = BLOG_FORMATS[detectBlogFormat(title)];
  const photos = (html.match(/<img\b/gi) ?? []).length;
  const banned = findBannedPhrases(html.replace(/<[^>]+>/g, " "));
  const longParas = (html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) ?? [])
    .filter((p) => p.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length > 80).length;
  const exclam = (html.replace(/<[^>]+>/g, " ").match(/!/g) ?? []).length;
  const row = (ok: boolean, text: string) => (
    <li className="flex gap-2"><span className={ok ? "text-forest" : "text-destructive"}>{ok ? "✓" : "!"}</span><span>{text}</span></li>
  );
  return (
    <section className="rounded-2xl border border-forest/10 bg-white p-4">
      <p className="text-sm font-semibold text-forest-deep">Writing standard — <span className="text-sage">{format.label}</span></p>
      <ul className="mt-2 space-y-1 text-xs text-charcoal/75">
        {row(photos >= format.sectionPhotos, `${photos} photo${photos === 1 ? "" : "s"} in the article (this type needs about ${format.sectionPhotos}: ${format.photos})`)}
        {row(!banned.length, banned.length ? `AI-sounding words to replace: ${banned.join(", ")}` : "No AI-sounding words found")}
        {row(!longParas, longParas ? `${longParas} paragraph${longParas === 1 ? " is" : "s are"} over 80 words — split for phone readers` : "Paragraphs are short and easy to read")}
        {row(exclam === 0, exclam ? `${exclam} exclamation mark${exclam === 1 ? "" : "s"}` : "No exclamation marks")}
      </ul>
      <p className="mt-2 text-[11px] text-charcoal/50">Suggested section order:</p>
      <pre className="mt-1 whitespace-pre-wrap font-sans text-[11px] text-charcoal/60">{format.structure}</pre>
    </section>
  );
}
import { useEffect, useRef, useState } from "react";
import { listImages, setImage, setImageAlt, photoBrief } from "@/lib/content/blog-clean";
import { RichBodyEditor, type RichBodyHandle } from "./RichBodyEditor";
import { checkRoundTrip } from "./editor-extensions";
import { hasHomepageTag, stripHomepageTag, toggleHomepageTag } from "@/lib/content/homepage-pick";
import { Sparkles, Plus, ExternalLink, Image as ImageIcon, Eye, Pencil, ArrowLeft, Save } from "lucide-react";
import { generateStudioImage } from "@/lib/ai/image-studio.functions";
import { adminListMedia, adminUploadMedia, adminAddMediaByUrl, adminListEntity } from "@/lib/library/admin.functions";
import { SeoDoctor } from "./SeoDoctor";
import { ConfirmDelete } from "./ConfirmDelete";

export type BlogDraft = {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  featured_image_url: string;
  tags: string;
  status: "draft" | "published";
  seo_title: string;
  seo_description: string;
};

const inp = "w-full rounded-xl border border-forest/20 bg-cream/40 px-3 py-2.5 text-sm outline-none focus:border-forest";
const ghost = "inline-flex items-center gap-1.5 rounded-xl border border-forest/15 px-3 py-2 text-xs font-semibold text-charcoal/75 hover:bg-forest/5 disabled:opacity-50";
const CATEGORIES = ["Dinner", "Breakfast", "Meal Prep", "Nutrition", "Lunch", "Snacks"];

const toB64 = (f: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] ?? "");
    r.onerror = rej;
    r.readAsDataURL(f);
  });

const BRIDGES: Record<string, string> = {
  "Free cookbook": '<p class="bridge"><strong>Free:</strong> Get 12 fast high-protein recipes in our <a href="/free">free cookbook</a>.</p>',
  "Meal Prep System": '<p class="bridge"><strong>Plan your week:</strong> The <a href="/prep">Meal Prep System</a> builds your weekly plan and grocery list.</p>',
  "Cookbook ($9.99)": '<p class="bridge"><strong>Want all 30 recipes?</strong> Get the <a href="/shop/high-protein-cookbook">High-Protein Plant-Based Cookbook</a>.</p>',
};

function Label({ t, children, wide }: { t: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/55">{t}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

export function BlogEditor({
  value,
  onChange,
  onSave,
  onCancel,
  onDelete,
  busy,
  links,
  onLinksChange,
}: {
  links?: ConnLink[];
  onLinksChange?: (l: ConnLink[]) => void;
  value: BlogDraft;
  onChange: (v: BlogDraft) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete?: () => Promise<unknown>;
  busy: boolean;
}) {
  const set = (p: Partial<BlogDraft>) => onChange({ ...value, ...p });
  const [tagsText, setTagsText] = useState(() => stripHomepageTag(value.tags));
  useEffect(() => { setTagsText(stripHomepageTag(value.tags)); }, [value.id]);
  const [media, setMedia] = useState<any[]>([]);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [pick, setPick] = useState<null | "hero" | "inline">(null);
  const [prompt, setPrompt] = useState("");
  const [imgBusy, setImgBusy] = useState<string | null>(null);
  const [imgErr, setImgErr] = useState<string | null>(null);
  const [mode, setMode] = useState<"visual" | "code" | "preview">("visual");
  const [slot, setSlot] = useState<number | null>(null);
  const rich = useRef<RichBodyHandle>(null);
  // Draft safety: remember what was loaded, autosave locally, and refuse a
  // silent save that would shrink a long article (partial-load truncation).
  const loadedRef = useRef<{ id?: string; words: number; json: string } | null>(null);
  const [restore, setRestore] = useState<BlogDraft | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const draftKey = `ps_blog_autosave_${value.id ?? "new"}`;
  useEffect(() => {
    const w = value.content.replace(/<[^>]+>/g, " ").trim();
    loadedRef.current = { id: value.id, words: w ? w.split(/\s+/).length : 0, json: JSON.stringify(value) };
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.draft && JSON.stringify(parsed.draft) !== JSON.stringify(value)) setRestore(parsed.draft);
      }
    } catch { /* storage unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.id]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), draft: value }));
        setSavedAt(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
      } catch { /* storage unavailable */ }
    }, 800);
    return () => window.clearTimeout(t);
  }, [value, draftKey]);
  const dirty = loadedRef.current ? JSON.stringify(value) !== loadedRef.current.json : false;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const guardedSave = () => {
    const loaded = loadedRef.current;
    if (loaded && loaded.words >= 200 && words < loaded.words * 0.5) {
      const ok = window.confirm(
        `This article loaded with about ${loaded.words} words but now has ${words}. Saving would remove more than half of it. Save anyway?`,
      );
      if (!ok) return;
    }
    try { window.localStorage.removeItem(draftKey); } catch { /* ignore */ }
    onSave();
  };
  const ta = useRef<HTMLTextAreaElement>(null);
  // Safety: simulate load+save through the visual editor schema for the
  // post as opened; warn before editing if anything would be lost.
  const [roundTripWarning, setRoundTripWarning] = useState<string | null>(null);
  useEffect(() => {
    try {
      const r = checkRoundTrip(value.content);
      setRoundTripWarning(
        r.ok
          ? null
          : `Heads up: this post has formatting the visual editor cannot keep (${r.wordsBefore}→${r.wordsAfter} words, ${r.imagesBefore}→${r.imagesAfter} photos, ${r.linksBefore}→${r.linksAfter} links if saved from Write mode). Use HTML mode for this post, or check Preview carefully before saving.`,
      );
    } catch {
      setRoundTripWarning(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.id]);

  useEffect(() => {
    adminListMedia().then((m) => setMedia(m as any[])).catch(() => {});
    adminListEntity({ data: { entity: "recipes" } })
      .then((r) => setRecipes((r as any[]).filter((x) => x.status === "published")))
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!prompt && value.title) setPrompt(`${value.title}, plant-based food, natural light editorial food photography`);
  }, [value.title]);

  const insert = (before: string, after = "") => {
    if (mode === "visual") {
      rich.current?.insertHtml(before + after);
      return;
    }
    const el = ta.current;
    const c = value.content;
    const s = el?.selectionStart ?? c.length;
    const e = el?.selectionEnd ?? c.length;
    const sel = c.slice(s, e);
    const next = c.slice(0, s) + before + sel + after + c.slice(e);
    set({ content: next });
    requestAnimationFrame(() => {
      el?.focus();
      const pos = s + before.length + sel.length + after.length;
      el?.setSelectionRange(pos, pos);
    });
  };

  const useImage = (url: string, alt: string) => {
    if (slot !== null) { set({ content: setImage(value.content, slot, url) }); setSlot(null); setPick(null); return; }
    if (pick === "inline") {
      if (mode === "visual" && rich.current) rich.current.insertFigure(url, alt);
      else insert(`\n<figure class="article-figure"><img src="${url}" alt="${alt.replace(/"/g, "")}" loading="lazy" /><figcaption>${alt}</figcaption></figure>\n`);
    } else set({ featured_image_url: url });
    setPick(null);
  };

  const [briefs, setBriefs] = useState<Record<number, string>>({});
  const regenSlot = async (i: number, alt: string, brief: string) => {
    setImgBusy(`Creating photo ${i + 1}… (about 30–60s)`);
    setImgErr(null);
    try {
      const g: any = await generateStudioImage({ data: { preset: "blog_hero", subject: brief, title: value.title } });
      const row: any = await adminAddMediaByUrl({ data: { url: g.preview_url, alt: alt || value.title, title: value.title, tags: ["blog"] } });
      setMedia((m) => [row, ...m]);
      set({ content: setImage(value.content, i, row.public_url) });
    } catch (e: any) {
      setImgErr(e?.message ?? "Photo generation failed");
    } finally {
      setImgBusy(null);
    }
  };
  const photos = listImages(value.content);

  const regenerate = async () => {
    if (!prompt.trim()) return;
    setImgBusy("Creating a new photo… (about 30–60s)");
    setImgErr(null);
    try {
      const g: any = await generateStudioImage({ data: { preset: "blog_hero", subject: prompt, title: value.title } });
      const row: any = await adminAddMediaByUrl({ data: { url: g.preview_url, alt: value.title, title: value.title, tags: ["blog"] } });
      setMedia((m) => [row, ...m]);
      set({ featured_image_url: row.public_url });
    } catch (e: any) {
      setImgErr(e?.message ?? "Photo generation failed");
    } finally {
      setImgBusy(null);
    }
  };

  const upload = async (f: File | undefined, target: "hero" | "inline" | number) => {
    if (!f) return;
    setImgBusy("Uploading…");
    setImgErr(null);
    try {
      const row: any = await adminUploadMedia({
        data: { fileName: f.name, contentType: f.type as any, base64: await toB64(f), alt: value.title, tags: ["blog"] },
      });
      setMedia((m) => [row, ...m]);
      if (typeof target === "number") set({ content: setImage(value.content, target, row.public_url) });
      else if (target === "hero") set({ featured_image_url: row.public_url });
      else if (mode === "visual" && rich.current) rich.current.insertFigure(row.public_url, value.title);
      else insert(`\n<figure class="article-figure"><img src="${row.public_url}" alt="${value.title}" loading="lazy" /><figcaption></figcaption></figure>\n`);
    } catch (e: any) {
      setImgErr(e?.message ?? "Upload failed");
    } finally {
      setImgBusy(null);
    }
  };

  const text = value.content.replace(/<[^>]+>/g, " ");
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const tools: [string, string, string][] = [
    ["H2", "<h2>", "</h2>"],
    ["H3", "<h3>", "</h3>"],
    ["Bold", "<strong>", "</strong>"],
    ["Italic", "<em>", "</em>"],
    ["Paragraph", "<p>", "</p>"],
    ["Bullets", "<ul>\n<li>", "</li>\n</ul>"],
    ["Numbered", "<ol>\n<li>", "</li>\n</ol>"],
    ["Quote", '<blockquote class="article-quote">', "</blockquote>"],
    ["Underline", "<u>", "</u>"],
    ["Table", "<table>\n<thead><tr><th>Item</th><th>Details</th></tr></thead>\n<tbody><tr><td>", "</td><td></td></tr></tbody>\n</table>"],
    ["Tip box", '<aside class="article-callout"><span>Tip</span><p>', "</p></aside>"],
  ];

  const editor = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-cream duration-200 animate-in fade-in">
      <header className="sticky top-0 z-20 border-b border-forest/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => { if (dirty && !window.confirm("You have unsaved changes. Leave without saving? (An autosaved draft stays on this device.)")) return; onCancel(); }} className={ghost}>
              <ArrowLeft className="size-3.5" /> Blog
            </button>
            <div className="flex min-w-0 items-center gap-2">
              <h3 className="truncate font-display text-lg italic text-forest-deep sm:text-xl">
                {value.title.trim() || (value.id ? "Edit post" : "New post")}
              </h3>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${value.status === "published" ? "bg-forest/15 text-forest" : "bg-charcoal/10 text-charcoal/60"}`}>
                {value.status === "published" ? "Live" : "Draft"}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {value.id && value.slug && (
              <a href={`/blog/${value.slug}`} target="_blank" rel="noreferrer" className={ghost}>
                <ExternalLink className="size-3.5" /> Live
              </a>
            )}
            {value.id && onDelete && <ConfirmDelete label="Delete" itemTitle={value.title} onConfirm={onDelete} />}
            <button
              type="button"
              onClick={guardedSave}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-cream hover:bg-forest-deep disabled:opacity-60"
            >
              <Save className="size-3.5" /> {busy ? "Saving…" : "Save post"}
            </button>
          </div>
        </div>
      </header>

      {restore && (
        <div className="mx-auto mt-4 flex max-w-7xl flex-wrap items-center gap-3 px-4 sm:px-6">
          <p className="text-sm text-forest-deep">An autosaved draft of this post was found on this device.</p>
          <button type="button" className={ghost} onClick={() => { onChange(restore); setRestore(null); }}>Restore autosaved draft</button>
          <button type="button" className={ghost} onClick={() => { setRestore(null); try { window.localStorage.removeItem(draftKey); } catch { /* ignore */ } }}>Discard it</button>
        </div>
      )}
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
        <div className="min-w-0 space-y-6">
          {/* Title & Excerpt */}
          <section className="space-y-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
            <Label t="Title">
              <input className={inp} value={value.title} onChange={(e) => set({ title: e.target.value })} />
            </Label>
            <Label t="Short summary (excerpt)">
              <textarea className={inp} rows={2} value={value.excerpt} onChange={(e) => set({ excerpt: e.target.value })} />
            </Label>
          </section>

          {pick === "inline" && (
            <div className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm">
              <p className="mb-2 text-xs font-semibold text-charcoal/60">Pick a photo to insert in the article</p>
              <div className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6">
                {media
                  .filter((m) => (m.mime_type ?? "image").startsWith("image") && m.public_url)
                  .slice(0, 150)
                  .map((m) => (
                    <button type="button" key={m.id} onClick={() => useImage(m.public_url, m.alt ?? value.title)} className="aspect-square overflow-hidden rounded-lg border-2 border-transparent hover:border-forest">
                      <img src={m.public_url} alt={m.alt ?? ""} loading="lazy" className="size-full object-cover" />
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* Article body */}
          <section className="rounded-2xl border border-forest/10 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-forest/10 p-2">
          <button type="button" onClick={() => setMode("visual")} className={`${ghost} ${mode === "visual" ? "bg-forest/10" : ""}`}><Pencil className="size-3.5" /> Write</button>
          <button type="button" onClick={() => setMode("preview")} className={`${ghost} ${mode === "preview" ? "bg-forest/10" : ""}`}><Eye className="size-3.5" /> Preview</button>
          <button type="button" onClick={() => setMode("code")} className={`${ghost} ${mode === "code" ? "bg-forest/10" : ""}`}>HTML</button>
          <span className="ml-auto text-[11px] text-charcoal/50">{words} words · {Math.max(1, Math.round(words / 220))} min read{savedAt ? ` · autosaved ${savedAt}` : ""}</span>
        </div>
        {roundTripWarning && mode === "visual" && (
          <p className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">{roundTripWarning}</p>
        )}
        {mode !== "preview" ? (
          <>
            {mode === "code" && (
            <div className="flex flex-wrap gap-1.5 border-b border-forest/10 p-2">
              {tools.map(([l, b, a]) => (
                <button key={l} type="button" onClick={() => insert(b, a)} className={ghost}>{l}</button>
              ))}
              <button type="button" onClick={() => { const u = window.prompt("Link address (e.g. /recipes/…)"); if (u) insert(`<a href="${u}">`, "</a>"); }} className={ghost}>Link</button>
              <button type="button" onClick={() => setPick("inline")} className={ghost}><ImageIcon className="size-3.5" /> Photo</button>
              <label className={`${ghost} cursor-pointer`}>
                <Plus className="size-3.5" /> Upload photo
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0], "inline")} />
              </label>
            </div>
            )}
            <div className="flex flex-wrap items-center gap-2 border-b border-forest/10 p-2">
              <select className="rounded-xl border border-forest/15 px-2 py-2 text-xs" value="" onChange={(e) => { const r = recipes.find((x) => x.slug === e.target.value); if (r) insert(`<a href="/recipes/${r.slug}">${r.title}</a>`); }}>
                <option value="">+ Link a recipe…</option>
                {recipes.map((r) => <option key={r.slug} value={r.slug}>{r.title}</option>)}
              </select>
              {Object.entries(BRIDGES).map(([k, html]) => (
                <button key={k} type="button" onClick={() => insert(`\n${html}\n`)} className={ghost}>+ {k}</button>
              ))}
            </div>
            {mode === "visual" ? (
              <RichBodyEditor
                ref={rich}
                html={value.content}
                onChange={(h) => set({ content: h })}
                onPickPhoto={() => setPick("inline")}
                onUploadPhoto={(f) => upload(f, "inline")}
              />
            ) : (
              <textarea ref={ta} className="h-[28rem] w-full resize-y bg-cream/30 p-3 font-mono text-[13px] outline-none" value={value.content} onChange={(e) => set({ content: e.target.value })} />
            )}
          </>
        ) : (
          <div className="max-h-[40rem] overflow-y-auto p-4">
            {value.featured_image_url && <img src={value.featured_image_url} alt="" className="mx-auto mb-4 aspect-[9/16] w-full max-w-[420px] rounded-xl object-cover" />}
            <h1 className="font-display text-3xl italic text-forest-deep">{value.title}</h1>
            <div className="article-body mt-6" dangerouslySetInnerHTML={{ __html: value.content }} />
          </div>
        )}
      </section>
          {/* Article photos */}
          <section className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
        <p className="mb-1 text-sm font-semibold text-forest-deep">Article photos ({photos.length})</p>
        <p className="mb-3 text-[11px] text-charcoal/50">Every photo inside the article. Swap one without touching the text.</p>
        {photos.length === 0 ? <p className="text-xs text-charcoal/50">No photos in the article yet — use “Photo” in the toolbar to add one.</p> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {photos.map((ph, i) => (
              <div key={i} className="flex gap-3 rounded-xl border border-forest/10 p-2">
                <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-forest/5">{ph.src ? <img src={ph.src} alt="" className="size-full object-cover" /> : null}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-forest-deep">Photo {i + 1}{ph.heading ? ` · ${ph.heading}` : ph.alt ? ` · ${ph.alt}` : ""}</p>
                  <textarea aria-label={`What photo ${i + 1} should show`} rows={2} className="mt-1 w-full rounded-lg border border-forest/15 bg-background px-2 py-1 text-xs" value={briefs[i] ?? photoBrief(ph, value.title)} onChange={(e) => setBriefs((b) => ({ ...b, [i]: e.target.value }))} />
                  <input
                    aria-label={`Alt text for photo ${i + 1}`}
                    className="mt-1.5 w-full rounded-lg border border-forest/15 bg-background px-2 py-1 text-xs"
                    placeholder="Alt text (also the caption)"
                    key={`${ph.src}-${ph.alt}`}
                    defaultValue={ph.alt}
                    onBlur={(e) => { if (e.target.value !== ph.alt) set({ content: setImageAlt(value.content, i, e.target.value) }); }}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button type="button" disabled={!!imgBusy} onClick={() => regenSlot(i, ph.alt, briefs[i] ?? photoBrief(ph, value.title))} className={ghost}><Sparkles className="size-3.5" /> Regenerate</button>
                    <label className={`${ghost} cursor-pointer`}><Plus className="size-3.5" /> Upload<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0], i)} /></label>
                    <button type="button" onClick={() => { setSlot(i); setPick("inline"); }} className={ghost}><ImageIcon className="size-3.5" /> Library</button>
                    <button type="button" onClick={() => set({ content: setImage(value.content, i, null) })} className={ghost}>Remove</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

          <WritingCheck title={value.title} html={value.content} />
        </div>

        <aside className="min-w-0 space-y-6">
          {/* Main photo */}
          <section className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm">
            <p className="mb-3 text-sm font-semibold text-forest-deep">Main photo</p>
            <div className="mx-auto aspect-[9/16] w-full max-w-[240px] overflow-hidden rounded-xl bg-forest/5">
              {value.featured_image_url ? (
                <img src={value.featured_image_url} alt="" className="size-full object-cover" />
              ) : (
                <div className="grid size-full place-items-center text-xs text-charcoal/40">No photo yet</div>
              )}
            </div>
            <div className="mt-3 space-y-2">
              <Label t="Describe the photo for AI">
                <textarea className={inp} rows={2} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
              </Label>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={regenerate} disabled={!!imgBusy} className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-2 text-xs font-semibold text-cream hover:bg-forest-deep disabled:opacity-50">
                  <Sparkles className="size-3.5" /> Regenerate
                </button>
                <label className={`${ghost} cursor-pointer`}>
                  <Plus className="size-3.5" /> Upload
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0], "hero")} />
                </label>
                <button type="button" onClick={() => setPick(pick === "hero" ? null : "hero")} className={ghost}>
                  <ImageIcon className="size-3.5" /> Library
                </button>
                {value.featured_image_url && (
                  <button type="button" onClick={() => set({ featured_image_url: "" })} className={ghost}>Remove</button>
                )}
              </div>
              {imgBusy && <p className="text-xs text-forest">{imgBusy}</p>}
              {imgErr && <p className="text-xs text-destructive">{imgErr}</p>}
            </div>
            {pick === "hero" && (
              <div className="mt-3 rounded-xl border border-forest/10 p-2">
                <p className="mb-2 text-xs font-semibold text-charcoal/60">Pick the main photo</p>
                <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto">
                  {media
                    .filter((m) => (m.mime_type ?? "image").startsWith("image") && m.public_url)
                    .slice(0, 150)
                    .map((m) => (
                      <button type="button" key={m.id} onClick={() => useImage(m.public_url, m.alt ?? value.title)} className="aspect-square overflow-hidden rounded-lg border-2 border-transparent hover:border-forest">
                        <img src={m.public_url} alt={m.alt ?? ""} loading="lazy" className="size-full object-cover" />
                      </button>
                    ))}
                </div>
              </div>
            )}
          </section>

          {/* Publishing & metadata */}
          <section className="space-y-3 rounded-2xl border border-forest/10 bg-white p-4 shadow-sm">
            <p className="text-sm font-semibold text-forest-deep">Publishing</p>
            <Label t="Status">
              <select className={inp} value={value.status} onChange={(e) => set({ status: e.target.value as any })}>
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published (live)</option>
              </select>
            </Label>
            <Label t="Web address (slug)">
              <input className={inp} value={value.slug} onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} />
            </Label>
            <Label t="Category">
              <input className={inp} list="blog-cats" value={value.category} onChange={(e) => set({ category: e.target.value })} />
              <datalist id="blog-cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
            </Label>
            <label className="flex items-center gap-2 rounded-xl border border-forest/15 bg-cream/30 px-3 py-2 text-sm font-semibold text-forest-deep">
              <input
                type="checkbox"
                checked={hasHomepageTag(value.tags)}
                onChange={(e) => set({ tags: toggleHomepageTag(tagsText, e.target.checked) })}
              />
              Feature in homepage journal
            </label>
            {hasHomepageTag(value.tags) && value.status !== "published" && (
              <p className="text-xs text-destructive">Set Status to Published so it shows on the homepage.</p>
            )}
            <Label t="Tags (comma separated)">
              <input className={inp} value={tagsText} onChange={(e) => { setTagsText(e.target.value); set({ tags: toggleHomepageTag(e.target.value, hasHomepageTag(value.tags)) }); }} />
            </Label>
          </section>

          {/* SEO */}
          <section className="space-y-3 rounded-2xl border border-forest/10 bg-white p-4 shadow-sm">
            <p className="text-sm font-semibold text-forest-deep">Google SEO</p>
            <Label t={`Google title (${value.seo_title.length}/60)`}>
              <input className={inp} value={value.seo_title} onChange={(e) => set({ seo_title: e.target.value })} />
            </Label>
            <Label t={`Google description (${value.seo_description.length}/160)`}>
              <input className={inp} value={value.seo_description} onChange={(e) => set({ seo_description: e.target.value })} />
            </Label>
            <div className="rounded-xl bg-cream/50 p-3">
              <p className="text-[11px] text-charcoal/50">Google preview</p>
              <p className="truncate text-[14px] text-forest-deep">{value.seo_title || value.title || "Title"}</p>
              <p className="text-[11px] text-forest">plantedandsimple.com/blog/{value.slug}</p>
              <p className="line-clamp-2 text-xs text-charcoal/70">{value.seo_description || value.excerpt}</p>
            </div>
          </section>

          <SeoDoctor value={{ ...value, image: value.featured_image_url }} onApply={(patch) => set(patch as any)} />
          {links && onLinksChange && <ConnectionsCard links={links} onChange={onLinksChange} contextText={`${value.title} ${value.tags} ${value.category}`} />}
        </aside>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(editor, document.body) : editor;
}

