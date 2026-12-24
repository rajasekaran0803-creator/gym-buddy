import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, TextInput, Vibration, View } from "react-native";
import { api, Note, WExercise } from "./api";
import { ExerciseSheet, isPicUrl, openLink } from "./ExerciseSheet";
import { colors, notify } from "./ui";

export const fmtClock = (secs: number) => {
  const s = Math.max(0, Math.floor(secs));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`;
};

// Re-renders every `ms` while active. Time is always read from Date.now(), so it never drifts.
export function useNow(active: boolean, ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [active, ms]);
  return now;
}

export function alertBeep() {
  try { Vibration.vibrate(500); } catch {}
  if (Platform.OS === "web") {
    try {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      const ctx = new Ctx();
      const o = ctx.createOscillator();
      o.frequency.value = 880;
      o.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.35);
    } catch {}
  }
}

export function RestBar({ endAt, onAdd, onClose }: { endAt: number; onAdd: (secs: number) => void; onClose: () => void }) {
  const now = useNow(true, 250);
  const left = Math.ceil((endAt - now) / 1000);
  const fired = useRef(false);
  useEffect(() => { fired.current = false; }, [endAt]);
  useEffect(() => {
    if (left <= 0 && !fired.current) {
      fired.current = true;
      alertBeep();
      const t = setTimeout(onClose, 4000);
      return () => clearTimeout(t);
    }
  }, [left, onClose]);
  const over = left <= 0;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 12, alignItems: "center", paddingHorizontal: 12 }}>
    <View style={{ backgroundColor: "#111", borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12, width: "100%", maxWidth: 616 }}>
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "800", minWidth: 96 }}>{over ? "Go!" : `Rest ${fmtClock(left)}`}</Text>
      <View style={{ flex: 1 }} />
      {!over && (
        <Pressable onPress={() => onAdd(15)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: "#333" }}>
          <Text style={{ color: "#fff", fontWeight: "700" }}>+15s</Text>
        </Pressable>
      )}
      <Pressable onPress={onClose} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.primary }}>
        <Text style={{ color: "#fff", fontWeight: "700" }}>{over ? "Close" : "Skip"}</Text>
      </Pressable>
    </View>
    </View>
  );
}

// Notes between trainer and member about one exercise. `base` is "/me" or `/clients/<id>`.
export function NoteThread({ base, exercise, me }: { base: string; exercise: string; me: "trainer" | "client" }) {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  useEffect(() => {
    api<Note[]>(`${base}/notes?exercise=${encodeURIComponent(exercise)}`).then(setNotes).catch(() => setNotes([]));
  }, [base, exercise]);
  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      setNotes(await api<Note[]>(`${base}/notes`, { method: "POST", body: { exercise, body: text.trim() } }));
      setText("");
    } catch (e: any) {
      notify("Could not send", e.message);
    } finally {
      setSending(false);
    }
  };
  return (
    <View style={{ marginTop: 8, padding: 10, borderRadius: 10, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border }}>
      {notes === null ? <Text style={{ color: colors.muted }}>Loading…</Text> : notes.length === 0 ? <Text style={{ color: colors.muted }}>No notes yet.</Text> : null}
      {(notes ?? []).map((n) => (
        <View key={n.id} style={{ alignSelf: n.sender === me ? "flex-end" : "flex-start", backgroundColor: n.sender === me ? colors.primary : colors.card, borderRadius: 10, padding: 8, marginBottom: 6, maxWidth: "85%", borderWidth: n.sender === me ? 0 : 1, borderColor: colors.border }}>
          <Text style={{ fontSize: 11, color: n.sender === me ? "#fecaca" : colors.muted }}>{n.sender === "trainer" ? "Coach" : "Member"} · {new Date(n.created_at).toLocaleDateString([], { day: "numeric", month: "short" })}</Text>
          <Text style={{ color: n.sender === me ? "#fff" : colors.text }}>{n.body}</Text>
        </View>
      ))}
      <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
        <TextInput value={text} onChangeText={setText} placeholder={me === "trainer" ? "e.g. Go lighter this week" : "Write to your coach"} placeholderTextColor="#9CA3AF" maxLength={500} style={{ flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 10, color: colors.text }} onSubmitEditing={send} />
        <Pressable onPress={send} style={{ backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 14, justifyContent: "center", opacity: sending ? 0.5 : 1 }}>
          <Text style={{ color: "#fff", fontWeight: "700" }}>Send</Text>
        </Pressable>
      </View>
    </View>
  );
}

type SetRow = { w: string; r: string; saved: boolean };
const fmtSets = (sets: { weight_kg: number; reps: number }[]) => sets.map((s) => `${s.weight_kg}×${s.reps}`).join("  ·  ");

// Log weight and reps for each set. Marking a set done starts the rest timer.
export function ExercisePanel({ ex, enabled, onSave, onRest }: { ex: WExercise; enabled: boolean; onSave: (sets: { weight_kg: number; reps: number }[]) => Promise<void>; onRest: () => void }) {
  const [rows, setRows] = useState<SetRow[]>(() => {
    const logged = ex.logged ?? [];
    const prev = ex.last?.sets ?? [];
    return Array.from({ length: Math.max(ex.sets, logged.length) }, (_, i) => {
      const l = logged[i];
      const p = prev[i] ?? prev[prev.length - 1];
      return l ? { w: String(l.weight_kg), r: String(l.reps), saved: true } : { w: p ? String(p.weight_kg) : "", r: p ? String(p.reps) : "", saved: false };
    });
  });
  const [notes, setNotes] = useState(false);

  const toggle = async (i: number) => {
    const next = rows.map((x, j) => (j === i ? { ...x, saved: !x.saved } : x));
    const row = next[i];
    const weight = row.w.trim() === "" ? 0 : Number(row.w);
    const reps = Number(row.r);
    if (row.saved && (!Number.isInteger(reps) || reps < 1 || !Number.isFinite(weight) || weight < 0)) {
      return notify("Check the numbers", "Enter reps as a whole number and weight in kg (leave empty or 0 for bodyweight).");
    }
    setRows(next);
    try {
      await onSave(next.filter((x) => x.saved).map((x) => ({ weight_kg: x.w.trim() === "" ? 0 : Number(x.w), reps: Number(x.r) })));
      if (row.saved) onRest();
    } catch {
      setRows(rows);
    }
  };
  const edit = (i: number, patch: Partial<SetRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch, saved: false } : x)));
  const num = (t: string) => t.replace(",", ".").replace(/[^0-9.]/g, "");

  const [sheet, setSheet] = useState(false);
  const video = !!ex.demo_url && !isPicUrl(ex.demo_url);

  return (
    <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <Pressable onPress={() => setSheet(true)} style={{ backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12 }}>
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}>▶ How to do it</Text>
        </Pressable>
        {video && (
          <Pressable onPress={() => openLink(ex.demo_url!)} style={{ borderWidth: 1, borderColor: colors.primary, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12 }}>
            <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 13 }}>Coach's video</Text>
          </Pressable>
        )}
      </View>
      <ExerciseSheet ex={ex} visible={sheet} onClose={() => setSheet(false)} />
      <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 6 }}>
        {ex.last ? `Last time (${ex.last.date.slice(5)}):  ${fmtSets(ex.last.sets)}` : "First time doing this one. Log your sets to see progress."}
      </Text>
      {!!ex.note && (
        <View style={{ backgroundColor: "#FEF2F2", borderRadius: 8, padding: 8, marginBottom: 8 }}>
          <Text style={{ fontSize: 11, color: colors.primary, fontWeight: "700" }}>{ex.note.sender === "trainer" ? "NOTE FROM YOUR COACH" : "YOUR LAST NOTE"}</Text>
          <Text style={{ color: colors.text }}>{ex.note.body}</Text>
        </View>
      )}
      {enabled ? (
        <>
          {rows.map((r, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <Text style={{ width: 44, color: colors.muted }}>Set {i + 1}</Text>
              <TextInput value={r.w} onChangeText={(t) => edit(i, { w: num(t) })} placeholder="kg" placeholderTextColor="#9CA3AF" keyboardType="decimal-pad" style={{ width: 72, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 8, textAlign: "center", color: colors.text, backgroundColor: colors.card }} />
              <Text style={{ color: colors.muted }}>kg ×</Text>
              <TextInput value={r.r} onChangeText={(t) => edit(i, { r: t.replace(/\D/g, "") })} placeholder="reps" placeholderTextColor="#9CA3AF" keyboardType="number-pad" style={{ width: 64, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 8, textAlign: "center", color: colors.text, backgroundColor: colors.card }} />
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => toggle(i)} style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: colors.primary, backgroundColor: r.saved ? colors.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: r.saved ? "#fff" : colors.primary, fontWeight: "800" }}>✓</Text>
              </Pressable>
            </View>
          ))}
          <Pressable onPress={() => setRows((r) => [...r, { w: r[r.length - 1]?.w ?? "", r: r[r.length - 1]?.r ?? "", saved: false }])}>
            <Text style={{ color: colors.primary, fontWeight: "600" }}>+ Add set</Text>
          </Pressable>
        </>
      ) : (
        <Text style={{ color: colors.muted }}>You can log sets on the day itself.</Text>
      )}
      <Pressable onPress={() => setNotes(!notes)} style={{ marginTop: 10 }}>
        <Text style={{ color: colors.primary, fontWeight: "600" }}>{notes ? "Hide notes" : "Notes with your coach"}</Text>
      </Pressable>
      {notes && <NoteThread base="/me" exercise={ex.name} me="client" />}
    </View>
  );
}
