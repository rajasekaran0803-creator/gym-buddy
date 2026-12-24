import React from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, TextInputProps, useWindowDimensions, View } from "react-native";

export const colors = { bg: "#F6F7F9", card: "#fff", text: "#14181F", muted: "#6B7280", primary: "#D61F2C", danger: "#B42318", border: "#E5E7EB" };

export function Button({ title, onPress, kind = "primary", disabled }: { title: string; onPress: () => void; kind?: "primary" | "ghost" | "danger"; disabled?: boolean }) {
  const bg = kind === "primary" ? colors.primary : "transparent";
  const fg = kind === "primary" ? "#fff" : kind === "danger" ? colors.danger : colors.primary;
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[s.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : 1 }]}>
      <Text style={{ color: fg, fontWeight: "600", fontSize: 16 }}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, dark, ...props }: TextInputProps & { label: string; dark?: boolean }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={[s.label, dark && { color: "#D1D5DB" }]}>{label}</Text>
      <TextInput placeholderTextColor="#9CA3AF" style={s.input} {...props} />
    </View>
  );
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const s = StyleSheet.create({
  btn: { paddingVertical: 14, borderRadius: 10, alignItems: "center", marginTop: 8 },
  label: { fontSize: 13, color: colors.muted, marginBottom: 4 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, fontSize: 16, color: colors.text },
});

export function useColumns() {
  const { width } = useWindowDimensions();
  return width >= 1000 ? 3 : width >= 640 ? 2 : 1;
}

export function notify(title: string, message?: string) {
  if (Platform.OS === "web") window.alert(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}

export function confirmAction(title: string, message: string, confirmText: string, onConfirm: () => void) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
  } else {
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: confirmText, style: "destructive", onPress: onConfirm },
    ]);
  }
}
