import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type ReactNode } from "react";
import { Camera, ChevronLeft, ChevronRight, Leaf } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/prep-kit/lib/data";

/** Shared pieces for the Jan 1 profile upgrade (approved 6-screen mockup):
 *  cream / deep green / gold, serif headings, white cards, gold eyebrows. */

export const CARD = "overflow-hidden rounded-[1.5rem] border border-[#2A5F3A]/10 bg-white shadow-[0_10px_30px_rgba(42,95,58,.06)]";
export const EYEBROW = "text-[11px] font-extrabold uppercase tracking-[.18em] text-[#A98A4F]";
export const GREEN_BTN = "w-full rounded-full bg-[#2A5F3A] py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(42,95,58,.25)] transition hover:bg-[#234f30] disabled:opacity-50";

export function initialsOf(name: string) {
  return name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "P";
}

/** The member's photo. There is no avatar column or user storage bucket in
 *  this project, so the photo is saved (small, resized) on the account's own
 *  profile metadata — it follows the member across devices — with a
 *  per-user device copy for instant display. Google sign-in photos show
 *  until the member uploads their own. */
export function useAvatar(): string | null {
  const user = useUser();
  const meta = (user.data?.user_metadata ?? {}) as Record<string, unknown>;
  const fromMeta = typeof meta.avatar_url === "string" && meta.avatar_url ? meta.avatar_url
    : typeof meta.picture === "string" && meta.picture ? meta.picture : null;
  if (fromMeta) return fromMeta;
  try {
    const id = user.data?.id;
    return id ? localStorage.getItem(`prep-avatar-${id}`) : null;
  } catch { return null; }
}

async function resizeToDataUrl(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const size = 400;
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const side = Math.min(bmp.width, bmp.height);
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  let quality = 0.82;
  let url = canvas.toDataURL("image/jpeg", quality);
  while (url.length > 110_000 && quality > 0.4) { quality -= 0.12; url = canvas.toDataURL("image/jpeg", quality); }
  return url;
}

export function Avatar({ name, size = 112, editable = false }: { name: string; size?: number; editable?: boolean }) {
  const photo = useAvatar();
  const user = useUser();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function onPick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please choose a photo"); return; }
    setBusy(true);
    try {
      const dataUrl = await resizeToDataUrl(file);
      const id = user.data?.id;
      try { if (id) localStorage.setItem(`prep-avatar-${id}`, dataUrl); } catch { /* device copy optional */ }
      const { error } = await supabase.auth.updateUser({ data: { avatar_url: dataUrl } });
      await qc.invalidateQueries({ queryKey: ["user"] });
      if (error) toast.success("Photo saved on this device", { description: "It could not sync to your account just now — try again later." });
      else toast.success("Profile photo saved");
    } catch { toast.error("Could not use that photo. Try another one."); }
    setBusy(false);
  }

  const face = photo
    ? <img src={photo} alt="" className="h-full w-full object-cover" />
    : <span className="grid h-full w-full place-items-center bg-[#2A5F3A] font-display font-extrabold text-white" style={{ fontSize: size * 0.34 }}>{initialsOf(name)}</span>;

  return (
    <span className="relative inline-block flex-none" style={{ width: size, height: size }}>
      <span className="block h-full w-full overflow-hidden rounded-full ring-2 ring-[#C9A86A] ring-offset-2 ring-offset-[#FAF6EE]">{face}</span>
      {editable && (
        <>
          <input ref={inputRef} type="file" accept="image/*" className="hidden" aria-label="Upload profile photo"
            onChange={(e) => { void onPick(e.target.files?.[0]); e.target.value = ""; }} />
          <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}
            aria-label="Change profile photo" title="Change profile photo"
            className="absolute -bottom-0.5 -right-0.5 grid h-9 w-9 place-items-center rounded-full bg-[#2A5F3A] text-white shadow ring-2 ring-white disabled:opacity-60">
            <Camera className="h-4 w-4" />
          </button>
        </>
      )}
    </span>
  );
}

/** Mockup sub-page header: back chevron, centred serif title, gold Save. */
export function SubHeader({ title, onSave, saving }: { title: string; onSave?: () => void; saving?: boolean }) {
  const navigate = useNavigate();
  return (
    <div className="relative mb-6 flex items-center justify-center pt-1">
      <button type="button" onClick={() => navigate({ to: "/prep-app/profile" })} aria-label="Back to profile"
        className="absolute left-0 grid h-10 w-10 place-items-center rounded-full text-[#173D26] transition hover:bg-white">
        <ChevronLeft className="h-6 w-6" />
      </button>
      <h1 className="px-14 text-center font-display text-[1.65rem] font-bold leading-tight text-[#173D26]">{title}</h1>
      {onSave && (
        <button type="button" onClick={onSave} disabled={saving}
          className="absolute right-0 px-1 text-sm font-extrabold text-[#A98A4F] disabled:opacity-50">
          {saving ? "Saving…" : "Save"}
        </button>
      )}
    </div>
  );
}

export function Row({ icon: Icon, title, sub, right, danger = false }: {
  icon: typeof Leaf; title: string; sub?: string; right?: ReactNode; danger?: boolean;
}) {
  return (
    <span className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
      <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${danger ? "bg-red-50 text-red-700" : "bg-[#EAF2E4] text-[#2A5F3A]"}`}>
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-sm font-bold ${danger ? "text-red-700" : "text-[#173D26]"}`}>{title}</span>
        {sub && <span className="block truncate text-xs text-[#41584A]">{sub}</span>}
      </span>
      {right ?? <ChevronRight className="h-4 w-4 flex-none text-[#41584A]" />}
    </span>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 flex-none rounded-full transition-colors ${on ? "bg-[#2A5F3A]" : "bg-[#C9D6C9]"}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

const LIBRARY_TABS = [
  { to: "/prep-app/favourites", label: "Favourites" },
  { to: "/prep-app/plans", label: "Saved Weeks" },
  { to: "/prep-app/pantry", label: "Pantry" },
  { to: "/prep-app/freezer", label: "Freezer" },
] as const;

/** Mockup screen 06 tab bar shared by the four library pages. */
export function LibraryTabs({ active }: { active: (typeof LIBRARY_TABS)[number]["to"] }) {
  return (
    <nav aria-label="My library" className="mb-6 grid grid-cols-4 gap-1 rounded-full border border-[#2A5F3A]/10 bg-white p-1 shadow-[0_6px_20px_rgba(42,95,58,.06)]">
      {LIBRARY_TABS.map((t) => (
        <Link key={t.to} to={t.to} aria-current={t.to === active ? "page" : undefined}
          className={`rounded-full px-1 py-2 text-center text-[13px] font-bold transition-colors ${t.to === active ? "bg-[#2A5F3A] text-white shadow" : "text-[#41584A] hover:bg-[#EAF2E4]"}`}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
