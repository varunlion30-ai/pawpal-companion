import { createContext, useContext } from "react";
import type { User as FirebaseUser } from "firebase/auth";

export type PawPalUser = FirebaseUser & { id: string; user_metadata?: Record<string, any> };
export type PawPalSession = { access_token: string; user: PawPalUser } | null;

interface AuthContextType {
  user: PawPalUser | null;
  session: PawPalSession;
  loading: boolean;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}
export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
