import { Image, Text, View } from "react-native";
import { colors } from "./ui";

// Small gym logo and name for the app header. Shows nothing until a gym name or logo is set.
export function BrandMark({ logo, name }: { logo?: string | null; name?: string | null }) {
  if (!logo && !name) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, maxWidth: 240 }}>
      {!!logo && <Image source={{ uri: logo }} style={{ width: 32, height: 32, borderRadius: 6 }} resizeMode="contain" />}
      {!!name && <Text numberOfLines={1} style={{ fontWeight: "700", color: colors.text, flexShrink: 1 }}>{name}</Text>}
    </View>
  );
}
