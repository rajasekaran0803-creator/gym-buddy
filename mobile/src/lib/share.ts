// Builds WhatsApp messages from a client's data. Nothing is sent by the app: WhatsApp opens with the text ready.
import { Linking, Platform } from "react-native";
import { Plan, Session, Workout, WDay } from "./api";
import { WEEKDAYS } from "./exercises";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const firstName = (n: string) => n.trim().split(/\s+/)[0] || n;
const dayLabel = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};
const fromGym = (gym?: string | null) => (gym ? ` from ${gym}` : "");
const exLines = (d: WDay) => d.exercises.map((e, i) => `${i + 1}. ${e.name}, ${e.sets} x ${e.reps}`);

// Digits only, with the country code. Returns null when the number can't be used to open a chat.
// Local numbers that start with a single 0 get this country code (UAE by default).
const DEFAULT_CC = (process.env.EXPO_PUBLIC_DEFAULT_COUNTRY_CODE || "971").replace(/\D/g, "");

export function waDigits(phone?: string | null): string | null {
  const raw = (phone ?? "").trim();
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+") || raw.startsWith("00")) digits = digits.replace(/^00/, "");
  else if (/^0[1-9]/.test(digits)) digits = DEFAULT_CC + digits.slice(1); // local number like 055 660 5227
  else return null;
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

export const waUrl = (phone: string | null | undefined, text: string) => `https://wa.me/${waDigits(phone) ?? ""}?text=${encodeURIComponent(text)}`;

export function appUrl(): string {
  const env = process.env.EXPO_PUBLIC_APP_URL;
  if (env) return env.replace(/\/+$/, "");
  return Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "";
}

export async function openWhatsApp(phone: string | null | undefined, text: string) {
  const url = waUrl(phone, text);
  if (Platform.OS === "web" && typeof window !== "undefined") {
    // The message is built after a network call, so phone browsers treat window.open as a pop-up and block it.
    // If it is blocked, go to the link in this tab instead; wa.me then hands over to WhatsApp.
    const w = window.open(url, "_blank");
    if (!w) window.location.href = url;
    return;
  }
  await Linking.openURL(url);
}

export function todayMessage(o: { name: string; gym?: string | null; w: Workout; date: string }) {
  const d = o.w.days.find((x) => x.weekday === o.w.today_weekday);
  const hi = `Hi ${firstName(o.name)},`;
  if (!d || d.is_rest || !d.exercises.length) return `${hi} today is a rest day${fromGym(o.gym)}. Recover, eat well and sleep.`;
  return [`${hi} here is today's workout${fromGym(o.gym)}.`, "", `*${d.title || "Workout"}*, ${dayLabel(o.date)}`, ...exLines(d), "", `Log your sets in the app: ${appUrl()}`].join("\n").trim();
}

export function weekMessage(o: { name: string; gym?: string | null; w: Workout }) {
  const out = [`Hi ${firstName(o.name)}, here is your weekly workout plan${fromGym(o.gym)}.`, ""];
  let any = false;
  for (let i = 0; i < 7; i++) {
    const d = o.w.days.find((x) => x.weekday === i);
    if (!d) continue;
    any = true;
    if (d.is_rest) out.push(`*${DAY_NAMES[i]}*: Rest`);
    else {
      out.push(`*${DAY_NAMES[i]}*: ${d.title || "Workout"}`, ...exLines(d), "");
    }
  }
  return any ? out.join("\n").trim() : "";
}

export function dietMessage(o: { name: string; gym?: string | null; plans: Plan[] }) {
  const p = o.plans.find((x) => x.type === "diet");
  if (!p) return "";
  return [`Hi ${firstName(o.name)}, here is your nutrition plan${fromGym(o.gym)}.`, "", `*${p.title}*`, p.content.trim()].join("\n");
}

export function sessionMessage(o: { name: string; sessions: Session[]; now?: number }) {
  const now = o.now ?? Date.now();
  const next = o.sessions.filter((s) => s.status === "scheduled" && new Date(s.starts_at).getTime() >= now).sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at))[0];
  if (!next) return "";
  const t = new Date(next.starts_at);
  const when = `${t.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} at ${t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  return `Hi ${firstName(o.name)}, reminder: your session is on ${when} (${next.duration_min} min).${next.focus ? ` Focus: ${next.focus}.` : ""}`;
}

export type Gain = { exercise: string; from: number; to: number; since: string };
export function progressMessage(o: { name: string; gym?: string | null; gains: Gain[] }) {
  if (!o.gains.length) return "";
  const lines = o.gains.map((g) => {
    const diff = Math.round((g.to - g.from) * 10) / 10;
    return `- ${g.exercise}: ${g.from} kg to ${g.to} kg${diff > 0 ? ` (+${diff} kg)` : ""}`;
  });
  return [`Hi ${firstName(o.name)}, nice work! Here is your progress${fromGym(o.gym)}.`, "", ...lines, "", "Keep going!"].join("\n");
}

export function inviteMessage(o: { name: string; gym?: string | null; email?: string | null }) {
  if (!o.email) return "";
  return [
    `Hi ${firstName(o.name)}, I have set up your training plan${fromGym(o.gym)} in the Gym Buddy app.`,
    "",
    `Open: ${appUrl()}`,
    "Choose \"I'm a member\" and sign in with this email:",
    o.email,
    "",
    "I will send your password separately.",
  ].join("\n");
}
