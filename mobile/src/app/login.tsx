import { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useAuth } from "../lib/auth";
import { Button, Field, colors } from "../lib/ui";

type Who = "trainer" | "client";

export default function Login() {
  const { login, register } = useAuth();
  const { width: screenW } = useWindowDimensions();
  const logoW = Math.min(280, screenW - 48);
  const logoH = Math.round((logoW * 1229) / 1277);
  const [who, setWho] = useState<Who>("trainer");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const signUp = who === "trainer" && creating;

  const pick = (w: Who) => {
    setWho(w);
    setCreating(false);
    setError("");
  };

  const submit = async () => {
    setError("");
    const e = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(e)) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    if (signUp) {
      if (!name.trim()) return setError("Enter your name.");
      if (password.length < 6) return setError("Password must be at least 6 characters.");
      if (password !== confirm) return setError("Passwords do not match.");
    }
    setBusy(true);
    try {
      if (signUp) await register(name.trim(), e, password);
      else await login(e, password, who);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const title = who === "client" ? "Member sign in" : creating ? "Create your trainer account" : "Trainer sign in";

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#000" }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={{ backgroundColor: "#000" }} contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ width: "100%", maxWidth: 420 }}>
          <Image
            source={require("../../assets/images/gym-buddy-logo.jpg")}
            resizeMode="contain"
            accessibilityLabel="Gym Buddy"
            style={{ width: logoW, height: logoH, alignSelf: "center", marginBottom: 12 }}
          />

          <View style={{ flexDirection: "row", backgroundColor: "#1C1C1E", borderRadius: 12, padding: 4, marginBottom: 20 }}>
            {([["trainer", "I'm a trainer"], ["client", "I'm a member"]] as const).map(([w, label]) => (
              <Pressable key={w} onPress={() => pick(w)} style={{ flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: "center", backgroundColor: who === w ? colors.primary : "transparent" }}>
                <Text style={{ fontWeight: "600", color: who === w ? "#fff" : "#9CA3AF" }}>{label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ fontSize: 20, fontWeight: "600", color: "#fff", marginBottom: 12 }}>{title}</Text>

          {signUp && <Field dark label="Your name" value={name} onChangeText={setName} />}
          <Field dark label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <Field dark label={signUp ? "Password (min 6 characters)" : "Password"} value={password} onChangeText={setPassword} secureTextEntry={!show} autoCapitalize="none" onSubmitEditing={signUp ? undefined : submit} />
          {signUp && <Field dark label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry={!show} autoCapitalize="none" onSubmitEditing={submit} />}

          <Pressable onPress={() => setShow(!show)} style={{ alignSelf: "flex-start", marginBottom: 4 }}>
            <Text style={{ color: "#FF5A64", fontSize: 13 }}>{show ? "Hide password" : "Show password"}</Text>
          </Pressable>

          {!!error && <Text style={{ color: "#FF8A8A", marginTop: 8 }}>{error}</Text>}

          <Button title={busy ? "Please wait..." : signUp ? "Create account" : "Sign in"} onPress={submit} disabled={busy} />

          {who === "trainer" ? (
            <Pressable onPress={() => { setCreating(!creating); setError(""); }} style={{ paddingVertical: 14, alignItems: "center" }}>
              <Text style={{ color: "#FF5A64", fontWeight: "600", fontSize: 16 }}>{creating ? "Already have an account? Sign in" : "New trainer? Create an account"}</Text>
            </Pressable>
          ) : (
            <Text style={{ color: "#9CA3AF", textAlign: "center", marginTop: 12 }}>
              Members can't sign up themselves. Your trainer creates your login, so ask them for your email and password.
            </Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
