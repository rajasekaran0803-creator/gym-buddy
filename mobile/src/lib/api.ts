import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";
const TOKEN_KEY = "token";
const ROLE_KEY = "role";

// SecureStore only exists on phones. In a browser we fall back to localStorage.
export const storage =
  Platform.OS === "web"
    ? {
        get: async (k: string): Promise<string | null> => {
          try { return localStorage.getItem(k); } catch { return null; }
        },
        set: async (k: string, v: string) => {
          try { localStorage.setItem(k, v); } catch {}
        },
        del: async (k: string) => {
          try { localStorage.removeItem(k); } catch {}
        },
      }
    : {
        get: (k: string) => SecureStore.getItemAsync(k),
        set: (k: string, v: string) => SecureStore.setItemAsync(k, v),
        del: (k: string) => SecureStore.deleteItemAsync(k),
      };

export const tokenStore = {
  get: () => storage.get(TOKEN_KEY),
  set: (t: string) => storage.set(TOKEN_KEY, t),
  clear: async () => {
    await storage.del(TOKEN_KEY);
    await storage.del(ROLE_KEY);
  },
  getRole: () => storage.get(ROLE_KEY),
  setRole: (r: string) => storage.set(ROLE_KEY, r),
};

export type Role = "trainer" | "client";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = any>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection and API URL.", 0);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "Something went wrong", res.status);
  return data as T;
}

export type Client = {
  id: number;
  name: string;
  phone: string | null;
  goal: string | null;
  weight_kg: string | null;
  notes: string | null;
  email?: string | null;
  next_session?: string | null;
  sessions?: Session[];
};

export type Session = {
  id: number;
  client_id: number;
  client_name?: string;
  starts_at: string;
  duration_min: number;
  focus: string | null;
  status: "scheduled" | "done" | "cancelled";
};

export type Plan = {
  id: number;
  type: "workout" | "diet";
  title: string;
  content: string;
  updated_at: string;
};

export type SetLog = { set_no?: number; weight_kg: number; reps: number };
export type WExercise = {
  id?: number;
  name: string;
  muscle: string;
  equipment: string;
  demo_url?: string;
  sets: number;
  reps: string;
  done?: boolean;
  logged?: SetLog[];
  last?: { date: string; sets: SetLog[] } | null;
  note?: { sender: "trainer" | "client"; body: string; created_at: string } | null;
};
export type Note = { id: number; sender: "trainer" | "client"; body: string; created_at: string };
export type ProgressPoint = { date: string; top_weight: number; top_reps: number; volume: number; sets: number };
export type Brand = { gym_name: string | null; logo: string | null };
export type WDay = { weekday: number; title: string; is_rest: boolean; exercises: WExercise[] };
export type Workout = { date: string; today_weekday: number; days: WDay[] };
