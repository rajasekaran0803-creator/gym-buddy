import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api, Brand, Client, Plan, Session, Workout } from "./api";
import { localYmd } from "./exercises";
import { dietMessage, Gain, inviteMessage, openWhatsApp, progressMessage, sessionMessage, todayMessage, waDigits, weekMessage } from "./share";
import { Field, colors, notify } from "./ui";

type Kind = "today" | "week" | "diet" | "session" | "progress" | "invite";
const BUTTONS: { kind: Kind; label: string }[] = [
  { kind: "today", label: "Today's workout" },
  { kind: "week", label: "Weekly plan" },
  { kind: "diet", label: "Diet plan" },
  { kind: "session", label: "Session reminder" },
  { kind: "progress", label: "Progress summary" },
  { kind: "invite", label: "Invite to app" },
];
const EMPTY: Record<Kind, string> = {
  today: "",
  week: "There is no weekly workout plan for this client yet.",
  diet: "There is no diet plan for this client yet.",
  session: "There is no upcoming session for this client. Schedule one first.",
  progress: "This client has no logged sets yet, so there is no progress to share.",
  invite: "Set up this client's login first (Client login section below), then share the invite.",
};

export function WhatsAppShare({ client, onSaved }: { client: Client; onSaved: () => void }) {
  const [phone, setPhone] = useState(client.phone ?? "");
  const [gym, setGym] = useState<string | null>(null);
  const [busy, setBusy] = useState<Kind | null>(null);
  useEffect(() => setPhone(client.phone ?? ""), [client.phone]);
  useEffect(() => {
    api<Brand>("/brand").then((b) => setGym(b.gym_name)).catch(() => {});
  }, []);

  const savePhone = async () => {
    try {
      await api(`/clients/${client.id}`, { method: "PUT", body: { name: client.name, phone: phone.trim() || null, goal: client.goal, weight_kg: client.weight_kg ? Number(client.weight_kg) : null, notes: client.notes } });
      onSaved();
      notify("Saved", "WhatsApp number saved.");
    } catch (e: any) {
      notify("Could not save the number", e.message);
    }
  };

  const build = async (kind: Kind): Promise<string> => {
    const base = { name: client.name, gym };
    const id = client.id;
    if (kind === "today") {
      const date = localYmd();
      return todayMessage({ ...base, w: await api<Workout>(`/clients/${id}/workout?date=${date}`), date });
    }
    if (kind === "week") return weekMessage({ ...base, w: await api<Workout>(`/clients/${id}/workout?date=${localYmd()}`) });
    if (kind === "diet") return dietMessage({ ...base, plans: await api<Plan[]>(`/clients/${id}/plans`) });
    if (kind === "session") return sessionMessage({ name: client.name, sessions: (await api<{ sessions: Session[] }>(`/clients/${id}`)).sessions });
    if (kind === "invite") return inviteMessage({ ...base, email: client.email });
    const list = (await api<{ exercises: { exercise: string; sessions: number }[] }>(`/clients/${id}/progress`)).exercises.filter((e) => e.sessions >= 2).slice(0, 4);
    const gains: Gain[] = [];
    for (const e of list) {
      const pts = (await api<{ points: { date: string; top_weight: number }[] }>(`/clients/${id}/progress?exercise=${encodeURIComponent(e.exercise)}`)).points;
      if (pts.length >= 2) gains.push({ exercise: e.exercise, from: pts[0].top_weight, to: pts[pts.length - 1].top_weight, since: pts[0].date });
    }
    return progressMessage({ ...base, gains });
  };

  const share = async (kind: Kind) => {
    setBusy(kind);
    try {
      const text = await build(kind);
      if (!text) return notify("Nothing to share yet", EMPTY[kind]);
      if (!waDigits(client.phone)) notify("Choose the chat in WhatsApp", "No valid WhatsApp number is saved (it needs the country code, like +971 50 123 4567), so you will pick the chat yourself.");
      await openWhatsApp(client.phone, text);
    } catch (e: any) {
      notify("Could not open WhatsApp", e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ marginTop: 20 }}>
      <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 8 }}>Share on WhatsApp</Text>
      <Field label="WhatsApp number with country code" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+971 50 123 4567" />
      {phone.trim() !== (client.phone ?? "") && (
        <Pressable onPress={savePhone} style={{ alignSelf: "flex-start", marginTop: -4, marginBottom: 12 }}>
          <Text style={{ color: colors.primary, fontWeight: "700" }}>Save number</Text>
        </Pressable>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {BUTTONS.map((b, i) => (
          <Pressable
            key={b.kind}
            onPress={() => share(b.kind)}
            accessibilityLabel={`Share ${b.label} on WhatsApp`}
            style={{ flexGrow: 1, flexBasis: "45%", borderRadius: 10, paddingVertical: 11, paddingHorizontal: 10, alignItems: "center", borderWidth: 1, borderColor: colors.primary, backgroundColor: i === 0 ? colors.primary : "transparent", opacity: busy === b.kind ? 0.6 : 1 }}
          >
            <Text style={{ color: i === 0 ? "#fff" : colors.primary, fontWeight: "700", fontSize: 13 }}>{b.label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>Opens WhatsApp with the message ready. You tap Send. Passwords are never included.</Text>
    </View>
  );
}
