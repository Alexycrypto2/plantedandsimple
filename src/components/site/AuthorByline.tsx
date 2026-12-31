import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { openPinterest } from "./RecipeTools";
import { formatContentDate, isUpdatedAfterPublished } from "@/lib/seo";

/** Nora-style author row: logo avatar, Posted by, Published/Updated, Pin + Save. */
export function AuthorByline({ sectionLabel, sectionPath, title, image, publishedAt, updatedAt, minutes, center = false }: {
  sectionLabel: string;
  sectionPath: string;
  title: string;
  image?: string | null;
  publishedAt?: string | null;
  updatedAt?: string | null;
  minutes?: number;
  center?: boolean;
}) {
  const [href, setHref] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setHref(window.location.href), []);
  const align = center ? "items-center text-center" : "items-start text-left";
  const rowAlign = center ? "justify-center" : "justify-start";
  return (
    <div className={`mt-5 flex flex-col ${align}`}>
      <nav aria-label="Breadcrumb" className={`flex flex-wrap items-center gap-1.5 text-xs text-charcoal/60 ${rowAlign}`}>
        <Link to="/" className="font-semibold text-forest underline underline-offset-2">Home</Link>
        <span aria-hidden="true">›</span>
        <a href={sectionPath} className="font-semibold text-forest underline underline-offset-2">{sectionLabel}</a>
        <span aria-hidden="true">›</span>
        <span className="max-w-[16rem] truncate sm:max-w-md">{title}</span>
      </nav>
      <div className={`mt-4 flex items-center gap-3 ${rowAlign}`}>
        <Link to="/about" aria-label="About the PlantedAndSimple Kitchen" className="block h-14 w-14 shrink-0 overflow-hidden rounded-full shadow-sm ring-1 ring-forest/15">
          <img src="/__l5e/assets-v1/b137bf5e-fbeb-4e86-950d-b92107a8e556/plantedandsimple-logo.png" alt="PlantedAndSimple logo" className="h-full w-full scale-[2.4] object-cover object-[50%_36%]" loading="lazy" />
        </Link>
        <div className="text-left">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-charcoal/50">Posted by</p>
          <p className="text-sm font-semibold text-forest-deep">
            <Link to="/about" className="underline underline-offset-2">PlantedAndSimple Kitchen</Link>
          </p>
          <p className="mt-0.5 text-xs text-charcoal/60">
            {publishedAt ? <>Published <time dateTime={publishedAt}>{formatContentDate(publishedAt)}</time></> : null}
            {isUpdatedAfterPublished(publishedAt, updatedAt) ? <> · Updated <time dateTime={updatedAt ?? undefined}>{formatContentDate(updatedAt)}</time></> : null}
            {minutes ? <> · {minutes} min read</> : null}
          </p>
        </div>
      </div>
      <div className={`no-print mt-4 flex w-full max-w-md gap-2 ${center ? "mx-auto" : ""}`}>
        <button type="button" onClick={() => openPinterest(window.location.pathname, image, title)} className="flex-1 rounded-lg bg-forest px-4 py-3 text-sm font-bold text-cream hover:bg-forest-deep">Pin</button>
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(href || window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ } }} className="flex-1 rounded-lg border border-forest/25 bg-white px-4 py-3 text-sm font-bold text-forest hover:bg-cream-warm">{copied ? "Link copied" : "Save"}</button>
      </div>
    </div>
  );
}
