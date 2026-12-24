import { useRefreshOnFocus } from "./useRefreshOnFocus";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from "react-native";
import { api, Plan } from "./api";
import { colors, useColumns } from "./ui";

export function PlanList({ type }: { type: "workout" | "diet" }) {
  const cols = useColumns();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      setPlans(await api<Plan[]>(`/me/plans?type=${type}`));
    } catch (e: any) {
      setError(e.message);
    }
  }, [type]);

  useRefreshOnFocus(load);

  if (!plans && !error) return <ActivityIndicator style={{ marginTop: 40 }} />;

  const empty = type === "workout" ? "Your trainer hasn't added a workout plan yet." : "Your trainer hasn't added a diet plan yet.";

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {!!error && <Text style={{ color: colors.danger, padding: 16 }}>{error}</Text>}
      <FlatList
        data={plans ?? []}
        keyExtractor={(p) => String(p.id)}
        key={cols}
        numColumns={cols}
        contentContainerStyle={{ padding: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListEmptyComponent={!error ? <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>{empty}</Text> : undefined}
        renderItem={({ item }) => (
          <View style={{ width: `${100 / cols}%`, padding: 6 }}>
          <View style={{ backgroundColor: colors.card, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ fontSize: 18, fontWeight: "600", color: colors.text }}>{item.title}</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>Updated {new Date(item.updated_at).toLocaleDateString()}</Text>
            <Text style={{ color: colors.text, fontSize: 16, lineHeight: 24 }}>{item.content}</Text>
          </View>
          </View>
        )}
      />
    </View>
  );
}
