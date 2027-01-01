import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CARD, GREEN_BTN, SubHeader } from "@/prep-kit/components/ProfileKit";

export const Route = createFileRoute("/_authenticated/prep-app/password")({
  head: () => ({ meta: [{ title: "Change Password — Planted & Simple" }, { name: "description", content: "Keep your account secure." }] }),
  component: PasswordPage,
});

function PasswordPage() {
  const [current, setCurrent] = useState(""); const [next, setNext] = useState(""); const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const checks = [
    { label: "At least 8 characters", ok: next.length >= 8 },
    { label: "One uppercase letter", ok: /[A-Z]/.test(next) },
    { label: "One number", ok: /\d/.test(next) },
    { label: "One symbol (e.g. ! @ #)", ok: /[^A-Za-z0-9]/.test(next) },
  ];
  const strength = checks.filter((c) => c.ok).length;

  async function submit() {
    if (next !== confirm) { toast.error("New passwords do not match"); return; }
    if (strength < 4) { toast.error("Use a stronger password"); return; }
    setBusy(true);
    try {
      const { data } = await supabase.auth.getUser();
      const email = data.user?.email;
      if (!email) throw new Error("Not signed in");
      const { error: signErr } = await supabase.auth.signInWithPassword({ email, password: current });
      if (signErr) throw new Error("Current password is not correct");
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) throw error;
      toast.success("Password updated");
      setCurrent(""); setNext(""); setConfirm("");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not update password"); }
    setBusy(false);
  }

  const field = (label: string, value: string, set: (v: string) => void, auto: string) => (
    <label className="block text-xs font-extrabold uppercase tracking-wider text-[#41584A]">{label}
      <span className="relative mt-1.5 block">
        <input type={show ? "text" : "password"} value={value} onChange={(e) => set(e.target.value)} autoComplete={auto}
          className="h-12 w-full rounded-full border border-[#2A5F3A]/15 bg-white px-4 pr-11 text-sm font-semibold normal-case tracking-normal text-[#173D26] outline-none focus:border-[#2A5F3A]" />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide passwords" : "Show passwords"} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#41584A]">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </label>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <SubHeader title="Change Password" />
      <section className={`${CARD} space-y-4 p-5`}>
        <p className="rounded-2xl bg-[#EAF2E4] px-4 py-3 text-sm font-semibold text-[#173D26]">Create a strong password to keep your account secure.</p>
        {field("Current password", current, setCurrent, "current-password")}
        {field("New password", next, setNext, "new-password")}
        {field("Confirm new password", confirm, setConfirm, "new-password")}
        <div>
          <div className="flex justify-between text-xs font-bold text-[#41584A]"><span>Password strength</span><span>{["Weak", "Weak", "Okay", "Good", "Strong"][strength]}</span></div>
          <div className="mt-1.5 flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < strength ? "bg-gradient-to-r from-[#2A5F3A] to-[#C9A86A]" : "bg-[#E7DFCE]"}`} />)}</div>
        </div>
        <ul className="space-y-1 text-sm text-[#41584A]">
          {checks.map((c) => <li key={c.label} className={c.ok ? "font-bold text-[#2A5F3A]" : ""}>{c.ok ? "✓" : "○"} {c.label}</li>)}
        </ul>
        <button type="button" disabled={busy} onClick={submit} className={GREEN_BTN}>{busy ? "Updating…" : "Update password"}</button>
        <Link to="/auth" className="block text-center text-sm font-bold text-[#2A5F3A] underline underline-offset-4">Forgot current password?</Link>
      </section>
    </div>
  );
}
