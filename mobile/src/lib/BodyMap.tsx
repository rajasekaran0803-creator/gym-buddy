import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Body, { ExtendedBodyPart, Slug } from "react-native-body-highlighter";
import { colors } from "./ui";

// Our muscle groups -> body map parts
const SLUGS: Record<string, Slug[]> = {
  Chest: ["chest"],
  "Upper back": ["upper-back", "trapezius"],
  "Lower back": ["lower-back"],
  Shoulders: ["deltoids"],
  Biceps: ["biceps"],
  Triceps: ["triceps"],
  Forearms: ["forearm"],
  Abs: ["abs", "obliques"],
  Quads: ["quadriceps"],
  Hamstrings: ["hamstring"],
  Glutes: ["gluteal"],
  Calves: ["calves"],
};
const BACK: Slug[] = ["upper-back", "trapezius", "lower-back", "triceps", "hamstring", "gluteal"];

export const slugsFor = (muscles: string[]) => Array.from(new Set(muscles.flatMap((m) => SLUGS[m] ?? [])));
const data = (slugs: Slug[]): ExtendedBodyPart[] => slugs.map((slug) => ({ slug, intensity: 1 }));

// Two small figures (front and back) with the muscles of the day lit up
export function BodyPair({ muscles, scale = 0.3 }: { muscles: string[]; scale?: number }) {
  const d = data(slugsFor(muscles));
  const common = { data: d, scale, colors: [colors.primary], border: "none" as const, defaultFill: "#D5D9E0", defaultStroke: "none" as any };
  return (
    <View style={{ flexDirection: "row" }} accessibilityLabel={`Muscles today: ${muscles.join(", ")}`}>
      <Body {...common} side="front" />
      <Body {...common} side="back" />
    </View>
  );
}

// Big figure for the start screen, with a Front / Back switch
export function BodyHero({ muscles, scale = 0.62 }: { muscles: string[]; scale?: number }) {
  const slugs = slugsFor(muscles);
  const [side, setSide] = useState<"front" | "back">(slugs.filter((s) => BACK.includes(s)).length > slugs.length / 2 ? "back" : "front");
  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ flexDirection: "row", backgroundColor: "#1F2937", borderRadius: 14, padding: 3, marginBottom: 6 }}>
        {(["front", "back"] as const).map((s) => (
          <Pressable key={s} onPress={() => setSide(s)} style={{ paddingVertical: 5, paddingHorizontal: 14, borderRadius: 11, backgroundColor: side === s ? colors.primary : "transparent" }}>
            <Text style={{ color: side === s ? "#fff" : "#9CA3AF", fontWeight: "700", fontSize: 12, letterSpacing: 1 }}>{s.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>
      <Body data={data(slugs)} side={side} scale={scale} colors={[colors.primary]} border="none" defaultFill="#2B3340" defaultStroke="none" />
    </View>
  );
}
