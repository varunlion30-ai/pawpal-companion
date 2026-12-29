import { useState, useEffect, createContext, useContext, type ReactNode } from "react";
import type { User as FirebaseUser } from "firebase/auth";
import { firebaseService } from "@/integrations/firebase/client";

type PawPalUser = FirebaseUser & { id: string; user_metadata?: Record<string, any> };
type PawPalSession = { access_token: string; user: PawPalUser } | null;

interface AuthContextType {
  user: PawPalUser | null;
  session: PawPalSession;
  loading: boolean;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PawPalUser | null>(null);
  const [session, setSession] = useState<PawPalSession>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = firebaseService.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });
    firebaseService.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, fullName?: string) => {
    const { error } = await firebaseService.auth.signUp({
      email, password, options: { data: { full_name: fullName } },
    });
    return { error: error ?? null };
  };
  const signIn = async (email: string, password: string) => {
    const { error } = await firebaseService.auth.signInWithPassword({ email, password });
    return { error: error ?? null };
  };
  const signOutUser = async () => {
    const { error } = await firebaseService.auth.signOut();
    if (error) throw error;
  };

  return <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut: signOutUser }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
