import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { BodyHero, BodyPair } from "../../lib/BodyMap";
import { api, Plan, storage, Workout, WExercise } from "../../lib/api";
import { localYmd, WEEKDAYS } from "../../lib/exercises";
import { Button, colors, notify } from "../../lib/ui";
import { useRefreshOnFocus } from "../../lib/useRefreshOnFocus";
import { ExercisePanel, fmtClock, RestBar, useNow } from "../../lib/WorkoutTools";

const todayIdx = () => (new Date().getDay() + 6) % 7;

function Tick({ on }: { on: boolean }) {
  return (
    <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
      {on && <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>✓</Text>}
    </View>
  );
}

export default function WorkoutScreen() {
  const [week, setWeek] = useState<Workout | null>(null);
  const [notes, setNotes] = useState<Plan[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [grouped, setGrouped] = useState(true);
  const [closed, setClosed] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [restLen, setRestLen] = useState(60);
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const startKey = `wstart_${localYmd()}`;
  useEffect(() => {
    storage.get(startKey).then((v) => v && setStartedAt(Number(v)));
  }, [startKey]);
  const now = useNow(startedAt !== null);

  const load = useCallback(async () => {
    try {
      setError("");
      const [w, p] = await Promise.all([api<Workout>(`/me/workout?date=${localYmd()}`), api<Plan[]>("/me/plans?type=workout")]);
      setWeek(w);
      setNotes(p);
      setSel((cur) => cur ?? w.today_weekday);
    } catch (e: any) {
      setError(e.message);
    }
  }, []);
  useRefreshOnFocus(load);

  if (!week && !error) return <ActivityIndicator style={{ marginTop: 40 }} />;
  if (!week) return <Text style={{ color: colors.danger, padding: 16 }}>{error}</Text>;

  const day = sel ?? week.today_weekday;
  const d = week.days.find((x) => x.weekday === day);
  const isToday = day === week.today_weekday;
  const list: WExercise[] = d?.exercises ?? [];
  const done = list.filter((e) => e.done).length;
  const allDone = list.length > 0 && done === list.length;
  const muscles = Array.from(new Set(list.map((e) => e.muscle)));
  const showMap = !!d && !d.is_rest && muscles.length > 0;
  const showHero = isToday && showMap && startedAt === null && done === 0;

  const setDone = async (ids: number[], value: boolean) => {
    if (!isToday) return notify("You can tick exercises on the day itself.");
    try {
      setWeek(await api<Workout>("/me/workout/done", { method: "POST", body: { date: localYmd(), exercise_ids: ids, done: value } }));
    } catch (e: any) {
      notify("Could not save", e.message);
    }
  };

  const saveSets = async (e: WExercise, sets: { weight_kg: number; reps: number }[]) => {
    try {
      setWeek(await api<Workout>("/me/workout/log", { method: "POST", body: { date: localYmd(), exercise_id: e.id, sets } }));
    } catch (err: any) {
      notify("Could not save", err.message);
      throw err;
    }
  };
  const startWorkout = async () => {
    const t = Date.now();
    setStartedAt(t);
    await storage.set(startKey, String(t));
  };
  const finish = async () => {
    const mins = startedAt ? fmtClock((Date.now() - startedAt) / 1000) : null;
    setStartedAt(null);
    await storage.del(startKey);
    notify("Great work!", mins ? `Workout complete in ${mins}. Your trainer can see it.` : "Workout complete. Your trainer can see it.");
  };

  const groups: { muscle: string; items: WExercise[] }[] = [];
  for (const e of list) {
    const g = groups.find((x) => x.muscle === e.muscle);
    if (g) g.items.push(e);
    else groups.push({ muscle: e.muscle, items: [e] });
  }

  const row = (e: WExercise) => (
    <View key={e.id}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 14, gap: 12 }}>
        <Pressable onPress={() => setDone([e.id!], !e.done)} hitSlop={8}>
          <Tick on={!!e.done} />
        </Pressable>
        <Pressable onPress={() => setOpen(open === e.id ? null : e.id!)} style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: "600", color: colors.text, textDecorationLine: e.done ? "line-through" : "none", opacity: e.done ? 0.6 : 1 }}>{e.name}</Text>
            <Text style={{ color: colors.muted, fontSize: 13 }}>{e.equipment ? `${e.equipment} · ` : ""}{e.sets} × {e.reps}{e.logged && e.logged.length ? `  ·  ${e.logged.length} logged` : ""}{e.note ? "  ·  💬" : ""}</Text>
          </View>
          <Text style={{ color: colors.muted }}>{open === e.id ? "▾" : "▸"}</Text>
        </Pressable>
      </View>
      {open === e.id && <ExercisePanel key={`${e.id}-${week.date}`} ex={e} enabled={isToday} onSave={(sets) => saveSets(e, sets)} onRest={() => setRestEnd(Date.now() + restLen * 1000)} />}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 100, width: "100%", maxWidth: 640, alignSelf: "center" }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={{ color: colors.muted, letterSpacing: 2, fontSize: 12 }}>{isToday ? "TODAY" : WEEKDAYS[day]}</Text>
        <Text style={{ fontSize: 28, fontWeight: "800", color: colors.text, marginTop: 2 }}>{d ? (d.is_rest ? d.title || "Rest day" : d.title || "Workout") : "No plan"}</Text>

        {!!d && !d.is_rest && list.length > 0 && (
          <>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.border, marginTop: 12, overflow: "hidden" }}>
              <View style={{ height: 6, width: `${(done / list.length) * 100}%`, backgroundColor: colors.primary }} />
            </View>
            <Text style={{ color: colors.muted, letterSpacing: 2, fontSize: 12, marginTop: 6 }}>{done} OF {list.length} DONE</Text>
          </>
        )}
        </View>
        {showMap && <BodyPair muscles={muscles} />}
      </View>

      {showHero && (
        <View style={{ backgroundColor: "#0F1419", borderRadius: 18, padding: 16, marginTop: 14, alignItems: "center" }}>
          <Text style={{ color: "#9CA3AF", letterSpacing: 3, fontSize: 11, marginBottom: 8 }}>MUSCLES TODAY</Text>
          <BodyHero muscles={muscles} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 8 }}>
            {muscles.map((m) => (
              <View key={m} style={{ backgroundColor: "#1F2937", borderRadius: 12, paddingVertical: 4, paddingHorizontal: 10 }}>
                <Text style={{ color: "#E5E7EB", fontSize: 12, fontWeight: "600" }}>{m}</Text>
              </View>
            ))}
          </View>
          <Pressable onPress={startWorkout} style={{ backgroundColor: colors.primary, borderRadius: 24, paddingVertical: 12, paddingHorizontal: 32, marginTop: 14 }}>
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>▶ Start workout</Text>
          </Pressable>
        </View>
      )}

      {isToday && !!d && !d.is_rest && list.length > 0 && !showHero && (
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          {startedAt === null ? (
            <Pressable onPress={startWorkout} style={{ backgroundColor: "#111", borderRadius: 18, paddingVertical: 7, paddingHorizontal: 14 }}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>▶ Start workout timer</Text>
            </Pressable>
          ) : (
            <View style={{ backgroundColor: "#111", borderRadius: 18, paddingVertical: 7, paddingHorizontal: 14 }}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>⏱ {fmtClock((now - startedAt) / 1000)}</Text>
            </View>
          )}
          <Text style={{ color: colors.muted, marginLeft: 6 }}>Rest</Text>
          {[45, 60, 90, 120].map((r) => (
            <Pressable key={r} onPress={() => setRestLen(r)} style={{ paddingVertical: 5, paddingHorizontal: 10, borderRadius: 14, backgroundColor: restLen === r ? colors.primary : colors.border }}>
              <Text style={{ color: restLen === r ? "#fff" : colors.text, fontSize: 12, fontWeight: "600" }}>{r}s</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={{ flexDirection: "row", marginTop: 16, marginBottom: 12 }}>
        {WEEKDAYS.map((w, i) => {
          const x = week.days.find((y) => y.weekday === i);
          const on = i === day;
          return (
            <Pressable key={w} onPress={() => setSel(i)} style={{ flex: 1, paddingVertical: 6, alignItems: "center", borderBottomWidth: 3, borderBottomColor: on ? colors.primary : "transparent" }}>
              <Text style={{ color: on ? colors.text : colors.muted, fontWeight: on ? "800" : "500", fontSize: 13 }}>{w}</Text>
              <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11, maxWidth: 46 }}>{x ? (x.is_rest ? "Rest" : x.title || "Workout") : "—"}</Text>
            </Pressable>
          );
        })}
      </View>

      {!d && <Text style={{ color: colors.muted, textAlign: "center", marginTop: 24 }}>Your trainer hasn't planned this day yet.</Text>}
      {!!d?.is_rest && <Text style={{ color: colors.muted, textAlign: "center", marginTop: 24 }}>Rest day. Recover, eat well and sleep.</Text>}

      {!!d && !d.is_rest && list.length > 0 && (
        <>
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
            {[true, false].map((g) => (
              <Pressable key={String(g)} onPress={() => setGrouped(g)} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, backgroundColor: grouped === g ? colors.primary : colors.border }}>
                <Text style={{ color: grouped === g ? "#fff" : colors.text, fontWeight: "600", fontSize: 13 }}>{g ? "By muscle" : "All"}</Text>
              </Pressable>
            ))}
          </View>

          {grouped ? (
            groups.map((g) => {
              const gd = g.items.filter((e) => e.done).length;
              const open = !closed.includes(g.muscle);
              return (
                <View key={g.muscle} style={{ backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginBottom: 10, overflow: "hidden" }}>
                  <Pressable onPress={() => setClosed((c) => (open ? [...c, g.muscle] : c.filter((m) => m !== g.muscle)))} style={{ flexDirection: "row", alignItems: "center", padding: 14, gap: 12 }}>
                    <Tick on={gd === g.items.length} />
                    <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: colors.text }}>{g.muscle}</Text>
                    <Text style={{ color: colors.muted }}>{gd}/{g.items.length}</Text>
                    <Text style={{ color: colors.muted }}>{open ? "▾" : "▸"}</Text>
                  </Pressable>
                  {open && <View style={{ borderTopWidth: 1, borderColor: colors.border }}>{g.items.map(row)}</View>}
                </View>
              );
            })
          ) : (
            <View style={{ backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginBottom: 10 }}>{list.map(row)}</View>
          )}

          {isToday ? (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
              <Pressable onPress={() => setDone(list.map((e) => e.id!), !allDone)}>
                <Text style={{ color: colors.muted, textDecorationLine: "underline" }}>{allDone ? "Undo whole day" : "Mark whole day done"}</Text>
              </Pressable>
              <View style={{ width: 180 }}>
                <Button title="Finish workout" disabled={!allDone} onPress={finish} />
              </View>
            </View>
          ) : (
            <Text style={{ color: colors.muted, textAlign: "center", marginTop: 8 }}>You can tick exercises on the day itself.</Text>
          )}
        </>
      )}

      {notes.map((p) => (
        <View key={p.id} style={{ marginTop: 16, backgroundColor: colors.card, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
          <Text style={{ color: colors.muted, fontSize: 12, letterSpacing: 1 }}>NOTE FROM YOUR TRAINER</Text>
          <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>{p.title}</Text>
          <Text style={{ color: colors.text, marginTop: 4, lineHeight: 22 }}>{p.content}</Text>
        </View>
      ))}
    </ScrollView>
    {restEnd !== null && <RestBar endAt={restEnd} onAdd={(n) => setRestEnd((t) => (t ?? Date.now()) + n * 1000)} onClose={() => setRestEnd(null)} />}
    </View>
  );
}