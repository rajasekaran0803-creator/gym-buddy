import { useRefreshOnFocus } from "../../lib/useRefreshOnFocus";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { api, Session } from "../../lib/api";
import { colors, fmtDate, useColumns } from "../../lib/ui";

export default function MySessions() {
  const cols = useColumns();
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      setSessions(await api<Session[]>("/me/sessions"));
    } catch (e: any) {
      setError(e.message);
    }
  }, []);

  useRefreshOnFocus(load);

  if (!sessions && !error) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {!!error && <Text style={{ color: colors.danger, padding: 16 }}>{error}</Text>}
      <FlatList
        data={sessions ?? []}
        keyExtractor={(s) => String(s.id)}
        key={cols}
        numColumns={cols}
        contentContainerStyle={{ padding: 10 }}
        ListEmptyComponent={!error ? <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>No upcoming sessions.</Text> : undefined}
        renderItem={({ item }) => (
          <View style={{ width: `${100 / cols}%`, padding: 6 }}>
          <View style={{ backgroundColor: colors.card, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ fontSize: 16, fontWeight: "600", color: colors.text }}>{fmtDate(item.starts_at)}</Text>
            <Text style={{ color: colors.muted }}>{item.duration_min} min{item.focus ? ` · ${item.focus}` : ""}</Text>
            {item.status === "done" && <Text style={{ color: colors.primary, marginTop: 4, fontSize: 13 }}>Completed</Text>}
          </View>
          </View>
        )}
      />
    </View>
  );
}
