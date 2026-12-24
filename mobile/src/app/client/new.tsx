import { notifyDataChanged } from "../../lib/useRefreshOnFocus";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView } from "react-native";
import { api } from "../../lib/api";
import { Button, Field, colors, notify } from "../../lib/ui";

export default function NewClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [goal, setGoal] = useState("");
  const [weight, setWeight] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!name.trim()) return notify("Name is required");
    const w = weight.trim() ? Number(weight) : null;
    if (w !== null && (isNaN(w) || w <= 0)) return notify("Weight must be a positive number");
    setBusy(true);
    try {
      await api("/clients", { method: "POST", body: { name: name.trim(), phone: phone.trim() || null, goal: goal.trim() || null, weight_kg: w, notes: notes.trim() || null } });
      notifyDataChanged();
      router.back();
    } catch (e: any) {
      notify("Error", e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, width: "100%", maxWidth: 640, alignSelf: "center" }} keyboardShouldPersistTaps="handled">
      <Field label="Name" value={name} onChangeText={setName} />
      <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Field label="Goal" value={goal} onChangeText={setGoal} placeholder="e.g. Lose 5 kg" />
      <Field label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" />
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
      <Button title={busy ? "Saving..." : "Save client"} onPress={save} disabled={busy} />
    </ScrollView>
  );
}
