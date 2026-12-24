import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { api, ProgressPoint } from "./api";
import { colors } from "./ui";

type Metric = "top_weight" | "volume" | "top_reps";
const LABEL: Record<Metric, string> = { top_weight: "Top weight (kg)", volume: "Total volume (kg)", top_reps: "Best reps" };

// `base` is "/me" for a member or `/clients/<id>` for the trainer.
export function ProgressView({ base }: { base: string }) {
  const [list, setList] = useState<{ exercise: string; sessions: number; last_date: string }[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [points, setPoints] = useState<ProgressPoint[]>([]);
  const [metric, setMetric] = useState<Metric>("top_weight");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ exercises: any[] }>(`${base}/progress`)
      .then((r) => { setList(r.exercises); setSel((c) => c ?? r.exercises[0]?.exercise ?? null); })
      .catch((e) => setError(e.message));
  }, [base]);

  useEffect(() => {
    if (!sel) return;
    api<{ points: ProgressPoint[] }>(`${base}/progress?exercise=${encodeURIComponent(sel)}`)
      .then((r) => {
        setPoints(r.points);
        setMetric(r.points.some((p) => p.top_weight > 0) ? "top_weight" : "top_reps");
      })
      .catch((e) => setError(e.message));
  }, [base, sel]);

  if (error) return <Text style={{ color: colors.danger }}>{error}</Text>;
  if (!list) return <Text style={{ color: colors.muted }}>Loading…</Text>;
  if (!list.length) return <Text style={{ color: colors.muted }}>No sets logged yet. Open an exercise on the Workout tab, enter weight and reps, and tap ✓.</Text>;

  const shown = points.slice(-12);
  const values = shown.map((p) => p[metric]);
  const max = Math.max(...values, 1);
  const first = values[0], last = values[values.length - 1];
  const best = Math.max(...points.map((p) => p[metric]));
  const bestPoint = points.find((p) => p[metric] === best);
  const unit = metric === "top_reps" ? "reps" : "kg";

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, flexGrow: 0 }}>
        {list.map((x) => {
          const on = x.exercise === sel;
          return (
            <Pressable key={x.exercise} onPress={() => setSel(x.exercise)} style={{ marginRight: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, backgroundColor: on ? colors.primary : colors.border }}>
              <Text style={{ color: on ? "#fff" : colors.text, fontWeight: "600" }}>{x.exercise}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        {(Object.keys(LABEL) as Metric[]).map((m) => (
          <Pressable key={m} onPress={() => setMetric(m)} style={{ paddingVertical: 5, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: colors.primary, backgroundColor: metric === m ? colors.primary : "transparent" }}>
            <Text style={{ color: metric === m ? "#fff" : colors.primary, fontSize: 12, fontWeight: "600" }}>{LABEL[m].split(" (")[0]}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14 }}>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{LABEL[metric]} per session</Text>
        <View style={{ flexDirection: "row", alignItems: "flex-end", height: 170, marginTop: 10 }}>
          {shown.map((p) => (
            <View key={p.date} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%", marginHorizontal: 2 }}>
              <Text style={{ fontSize: 10, color: colors.text, marginBottom: 2 }}>{Math.round(p[metric] * 10) / 10}</Text>
              <View style={{ width: "100%", maxWidth: 36, height: Math.max(4, (p[metric] / max) * 120), backgroundColor: colors.primary, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
              <Text style={{ fontSize: 9, color: colors.muted, marginTop: 4 }}>{p.date.slice(5)}</Text>
            </View>
          ))}
        </View>
      </View>

      <Text style={{ color: colors.text, marginTop: 12, fontWeight: "600" }}>
        {shown.length < 2 ? "Log this exercise again next session to see your trend." : `${last >= first ? "Up" : "Down"} ${Math.round(Math.abs(last - first) * 10) / 10} ${unit} since ${shown[0].date.slice(5)}.`}
      </Text>
      {!!bestPoint && <Text style={{ color: colors.muted }}>Best: {Math.round(best * 10) / 10} {unit} on {bestPoint.date}</Text>}
    </View>
  );
}
