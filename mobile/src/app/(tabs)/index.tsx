import { useRefreshOnFocus } from "../../lib/useRefreshOnFocus";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { api, Client } from "../../lib/api";
import { Button, colors, fmtDate, useColumns } from "../../lib/ui";

export default function Clients() {
  const cols = useColumns();
  const router = useRouter();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      setClients(await api<Client[]>("/clients"));
    } catch (e: any) {
      setError(e.message);
    }
  }, []);

  useRefreshOnFocus(load);

  if (!clients && !error) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {!!error && <Text style={{ color: colors.danger, padding: 16 }}>{error}</Text>}
      <FlatList
        data={clients ?? []}
        keyExtractor={(c) => String(c.id)}
        key={cols}
        numColumns={cols}
        contentContainerStyle={{ padding: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListEmptyComponent={!error ? <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>No clients yet. Add your first one.</Text> : undefined}
        renderItem={({ item }) => (
          <View style={{ width: `${100 / cols}%`, padding: 6 }}>
          <Pressable onPress={() => router.push(`/client/${item.id}`)} style={{ backgroundColor: colors.card, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ fontSize: 17, fontWeight: "600", color: colors.text }}>{item.name}</Text>
            {!!item.goal && <Text style={{ color: colors.muted, marginTop: 2 }}>{item.goal}</Text>}
            <Text style={{ color: colors.primary, marginTop: 6, fontSize: 13 }}>
              {item.next_session ? `Next: ${fmtDate(item.next_session)}` : "No upcoming session"}
            </Text>
          </Pressable>
          </View>
        )}
      />
      <View style={{ padding: 16, width: "100%", maxWidth: 420, alignSelf: "center" }}>
        <Button title="Add client" onPress={() => router.push("/client/new")} />
      </View>
    </View>
  );
}
