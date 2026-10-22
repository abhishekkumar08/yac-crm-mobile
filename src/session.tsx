import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, setSignedOutHandler } from "./api.ts";
import type { ObjectSummary, Session, User } from "./types.ts";

const POLL_MS = 60000;

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [currency, setCurrency] = useState("USD");
  const [objects, setObjects] = useState<ObjectSummary[]>([]);
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(async () => {
    try {
      setUnread((await api.notifications()).unread);
    } catch {
      setUnread(0);
    }
  }, []);

  useEffect(() => {
    setSignedOutHandler(() => setUser(null));
    api.me().then(setUser, () => setUser(null));
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    api.corporateCurrency().then((c) => setCurrency(c.corporate), () => setCurrency("USD"));
    api.objects().then(setObjects, () => setObjects([]));
    refreshUnread();
    const timer = setInterval(refreshUnread, POLL_MS);
    return () => clearInterval(timer);
  }, [user, refreshUnread]);

  const session: Session = {
    user,
    currency,
    objects,
    unread,
    refreshUnread,
    signIn: async (email, password) => setUser(await api.login(email, password)),
    signOut: async () => {
      try {
        await api.logout();
      } finally {
        setUser(null);
      }
    },
  };
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const s = useContext(SessionContext);
  if (!s) throw new Error("useSession must be used inside SessionProvider");
  return s;
}
