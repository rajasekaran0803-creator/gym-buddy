import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { api } from "../../lib/api";
import { daysSince, localYmd, mondayYmd } from "../../lib/exercises";
import { colors } from "../../lib/ui";
import { useRefreshOnFocus } from "../../lib/useRefreshOnFocus";

type Row = { id: number; name: string; has_login: boolean; planned_days: number; last_workout: string | null; days_this_week: number; recent_notes: number };

// Order matters: needs-attention first
const status = (r: Row) => {
  if (r.planned_days === 0) return { rank: 1, color: "#B45309", text: "No workout plan yet" };
  if (!r.has_login) return { rank: 2, color: colors.muted, text: "No login yet, set one on their page" };
  if (r.last_workout === null) return { rank: 0, color: colors.danger, text: "Has not trained yet" };
  const d = daysSince(r.last_workout);
  if (d >= 4) return { rank: 0, color: colors.danger, text: `No workout for ${d} days` };
  return { rank: 3, color: "#15803D", text: `${r.days_this_week} of ${r.planned_days} planned days this week` };
};

export default function Overview() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      setRows(await api<Row[]>(`/dashboard?from=${mondayYmd()}&to=${localYmd()}`));
    } catch (e: any) {
      setError(e.message);
    }
  }, []);
  useRefreshOnFocus(load);

  if (!rows && !error) return <ActivityIndicator style={{ marginTop: 40 }} />;
  const list = (rows ?? []).map((r) => ({ r, s: status(r) })).sort((a, b) => a.s.rank - b.s.rank || a.r.name.localeCompare(b.r.name));
  const trained = list.filter((x) => x.r.days_this_week > 0).length;
  const follow = list.filter((x) => x.s.rank === 0).length;
  const msgs = list.reduce((n, x) => n + x.r.recent_notes, 0);

  const card = (value: number | string, label: string, color: string) => (
    <View style={{ flex: 1, backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
      <Text style={{ fontSize: 26, fontWeight: "800", color }}>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
    </View>
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, width: "100%", maxWidth: 800, alignSelf: "center" }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      {!!error && <Text style={{ color: colors.danger }}>{error}</Text>}
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
        {card(`${trained}/${list.length}`, "trained this week", colors.text)}
        {card(follow, "need a follow-up", follow ? colors.danger : "#15803D")}
        {card(msgs, "client notes (7 days)", colors.text)}
      </View>
      {list.length === 0 && !error && <Text style={{ color: colors.muted, textAlign: "center", marginTop: 30 }}>Add clients to see how they are doing.</Text>}
      {list.map(({ r, s }) => (
        <Pressable key={r.id} onPress={() => router.push(`/client/${r.id}`)} style={{ backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 5, borderLeftColor: s.color, padding: 14, marginBottom: 10 }}>
          <Text style={{ fontSize: 17, fontWeight: "700", color: colors.text }}>{r.name}</Text>
          <Text style={{ color: s.color, fontWeight: "600", marginTop: 2 }}>{s.text}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
            {r.last_workout ? `Last workout: ${r.last_workout}` : "No workouts logged"}{r.recent_notes ? `  ·  ${r.recent_notes} new note${r.recent_notes > 1 ? "s" : ""}` : ""}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
