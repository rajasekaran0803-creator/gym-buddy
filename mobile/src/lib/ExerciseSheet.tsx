import { useEffect, useState } from "react";
import { Image, Linking, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { WExercise } from "./api";
import { HOWTO } from "./howto";
import { colors, notify } from "./ui";

// Optional folder of start/finish photos you have the right to use: <base>/<id>/0.jpg and 1.jpg
const IMAGES = (process.env.EXPO_PUBLIC_EXERCISE_IMAGES ?? "").replace(/\/+$/, "");
export const isPicUrl = (u?: string) => !!u && /\.(gif|png|jpe?g|webp)(\?.*)?$/i.test(u);
export const searchUrl = (name: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} proper form how to`)}`;
export const openLink = (url: string) => Linking.openURL(url).catch(() => notify("Cannot open the link", "Try again in a moment."));

type Frame = { uri: string; label: string };

function Media({ frames, name }: { frames: Frame[]; name: string }) {
  const [i, setI] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (frames.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % frames.length), 1300);
    return () => clearInterval(t);
  }, [frames.length]);
  if (!frames.length || failed) return null;
  const f = frames[i % frames.length];
  return (
    <View style={{ height: 220, borderRadius: 14, overflow: "hidden", backgroundColor: "#000", marginBottom: 14 }}>
      <Image source={{ uri: f.uri }} resizeMode="contain" accessibilityLabel={`${name}${f.label ? ", " + f.label.toLowerCase() : ""}`} onError={() => setFailed(true)} style={{ width: "100%", height: "100%" }} />
      {!!f.label && (
        <View style={{ position: "absolute", left: 10, bottom: 10, backgroundColor: "rgba(0,0,0,0.7)", borderRadius: 8, paddingVertical: 5, paddingHorizontal: 10 }}>
          <Text style={{ color: "#F3F4F6", fontWeight: "700", fontSize: 12, letterSpacing: 2 }}>{f.label}</Text>
        </View>
      )}
    </View>
  );
}

export function ExerciseSheet({ ex, visible, onClose }: { ex: WExercise; visible: boolean; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const info = HOWTO[ex.name];
  const frames: Frame[] = isPicUrl(ex.demo_url)
    ? [{ uri: ex.demo_url!, label: "" }]
    : IMAGES && info
    ? [{ uri: `${IMAGES}/${info.id}/0.jpg`, label: "START" }, { uri: `${IMAGES}/${info.id}/1.jpg`, label: "FINISH" }]
    : [];
  const video = !!ex.demo_url && !isPicUrl(ex.demo_url);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
        <View style={{ backgroundColor: "#0F1419", borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: height * 0.88, width: "100%", maxWidth: 640, alignSelf: "center", paddingTop: 10 }}>
          <View style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "#374151", marginBottom: 10 }} />
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#9CA3AF", letterSpacing: 3, fontSize: 12 }}>HOW TO</Text>
                <Text style={{ color: "#F9FAFB", fontSize: 28, fontWeight: "800", marginTop: 2, marginBottom: 14 }}>{ex.name}</Text>
              </View>
              <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close how-to" style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: "#374151", alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#D1D5DB", fontSize: 18 }}>✕</Text>
              </Pressable>
            </View>

            <Media frames={frames} name={ex.name} />

            {video && (
              <Pressable onPress={() => openLink(ex.demo_url!)} style={{ backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: "center", marginBottom: 14 }}>
                <Text style={{ color: "#fff", fontWeight: "800" }}>▶ Watch your coach's demo</Text>
              </Pressable>
            )}

            {info ? (
              info.steps.map((s, n) => (
                <View key={n} style={{ flexDirection: "row", marginBottom: 12 }}>
                  <Text style={{ color: colors.primary, fontWeight: "700", width: 26, fontSize: 15 }}>{n + 1}.</Text>
                  <Text style={{ color: "#E5E7EB", fontSize: 16, lineHeight: 24, flex: 1 }}>{s}</Text>
                </View>
              ))
            ) : (
              <Text style={{ color: "#9CA3AF", fontSize: 15, lineHeight: 22, marginBottom: 12 }}>No written steps for this one. Ask your coach, or watch a video below.</Text>
            )}

            <Pressable onPress={() => openLink(searchUrl(ex.name))} style={{ borderWidth: 1, borderColor: colors.primary, borderRadius: 12, paddingVertical: 11, alignItems: "center", marginTop: 6 }}>
              <Text style={{ color: "#FCA5A5", fontWeight: "700" }}>🔎 Find more videos</Text>
            </Pressable>
            {!!info && <Text style={{ color: "#6B7280", fontSize: 11, marginTop: 14 }}>Instructions from free-exercise-db (public domain).</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
