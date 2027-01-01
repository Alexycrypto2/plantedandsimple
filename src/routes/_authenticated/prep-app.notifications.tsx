import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BarChart3, Bell, CalendarDays, Info, Moon, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { CARD, EYEBROW, GREEN_BTN, Row, SubHeader, Toggle } from "@/prep-kit/components/ProfileKit";

export const Route = createFileRoute("/_authenticated/prep-app/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Planted & Simple" }, { name: "description", content: "Reminders and quiet hours." }] }),
  component: NotificationsPage,
});

/* Same device keys the profile panel used, so existing choices carry over. */
const ITEMS = [
  { key: "prep-notify-meals", title: "Meal reminders", sub: "Gentle nudge to prep & cook", def: true, icon: Bell },
  { key: "prep-notify-summary", title: "Weekly plan ready", sub: "Every Sunday at 9:00 AM", def: true, icon: CalendarDays },
  { key: "prep-notify-badges", title: "Badge & streak updates", sub: "Celebrate progress as you grow", def: true, icon: BarChart3 },
  { key: "prep-notify-recipes", title: "Tips & seasonal recipes", sub: "New ideas for your kitchen", def: false, icon: Sparkles },
] as const;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function read(key: string, def: boolean) {
  try { const v = localStorage.getItem(key); return v === null ? def : v === "1"; } catch { return def; }
}
function readText(key: string, def: string) {
  try { return localStorage.getItem(key) ?? def; } catch { return def; }
}

function NotificationsPage() {
  const [master, setMaster] = useState(() => read("prep-notifications", true));
  const [state, setState] = useState<Record<string, boolean>>(() => Object.fromEntries(ITEMS.map((i) => [i.key, read(i.key, i.def)])));
  const [quiet, setQuiet] = useState(() => read("prep-notify-quiet", true));
  const [from, setFrom] = useState(() => readText("prep-quiet-from", "21:00"));
  const [to, setTo] = useState(() => readText("prep-quiet-to", "08:00"));
  const [quietDays, setQuietDays] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("prep-quiet-days") ?? '["Mon","Tue","Wed","Thu"]') as string[]; }
    catch { return ["Mon", "Tue", "Wed", "Thu"]; }
  });

  function save() {
    try {
      localStorage.setItem("prep-notifications", master ? "1" : "0");
      for (const i of ITEMS) localStorage.setItem(i.key, state[i.key] ? "1" : "0");
      localStorage.setItem("prep-notify-quiet", quiet ? "1" : "0");
      localStorage.setItem("prep-quiet-from", from);
      localStorage.setItem("prep-quiet-to", to);
      localStorage.setItem("prep-quiet-days", JSON.stringify(quietDays));
      toast.success("Notification settings saved");
    } catch { toast.error("Could not save on this device."); }
  }

  const timeCls = "h-11 w-full rounded-full border border-[#2A5F3A]/15 bg-white px-4 text-sm font-bold text-[#173D26] outline-none focus:border-[#2A5F3A]";

  return (
    <div className="mx-auto max-w-2xl">
      <SubHeader title="Notifications" onSave={save} />

      <p className={`${EYEBROW} mb-2 px-1`}>Meal Reminders</p>
      <section className={`${CARD} divide-y divide-[#2A5F3A]/8`}>
        <div className="bg-[#EAF2E4]/70">
          <Row icon={Bell} title="All notifications" sub={master ? "On" : "Off — everything below is paused"}
            right={<Toggle on={master} label="All notifications" onChange={setMaster} />} />
        </div>
        {ITEMS.map((i) => (
          <div key={i.key} className={master ? "" : "opacity-50"}>
            <Row icon={i.icon} title={i.title} sub={i.sub}
              right={<Toggle on={!!state[i.key]} label={i.title} onChange={(v) => setState({ ...state, [i.key]: v })} />} />
          </div>
        ))}
      </section>

      <p className={`${EYEBROW} mb-2 mt-7 px-1`}>Quiet Hours</p>
      <section className={`${CARD} p-4`}>
        <div className="flex items-center gap-3">
          <Moon className="h-5 w-5 flex-none text-[#A98A4F]" strokeWidth={1.9} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[#173D26]">Enable quiet hours</span>
            <span className="block text-xs text-[#41584A]">Pause notifications overnight</span>
          </span>
          <Toggle on={quiet} label="Enable quiet hours" onChange={setQuiet} />
        </div>
        <div className={`mt-4 rounded-2xl bg-[#FAF3E2]/80 p-4 ${quiet ? "" : "opacity-50"}`}>
          <div className="flex items-end gap-3">
            <label className="flex-1 text-xs font-extrabold uppercase tracking-wider text-[#41584A]">From
              <input type="time" value={from} disabled={!quiet} onChange={(e) => setFrom(e.target.value)} className={`${timeCls} mt-1.5`} />
            </label>
            <span className="pb-3 font-bold text-[#41584A]">–</span>
            <label className="flex-1 text-xs font-extrabold uppercase tracking-wider text-[#41584A]">To
              <input type="time" value={to} disabled={!quiet} onChange={(e) => setTo(e.target.value)} className={`${timeCls} mt-1.5`} />
            </label>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {DAYS.map((d) => {
              const on = quietDays.includes(d);
              return (
                <button key={d} type="button" disabled={!quiet} aria-pressed={on} aria-label={`Quiet on ${d}`}
                  onClick={() => setQuietDays(on ? quietDays.filter((x) => x !== d) : [...quietDays, d])}
                  className={`rounded-xl py-2 text-xs font-extrabold transition ${on ? "bg-[#2A5F3A] text-white" : "bg-white text-[#41584A]"}`}>{d[0]}</button>
              );
            })}
          </div>
          <p className="mt-3 text-center text-xs text-[#41584A]">No notifications will be sent during quiet hours</p>
        </div>
      </section>

      <section className={`${CARD} mt-5`}>
        <Row icon={Info} title="Notification settings" sub="Saved on this device · your local time zone" right={<span />} />
      </section>

      <button type="button" onClick={save} className={`${GREEN_BTN} mt-7`}>Save notification settings</button>
      <p className="mt-3 text-center text-xs font-semibold text-[#41584A]">You can change these anytime in Settings</p>
    </div>
  );
}
