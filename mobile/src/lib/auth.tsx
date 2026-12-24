import React, { createContext, useContext, useEffect, useState } from "react";
import { api, Role, tokenStore } from "./api";

type AuthState = {
  loading: boolean;
  signedIn: boolean;
  role: Role | null;
  login: (email: string, password: string, as?: Role) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthState>(null as any);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    Promise.all([tokenStore.get(), tokenStore.getRole()])
      .then(([t, r]) => {
        setSignedIn(!!t);
        setRole(t ? ((r as Role) ?? "trainer") : null);
      })
      .finally(() => setLoading(false));
  }, []);

  const finish = async (token: string, r: Role) => {
    await tokenStore.set(token);
    await tokenStore.setRole(r);
    setRole(r);
    setSignedIn(true);
  };

  const value: AuthState = {
    loading,
    signedIn,
    role,
    login: async (email, password, as) => {
      const r = await api("/auth/login", { method: "POST", body: { email, password, role: as } });
      await finish(r.token, r.role);
    },
    register: async (name, email, password) => {
      const r = await api("/auth/register", { method: "POST", body: { name, email, password } });
      await finish(r.token, r.role);
    },
    logout: async () => {
      await tokenStore.clear();
      setSignedIn(false);
      setRole(null);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
