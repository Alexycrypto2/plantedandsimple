import { toast } from "sonner";
import { PopupPanel } from "@/components/admin/PopupPanel";
import { Button } from "@/components/ui/button";
import { hasHomepageTag, homepageShelf } from "@/lib/content/homepage-pick";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { adminGetLinks, adminSetLinks } from "@/lib/library/admin.functions";
import { BlogEditor } from "@/components/admin/BlogEditor";
import { InternalLinksPanel } from "@/components/admin/InternalLinksPanel";
import { useEffect, useMemo, useRef, useState } from "react";
import { csvCell } from "@/lib/csv";
import { supabase } from "@/integrations/supabase/client";
import {
  AiStudioPanel,
  AssistantPanel,
  ApprovalQueuePanel,
  IntegrationsPanel,
} from "@/components/admin/AiPanels";
import { BlogStudioPanel, PinterestStudioPanel } from "@/components/admin/BlogStudio";
import { PinPublisher } from "@/components/admin/PinPublisher";
import { CampaignPanel } from "@/components/admin/CampaignPanel";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsPanel";
import { TechnicalDashboard } from "@/components/admin/TechnicalDashboard";
import { AiBlogWriterModal, type AiBlogDraft } from "@/components/admin/AiBlogWriter";
import { TrendingPanel } from "@/components/admin/TrendingPanel";
import { SeoDoctor } from "@/components/admin/SeoDoctor";
import {
  IntelligencePanel,
  BrandPanel,
} from "@/components/admin/LearningPanels";
import {
  adminMe,
  adminListReviews,
  adminSetReviewApproval,
  adminDeleteReview,
  adminDeleteReviewPhoto,
  adminListBuyers,
  adminSalesStats,
  adminListAdmins,
  adminAddAdminByEmail,
  adminRemoveAdmin,
  type AdminReview,
  type BuyerRow,
  type SalesStats,
  type AdminUserRow,
} from "@/lib/admin.functions";
import {
  adminListAffiliates,
  adminCreateAffiliate,
  adminUpdateAffiliate,
  adminDeleteAffiliate,
  adminListReferrals,
  adminSetReferralPaid,
  type AffiliateRow,
  type AffiliateReferral,
} from "@/lib/affiliates.functions";
import {
  adminGetPricing,
  adminUpdatePricing,
  type PublicPricing,
  type AdminUpdatePricingResult,
} from "@/lib/pricing.functions";
import {
  adminListProducts,
  adminUpsertProduct,
  adminDeleteProduct,
  adminUpsertCategory,
  adminDeleteCategory,
  listCategories,
  type AdminProduct,
  type Category,
} from "@/lib/products.functions";
import {
  adminListPosts,
  adminUpsertPost,
  adminDeletePost,
  adminSetPostHomepage,
  type AdminPost,
} from "@/lib/blog.functions";
import {
  getDashboardStats,
  type DashboardStats,
} from "@/lib/dashboard.functions";
import { AdminShell, MetricCard, PanelCard, SectionTabs, FlowRibbon } from "@/components/admin/AdminShell";
import { LibrarySection } from "@/components/admin/LibraryPanel";
import { RecipesSection } from "@/components/admin/RecipesPanel";
import { productImage } from "@/components/site/ProductFamily";
import { SubscribersPanel } from "@/components/admin/SubscribersPanel";
import { EmailStudio } from "@/components/admin/EmailStudio";
import { MealPrepPanel } from "@/components/admin/MealPrepPanel";
import { CookbookLibraryPanel } from "@/components/admin/CookbookLibraryPanel";
import {
  DollarSign, Users, Mail, Gift, Download, Package, FileText,
  Sparkles, ShoppingBag, ArrowUpRight, Image as ImageIcon, Bot,
  Tags, Star, Handshake, ShieldCheck, Plug, Palette, Brain, TrendingUp,
  ChefHat, Megaphone, BookOpen, LayoutDashboard,
  Search, X, ArrowUp, ExternalLink,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminPage,
  head: () => ({
    meta: [
      { title: "Admin · PlantedAndSimple" },
      { name: "description", content: "Manage PlantedAndSimple content, customers, and Pinterest publishing." },
      { property: "og:title", content: "Admin · PlantedAndSimple" },
      { property: "og:description", content: "Manage PlantedAndSimple content, customers, and Pinterest publishing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

type Me = { userId: string; email: string | null; roles: ("boss" | "admin")[] };
type Tab =
  | "dashboard"
  | "library"
  | "recipes"
  | "blogs"
  | "ai-studio"
  | "pinterest"
  | "campaigns"
  | "products"
  | "meal-prep"
  | "prep-cookbooks"
  | "audience"
  | "popup"
  | "approvals"
  | "analytics"
  | "technical-dashboard"
  | "settings";

function AdminPage() {
  const navigate = useNavigate();
  const [me, setMe] = useState<Me | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTabState] = useState<Tab>("dashboard");

  // Remember the open workspace in the URL (?tab=) and browser memory so
  // refreshing or coming back never resets to Dashboard.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("tab");
    const saved = fromUrl || window.localStorage.getItem("ps_admin_tab");
    if (saved) setTabState(saved as Tab);
  }, []);
  const setTab = (t: Tab) => {
    setTabState(t);
    try { window.localStorage.setItem("ps_admin_tab", t); } catch { /* ignore */ }
    const url = new URL(window.location.href);
    url.searchParams.set("tab", t);
    window.history.replaceState(window.history.state, "", url.toString());
  };

  useEffect(() => {
    adminMe()
      .then((res) => setMe(res as Me))
      .catch(() =>
        setErr("We couldn't verify your sign-in. Please sign in again to reopen the admin panel."),
      );
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  };

  if (err) {
    return (
      <div className="grid min-h-screen place-items-center bg-cream px-6 text-center">
        <div className="max-w-md">
          <h1 className="font-display text-2xl italic text-forest-deep">
            Sign-in needs refreshing
          </h1>
          <p className="mt-2 text-sm text-charcoal/70">{err}</p>
          <button
            onClick={logout}
            className="mt-6 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream hover:bg-forest-deep"
          >
            Sign in again
          </button>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="grid min-h-screen place-items-center bg-cream text-charcoal/60">
        Loading…
      </div>
    );
  }

  const isBoss = me.roles.includes("boss");
  const tabs: Tab[] = isBoss
    ? [
        "dashboard",
        "library",
        "recipes",
        "blogs",
        "ai-studio",
        "pinterest",
        "campaigns",
        "products",
        "meal-prep",
        "prep-cookbooks",
        "audience",
        "popup",
        "approvals",
        "analytics",
        "technical-dashboard",
        "settings",
      ]
    : ["analytics"];
  const activeTab = tabs.includes(tab) ? tab : isBoss ? "dashboard" : "analytics";

  return (
    <AdminShell
      tabs={tabs}
      activeTab={activeTab}
      onSelect={(t) => setTab(t as Tab)}
      email={me.email}
      isBoss={isBoss}
      onLogout={logout}
    >
      {activeTab === "dashboard" && isBoss && <DashboardSection onNavigate={(t) => setTab(t as Tab)} />}
      {activeTab === "library" && isBoss && <LibrarySection onNavigate={(t) => setTab(t as Tab)} />}
      {activeTab === "recipes" && isBoss && <RecipesSection />}
      {activeTab === "blogs" && isBoss && <BlogsSection />}
      {activeTab === "ai-studio" && isBoss && <AiStudioSection onNavigate={(t) => setTab(t as Tab)} />}
      {activeTab === "pinterest" && isBoss && (
        <Section
          tabs={[
            { id: "studio", label: "Pin Studio", icon: ImageIcon },
            { id: "publish", label: "Publish & Schedule", icon: Sparkles },
          ]}
        >
          {(t) => (
            <>
              {t === "studio" && <PinterestStudioPanel />}
              {t === "publish" && <PinPublisher />}
            </>
          )}
        </Section>
      )}
      {activeTab === "campaigns" && isBoss && <CampaignPanel />}
      {activeTab === "products" && isBoss && <ProductsSection />}
      {activeTab === "meal-prep" && isBoss && <MealPrepPanel />}
      {activeTab === "prep-cookbooks" && isBoss && <CookbookLibraryPanel />}
      {activeTab === "audience" && isBoss && <AudienceSection />}
      {activeTab === "popup" && isBoss && <PopupPanel />}
      {activeTab === "approvals" && isBoss && <ApprovalQueuePanel />}
      {activeTab === "analytics" && <AnalyticsSection isBoss={isBoss} onNavigate={(t) => setTab(t as Tab)} />}
      {activeTab === "technical-dashboard" && isBoss && <TechnicalDashboard />}
      {activeTab === "settings" && isBoss && <SettingsSection meId={me.userId} />}
    </AdminShell>
  );
}

/* ---------------------------------------------------------------- sections */

function Section({
  tabs, children,
}: {
  tabs: { id: string; label: string; icon?: any }[];
  children: (tab: string) => React.ReactNode;
}) {
  const [tab, setTab] = useState(tabs[0]!.id);
  return (
    <div>
      {tabs.length > 1 && <SectionTabs tabs={tabs} active={tab} onSelect={setTab} />}
      <div key={tab} className="duration-300 animate-in fade-in slide-in-from-bottom-1">
        {children(tab)}
      </div>
    </div>
  );
}

function DashboardSection({ onNavigate }: { onNavigate: (t: string) => void }) {
  return (
    <Section
      tabs={[
        { id: "today", label: "Today", icon: Sparkles },
        { id: "intelligence", label: "AI Intelligence", icon: Brain },
      ]}
    >
      {(t) => (
        <>
          {t === "today" && <OverviewPanel onNavigate={onNavigate} />}
          {t === "intelligence" && <IntelligencePanel />}
        </>
      )}
    </Section>
  );
}

function BlogsSection() {
  return (
    <Section
      tabs={[
        { id: "posts", label: "All posts", icon: FileText },
        { id: "writer", label: "AI Blog Assistant", icon: Sparkles },
        { id: "links", label: "Internal links & tags", icon: FileText },
      ]}
    >
      {(t) => (
        <>
          {t === "posts" && <BlogPanel />}
          {t === "writer" && <BlogStudioPanel />}
          {t === "links" && <InternalLinksPanel />}
        </>
      )}
    </Section>
  );
}

function AiStudioSection({ onNavigate }: { onNavigate: (t: string) => void }) {
  return (
    <Section
      tabs={[
        { id: "trending", label: "Trend Radar", icon: TrendingUp },
        { id: "assistant", label: "Assistant", icon: Bot },
        { id: "images", label: "Image Studio", icon: ImageIcon },
      ]}
    >
      {(t) => (
        <>
          {t === "trending" && (
            <TrendingPanel
              onWriteBlog={(topic, keywords) => {
                sessionStorage.setItem("ps_ai_blog_seed", JSON.stringify({ topic, keywords }));
                onNavigate("blogs");
              }}
              onWriteRecipe={(topic, keywords) => {
                sessionStorage.setItem("ps_ai_recipe_seed", JSON.stringify({ topic, keywords }));
                onNavigate("recipes");
              }}
            />
          )}
          {t === "assistant" && <AssistantPanel />}
          {t === "images" && <AiStudioPanel />}
        </>
      )}
    </Section>
  );
}

function ProductsSection() {
  return (
    <Section
      tabs={[
        { id: "catalog", label: "Catalog", icon: Package },
        { id: "categories", label: "Categories", icon: Tags },
        { id: "pricing", label: "Pricing", icon: DollarSign },
      ]}
    >
      {(t) => (
        <>
          {t === "catalog" && <ProductsPanel />}
          {t === "categories" && <CategoriesPanel />}
          {t === "pricing" && <PricingPanel />}
        </>
      )}
    </Section>
  );
}

function AudienceSection() {
  return (
    <Section
      tabs={[
        { id: "subscribers", label: "Email list", icon: Users },
        { id: "buyers", label: "Buyers", icon: Users },
        { id: "reviews", label: "Reviews", icon: Star },
        { id: "affiliates", label: "Affiliates", icon: Handshake },
        { id: "popup", label: "Free guide popup", icon: Sparkles },
      ]}
    >
      {(t) => (
        <>
          {t === "subscribers" && <><EmailStudio /><SubscribersPanel /></>}
          {t === "buyers" && <BuyersPanel />}
          {t === "reviews" && <ReviewsPanel />}
          {t === "affiliates" && <AffiliatesPanel />}
          {t === "popup" && <PopupPanel />}
        </>
      )}
    </Section>
  );
}

function AnalyticsSection({ isBoss, onNavigate }: { isBoss: boolean; onNavigate: (t: string) => void }) {
  if (!isBoss) return <SalesPanel />;
  return (
    <div>
      <button onClick={() => onNavigate("technical-dashboard")} className="mb-4 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream hover:bg-forest-deep">Open Technical Dashboard →</button>
    <Section
      tabs={[
        { id: "traffic", label: "Traffic & channels", icon: TrendingUp },
        { id: "performance", label: "Performance", icon: TrendingUp },
        { id: "learning", label: "Learned patterns", icon: Brain },
      ]}
    >
      {(t) => (
        <>
          {t === "traffic" && <AnalyticsDashboard />}
          {t === "performance" && <SalesPanel />}
          {t === "learning" && <IntelligencePanel />}
        </>
      )}
    </Section>
    </div>
  );
}

function SettingsSection({ meId }: { meId: string }) {
  return (
    <Section
      tabs={[
        { id: "integrations", label: "Integrations & keys", icon: Plug },
        { id: "brand", label: "Brand rules", icon: Palette },
        { id: "team", label: "Team & roles", icon: ShieldCheck },
      ]}
    >
      {(t) => (
        <>
          {t === "integrations" && <IntegrationsPanel />}
          {t === "brand" && <BrandPanel />}
          {t === "team" && <AdminsPanel meId={meId} />}
        </>
      )}
    </Section>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-charcoal/50">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl italic text-forest-deep">
        {value}
      </p>
    </div>
  );
}

function SalesPanel() {
  const [stats, setStats] = useState<SalesStats | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    adminSalesStats()
      .then(setStats)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
  }, []);

  if (err) return <p className="text-red-600">{err}</p>;
  if (!stats) return <p className="text-charcoal/60">Loading analytics…</p>;

  const maxSales = Math.max(1, ...stats.daily.map((d) => d.sales));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total sales" value={stats.total_sales} />
        <StatCard
          label="Revenue"
          value={`$${stats.total_revenue.toLocaleString()}`}
        />
        <StatCard label="Sales · 7 days" value={stats.sales_last_7_days} />
        <StatCard label="Sales · 30 days" value={stats.sales_last_30_days} />
        <StatCard label="Downloads" value={stats.total_downloads} />
        <StatCard label="Email subscribers" value={stats.subscribers} />
        <StatCard
          label="Reviews (approved / total)"
          value={`${stats.reviews_approved} / ${stats.reviews_total}`}
        />
        <StatCard
          label="Avg rating"
          value={
            stats.average_rating != null
              ? `${stats.average_rating.toFixed(2)} ★`
              : "—"
          }
        />
      </div>

      <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
          Last 14 days · daily sales
        </p>
        <div className="mt-4 flex h-40 items-end gap-2">
          {stats.daily.map((d) => (
            <div
              key={d.date}
              className="group flex flex-1 flex-col items-center justify-end"
              title={`${d.date}: ${d.sales} sale${d.sales === 1 ? "" : "s"}`}
            >
              <div
                className="w-full rounded-t bg-forest transition group-hover:bg-forest-deep"
                style={{ height: `${(d.sales / maxSales) * 100}%` }}
              />
              <span className="mt-1 hidden text-[10px] text-charcoal/50 sm:block">
                {d.date.slice(5)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
          Quick links
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-forest/20 px-4 py-2 text-xs font-semibold text-charcoal/70 hover:bg-forest/5"
          >
            Open sales page ↗
          </a>
          <a
            href="/thank-you"
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-forest/20 px-4 py-2 text-xs font-semibold text-charcoal/70 hover:bg-forest/5"
          >
            Thank-you page ↗
          </a>
        </div>
      </div>
    </div>
  );
}

function ReviewsPanel() {
  const [rows, setRows] = useState<AdminReview[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<"pending" | "approved" | "all">("pending");

  const load = () => {
    setErr(null);
    adminListReviews()
      .then(setRows)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
  };

  useEffect(load, []);

  if (err) return <p className="text-red-600">{err}</p>;
  if (!rows) return <p className="text-charcoal/60">Loading reviews…</p>;

  const filtered = rows.filter((r) =>
    filter === "all" ? true : filter === "approved" ? r.approved : !r.approved,
  );
  const counts = {
    pending: rows.filter((r) => !r.approved).length,
    approved: rows.filter((r) => r.approved).length,
    all: rows.length,
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {(["pending", "approved", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${
              filter === f
                ? "bg-forest text-cream"
                : "border border-forest/20 text-charcoal/70 hover:bg-forest/5"
            }`}
          >
            {f} ({counts[f]})
          </button>
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="text-charcoal/60">No reviews in this view.</p>
      )}
      <div className="grid gap-4">
        {filtered.map((r) => (
          <ReviewCard key={r.id} row={r} onChange={load} />
        ))}
      </div>
    </div>
  );
}

function ReviewCard({
  row,
  onChange,
}: {
  row: AdminReview;
  onChange: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const wrap = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        {row.photo_signed_url ? (
          <img
            src={row.photo_signed_url}
            alt={`Photo from ${row.name}`}
            className="size-16 shrink-0 rounded-full object-cover ring-1 ring-forest/20"
          />
        ) : (
          <div className="grid size-16 shrink-0 place-items-center rounded-full bg-sage/15 text-lg text-forest">
            {row.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-charcoal">{row.name}</p>
            {(row.country || row.location) && (
              <p className="text-xs text-charcoal/50">
                · {row.country || row.location}
              </p>
            )}
            <span className="text-forest">
              {"★".repeat(row.rating)}
              <span className="text-charcoal/20">
                {"★".repeat(5 - row.rating)}
              </span>
            </span>
            {row.approved ? (
              <span className="rounded-full bg-sage/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-forest">
                Approved
              </span>
            ) : (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                Pending
              </span>
            )}
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm text-charcoal/85">
            {row.quote}
          </p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-charcoal/40">
            {new Date(row.created_at).toLocaleString()} · txn{" "}
            {row.stripe_session_id ?? "—"}
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2 border-t border-forest/10 pt-4">
        {row.approved ? (
          <button
            disabled={busy}
            onClick={() =>
              wrap(() =>
                adminSetReviewApproval({
                  data: { id: row.id, approved: false },
                }),
              )
            }
            className="rounded-full border border-amber-500 px-4 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
          >
            Unapprove
          </button>
        ) : (
          <button
            disabled={busy}
            onClick={() =>
              wrap(() =>
                adminSetReviewApproval({
                  data: { id: row.id, approved: true },
                }),
              )
            }
            className="rounded-full bg-forest px-4 py-1.5 text-xs font-semibold text-cream hover:bg-forest-deep disabled:opacity-50"
          >
            Approve
          </button>
        )}
        {row.photo_path && (
          <button
            disabled={busy}
            onClick={() =>
              wrap(() => adminDeleteReviewPhoto({ data: { id: row.id } }))
            }
            className="rounded-full border border-forest/20 px-4 py-1.5 text-xs font-semibold text-charcoal/70 hover:bg-forest/5 disabled:opacity-50"
          >
            Remove photo
          </button>
        )}
        <button
          disabled={busy}
          onClick={() => {
            if (!confirm("Delete this review permanently?")) return;
            wrap(() => adminDeleteReview({ data: { id: row.id } }));
          }}
          className="ml-auto rounded-full border border-red-300 px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function BuyersPanel() {
  const [rows, setRows] = useState<BuyerRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    setErr(null);
    adminListBuyers()
      .then(setRows)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
  }, []);

  if (err) return <p className="text-red-600">{err}</p>;
  if (!rows) return <p className="text-charcoal/60">Loading buyers…</p>;

  const filtered = q
    ? rows.filter((r) => r.email.toLowerCase().includes(q.toLowerCase()))
    : rows;

  const copyAll = () =>
    navigator.clipboard.writeText(filtered.map((r) => r.email).join(", "));

  const downloadCsv = () => {
    const header =
      "email,transaction_id,purchased_at,downloads,last_downloaded_at\n";
    const body = filtered
      .map((r) =>
        [
          r.email,
          r.transaction_id,
          r.purchased_at,
          r.download_count,
          r.last_downloaded_at ?? "",
        ]
          .map(csvCell)
          .join(","),
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `buyers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search email…"
          className="w-full max-w-xs rounded-full border border-forest/20 bg-white px-4 py-2 text-sm outline-none focus:border-forest"
        />
        <p className="text-sm text-charcoal/60">
          {filtered.length} buyer{filtered.length === 1 ? "" : "s"}
        </p>
        <div className="ml-auto flex gap-2">
          <button
            onClick={copyAll}
            className="rounded-full border border-forest/20 px-4 py-2 text-xs font-semibold text-charcoal/70 hover:bg-forest/5"
          >
            Copy emails
          </button>
          <button
            onClick={downloadCsv}
            className="rounded-full bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest-deep"
          >
            Download CSV
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-forest/5 text-left text-xs uppercase tracking-wider text-charcoal/60">
            <tr>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Purchased</th>
              <th className="px-4 py-3">Downloads</th>
              <th className="px-4 py-3">Last download</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/5">
            {filtered.map((r) => (
              <tr key={r.transaction_id} className="hover:bg-forest/5">
                <td className="px-4 py-3 font-medium text-charcoal">
                  {r.email}
                </td>
                <td className="px-4 py-3 text-charcoal/70">
                  {new Date(r.purchased_at).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-charcoal/70">
                  {r.download_count}
                </td>
                <td className="px-4 py-3 text-charcoal/70">
                  {r.last_downloaded_at
                    ? new Date(r.last_downloaded_at).toLocaleDateString()
                    : "—"}
                </td>
                <td className="px-4 py-3">
                  <a
                    href={`mailto:${r.email}?subject=${encodeURIComponent(
                      "About your PlantedAndSimple cookbook",
                    )}`}
                    className="rounded-full bg-forest px-3 py-1.5 text-xs font-semibold text-cream hover:bg-forest-deep"
                  >
                    Email
                  </a>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-charcoal/50"
                >
                  No buyers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminsPanel({ meId }: { meId: string }) {
  const [rows, setRows] = useState<AdminUserRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    setErr(null);
    adminListAdmins()
      .then(setRows)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
  };

  useEffect(load, []);

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      await adminAddAdminByEmail({ data: { email } });
      setMsg(`Added ${email} as admin.`);
      setEmail("");
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to add admin");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
          Invite an admin
        </p>
        <p className="mt-1 text-sm text-charcoal/60">
          They must first sign up at{" "}
          <a className="underline" href="/auth" target="_blank" rel="noreferrer">
            /auth
          </a>
          . Then enter their email below to grant admin access (sales analytics
          only).
        </p>
        <form onSubmit={onAdd} className="mt-4 flex flex-wrap gap-2">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="person@example.com"
            className="flex-1 rounded-full border border-forest/20 bg-white px-4 py-2 text-sm outline-none focus:border-forest"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-forest px-6 py-2 text-sm font-semibold text-cream hover:bg-forest-deep disabled:opacity-60"
          >
            {busy ? "Adding…" : "Add admin"}
          </button>
        </form>
        {msg && <p className="mt-2 text-sm text-charcoal/70">{msg}</p>}
      </div>

      {err && <p className="text-red-600">{err}</p>}
      {!rows ? (
        <p className="text-charcoal/60">Loading team…</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-forest/5 text-left text-xs uppercase tracking-wider text-charcoal/60">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Roles</th>
                <th className="px-4 py-3">Since</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/5">
              {rows.map((r) => {
                const isBoss = r.roles.includes("boss");
                return (
                  <tr key={r.user_id}>
                    <td className="px-4 py-3 font-medium">
                      {r.email ?? r.user_id}
                    </td>
                    <td className="px-4 py-3">
                      {r.roles.map((role) => (
                        <span
                          key={role}
                          className={`mr-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest ${
                            role === "boss"
                              ? "bg-forest text-cream"
                              : "bg-sage/20 text-forest"
                          }`}
                        >
                          {role}
                        </span>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-charcoal/60">
                      {r.created_at
                        ? new Date(r.created_at).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!isBoss && r.user_id !== meId && (
                        <button
                          onClick={async () => {
                            if (!confirm(`Remove admin access for ${r.email}?`))
                              return;
                            try {
                              await adminRemoveAdmin({
                                data: { user_id: r.user_id },
                              });
                              load();
                            } catch (e) {
                              alert(
                                e instanceof Error ? e.message : "Failed",
                              );
                            }
                          }}
                          className="rounded-full border border-red-300 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AffiliatesPanel() {
  const [rows, setRows] = useState<AffiliateRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pct, setPct] = useState(50);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setErr(null);
    adminListAffiliates()
      .then(setRows)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
  };
  useEffect(load, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminCreateAffiliate({ data: { name, email, commission_pct: pct } });
      setName("");
      setEmail("");
      setPct(50);
      setCreating(false);
      load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async (code: string) => {
    await navigator.clipboard.writeText(`https://plantedandsimple.com/?ref=${code}`);
  };

  if (err) return <p className="text-red-600">{err}</p>;
  if (!rows) return <p className="text-charcoal/60">Loading affiliates…</p>;

  const totalPending = rows.reduce((s, r) => s + r.commission_pending, 0);
  const totalPaid = rows.reduce((s, r) => s + r.commission_paid, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Affiliates" value={rows.length} />
        <StatCard label="Pending commission" value={`$${totalPending.toFixed(2)}`} />
        <StatCard label="Paid commission" value={`$${totalPaid.toFixed(2)}`} />
      </div>

      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
          Affiliates
        </p>
        <button
          onClick={() => setCreating((s) => !s)}
          className="rounded-full bg-forest px-5 py-2 text-xs font-semibold text-cream hover:bg-forest-deep"
        >
          {creating ? "Cancel" : "+ Add affiliate"}
        </button>
      </div>

      {creating && (
        <form
          onSubmit={create}
          className="grid gap-3 rounded-2xl border border-forest/10 bg-white p-5 shadow-sm sm:grid-cols-4"
        >
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            className="rounded-lg border border-forest/20 px-3 py-2 text-sm outline-none focus:border-forest sm:col-span-1"
          />
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            className="rounded-lg border border-forest/20 px-3 py-2 text-sm outline-none focus:border-forest sm:col-span-2"
          />
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={100}
              step="0.01"
              value={pct}
              onChange={(e) => setPct(Number(e.target.value))}
              className="w-20 rounded-lg border border-forest/20 px-3 py-2 text-sm outline-none focus:border-forest"
            />
            <span className="text-sm text-charcoal/60">%</span>
            <button
              type="submit"
              disabled={busy}
              className="ml-auto rounded-full bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest-deep disabled:opacity-60"
            >
              {busy ? "…" : "Create"}
            </button>
          </div>
          <p className="text-xs text-charcoal/60 sm:col-span-4">
            A unique referral code and link are generated automatically. Ask the
            affiliate to sign up at <a className="underline" href="/auth">/auth</a>{" "}
            using this same email to access their dashboard at <code>/affiliate</code>.
          </p>
        </form>
      )}

      <div className="space-y-3">
        {rows.length === 0 && (
          <p className="rounded-2xl border border-dashed border-forest/20 p-8 text-center text-charcoal/50">
            No affiliates yet.
          </p>
        )}
        {rows.map((a) => (
          <AffiliateCard
            key={a.id}
            row={a}
            open={openId === a.id}
            onToggle={() => setOpenId(openId === a.id ? null : a.id)}
            onCopy={() => copyLink(a.code)}
            onChange={load}
          />
        ))}
      </div>
    </div>
  );
}

function AffiliateCard({
  row,
  open,
  onToggle,
  onCopy,
  onChange,
}: {
  row: AffiliateRow;
  open: boolean;
  onToggle: () => void;
  onCopy: () => void;
  onChange: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(row.name);
  const [email, setEmail] = useState(row.email);
  const [pct, setPct] = useState(row.commission_pct);
  const [busy, setBusy] = useState(false);
  const [refs, setRefs] = useState<AffiliateReferral[] | null>(null);

  useEffect(() => {
    if (open && refs === null) {
      adminListReferrals({ data: { affiliate_id: row.id } })
        .then(setRefs)
        .catch(() => setRefs([]));
    }
  }, [open, row.id, refs]);

  const wrap = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      onChange();
      setRefs(null);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const link = `https://plantedandsimple.com/?ref=${row.code}`;

  return (
    <div className="rounded-2xl border border-forest/10 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 px-5 py-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-charcoal">{row.name}</p>
            <span className="text-xs text-charcoal/50">{row.email}</span>
            <span className="rounded-full bg-forest/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-forest">
              {row.code}
            </span>
            {row.disabled && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                Disabled
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-[10px] text-charcoal/50 truncate">{link}</p>
        </div>
        <div className="grid grid-cols-4 gap-3 text-center text-xs">
          <Metric label="Clicks" value={row.clicks} />
          <Metric label="Sales" value={row.sales} />
          <Metric label="Revenue" value={`$${row.revenue.toFixed(0)}`} />
          <Metric label="Comm" value={`$${row.commission_total.toFixed(0)}`} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onCopy}
            className="rounded-full border border-forest/20 px-3 py-1.5 text-xs font-semibold text-charcoal/70 hover:bg-forest/5"
          >
            Copy link
          </button>
          <button
            onClick={onToggle}
            className="rounded-full border border-forest/20 px-3 py-1.5 text-xs font-semibold text-charcoal/70 hover:bg-forest/5"
          >
            {open ? "Close" : "View"}
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-4 border-t border-forest/10 px-5 py-5">
          <div className="flex flex-wrap items-center gap-2">
            {editing ? (
              <>
                <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg border border-forest/20 px-3 py-1.5 text-sm" />
                <input value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-lg border border-forest/20 px-3 py-1.5 text-sm" />
                <input type="number" min={1} max={100} step="0.01" value={pct} onChange={(e) => setPct(Number(e.target.value))} className="w-20 rounded-lg border border-forest/20 px-3 py-1.5 text-sm" />
                <span className="text-sm text-charcoal/60">%</span>
                <button
                  disabled={busy}
                  onClick={() =>
                    wrap(async () => {
                      await adminUpdateAffiliate({
                        data: { id: row.id, name, email, commission_pct: pct },
                      });
                      setEditing(false);
                    })
                  }
                  className="rounded-full bg-forest px-4 py-1.5 text-xs font-semibold text-cream hover:bg-forest-deep"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditing(false)}
                  className="rounded-full border border-forest/20 px-4 py-1.5 text-xs font-semibold"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <p className="text-sm text-charcoal/70">
                  Commission: <span className="font-semibold">{row.commission_pct}%</span>
                </p>
                <button
                  onClick={() => setEditing(true)}
                  className="rounded-full border border-forest/20 px-4 py-1.5 text-xs font-semibold text-charcoal/70 hover:bg-forest/5"
                >
                  Edit
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    wrap(() =>
                      adminUpdateAffiliate({
                        data: { id: row.id, disabled: !row.disabled },
                      }),
                    )
                  }
                  className="rounded-full border border-amber-400 px-4 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                >
                  {row.disabled ? "Enable" : "Disable"}
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (!confirm(`Delete affiliate ${row.name}? Referrals will also be removed.`)) return;
                    wrap(() => adminDeleteAffiliate({ data: { id: row.id } }));
                  }}
                  className="ml-auto rounded-full border border-red-300 px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </>
            )}
          </div>

          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sage">
              Referrals
            </p>
            {refs === null ? (
              <p className="mt-2 text-sm text-charcoal/60">Loading…</p>
            ) : refs.length === 0 ? (
              <p className="mt-2 text-sm text-charcoal/60">No referrals yet.</p>
            ) : (
              <div className="mt-2 overflow-x-auto rounded-lg border border-forest/10">
                <table className="w-full text-sm">
                  <thead className="bg-forest/5 text-left text-xs uppercase tracking-wider text-charcoal/60">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Product</th>
                      <th className="px-3 py-2">Sale</th>
                      <th className="px-3 py-2">Commission</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-forest/5">
                    {refs.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 text-charcoal/70">
                          {new Date(r.purchased_at).toLocaleDateString()}
                        </td>
                        <td className="px-3 py-2 text-charcoal/70">{r.product ?? "—"}</td>
                        <td className="px-3 py-2">${r.sale_amount.toFixed(2)}</td>
                        <td className="px-3 py-2 font-semibold">${r.commission_amount.toFixed(2)}</td>
                        <td className="px-3 py-2">
                          {r.status === "paid" ? (
                            <span className="rounded-full bg-sage/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-forest">
                              Paid
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            onClick={() =>
                              wrap(() =>
                                adminSetReferralPaid({
                                  data: { id: r.id, paid: r.status !== "paid" },
                                }),
                              )
                            }
                            className="rounded-full border border-forest/20 px-3 py-1 text-xs font-semibold text-charcoal/70 hover:bg-forest/5"
                          >
                            {r.status === "paid" ? "Mark pending" : "Mark paid"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="font-mono text-[9px] uppercase tracking-widest text-charcoal/50">{label}</p>
      <p className="font-semibold text-forest-deep">{value}</p>
    </div>
  );
}

function PricingPanel() {
  const [pricing, setPricing] = useState<PublicPricing | null>(null);
  const [priceInput, setPriceInput] = useState("");
  const [compareInput, setCompareInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [syncInfo, setSyncInfo] = useState<AdminUpdatePricingResult | null>(null);

  const load = () => {
    adminGetPricing()
      .then((p) => {
        setPricing(p);
        setPriceInput(p.price_display);
        setCompareInput(p.compare_at_display);
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
  };

  useEffect(load, []);

  const save = async () => {
    setSaving(true);
    setErr(null);
    setMsg(null);
    setSyncInfo(null);
    try {
      const price_cents = Math.round(parseFloat(priceInput) * 100);
      const compare_at_cents = Math.round(parseFloat(compareInput) * 100);
      const res = await adminUpdatePricing({
        data: {
          price_cents,
          compare_at_cents,
          currency: pricing?.currency ?? "USD",
        },
      });
      setPricing(res.pricing);
      setSyncInfo(res);
      setMsg("Pricing updated. The sales page now shows the new price.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (err && !pricing)
    return <p className="text-red-600">{err}</p>;
  if (!pricing)
    return <p className="text-charcoal/60">Loading pricing…</p>;

  const priceNum = parseFloat(priceInput) || 0;
  const compareNum = parseFloat(compareInput) || 0;
  const discountPct =
    compareNum > priceNum && compareNum > 0
      ? Math.round(((compareNum - priceNum) / compareNum) * 100)
      : 0;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm">
        <h2 className="font-display text-2xl italic text-forest-deep">
          Pricing
        </h2>
        <p className="mt-1 text-sm text-charcoal/60">
          Edit the sale price and the crossed-out compare-at price. Changes
          apply to the sales page immediately and sync to the Paddle checkout.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-charcoal/60">
              Sale price ({pricing.currency})
            </span>
            <input
              type="number"
              step="0.01"
              min="0.70"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              className="mt-1 w-full rounded-lg border border-forest/20 bg-cream/40 px-4 py-2 text-lg font-semibold text-forest-deep focus:border-forest focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-charcoal/60">
              Compare-at (crossed-out)
            </span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={compareInput}
              onChange={(e) => setCompareInput(e.target.value)}
              className="mt-1 w-full rounded-lg border border-forest/20 bg-cream/40 px-4 py-2 text-lg font-semibold text-charcoal/60 focus:border-forest focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-4 flex items-baseline gap-3 text-charcoal/70">
          <span className="text-sm">Preview:</span>
          <span className="font-mono text-sm line-through">
            ${compareInput || "0.00"}
          </span>
          <span className="font-display text-2xl text-forest-deep">
            ${priceInput || "0.00"}
          </span>
          {discountPct > 0 && (
            <span className="rounded-full bg-sage/20 px-2 py-0.5 text-xs font-semibold text-forest">
              Save {discountPct}%
            </span>
          )}
        </div>

        <button
          onClick={save}
          disabled={saving}
          className="mt-6 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream hover:bg-forest-deep disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save & sync to Paddle"}
        </button>

        {msg && <p className="mt-3 text-sm text-forest">{msg}</p>}
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

        {syncInfo && (
          <div className="mt-4 space-y-1 rounded-lg bg-cream/50 p-3 text-xs text-charcoal/70">
            <p>
              <strong>Paddle test:</strong>{" "}
              {syncInfo.paddle_sandbox.ok
                ? "✓ synced"
                : `⚠ ${syncInfo.paddle_sandbox.error}`}
            </p>
            <p>
              <strong>Paddle live:</strong>{" "}
              {syncInfo.paddle_live.ok
                ? "✓ synced"
                : `⚠ ${syncInfo.paddle_live.error}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ============ PRODUCTS PANEL ============

type ProductDraft = {
  id?: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category_id: string | null;
  cover_image_url: string;
  pdf_asset_url: string;
  price_cents: number;
  compare_at_cents: number;
  currency: string;
  paddle_price_external_id: string;
  is_featured: boolean;
  is_bestseller: boolean;
  status: "draft" | "published";
  seo_title: string;
  seo_description: string;
  tags: string;
  benefits: string;
  features: string;
  gallery_urls: string;
};

const emptyDraft: ProductDraft = {
  slug: "",
  title: "",
  subtitle: "",
  description: "",
  category_id: null,
  cover_image_url: "",
  pdf_asset_url: "",
  price_cents: 1499,
  compare_at_cents: 2999,
  currency: "USD",
  paddle_price_external_id: "",
  is_featured: false,
  is_bestseller: false,
  status: "draft",
  seo_title: "",
  seo_description: "",
  tags: "",
  benefits: "",
  features: "",
  gallery_urls: "",
};

function ProductsPanel() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<ProductDraft | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (m: string) => {
    setNotice(m);
    setTimeout(() => setNotice(null), 4000);
  };
  const afterQuickSave = async (m: string) => {
    flash(m);
    await reload();
  };
  const toggleStatus = async (p: AdminProduct) => {
    const next = p.status === "published" ? "draft" : "published";
    try {
      await adminUpsertProduct({ data: { ...productToInput(p), status: next } });
      await afterQuickSave(next === "published" ? `"${p.title}" is now live.` : `"${p.title}" is now hidden from the shop.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Update failed");
    }
  };

  const reload = () =>
    Promise.all([adminListProducts(), listCategories()])
      .then(([p, c]) => {
        setProducts(p as AdminProduct[]);
        setCategories(c as Category[]);
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Load failed"));

  useEffect(() => {
    reload();
  }, []);

  const startEdit = (p?: AdminProduct) => {
    setErr(null);
    if (!p) return setEditing({ ...emptyDraft });
    setEditing({
      id: p.id,
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle ?? "",
      description: p.description ?? "",
      category_id: p.category_id,
      cover_image_url: p.cover_image_url ?? "",
      pdf_asset_url: p.pdf_asset_url ?? "",
      price_cents: p.price_cents,
      compare_at_cents: p.compare_at_cents,
      currency: p.currency,
      paddle_price_external_id: p.paddle_price_external_id ?? "",
      is_featured: p.is_featured,
      is_bestseller: p.is_bestseller,
      status: p.status,
      seo_title: p.seo_title ?? "",
      seo_description: p.seo_description ?? "",
      tags: (p.tags ?? []).join(", "),
      benefits: (p.benefits ?? []).join("\n"),
      features: (p.features ?? []).join("\n"),
      gallery_urls: (p.gallery_urls ?? []).join("\n"),
    });
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    setErr(null);
    try {
      await adminUpsertProduct({
        data: {
          id: editing.id,
          slug: editing.slug.trim(),
          title: editing.title.trim(),
          subtitle: editing.subtitle || null,
          description: editing.description,
          category_id: editing.category_id,
          cover_image_url: editing.cover_image_url || null,
          pdf_asset_url: editing.pdf_asset_url || null,
          price_cents: editing.price_cents,
          compare_at_cents: editing.compare_at_cents,
          currency: editing.currency,
          paddle_price_external_id:
            editing.paddle_price_external_id || null,
          is_featured: editing.is_featured,
          is_bestseller: editing.is_bestseller,
          status: editing.status,
          seo_title: editing.seo_title || null,
          seo_description: editing.seo_description || null,
          tags: editing.tags
            .split(",").map((s) => s.trim()).filter(Boolean),
          benefits: editing.benefits
            .split("\n").map((s) => s.trim()).filter(Boolean),
          features: editing.features
            .split("\n").map((s) => s.trim()).filter(Boolean),
          gallery_urls: editing.gallery_urls
            .split("\n").map((s) => s.trim()).filter(Boolean),
        },
      });
      setEditing(null);
      await reload();
      flash(`Saved "${editing.title}" — it's live on the site now.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this product? This cannot be undone.")) return;
    await adminDeleteProduct({ data: { id } });
    await reload();
  };

  if (editing) {
    const f = editing;
    const set = <K extends keyof ProductDraft>(k: K, v: ProductDraft[K]) =>
      setEditing({ ...f, [k]: v });
    return (
      <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl italic text-forest-deep">
            {f.id ? "Edit product" : "New product"}
          </h2>
          <button
            onClick={() => setEditing(null)}
            className="text-sm text-charcoal/60 hover:text-forest"
          >
            ← Back
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Title">
            <input
              value={f.title}
              onChange={(e) => set("title", e.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="Slug (URL)">
            <input
              value={f.slug}
              onChange={(e) =>
                set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))
              }
              className={fieldClass}
            />
          </Field>
          <Field label="Subtitle">
            <input
              value={f.subtitle}
              onChange={(e) => set("subtitle", e.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="Category">
            <select
              value={f.category_id ?? ""}
              onChange={(e) =>
                set("category_id", e.target.value || null)
              }
              className={fieldClass}
            >
              <option value="">— None —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Cover image (paste image link)">
            <div className="flex gap-3">
              <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-cream">
                {f.cover_image_url && (
                  <img src={f.cover_image_url} alt="" className="size-full object-cover" />
                )}
              </div>
              <input
                value={f.cover_image_url}
                onChange={(e) => set("cover_image_url", e.target.value)}
                placeholder="Leave empty to use the built-in product picture"
                className={fieldClass}
              />
            </div>
          </Field>
          <Field label="PDF asset URL">
            <input
              value={f.pdf_asset_url}
              onChange={(e) => set("pdf_asset_url", e.target.value)}
              placeholder="/__l5e/assets-v1/…/file.pdf"
              className={fieldClass}
            />
          </Field>
          <Field label="Price customers pay ($)">
            <DollarInput
              cents={f.price_cents}
              onChange={(c) => set("price_cents", c)}
            />
          </Field>
          <Field label="Original price, crossed out ($)">
            <DollarInput
              cents={f.compare_at_cents}
              onChange={(c) => set("compare_at_cents", c)}
            />
          </Field>
          <div className="sm:col-span-2 rounded-xl bg-cream/60 p-4 text-sm">
            <p className="text-xs uppercase tracking-widest text-charcoal/50">How the price shows on the site</p>
            <p className="mt-1">
              <span className="text-2xl font-bold text-forest-deep">${(f.price_cents / 100).toFixed(2)}</span>
              {f.compare_at_cents > f.price_cents && (
                <>
                  <span className="ml-2 text-charcoal/50 line-through">${(f.compare_at_cents / 100).toFixed(2)}</span>
                  <span className="ml-2 rounded-full bg-sage/25 px-2 py-0.5 text-xs font-semibold text-forest">
                    Save {Math.round((1 - f.price_cents / f.compare_at_cents) * 100)}%
                  </span>
                </>
              )}
            </p>
            {f.compare_at_cents < f.price_cents && (
              <p className="mt-1 text-xs text-red-600">Original price must be the same or higher than the selling price.</p>
            )}
          </div>
          <Field label="Currency">
            <input
              value={f.currency}
              onChange={(e) => set("currency", e.target.value.toUpperCase())}
              className={fieldClass}
            />
          </Field>
          <Field label="Paddle price external_id">
            <input
              value={f.paddle_price_external_id}
              onChange={(e) =>
                set("paddle_price_external_id", e.target.value)
              }
              placeholder="e.g. my_new_product_onetime"
              className={fieldClass}
            />
          </Field>
          <Field label="Status">
            <select
              value={f.status}
              onChange={(e) => set("status", e.target.value as any)}
              className={fieldClass}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </Field>
          <div className="flex items-center gap-6 pt-6 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={f.is_featured}
                onChange={(e) => set("is_featured", e.target.checked)}
                className="size-4 accent-forest"
              />
              Featured
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={f.is_bestseller}
                onChange={(e) => set("is_bestseller", e.target.checked)}
                className="size-4 accent-forest"
              />
              Bestseller
            </label>
          </div>
        </div>

        <Field label="Description" className="mt-4">
          <textarea
            value={f.description}
            onChange={(e) => set("description", e.target.value)}
            rows={5}
            className={fieldClass}
          />
        </Field>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="SEO title">
            <input
              value={f.seo_title}
              onChange={(e) => set("seo_title", e.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="SEO description">
            <input
              value={f.seo_description}
              onChange={(e) => set("seo_description", e.target.value)}
              className={fieldClass}
            />
          </Field>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Benefits (one per line)">
            <textarea value={f.benefits} onChange={(e) => set("benefits", e.target.value)} rows={4} className={fieldClass} />
          </Field>
          <Field label="What's inside (one per line)">
            <textarea value={f.features} onChange={(e) => set("features", e.target.value)} rows={4} className={fieldClass} />
          </Field>
          <Field label="Tags (comma separated)">
            <input value={f.tags} onChange={(e) => set("tags", e.target.value)} className={fieldClass} />
          </Field>
          <Field label="Extra gallery image links (one per line)">
            <textarea value={f.gallery_urls} onChange={(e) => set("gallery_urls", e.target.value)} rows={3} className={fieldClass} />
          </Field>
        </div>

        {err && <p className="mt-4 text-sm text-red-600">{err}</p>}

        <div className="sticky bottom-0 -mx-6 mt-6 flex flex-wrap gap-3 border-t border-forest/10 bg-white px-6 py-4">
          <button
            onClick={save}
            disabled={saving}
            className="rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream hover:bg-forest-deep disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save product"}
          </button>
          {f.id && f.slug && (
            <a
              href={`/shop/${f.slug}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-forest/20 px-6 py-3 text-sm font-semibold text-forest hover:bg-cream"
            >
              View on site ↗
            </a>
          )}
          {f.id && (
            <button
              onClick={() => remove(f.id!)}
              className="rounded-full border border-red-300 px-6 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl italic text-forest-deep">
          Products
        </h2>
        <button
          onClick={() => startEdit()}
          className="rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream hover:bg-forest-deep"
        >
          + New product
        </button>
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {notice && <p className="rounded-xl bg-sage/20 px-4 py-3 text-sm font-semibold text-forest">{notice}</p>}
      {products.length === 0 ? (
        <p className="rounded-2xl border border-forest/10 bg-white p-6 text-sm text-charcoal/60">No products yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-sm">
              <div className="aspect-[4/3] bg-cream">
                <img src={productImage(p) ?? ""} alt={p.title} className="size-full object-cover" />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold leading-snug text-forest-deep">{p.title}</p>
                  <button
                    onClick={() => toggleStatus(p)}
                    title="Tap to switch between live and hidden"
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${p.status === "published" ? "bg-sage/25 text-forest" : "bg-charcoal/10 text-charcoal/60"}`}
                  >
                    {p.status === "published" ? "● Live" : "○ Hidden"}
                  </button>
                </div>
                <p className="mt-1 text-xs text-charcoal/50">/shop/{p.slug}</p>
                <div className="mt-3 flex items-center gap-2">
                  <QuickPrice product={p} onSaved={afterQuickSave} />
                  {p.compare_at_cents > p.price_cents && (
                    <span className="text-sm text-charcoal/50 line-through">${p.compare_at_display}</span>
                  )}
                </div>
                <div className="mt-auto flex gap-2 pt-4">
                  <button onClick={() => startEdit(p)} className="flex-1 rounded-full bg-forest px-4 py-2 text-sm font-semibold text-cream hover:bg-forest-deep">Edit everything</button>
                  <a href={`/shop/${p.slug}`} target="_blank" rel="noreferrer" className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest hover:bg-cream">View ↗</a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function productToInput(p: AdminProduct) {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    subtitle: p.subtitle,
    description: p.description,
    category_id: p.category_id,
    cover_image_url: p.cover_image_url,
    pdf_asset_url: p.pdf_asset_url,
    price_cents: p.price_cents,
    compare_at_cents: p.compare_at_cents,
    currency: p.currency,
    paddle_price_external_id: p.paddle_price_external_id,
    is_featured: p.is_featured,
    is_bestseller: p.is_bestseller,
    status: p.status,
    seo_title: p.seo_title,
    seo_description: p.seo_description,
    pinterest_description: p.pinterest_description,
    tags: p.tags,
    benefits: p.benefits,
    features: p.features,
    gallery_urls: p.gallery_urls,
  };
}

function DollarInput({ cents, onChange }: { cents: number; onChange: (c: number) => void }) {
  const [text, setText] = useState((cents / 100).toFixed(2));
  useEffect(() => {
    if (Math.round(Number(text) * 100) !== cents) setText((cents / 100).toFixed(2));
  }, [cents]);
  return (
    <div className="flex items-center rounded-lg border border-forest/15 bg-white focus-within:border-forest">
      <span className="pl-3 text-sm text-charcoal/50">$</span>
      <input
        inputMode="decimal"
        value={text}
        onChange={(e) => {
          const v = e.target.value.replace(/[^0-9.]/g, "");
          setText(v);
          const n = Number(v);
          if (Number.isFinite(n)) onChange(Math.round(n * 100));
        }}
        onBlur={() => setText((cents / 100).toFixed(2))}
        className="w-full bg-transparent px-2 py-2 text-sm outline-none"
      />
    </div>
  );
}

function QuickPrice({ product, onSaved }: { product: AdminProduct; onSaved: (m: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [cents, setCents] = useState(product.price_cents);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!open)
    return (
      <button onClick={() => { setCents(product.price_cents); setOpen(true); }} title="Tap to change price" className="text-xl font-bold text-forest-deep underline decoration-dotted underline-offset-4">
        ${product.price_display}
      </button>
    );
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const compare = Math.max(product.compare_at_cents, cents);
      await adminUpsertProduct({ data: { ...productToInput(product), price_cents: cents, compare_at_cents: compare } });
      setOpen(false);
      await onSaved(`"${product.title}" now costs $${(cents / 100).toFixed(2)}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <div className="w-28"><DollarInput cents={cents} onChange={setCents} /></div>
        <button onClick={save} disabled={busy} className="rounded-full bg-forest px-3 py-1.5 text-xs font-semibold text-cream disabled:opacity-60">{busy ? "…" : "Save"}</button>
        <button onClick={() => setOpen(false)} className="text-xs text-charcoal/60">Cancel</button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

const fieldClass =
  "w-full rounded-lg border border-forest/15 bg-white px-3 py-2 text-sm outline-none focus:border-forest";

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-charcoal/60">
        {label}
      </span>
      {children}
    </label>
  );
}

// ============ CATEGORIES PANEL ============

function CategoriesPanel() {
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [desc, setDesc] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const load = () =>
    listCategories()
      .then((c) => setCats(c as Category[]))
      .catch((e) => setErr(e instanceof Error ? e.message : "Load failed"));

  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    setErr(null);
    try {
      await adminUpsertCategory({
        data: {
          slug: slug.trim(),
          name: name.trim(),
          description: desc || null,
          sort_order: cats.length + 1,
        },
      });
      setName("");
      setSlug("");
      setDesc("");
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    await adminDeleteCategory({ data: { id } });
    await load();
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl italic text-forest-deep">
        Categories
      </h2>
      <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={fieldClass}
          />
          <input
            placeholder="Slug (lowercase-with-dashes)"
            value={slug}
            onChange={(e) =>
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))
            }
            className={fieldClass}
          />
          <input
            placeholder="Description (optional)"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className={fieldClass}
          />
        </div>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        <button
          onClick={add}
          className="mt-4 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream hover:bg-forest-deep"
        >
          + Add category
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-cream/60 text-left text-xs uppercase tracking-widest text-charcoal/60">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {cats.map((c) => (
              <tr key={c.id} className="border-t border-forest/5">
                <td className="px-4 py-3 font-semibold text-forest-deep">
                  {c.name}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-charcoal/60">
                  {c.slug}
                </td>
                <td className="px-4 py-3 text-charcoal/70">
                  {c.description ?? "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => remove(c.id)}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
/* ---------- Overview ---------- */
function OverviewPanel({ onNavigate }: { onNavigate: (t: string) => void }) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getDashboardStats()
      .then(setStats)
      .catch((e) => setErr(e instanceof Error ? e.message : String(e)));
  }, []);

  if (err)
    return (
      <div className="rounded-2xl border border-forest/10 bg-white/60 p-6">
        <p className="font-medium">Store numbers couldn't load right now.</p>
        <p className="mt-1 text-sm opacity-70">The rest of the admin panel still works. Try again in a moment.</p>
        <button
          className="mt-4 rounded-full border border-forest/20 px-4 py-2 text-sm"
          onClick={() => {
            setErr(null);
            getDashboardStats().then(setStats).catch((e) => setErr(e instanceof Error ? e.message : String(e)));
          }}
        >
          Retry
        </button>
      </div>
    );
  if (!stats)
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl border border-forest/10 bg-white/60" />
        ))}
      </div>
    );

  const cards: Array<{
    label: string;
    value: string;
    hint?: string;
    icon: typeof DollarSign;
    tone: string;
  }> = [
    {
      label: "Revenue",
      value: `$${(stats.revenue_total / 100).toFixed(2)}`,
      hint:
        stats.orders_total === 0
          ? "No orders yet — the first one is the hardest."
          : `${stats.orders_total} orders so far. Keep the cookbook in front of new readers.`,
      icon: DollarSign,
      tone: "forest",
    },
    {
      label: "Customers",
      value: String(stats.customers_total),
      hint: stats.customers_total === 0 ? "Nobody has bought yet — traffic first." : "Real people who trusted you with a purchase.",
      icon: Users,
      tone: "sage",
    },
    {
      label: "Subscribers",
      value: String(stats.subscribers_total),
      hint:
        stats.subscribers_last_7d === 0
          ? "No new subscribers this week — a fresh pin usually fixes that."
          : `+${stats.subscribers_last_7d} this week · +${stats.subscribers_last_30d} this month. The list is growing.`,
      icon: Mail,
      tone: "sky",
    },
    {
      label: "Free guide signups",
      value: String(stats.free_guide_signups_total),
      hint: `${stats.free_to_checkout_pct}% go on to checkout${stats.free_to_checkout_pct < 10 ? " — the follow-up email is the lever." : " — that funnel is healthy."}`,
      icon: Gift,
      tone: "amber",
    },
    {
      label: "Download completion",
      value: `${stats.download_completion_pct}%`,
      hint: `${stats.download_completion_pct >= 80 ? "Almost every buyer opened the PDF." : "Some buyers never opened the PDF — resend the link."}`,
      icon: Download,
      tone: "violet",
    },
    {
      label: "Products",
      value: String(stats.products_total),
      hint: `${stats.products_published} live · ${stats.products_draft} draft${stats.products_draft > 0 ? " waiting to ship." : "."}`,
      icon: Package,
      tone: "rose",
    },
    {
      label: "Blog posts",
      value: String(stats.blog_posts_total),
      hint:
        stats.blog_posts_total - stats.blog_posts_published > 0
          ? `${stats.blog_posts_total - stats.blog_posts_published} draft(s) ready for a final read.`
          : `${stats.blog_posts_published} published — time for a new story.`,
      icon: FileText,
      tone: "sage",
    },
  ];

  const quick = [
    { label: "Write a blog with AI", desc: "Research → article → images", icon: Sparkles, tab: "blogs", tone: "from-forest to-sage" },
    { label: "Generate Pinterest pins", desc: "3 branded pin variants", icon: ImageIcon, tab: "pinterest", tone: "from-rose-400 to-pink-500" },
    { label: "Ask the AI assistant", desc: "Commands & quick drafts", icon: Bot, tab: "ai-studio", tone: "from-violet-400 to-indigo-500" },
    { label: "Approve pending work", desc: "Review before it goes live", icon: ShoppingBag, tab: "approvals", tone: "from-amber-400 to-orange-500" },
  ];

  const briefing: string[] = [
    stats.subscribers_last_7d > 0
      ? `${stats.subscribers_last_7d} new subscriber${stats.subscribers_last_7d === 1 ? "" : "s"} joined this week.`
      : "No new subscribers overnight — a fresh pin is the quickest fix.",
    stats.orders_total > 0
      ? `${stats.orders_total} order${stats.orders_total === 1 ? "" : "s"} in total, $${(stats.revenue_total / 100).toFixed(2)} earned.`
      : "No sales yet — the cookbook needs more eyes before it needs more features.",
    stats.blog_posts_total - stats.blog_posts_published > 0
      ? `${stats.blog_posts_total - stats.blog_posts_published} blog draft${stats.blog_posts_total - stats.blog_posts_published === 1 ? " is" : "s are"} ready for your final read.`
      : "Every blog you've written is live. Trend Radar has fresh topics waiting.",
    stats.products_draft > 0
      ? `${stats.products_draft} product${stats.products_draft === 1 ? "" : "s"} still sitting in draft.`
      : "All products are published and on the shelf.",
    "Pinterest performs best between 8:00–9:00 AM for food content today.",
  ];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-white/45 px-6 py-8 backdrop-blur-xl animate-blur-in sm:px-9 sm:py-10">
        <div
          aria-hidden
          className="animate-float pointer-events-none absolute -right-16 -top-16 size-64 rounded-full blur-3xl"
          style={{ background: "color-mix(in oklab, var(--ws-accent) 22%, transparent)" }}
        />
        <p className="relative flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--ws-accent)]">
          <span className="size-1.5 rounded-full bg-[var(--ws-accent)] animate-live" /> Live
        </p>
        <h2 className="relative mt-3 max-w-2xl font-display text-3xl italic leading-[1.1] text-forest-deep sm:text-5xl">
          Your brand is awake and working.
        </h2>
        <p className="relative mt-3 max-w-xl text-sm leading-relaxed text-charcoal/60">
          Everything happening across PlantedAndSimple today — content moving, people arriving,
          recipes becoming stories, stories becoming sales.
        </p>

        <ul className="relative mt-6 grid max-w-2xl gap-2">
          {briefing.map((line, i) => (
            <li
              key={line}
              style={{ animationDelay: `${140 + i * 90}ms` }}
              className="animate-blur-in flex items-start gap-2.5 text-[13px] leading-snug text-charcoal/75"
            >
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--ws-accent)]" />
              {line}
            </li>
          ))}
        </ul>

        <button
          onClick={() => onNavigate("ai-studio")}
          className="sheen-on-hover relative mt-6 inline-flex items-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-[12px] font-bold text-cream shadow-lg transition-all duration-500 hover:-translate-y-0.5"
          style={{ background: "linear-gradient(120deg, var(--ws-accent), var(--ws-tint))" }}
        >
          <Sparkles className="size-3.5" /> Recommended: generate today's campaign
        </button>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((c, i) => (
          <MetricCard
            key={c.label}
            label={c.label}
            value={c.value}
            hint={c.hint}
            icon={c.icon}
            tone={c.tone}
            delay={i * 60}
          />
        ))}
      </div>

      <div>
        <p className="mb-3 px-1 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-charcoal/40">
          How your content travels
        </p>
        <FlowRibbon
          steps={[
            { label: "Recipe", icon: ChefHat, hint: "Kitchen origin" },
            { label: "Blog", icon: FileText, hint: "The story" },
            { label: "Pins", icon: ImageIcon, hint: "Discovery" },
            { label: "Homepage", icon: LayoutDashboard, hint: "The shopfront" },
            { label: "Cookbook", icon: BookOpen, hint: "The product" },
            { label: "Campaign", icon: Megaphone, hint: "The push" },
            { label: "Analytics", icon: TrendingUp, hint: "The proof" },
          ]}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quick.map((a) => (
          <button
            key={a.label}
            onClick={() => onNavigate(a.tab)}
            className="sheen-on-hover group relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-[1.5rem] border border-white/60 bg-white/55 p-4 text-left shadow-[0_18px_40px_-34px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:bg-white/80"
          >
            <span className={`grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md transition-all duration-500 group-hover:-rotate-6 group-hover:scale-110 ${a.tone}`}>
              <a.icon className="size-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-bold text-forest-deep">{a.label}</span>
              <span className="block truncate text-[11px] text-charcoal/55">{a.desc}</span>
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-charcoal/30 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-forest" />
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PanelCard title="Recent sales" icon={DollarSign}>
          {stats.recent_sales.length === 0 ? (
            <p className="text-sm text-charcoal/60">No sales yet.</p>
          ) : (
            <ul className="divide-y divide-forest/5 text-sm">
              {stats.recent_sales.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 rounded-lg py-3 transition hover:bg-forest/[0.03]">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-forest-deep">
                      {s.email ?? "guest"}
                    </p>
                    <p className="truncate text-xs text-charcoal/50">
                      {s.product_slug ?? "—"} ·{" "}
                      {new Date(s.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-forest/8 px-2.5 py-1 font-mono text-xs font-semibold text-forest-deep">
                    {s.amount != null
                      ? `$${(Number(s.amount) / 100).toFixed(2)}`
                      : "—"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </PanelCard>

        <PanelCard title="Recent downloads" icon={Download}>
          {stats.recent_downloads.length === 0 ? (
            <p className="text-sm text-charcoal/60">No downloads yet.</p>
          ) : (
            <ul className="divide-y divide-forest/5 text-sm">
              {stats.recent_downloads.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 rounded-lg py-3 transition hover:bg-forest/[0.03]">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-forest-deep">
                      {d.email ?? "guest"}
                    </p>
                    <p className="truncate text-xs text-charcoal/50">
                      {new Date(d.downloaded_at).toLocaleString()}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-sage/20 px-2.5 py-1 text-xs font-semibold text-forest-deep">
                    {d.download_count}×
                  </span>
                </li>
              ))}
            </ul>
          )}
        </PanelCard>
      </div>
    </div>
  );
}

/* ---------- Blog ---------- */
type PostDraft = {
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

const emptyPostDraft: PostDraft = {
  slug: "",
  title: "",
  excerpt: "",
  content: "",
  category: "",
  featured_image_url: "",
  tags: "",
  status: "draft",
  seo_title: "",
  seo_description: "",
};

function BlogPanel() {
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [editing, setEditing] = useState<PostDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiSeed, setAiSeed] = useState<{ topic: string; keywords: string }>({ topic: "", keywords: "" });

  const openAiWriter = () => {
    setAiOpen(true);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "blogs");
    url.searchParams.set("writer", "blog");
    window.history.replaceState(window.history.state, "", url.toString());
  };
  const closeAiWriter = () => {
    setAiOpen(false);
    setAiSeed({ topic: "", keywords: "" });
    const url = new URL(window.location.href);
    url.searchParams.delete("writer");
    window.history.replaceState(window.history.state, "", url.toString());
  };

  const load = () =>
    adminListPosts()
      .then(setPosts)
      .catch((e) => setErr(e instanceof Error ? e.message : String(e)));

  useEffect(() => {
    load();
  }, []);

  // A topic handed over from the Trend Radar opens the AI writer pre-filled.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("writer") === "blog") setAiOpen(true);
    const raw = sessionStorage.getItem("ps_ai_blog_seed");
    if (!raw) return;
    sessionStorage.removeItem("ps_ai_blog_seed");
    try {
      const seed = JSON.parse(raw);
      setAiSeed({ topic: seed.topic ?? "", keywords: seed.keywords ?? "" });
      openAiWriter();
    } catch {
      /* ignore malformed handoff */
    }
  }, []);

  const [postLinks, setPostLinks] = useState<{ type: string; id: string }[]>([]);
  const startEdit = (p: AdminPost) => {
    setPostLinks([]);
    adminGetLinks({ data: { contentType: "blog", contentId: p.id } }).then((l: any) => setPostLinks(l.relations ?? [])).catch(() => {});
    setEditing({
      id: p.id,
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt ?? "",
      content: p.content ?? "",
      category: p.category ?? "",
      featured_image_url: p.featured_image_url ?? "",
      tags: (p.tags ?? []).join(", "),
      status: p.status,
      seo_title: p.seo_title ?? "",
      seo_description: p.seo_description ?? "",
    });
  };

  const save = async () => {
    if (!editing) return;
    setBusy(true);
    setErr(null);
    try {
      const saved: any = await adminUpsertPost({
        data: {
          id: editing.id,
          slug: editing.slug.trim(),
          title: editing.title.trim(),
          excerpt: editing.excerpt || null,
          content: editing.content,
          category: editing.category || null,
          featured_image_url: editing.featured_image_url || null,
          tags: editing.tags
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          status: editing.status,
          seo_title: editing.seo_title || null,
          seo_description: editing.seo_description || null,
        },
      });
      if (saved?.id) await adminSetLinks({ data: { contentType: "blog", contentId: saved.id, relations: postLinks } });
      setEditing(null);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this post for good? This cannot be undone.")) return;
    try { await adminDeletePost({ data: { id } }); toast.success("Post deleted"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not delete"); }
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-3xl italic text-forest-deep">Blog</h2>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            onClick={openAiWriter}
            className="flex items-center gap-2 rounded-full bg-gradient-to-r from-forest to-sage px-5 py-2 text-xs font-bold uppercase tracking-[0.2em] text-cream shadow-sm hover:opacity-90"
          >
            <Sparkles className="h-3.5 w-3.5" /> Write with AI
          </button>
          <button
            onClick={() => { setPostLinks([]); setEditing({ ...emptyPostDraft }); }}
            className="rounded-full border border-forest/25 px-5 py-2 text-xs font-bold uppercase tracking-[0.2em] text-forest hover:bg-forest/5"
          >
            + New post
          </button>
        </div>
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}

      <AiBlogWriterModal
        open={aiOpen}
        onClose={closeAiWriter}
        initialTopic={aiSeed.topic}
        initialKeywords={aiSeed.keywords}
        categories={Array.from(new Set(posts.map((p) => p.category).filter(Boolean) as string[]))}
        onDraft={(d: AiBlogDraft) =>
          setEditing({
            ...emptyPostDraft,
            ...d,
            status: "draft",
          })
        }
      />

      {editing && (
        <BlogEditor links={postLinks} onLinksChange={setPostLinks} value={editing as any} onChange={(v) => setEditing(v as any)} onSave={save} onCancel={() => setEditing(null)} onDelete={async () => { await adminDeletePost({ data: { id: (editing as any).id } }); setEditing(null); await load(); }} busy={busy} />
      )}

      <BlogList posts={posts} onEdit={startEdit} onDelete={remove} onReload={load} onError={setErr} />
    </div>
  );
}

const BLOG_PAGE = 40;

function BlogList({
  posts,
  onEdit,
  onDelete,
  onReload,
  onError,
}: {
  posts: AdminPost[];
  onEdit: (p: AdminPost) => void;
  onDelete: (id: string) => void;
  onReload: () => Promise<unknown>;
  onError: (m: string) => void;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "published" | "draft" | "homepage">("all");
  const [sort, setSort] = useState<"new" | "old" | "az">("new");
  const [limit, setLimit] = useState(BLOG_PAGE);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [headerH, setHeaderH] = useState(68);
  const [showTop, setShowTop] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // The admin header above us is sticky and its height changes between phone and
  // desktop, so measure it and park the search bar directly underneath it.
  useEffect(() => {
    const header = document.querySelector("header.sticky");
    if (!header) return;
    const measure = () => setHeaderH(Math.round(header.getBoundingClientRect().height));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  // With hundreds of articles you need a fast way back to the search bar.
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // "/" jumps to the search box from anywhere; Escape clears it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      const typing =
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        (el instanceof HTMLElement && el.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape" && el === searchRef.current) {
        setQ("");
        searchRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const wordCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of posts) {
      m.set(p.id, (p.content ?? "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length);
    }
    return m;
  }, [posts]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = posts.filter((p) => {
      if (filter === "homepage" && !hasHomepageTag((p.tags ?? []).join(","))) return false;
      if (filter !== "all" && filter !== "homepage" && p.status !== filter) return false;
      if (!needle) return true;
      return `${p.title} ${p.category ?? ""} ${(p.tags ?? []).join(" ")} ${p.slug}`.toLowerCase().includes(needle);
    });
    return list.sort((a, b) =>
      sort === "az"
        ? a.title.localeCompare(b.title)
        : sort === "old"
          ? a.created_at.localeCompare(b.created_at)
          : b.created_at.localeCompare(a.created_at),
    );
  }, [posts, q, filter, sort]);

  // A new search or filter starts the list back at the top.
  useEffect(() => {
    setLimit(BLOG_PAGE);
  }, [q, filter, sort]);

  const count = (s: string) => posts.filter((p) => p.status === s).length;

  const toggle = async (p: AdminPost) => {
    setBusyId(p.id);
    try {
      await adminUpsertPost({
        data: {
          id: p.id,
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt ?? null,
          content: p.content ?? "",
          category: p.category ?? null,
          featured_image_url: p.featured_image_url ?? null,
          tags: p.tags ?? [],
          status: p.status === "published" ? "draft" : "published",
          seo_title: p.seo_title ?? null,
          seo_description: p.seo_description ?? null,
        },
      });
      await onReload();
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  };

  const visible = shown.slice(0, limit);
  const shelf = homepageShelf(posts);
  const shelfIds = new Set(shelf.map((p) => p.id));
  const pin = async (p: AdminPost) => {
    if (busyId) return;
    setBusyId(p.id);
    try {
      await adminSetPostHomepage({ data: { id: p.id, pinned: !hasHomepageTag((p.tags ?? []).join(",")) } });
      await onReload();
    } catch (e) { onError(e instanceof Error ? e.message : String(e)); }
    finally { setBusyId(null); }
  };

  return (
    <div className="space-y-3">
      <section className="border-b border-border pb-4">
        <h3 className="mb-2 text-sm font-semibold text-primary">Homepage journal · first three articles</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {shelf.map((p, i) => <div key={p.id} className="flex min-w-0 items-center gap-2">
            {p.featured_image_url && <img src={p.featured_image_url} alt="" className="h-12 w-16 rounded object-cover" />}
            <div className="min-w-0 flex-1"><p className="line-clamp-2 text-xs font-semibold text-primary">{i + 1}. {p.title}</p>
              <Button variant="link" size="sm" className="h-6 px-0 text-xs" onClick={() => onEdit(p)}>Edit</Button>
            </div>
          </div>)}
        </div>
      </section>
      {/* Search + filters stay pinned under the admin header so they are one tap away
          no matter how far down a long list you have scrolled. */}
      <div
        className="sticky top-0 z-20 rounded-2xl border border-white/60 bg-cream/90 p-2.5 shadow-[0_16px_34px_-30px_rgba(0,0,0,0.7)] backdrop-blur-2xl"
        style={{ top: headerH }}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-charcoal/40" />
          <input
            ref={searchRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title, category or tag…"
            className="w-full rounded-full border border-forest/15 bg-white py-2 pl-9 pr-16 text-sm outline-none focus:border-forest"
          />
          {q ? (
            <button
              onClick={() => {
                setQ("");
                searchRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-charcoal/50 hover:bg-forest/10"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-forest/15 px-1.5 py-0.5 font-mono text-[10px] text-charcoal/40 sm:block">
              /
            </kbd>
          )}
        </div>
        <div className="mt-2 flex items-center gap-1.5 overflow-x-auto rounded-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {([
            ["all", `All (${posts.length})`],
            ["published", `Live (${count("published")})`],
            ["draft", `Drafts (${count("draft")})`],
            ["homepage", `Pinned (${posts.filter((p) => hasHomepageTag((p.tags ?? []).join(","))).length})`],
          ] as const).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                filter === k ? "bg-forest text-cream" : "border border-forest/15 text-forest hover:bg-forest/5"
              }`}
            >
              {l}
            </button>
          ))}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            aria-label="Sort articles"
            className="ml-auto shrink-0 rounded-full border border-forest/15 bg-white px-2 py-1 text-[11px] font-semibold text-forest outline-none"
          >
            <option value="new">Newest first</option>
            <option value="old">Oldest first</option>
            <option value="az">A–Z</option>
          </select>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-forest/10 bg-white p-6 text-center text-sm text-charcoal/60">
          {posts.length === 0 ? "No articles yet — write your first one." : "No articles match that search."}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            {visible.map((p) => {
              const words = wordCounts.get(p.id) ?? 0;
              return (
                <article
                  key={p.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-forest/10 bg-white shadow-sm transition hover:border-forest/30"
                >
                  <div className="relative h-14 shrink-0 bg-cream sm:h-16">
                    {p.featured_image_url ? (
                      <img src={p.featured_image_url} alt="" loading="lazy" className="size-full object-cover" />
                    ) : (
                      <div className="grid size-full place-items-center text-[10px] text-charcoal/40">No photo</div>
                    )}
                    <button
                      onClick={() => toggle(p)}
                      disabled={busyId === p.id}
                      title="Tap to switch between live and draft"
                      className={`absolute right-1 top-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-4 disabled:opacity-50 ${
                        p.status === "published" ? "bg-forest/90 text-cream" : "bg-charcoal/60 text-cream"
                      }`}
                    >
                      {busyId === p.id ? "…" : p.status === "published" ? "Live" : "Draft"}
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col p-2">
                    <p className="line-clamp-2 text-[11px] font-semibold leading-tight text-forest-deep sm:text-xs">
                      {p.title}
                    </p>
                    <p className="mt-1 truncate text-[10px] text-charcoal/50">
                      {p.category ? `${p.category} · ` : ""}
                      {words.toLocaleString()} words
                    </p>
                    {shelfIds.has(p.id) && <span className="mt-1 text-[10px] font-semibold text-primary">On homepage</span>}
                    <Button variant={hasHomepageTag((p.tags ?? []).join(",")) ? "secondary" : "outline"} size="sm" className="mt-2 h-7 w-full text-[10px]" disabled={Boolean(busyId) || p.status !== "published"} onClick={() => pin(p)} title={p.status !== "published" ? "Publish this draft first" : "Save homepage selection immediately"}>
                      {busyId === p.id ? "Saving…" : hasHomepageTag((p.tags ?? []).join(",")) ? "Unpin homepage" : "Pin homepage"}
                    </Button>
                    <div className="mt-auto flex items-center gap-1 pt-2">
                      <button
                        onClick={() => onEdit(p)}
                        className="flex-1 rounded-full bg-forest px-2 py-1.5 text-[11px] font-semibold text-cream hover:bg-forest-deep"
                      >
                        Edit
                      </button>
                      <a
                        href={`/blog/${p.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="View article on site"
                        className="grid size-7 shrink-0 place-items-center rounded-full border border-forest/20 text-forest hover:bg-cream"
                      >
                        <ExternalLink className="size-3" />
                      </a>
                      <button
                        onClick={() => onDelete(p.id)}
                        aria-label="Delete article"
                        className="grid size-7 shrink-0 place-items-center rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-3 pt-1">
            <p className="text-xs text-charcoal/50">
              Showing {visible.length} of {shown.length} article{shown.length === 1 ? "" : "s"}
            </p>
            {shown.length > limit && (
              <button
                onClick={() => setLimit((l) => l + BLOG_PAGE)}
                className="rounded-full border border-forest/25 px-4 py-1.5 text-xs font-semibold text-forest hover:bg-forest/5"
              >
                Show more
              </button>
            )}
          </div>
        </>
      )}

      {showTop && (
        <button
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            searchRef.current?.focus();
          }}
          className="fixed bottom-6 right-4 z-30 grid size-11 place-items-center rounded-full bg-forest text-cream shadow-lg transition hover:bg-forest-deep"
          aria-label="Back to search"
        >
          <ArrowUp className="size-4" />
        </button>
      )}
    </div>
  );
}
