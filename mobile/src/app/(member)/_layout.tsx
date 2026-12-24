import { Tabs } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text } from "react-native";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { BrandMark } from "../../lib/Brand";
import { colors } from "../../lib/ui";
import { useRefreshOnFocus } from "../../lib/useRefreshOnFocus";

// Without this the router opens the alphabetically first tab (Diet) instead of Workout.
export const unstable_settings = { initialRouteName: "workout" };

export default function MemberLayout() {
  const { logout } = useAuth();
  const [brand, setBrand] = useState<{ gym_name: string | null; logo: string | null }>({ gym_name: null, logo: null });
  const load = useCallback(async () => {
    try {
      const me = await api<{ gym_name: string | null; logo: string | null }>("/me");
      setBrand({ gym_name: me.gym_name, logo: me.logo });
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
      <Tabs.Screen name="workout" options={{ title: "My workout", tabBarLabel: "Workout" }} />
      <Tabs.Screen name="progress" options={{ title: "My progress", tabBarLabel: "Progress" }} />
      <Tabs.Screen name="diet" options={{ title: "My diet", tabBarLabel: "Diet" }} />
      <Tabs.Screen name="my-sessions" options={{ title: "My sessions", tabBarLabel: "Sessions" }} />
    </Tabs>
  );
}
