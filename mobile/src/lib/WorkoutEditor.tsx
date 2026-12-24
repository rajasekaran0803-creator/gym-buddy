import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { api, Workout, WDay } from "./api";
import { LIBRARY, localYmd, MUSCLES, WEEKDAYS } from "./exercises";
import { PROGRAMS, programDays } from "./programs";
import { Button, Field, colors, confirmAction, notify } from "./ui";
import { NoteThread } from "./WorkoutTools";

type Row = { id?: number; name: string; muscle: string; equipment: string; demo_url: string; sets: string; reps: string };
const todayIdx = () => (new Date().getDay() + 6) % 7;

const toRows = (d?: WDay): Row[] => (d?.exercises ?? []).map((e) => ({ id: e.id, name: e.name, muscle: e.muscle, equipment: e.equipment, demo_url: e.demo_url ?? "", sets: String(e.sets), reps: e.reps }));

export function WorkoutEditor({ clientId, onApplied }: { clientId: string; onApplied?: () => void }) {
  const [week, setWeek] = useState<Workout | null>(null);
  const [day, setDay] = useState(todayIdx());
  const [title, setTitle] = useState("");
  const [rest, setRest] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [picking, setPicking] = useState(false);
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [noteFor, setNoteFor] = useState<string | null>(null);

  const fill = (w: Workout, idx: number) => {
    const d = w.days.find((x) => x.weekday === idx);
    setTitle(d?.title ?? "");
    setRest(d?.is_rest ?? false);
    setRows(toRows(d));
  };

  const load = useCallback(async () => {
    try {
      const w = await api<Workout>(`/clients/${clientId}/workout?date=${localYmd()}`);
      setWeek(w);
      return w;
    } catch (e: any) {
      setError(e.message);
    }
  }, [clientId]);

  useEffect(() => {
    load().then((w) => w && fill(w, todayIdx()));
  }, [load]);

  const pickDay = (idx: number) => {
    setDay(idx);
    setPicking(false);
    if (week) fill(week, idx);
  };

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LIBRARY.filter((x) => (!muscle || x.muscle === muscle) && (!q || x.name.toLowerCase().includes(q))).slice(0, 40);
  }, [search, muscle]);

  const add = (name: string, m: string, equipment: string) => {
    setRows((r) => [...r, { name, muscle: m, equipment, demo_url: "", sets: "3", reps: "10" }]);
    setSearch("");
  };
  const upd = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const save = async () => {
    if (!rest && !rows.length) return notify("Add at least one exercise, or mark this as a rest day.");
    for (const r of rows) {
      const sets = Number(r.sets);
      if (!Number.isInteger(sets) || sets < 1 || sets > 20) return notify(`Sets for "${r.name}" must be 1 to 20`);
      if (!r.reps.trim()) return notify(`Add reps for "${r.name}" (for example 10 or 8-12)`);
    }
    try {
      await api(`/clients/${clientId}/workout/${day}`, {
        method: "PUT",
        body: { title: title.trim() || (rest ? "Rest day" : ""), is_rest: rest, exercises: rows.map((r) => ({ ...r, sets: Number(r.sets), reps: r.reps.trim() })) },
      });
      const w = await load();
      if (w) fill(w, day);
      notify("Saved", `${WEEKDAYS[day]} is updated. Your client sees it right away.`);
    } catch (e: any) {
      notify("Could not save", e.message);
    }
  };

  const clear = () =>
    confirmAction("Clear this day?", "Removes the plan for this weekday.", "Clear", async () => {
      try {
        await api(`/clients/${clientId}/workout/${day}`, { method: "DELETE" });
      } catch {
        /* nothing saved for this day yet */
      }
      const w = await load();
      if (w) fill(w, day);
    });

  const applyProgram = (key: string) => {
    const prog = PROGRAMS.find((x) => x.key === key)!;
    confirmAction(`Apply ${prog.name}?`, "This replaces the client's whole weekly workout and adds a starter diet note. You can edit every day afterwards.", "Apply", async () => {
      try {
        for (const d of programDays(prog)) {
          await api(`/clients/${clientId}/workout/${d.weekday}`, { method: "PUT", body: { title: d.title, is_rest: d.is_rest, exercises: d.exercises } });
        }
        await api(`/clients/${clientId}/plans`, { method: "POST", body: { type: "diet", title: prog.diet.title, content: prog.diet.content } });
        const w = await load();
        if (w) fill(w, day);
        onApplied?.();
        notify("Program applied", `${prog.name} is set for the week. Check each day and adjust to your client.`);
      } catch (e: any) {
        notify("Could not apply the program", e.message);
      }
    });
  };

  if (error) return <Text style={{ color: colors.danger }}>{error}</Text>;
  if (!week) return <Text style={{ color: colors.muted }}>Loading…</Text>;

  const saved = week.days.find((d) => d.weekday === day);
  const isToday = day === week.today_weekday;
  const doneCount = saved?.exercises.filter((e) => e.done).length ?? 0;

  return (
    <View>
      <Text style={{ color: colors.muted, marginBottom: 6 }}>Start from a program</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        {PROGRAMS.map((pr) => (
          <Pressable key={pr.key} onPress={() => applyProgram(pr.key)} style={{ flexGrow: 1, flexBasis: "45%", borderWidth: 1, borderColor: colors.primary, borderRadius: 10, padding: 10 }}>
            <Text style={{ color: colors.primary, fontWeight: "700" }}>{pr.name}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{pr.blurb}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {WEEKDAYS.map((w, i) => {
          const d = week.days.find((x) => x.weekday === i);
          const on = i === day;
          return (
            <Pressable key={w} onPress={() => pickDay(i)} style={{ marginRight: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.primary, backgroundColor: on ? colors.primary : "transparent", alignItems: "center", minWidth: 64 }}>
              <Text style={{ color: on ? "#fff" : colors.primary, fontWeight: "700" }}>{w}</Text>
              <Text numberOfLines={1} style={{ color: on ? "#fff" : colors.muted, fontSize: 11, maxWidth: 70 }}>{d ? (d.is_rest ? "Rest" : d.title || `${d.exercises.length} ex.`) : "—"}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {isToday && !!saved && !saved.is_rest && saved.exercises.length > 0 && (
        <Text style={{ color: colors.muted, marginBottom: 8 }}>Today your client has done {doneCount} of {saved.exercises.length} exercises.</Text>
      )}

      <Field label="Day name" value={title} onChangeText={setTitle} placeholder="e.g. Pull (heavy) day" />
      <Pressable onPress={() => { if (rest && title.trim() === "Rest day") setTitle(""); setRest(!rest); }} style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
        <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: colors.primary, backgroundColor: rest ? colors.primary : "transparent", marginRight: 8, alignItems: "center", justifyContent: "center" }}>
          {rest && <Text style={{ color: "#fff", fontWeight: "800", fontSize: 13 }}>✓</Text>}
        </View>
        <Text style={{ color: colors.text }}>Rest day (no exercises)</Text>
      </Pressable>

      {!rest && (
        <>
          {rows.map((r, i) => (
            <View key={`${r.id ?? "n"}-${i}`} style={{ backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, marginBottom: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "600", color: colors.text }}>{r.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{r.muscle}{r.equipment ? ` · ${r.equipment}` : ""}</Text>
                </View>
                <Pressable onPress={() => setRows((x) => x.filter((_, j) => j !== i))} hitSlop={10}>
                  <Text style={{ color: colors.danger, fontWeight: "700", fontSize: 18 }}>✕</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: "row", gap: 10, marginTop: 8, alignItems: "center" }}>
                <Text style={{ color: colors.muted }}>Sets</Text>
                <TextInput value={r.sets} onChangeText={(t) => upd(i, { sets: t.replace(/\D/g, "") })} keyboardType="number-pad" style={{ width: 54, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 8, textAlign: "center", color: colors.text }} />
                <Text style={{ color: colors.muted }}>Reps</Text>
                <TextInput value={r.reps} onChangeText={(t) => upd(i, { reps: t })} placeholder="8-12" placeholderTextColor="#9CA3AF" style={{ width: 90, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 8, textAlign: "center", color: colors.text }} />
                <View style={{ flex: 1 }} />
                <Pressable onPress={() => setNoteFor(noteFor === r.name ? null : r.name)}>
                  <Text style={{ color: colors.primary, fontWeight: "600" }}>{noteFor === r.name ? "Hide notes" : "💬 Notes"}</Text>
                </Pressable>
              </View>
              <TextInput
                value={r.demo_url}
                onChangeText={(t) => upd(i, { demo_url: t.trim() })}
                placeholder="Demo link: video, or a .gif / photo (optional, https://...)"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                style={{ marginTop: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 8, color: colors.text, fontSize: 13 }}
              />
              {noteFor === r.name && <NoteThread base={`/clients/${clientId}`} exercise={r.name} me="trainer" />}
            </View>
          ))}

          {picking ? (
            <View style={{ borderWidth: 1, borderColor: colors.primary, borderRadius: 10, padding: 10, marginBottom: 8 }}>
              <Field label="Search or type a new exercise" value={search} onChangeText={setSearch} placeholder="e.g. pull-up" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                {["All", ...MUSCLES].map((m) => {
                  const on = (m === "All" && !muscle) || m === muscle;
                  return (
                    <Pressable key={m} onPress={() => setMuscle(m === "All" ? null : m)} style={{ marginRight: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 16, backgroundColor: on ? colors.primary : colors.border }}>
                      <Text style={{ color: on ? "#fff" : colors.text, fontSize: 13 }}>{m}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <ScrollView style={{ maxHeight: 260 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                {matches.map((x) => (
                  <Pressable key={x.name} onPress={() => add(x.name, x.muscle, x.equipment)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border }}>
                    <Text style={{ color: colors.text, fontWeight: "600" }}>+ {x.name}</Text>
                    <Text style={{ color: colors.muted, fontSize: 12 }}>{x.muscle} · {x.equipment}</Text>
                  </Pressable>
                ))}
                {!!search.trim() && !LIBRARY.some((x) => x.name.toLowerCase() === search.trim().toLowerCase()) && (
                  <Pressable onPress={() => add(search.trim(), muscle ?? "Other", "")} style={{ paddingVertical: 10 }}>
                    <Text style={{ color: colors.primary, fontWeight: "600" }}>+ Add "{search.trim()}" as my own exercise{muscle ? ` (${muscle})` : ""}</Text>
                  </Pressable>
                )}
              </ScrollView>
              <Button kind="ghost" title="Done adding" onPress={() => setPicking(false)} />
            </View>
          ) : (
            <Pressable onPress={() => setPicking(true)} style={{ borderWidth: 1, borderStyle: "dashed", borderColor: colors.primary, borderRadius: 10, paddingVertical: 14, alignItems: "center", marginBottom: 8 }}>
              <Text style={{ color: colors.primary, fontWeight: "600" }}>+ Add exercise</Text>
            </Pressable>
          )}
        </>
      )}

      <Button title={`Save ${WEEKDAYS[day]}`} onPress={save} />
      {!!saved && <Button kind="danger" title="Clear this day" onPress={clear} />}
    </View>
  );
}
