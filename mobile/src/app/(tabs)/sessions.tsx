import { notifyDataChanged } from "../../lib/useRefreshOnFocus";
import { useRefreshOnFocus } from "../../lib/useRefreshOnFocus";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { api, Session } from "../../lib/api";
import { colors, fmtDate, useColumns, notify } from "../../lib/ui";

export default function Schedule() {
  const cols = useColumns();
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      setSessions(await api<Session[]>("/sessions"));
    } catch (e: any) {
      setError(e.message);
    }
  }, []);

  useRefreshOnFocus(load);

  const setStatus = async (id: number, status: Session["status"]) => {
    try {
      await api(`/sessions/${id}`, { method: "PATCH", body: { status } });
      notifyDataChanged();
    } catch (e: any) {
      notify("Error", e.message);
    }
  };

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
          <View style={{ backgroundColor: colors.card, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border, opacity: item.status === "cancelled" ? 0.5 : 1 }}>
            <Text style={{ fontSize: 16, fontWeight: "600", color: colors.text }}>{item.client_name}</Text>
            <Text style={{ color: colors.muted }}>{fmtDate(item.starts_at)} · {item.duration_min} min{item.focus ? ` · ${item.focus}` : ""}</Text>
            <Text style={{ marginTop: 4, color: item.status === "done" ? colors.primary : colors.muted, fontSize: 13 }}>Status: {item.status}</Text>
            {item.status === "scheduled" && (
              <View style={{ flexDirection: "row", gap: 20, marginTop: 10 }}>
                <Pressable onPress={() => setStatus(item.id, "done")}><Text style={{ color: colors.primary, fontWeight: "600" }}>Mark done</Text></Pressable>
                <Pressable onPress={() => setStatus(item.id, "cancelled")}><Text style={{ color: colors.danger, fontWeight: "600" }}>Cancel</Text></Pressable>
              </View>
            )}
          </View>
          </View>
        )}
      />
    </View>
  );
}
