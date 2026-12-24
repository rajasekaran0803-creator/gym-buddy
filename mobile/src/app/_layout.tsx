import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "../lib/auth";
import { colors } from "../lib/ui";

function Guard() {
  const { loading, signedIn, role } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  // Screens inside a protected group only exist while the guard is true, so nobody can open (or
  // even briefly mount) a screen that isn't theirs. The router redirects automatically when it changes.
  return (
    <View style={{ flex: 1, alignItems: "center", backgroundColor: colors.bg }}>
      <View style={{ flex: 1, width: "100%", maxWidth: 1200 }}>
        <Stack>
          <Stack.Protected guard={!signedIn}>
            <Stack.Screen name="login" options={{ headerShown: false }} />
          </Stack.Protected>
          <Stack.Protected guard={signedIn && role === "trainer"}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="client/new" options={{ title: "New client", presentation: "modal" }} />
            <Stack.Screen name="client/[id]" options={{ title: "Client" }} />
          </Stack.Protected>
          <Stack.Protected guard={signedIn && role === "client"}>
            <Stack.Screen name="(member)" options={{ headerShown: false }} />
          </Stack.Protected>
        </Stack>
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <Guard />
    </AuthProvider>
  );
}
