import { useState, useEffect, type ReactNode } from "react";
import { firebaseService } from "@/integrations/firebase/client";
import { AuthContext, type PawPalUser, type PawPalSession } from "@/hooks/useAuth";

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
