import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Copy, Trash2, Pencil } from "lucide-react";
import { PageHeader, Empty } from "@/prep-kit/components/AppShell";
import { useDeletePlan, usePlans, useSavePlan } from "@/prep-kit/lib/data";
import { planRecipeCounts } from "@/prep-kit/lib/grocery";
import { CARD, LibraryTabs } from "@/prep-kit/components/ProfileKit";
import { PrepImage } from "@/prep-kit/components/PrepImage";
import { RECIPE_BY_ID } from "@/prep-kit/data/content";
import { DAYS, SLOTS } from "@/prep-kit/data/types";

export const Route = createFileRoute("/_authenticated/prep-app/plans")({
  head: () => ({ meta: [{ title: "Saved weeks — Planted & Simple" }, { name: "description", content: "Rename, repeat or delete past weeks." }, { property: "og:title", content: "Saved weeks — Planted & Simple" }, { property: "og:description", content: "Repeat weeks you loved." }] }),
  component: Plans,
});

function Plans() {
  const plans = usePlans();
  const save = useSavePlan();
  const del = useDeletePlan();
  const navigate = useNavigate();

  async function repeat(id: string) {
    const p = plans.data?.find((x) => x.id === id);
    if (!p) return;
    await save.mutateAsync({ name: `${p.name} (again)`, slots: p.slots, source: p.source, is_current: true, grocery_checked: [], prep_done: [] });
    toast.success("Loaded as this week");
    navigate({ to: "/prep-app/planner" });
  }

  // Collapse exact duplicates (same name + same meals), keeping the
  // current/newest copy, and offer one-tap cleanup of the extras.
  const seen = new Map<string, string>();
  const dupIds: string[] = [];
  for (const p of plans.data ?? []) {
    const key = `${p.name}|${JSON.stringify(p.slots)}`;
    if (seen.has(key) && !p.is_current) dupIds.push(p.id);
    else seen.set(key, p.id);
  }
  const shown = (plans.data ?? []).filter((p) => !dupIds.includes(p.id));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="My Library" title="Saved Weeks">
        {dupIds.length > 0 && (
          <button onClick={() => { if (confirm(`Remove ${dupIds.length} duplicate week${dupIds.length > 1 ? "s" : ""}?`)) dupIds.forEach((id) => del.mutate(id)); }} className="rounded-full border bg-card px-4 py-2 text-sm font-semibold text-primary">
            Clean {dupIds.length} duplicate{dupIds.length > 1 ? "s" : ""}
          </button>
        )}
      </PageHeader>
      <LibraryTabs active="/prep-app/plans" />
      {!plans.data?.length ? <Empty title="No weeks yet">Every week you plan is kept here so you can repeat it.</Empty> : (
        <ul className="space-y-3">
          {shown.map((p) => {
            const meals = [...planRecipeCounts(p.slots).values()].reduce((a, b) => a + b, 0);
            const thumbs = [...new Set(DAYS.flatMap((d) => SLOTS.map((sl) => p.slots[d]?.[sl]).filter(Boolean) as string[]))]
              .map((id) => RECIPE_BY_ID[id]).filter(Boolean).slice(0, 4);
            return (
              <li key={p.id} className={`${CARD} flex flex-wrap items-center gap-3 p-3`}>
                {thumbs.length > 0 && (
                  <span className="grid h-20 w-24 flex-none grid-cols-2 gap-0.5 overflow-hidden rounded-2xl">
                    {thumbs.map((r) => <PrepImage key={r!.id} src={r!.image} alt="" className={`h-full w-full object-cover ${thumbs.length === 1 ? "col-span-2 row-span-2" : ""}`} />)}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold text-[#173D26]">{p.name} {p.is_current && <span className="ml-2 rounded-full bg-[#C9A86A] px-2 py-0.5 align-middle text-[10px] font-extrabold uppercase text-white">This week</span>}</p>
                  <p className="text-xs font-semibold text-[#41584A]">{meals} meal{meals===1?"":"s"} · updated {new Date(p.updated_at).toLocaleDateString()}</p>
                </div>
                <button onClick={() => { const n = prompt("Rename this week", p.name); if (n?.trim()) save.mutate({ id: p.id, name: n.trim().slice(0, 80) }); }} className="rounded-full p-2 text-primary hover:bg-muted" aria-label="Rename"><Pencil className="h-4 w-4" /></button>
                {p.is_current ? <Link to="/prep-app/planner" className="flex items-center gap-1 rounded-full bg-[#2A5F3A] px-4 py-2 text-sm font-extrabold text-white shadow">View week</Link> : <button onClick={() => repeat(p.id)} className="flex items-center gap-1 rounded-full bg-[#2A5F3A] px-4 py-2 text-sm font-extrabold text-white shadow"><Copy className="h-4 w-4" /> View week</button>}
                <button onClick={() => { if (confirm("Delete this week?")) del.mutate(p.id); }} className="rounded-full p-2 text-destructive hover:bg-muted" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
