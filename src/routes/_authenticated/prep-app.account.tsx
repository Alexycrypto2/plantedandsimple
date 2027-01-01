import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Link2, Lock, ShieldCheck, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useUpdateProfile, useUser } from "@/prep-kit/lib/data";
import { Avatar, CARD, EYEBROW, GREEN_BTN, Row, SubHeader } from "@/prep-kit/components/ProfileKit";

export const Route = createFileRoute("/_authenticated/prep-app/account")({
  head: () => ({ meta: [{ title: "Account Settings — Planted & Simple" }, { name: "description", content: "Your name, email and photo." }] }),
  component: AccountPage,
});

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className="w-24 flex-none text-sm font-semibold text-[#173D26]">{label}</span>
      <span className="min-w-0 flex-1">{children}</span>
    </div>
  );
}
const inputCls = "w-full bg-transparent text-right text-sm font-semibold text-[#41584A] outline-none placeholder:text-[#9AA79D] focus:text-[#173D26]";

function AccountPage() {
  const profile = useProfile();
  const user = useUser();
  const update = useUpdateProfile();
  const navigate = useNavigate();
  const meta = (user.data?.user_metadata ?? {}) as Record<string, unknown>;
  const email = user.data?.email ?? "";
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (profile.data) setName(profile.data.display_name ?? ""); }, [profile.data]);
  useEffect(() => { if (typeof meta.location === "string") setLocation(meta.location); }, [user.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const displayName = name || email.split("@")[0] || "Member";
  const since = profile.data?.created_at
    ? new Date(profile.data.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : null;
  const providers = ((user.data?.app_metadata?.providers as string[] | undefined) ?? [user.data?.app_metadata?.provider].filter(Boolean) as string[])
    .map((x) => (x === "google" ? "Google" : x === "email" ? "Email" : x)).join(", ");

  async function save() {
    try {
      await update.mutateAsync({ display_name: name.trim() || null });
      const { error } = await supabase.auth.updateUser({ data: { location: location.trim() } });
      if (error) throw error;
      toast.success("Account saved");
    } catch { toast.error("Could not save. Try again."); }
  }

  async function deleteAccount() {
    setBusy(true);
    try {
      const { data } = await supabase.auth.getUser();
      const id = data.user?.id;
      if (!id) throw new Error("Not signed in");
      await supabase.from("prep_favorites").delete().eq("user_id", id);
      await supabase.from("prep_pantry_items").delete().eq("user_id", id);
      await supabase.from("prep_meal_plans").delete().eq("user_id", id);
      await supabase.from("prep_profiles").delete().eq("id", id);
      await supabase.auth.signOut();
      toast.success("Your prep data was deleted");
      navigate({ to: "/prep", replace: true });
    } catch { toast.error("Could not delete. Contact support and we will remove it."); setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <SubHeader title="Account Settings" onSave={save} saving={update.isPending} />

      <section className="flex flex-col items-center text-center">
        <Avatar name={displayName} size={104} editable />
        <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#2A5F3A]/20 bg-white px-4 py-2 text-sm font-bold text-[#173D26]">
          <Upload className="h-4 w-4 text-[#2A5F3A]" /> Tap the camera to upload a new photo
        </p>
        <p className="mt-2 text-xs text-[#41584A]">JPG or PNG · saved to your account</p>
      </section>

      <p className={`${EYEBROW} mb-2 mt-8 px-1`}>Profile Information</p>
      <section className={`${CARD} divide-y divide-[#2A5F3A]/8`}>
        <Field label="Full name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="What should we call you?" className={inputCls} autoComplete="name" />
        </Field>
        <Field label="Email">
          <input value={email} readOnly className={inputCls} aria-label="Email address" />
        </Field>
        <Link to="/prep-app/password" className="block hover:bg-[#FAF6EE]">
          <Row icon={Lock} title="Password" sub="Change your password" right={<span className="text-sm tracking-[.2em] text-[#41584A]">••••••••</span>} />
        </Link>
        <Field label="Location">
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Add your city" className={inputCls} autoComplete="address-level2" />
        </Field>
      </section>
      <p className="mt-2 px-1 text-xs leading-relaxed text-[#41584A]">Email is your sign-in and purchase email. To change it, contact support so your access moves with you.</p>

      <p className={`${EYEBROW} mb-2 mt-7 px-1`}>Account</p>
      <section className={`${CARD} divide-y divide-[#2A5F3A]/8`}>
        <button type="button" onClick={() => setPrivacyOpen(!privacyOpen)} className="block w-full hover:bg-[#FAF6EE]" aria-expanded={privacyOpen}>
          <Row icon={ShieldCheck} title="Privacy & data" />
        </button>
        {privacyOpen && (
          <p className="bg-[#FAF6EE] px-4 py-4 text-sm leading-relaxed text-[#41584A]">
            Your plans, favourites, pantry and preferences are tied to your account and only shown to you.
            Notification and budget settings are saved on this device. Deleting your account below removes your prep data for good.
          </p>
        )}
        <Row icon={Link2} title="Connected accounts" right={<span className="text-sm font-semibold text-[#41584A]">{providers || "Email"}</span>} />
        {!confirming ? (
          <button type="button" onClick={() => setConfirming(true)} className="block w-full bg-red-50/70 hover:bg-red-50">
            <Row icon={Trash2} title="Delete account" danger />
          </button>
        ) : (
          <div className="space-y-3 bg-red-50 px-4 py-4">
            <p className="text-sm font-bold text-red-900">Delete your account data?</p>
            <p className="text-sm text-red-900/80">This removes your plans, favourites, pantry and profile. It cannot be undone. Your login email record is removed by support on request.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirming(false)} className="rounded-full bg-white py-3 text-sm font-extrabold text-[#173D26]">Keep account</button>
              <button type="button" disabled={busy} onClick={deleteAccount} className="rounded-full bg-red-700 py-3 text-sm font-extrabold text-white disabled:opacity-50">Delete</button>
            </div>
          </div>
        )}
      </section>

      <button type="button" onClick={save} disabled={update.isPending} className={`${GREEN_BTN} mt-7`}>
        {update.isPending ? "Saving…" : "Save changes"}
      </button>
      {since && <p className="mt-4 text-center text-xs font-semibold text-[#41584A]">Member since {since}</p>}
    </div>
  );
}
