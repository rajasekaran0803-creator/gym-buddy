import { ScrollView } from "react-native";
import { ProgressView } from "../../lib/ProgressView";
import { colors } from "../../lib/ui";

export default function Progress() {
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, width: "100%", maxWidth: 640, alignSelf: "center" }}>
      <ProgressView base="/me" />
    </ScrollView>
  );
}
