import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useState } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { api, Brand } from "../../lib/api";
import { Button, Field, colors, notify } from "../../lib/ui";
import { notifyDataChanged, useRefreshOnFocus } from "../../lib/useRefreshOnFocus";

const MAX_LEN = 280000; // keep under the server's 300 KB limit

export default function MyGym() {
  const [name, setName] = useState("");
  const [logo, setLogo] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const b = await api<Brand>("/brand");
      setName((n) => n || b.gym_name || "");
      setLogo((l) => l ?? b.logo);
    } catch {}
    setReady(true);
  }, []);
  useRefreshOnFocus(load);

  const pick = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
      if (r.canceled || !r.assets?.[0]) return;
      // Shrink to a small square-ish logo so it uploads fast and stays crisp in the header
      const render = async (format: ImageManipulator.SaveFormat, compress: number) => {
        const ctx = ImageManipulator.ImageManipulator.manipulate(r.assets[0].uri);
        ctx.resize({ width: 320 });
        const img = await ctx.renderAsync();
        return img.saveAsync({ format, compress, base64: true });
      };
      let out = await render(ImageManipulator.SaveFormat.PNG, 1);
      let mime = "png";
      if (!out.base64 || out.base64.length > MAX_LEN) {
        out = await render(ImageManipulator.SaveFormat.JPEG, 0.7);
        mime = "jpeg";
      }
      if (!out.base64 || out.base64.length > MAX_LEN) return notify("That image is too large", "Please pick a simpler or smaller logo.");
      setLogo(`data:image/${mime};base64,${out.base64}`);
    } catch (e: any) {
      notify("Could not load the image", e?.message ?? "Try another file.");
    }
  };

  const save = async () => {
    try {
      await api("/brand", { method: "PUT", body: { gym_name: name.trim(), logo } });
      notifyDataChanged();
      notify("Saved", "Your gym name and logo now show in your app and your clients' app.");
    } catch (e: any) {
      notify("Could not save", e.message);
    }
  };

  if (!ready) return null;
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, width: "100%", maxWidth: 520, alignSelf: "center" }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 22, fontWeight: "700", color: colors.text }}>Your gym</Text>
      <Text style={{ color: colors.muted, marginBottom: 16, marginTop: 4 }}>Add your gym name and logo. Your clients see them at the top of their app.</Text>
      <Field label="Gym name" value={name} onChangeText={setName} placeholder="e.g. Iron House Fitness" maxLength={60} />
      <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 6 }}>Logo</Text>
      <View style={{ height: 120, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", marginBottom: 8 }}>
        {logo ? <Image source={{ uri: logo }} style={{ width: 100, height: 100 }} resizeMode="contain" /> : <Text style={{ color: colors.muted }}>No logo yet</Text>}
      </View>
      <Button kind="ghost" title={logo ? "Choose a different logo" : "Choose logo"} onPress={pick} />
      {!!logo && <Button kind="danger" title="Remove logo" onPress={() => setLogo(null)} />}
      <Button title="Save" onPress={save} />
    </ScrollView>
  );
}
