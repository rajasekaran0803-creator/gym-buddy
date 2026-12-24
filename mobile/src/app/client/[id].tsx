import { notifyDataChanged } from "../../lib/useRefreshOnFocus";
import { useRefreshOnFocus } from "../../lib/useRefreshOnFocus";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { api, Client, Plan } from "../../lib/api";
import { Button, Field, colors, fmtDate, notify, confirmAction } from "../../lib/ui";
import { WorkoutEditor } from "../../lib/WorkoutEditor";
import { ProgressView } from "../../lib/ProgressView";
import { WhatsAppShare } from "../../lib/WhatsAppShare";

const pad = (n: number) => String(n).padStart(2, "0");
const tomorrow = () => {
  const d = new Date(Date.now() + 86400000);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function ClientDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [error, setError] = useState("");
  const [date, setDate] = useState(tomorrow());
  const [time, setTime] = useState("10:00");
  const [duration, setDuration] = useState("60");
  const [focus, setFocus] = useState("");

  const [plans, setPlans] = useState<Plan[]>([]);
  const [planType, setPlanType] = useState<"workout" | "diet">("diet");
  const [planTitle, setPlanTitle] = useState("");
  const [planContent, setPlanContent] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [accessEmail, setAccessEmail] = useState("");
  const [accessPassword, setAccessPassword] = useState("");

  const load = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([api<Client>(`/clients/${id}`), api<Plan[]>(`/clients/${id}/plans`)]);
      setClient(c);
      setPlans(p);
      setAccessEmail((prev) => prev || c.email || "");
    } catch (e: any) {
      setError(e.message);
    }
  }, [id]);

  useRefreshOnFocus(load);

  const schedule = async () => {
    const when = new Date(`${date}T${time}:00`);
    if (isNaN(when.getTime())) return notify("Use date YYYY-MM-DD and time HH:MM (24h)");
    const mins = Number(duration);
    if (!Number.isInteger(mins) || mins < 15 || mins > 300) return notify("Duration must be 15-300 minutes");
    try {
      await api("/sessions", { method: "POST", body: { client_id: Number(id), starts_at: when.toISOString(), duration_min: mins, focus: focus.trim() || null } });
      setFocus("");
      notifyDataChanged();
      load();
    } catch (e: any) {
      notify("Could not schedule", e.message);
    }
  };

  const savePlan = async () => {
    if (!planTitle.trim() || !planContent.trim()) return notify("Add a title and the plan details");
    const body = { type: planType, title: planTitle.trim(), content: planContent.trim() };
    try {
      if (editingId) await api(`/plans/${editingId}`, { method: "PUT", body });
      else await api(`/clients/${id}/plans`, { method: "POST", body });
      setPlanTitle("");
      setPlanContent("");
      setEditingId(null);
      setPlanType("diet");
      load();
    } catch (e: any) {
      notify("Error", e.message);
    }
  };

  const editPlan = (p: Plan) => {
    setEditingId(p.id);
    setPlanType(p.type);
    setPlanTitle(p.title);
    setPlanContent(p.content);
  };

  const deletePlan = (p: Plan) =>
    confirmAction("Delete plan?", p.title, "Delete", async () => {
      try {
        await api(`/plans/${p.id}`, { method: "DELETE" });
        if (editingId === p.id) {
          setEditingId(null);
          setPlanTitle("");
          setPlanContent("");
        }
        load();
      } catch (e: any) {
        notify("Error", e.message);
      }
    });

  const saveAccess = async () => {
    try {
      await api(`/clients/${id}/access`, { method: "PUT", body: { email: accessEmail.trim(), password: accessPassword } });
      setAccessPassword("");
      notify("Saved", "Your client can now sign in with this email and password.");
      load();
    } catch (e: any) {
      notify("Error", e.message);
    }
  };

  const remove = () =>
    confirmAction("Delete client?", "This also deletes their plans and sessions.", "Delete", async () => {
      try {
        await api(`/clients/${id}`, { method: "DELETE" });
        notifyDataChanged();
        router.back();
      } catch (e: any) {
        notify("Error", e.message);
      }
    });

  if (error) return <Text style={{ color: colors.danger, padding: 16 }}>{error}</Text>;
  if (!client) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, width: "100%", maxWidth: 640, alignSelf: "center" }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 24, fontWeight: "700", color: colors.text }}>{client.name}</Text>
      {!!client.goal && <Text style={{ color: colors.muted, marginTop: 2 }}>Goal: {client.goal}</Text>}
      {!!client.weight_kg && <Text style={{ color: colors.muted }}>Weight: {client.weight_kg} kg</Text>}
      {!!client.phone && <Text style={{ color: colors.muted }}>Phone: {client.phone}</Text>}
      {!!client.notes && <Text style={{ color: colors.text, marginTop: 8 }}>{client.notes}</Text>}

      <WhatsAppShare client={client} onSaved={load} />

      <Text style={{ fontSize: 18, fontWeight: "600", marginTop: 24, marginBottom: 8, color: colors.text }}>Schedule a session</Text>
      <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <Field label="Time (HH:MM, 24h)" value={time} onChangeText={setTime} />
      <Field label="Duration (minutes)" value={duration} onChangeText={setDuration} keyboardType="number-pad" />
      <Field label="Focus" value={focus} onChangeText={setFocus} placeholder="e.g. Legs, cardio" />
      <Button title="Schedule" onPress={schedule} />

      <Text style={{ fontSize: 18, fontWeight: "600", marginTop: 24, marginBottom: 8, color: colors.text }}>Weekly workout plan</Text>
      <WorkoutEditor clientId={String(id)} onApplied={load} />

      <Text style={{ fontSize: 18, fontWeight: "600", marginTop: 24, marginBottom: 8, color: colors.text }}>Progress</Text>
      <ProgressView base={`/clients/${id}`} />

      <Text style={{ fontSize: 18, fontWeight: "600", marginTop: 24, marginBottom: 8, color: colors.text }}>{planType === "workout" ? "Edit workout note" : "Diet plans"}</Text>
      <Field label="Plan title" value={planTitle} onChangeText={setPlanTitle} placeholder={planType === "workout" ? "e.g. Push day" : "e.g. Cutting, 2000 kcal"} />
      <Field
        label="Details (one item per line)"
        value={planContent}
        onChangeText={setPlanContent}
        multiline
        style={{ minHeight: 110, textAlignVertical: "top" }}
        placeholder={planType === "workout" ? "Bench press 4x8\nOverhead press 3x10" : "Breakfast: oats and eggs\nLunch: chicken and rice"}
      />
      <Button title={editingId ? "Update plan" : "Save plan"} onPress={savePlan} />
      {editingId && <Button kind="ghost" title="Cancel editing" onPress={() => { setEditingId(null); setPlanTitle(""); setPlanContent(""); setPlanType("diet"); }} />}
      {plans.map((p) => (
        <View key={p.id} style={{ marginTop: 10, backgroundColor: colors.card, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border }}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{p.type === "workout" ? "WORKOUT NOTE" : "DIET"}</Text>
          <Text style={{ fontWeight: "600", fontSize: 16, color: colors.text }}>{p.title}</Text>
          <Text style={{ color: colors.text, marginTop: 4 }}>{p.content}</Text>
          <View style={{ flexDirection: "row", gap: 20, marginTop: 8 }}>
            <Pressable onPress={() => editPlan(p)}><Text style={{ color: colors.primary, fontWeight: "600" }}>Edit</Text></Pressable>
            <Pressable onPress={() => deletePlan(p)}><Text style={{ color: colors.danger, fontWeight: "600" }}>Delete</Text></Pressable>
          </View>
        </View>
      ))}

      <Text style={{ fontSize: 18, fontWeight: "600", marginTop: 24, marginBottom: 4, color: colors.text }}>Client login</Text>
      <Text style={{ color: colors.muted, marginBottom: 8 }}>
        {client.email ? `Signed-in access is set up for ${client.email}. Enter a new password to change it.` : "Give your client an email and password so they can see their plans in the app."}
      </Text>
      <Field label="Client email" value={accessEmail} onChangeText={setAccessEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Password (min 6 characters)" value={accessPassword} onChangeText={setAccessPassword} secureTextEntry />
      <Button title={client.email ? "Update login" : "Create login"} onPress={saveAccess} />

      <Text style={{ fontSize: 18, fontWeight: "600", marginTop: 24, marginBottom: 8, color: colors.text }}>History</Text>
      {client.sessions?.length ? (
        client.sessions.map((s) => (
          <View key={s.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.border }}>
            <Text style={{ color: colors.text }}>{fmtDate(s.starts_at)} · {s.duration_min} min{s.focus ? ` · ${s.focus}` : ""}</Text>
            <Text style={{ color: colors.muted, fontSize: 13 }}>{s.status}</Text>
          </View>
        ))
      ) : (
        <Text style={{ color: colors.muted }}>No sessions yet.</Text>
      )}

      <View style={{ marginTop: 32 }}>
        <Button kind="danger" title="Delete client" onPress={remove} />
      </View>
    </ScrollView>
  );
}
