import { Tabs } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text } from "react-native";
import { api, Brand } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { BrandMark } from "../../lib/Brand";
import { colors } from "../../lib/ui";
import { useRefreshOnFocus } from "../../lib/useRefreshOnFocus";

export default function TabsLayout() {
  const { logout } = useAuth();
  const [brand, setBrand] = useState<Brand>({ gym_name: null, logo: null });
  const load = useCallback(async () => {
    try {
      setBrand(await api<Brand>("/brand"));
    } catch {}
  }, []);
  useRefreshOnFocus(load);
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        headerTitle: brand.logo || brand.gym_name ? () => <BrandMark logo={brand.logo} name={brand.gym_name} /> : undefined,
        headerRight: () => (
          <Pressable onPress={logout} style={{ paddingHorizontal: 16 }}>
            <Text style={{ color: colors.primary }}>Log out</Text>
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Clients", tabBarLabel: "Clients" }} />
      <Tabs.Screen name="dashboard" options={{ title: "Overview", tabBarLabel: "Overview" }} />
      <Tabs.Screen name="sessions" options={{ title: "Schedule", tabBarLabel: "Schedule" }} />
      <Tabs.Screen name="settings" options={{ title: "My gym", tabBarLabel: "My gym" }} />
    </Tabs>
  );
}
