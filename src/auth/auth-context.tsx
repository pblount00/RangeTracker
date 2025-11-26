import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  onIdTokenChanged, signOut, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, getIdTokenResult,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile
} from "firebase/auth";
import { auth, db } from "../firebaseConfig";
import { setDoc, doc } from "firebase/firestore";
import { makePrefixes } from "../utils/stringUtils";

export type Role = "admin" | "manager" | "user";

export type Session = {
  user: any;
  idToken: string;
  roles: Role[];
  emailVerified: boolean;
};

type AuthContextValue = {
  session: Session | null;
  loading: boolean;
  loginEmail: (email: string, password: string) => Promise<void>;
  loginGoogle: () => Promise<void>;
  registerEmail(email:string, pwd:string, firstName?:string, lastName?:string):Promise<void>; 
  logout: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
};

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fires on sign-in, sign-out, and token refresh (incl. custom-claims updates)
    const unsub = onIdTokenChanged(auth, async (user: any) => {
      if (!user) {
        setSession(null);
        setLoading(false);
        return;
      }
      // Force refresh so new custom claims propagate quickly after you set them server-side
      const result = await getIdTokenResult(user, /* forceRefresh */ true);
      const claims = (result.claims || {}) as any;
      const roles: Role[] = (claims.roles ?? claims.role ?? []) as Role[];
      setSession({
        user,
        idToken: result.token,
        roles: Array.isArray(roles) ? roles : roles ? [roles] : [],
        emailVerified: !!user.emailVerified,
      });
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const loginEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const loginGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const registerEmail = async (email: string, password: string, firstName?: string, lastName?: string) => {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);

    const displayName = [firstName, lastName].filter(Boolean).join(" ");
    if (displayName) await updateProfile(user, { displayName });

    const first = firstName ?? "";
    const last  = lastName ?? "";
    const firstLower = first.toLocaleLowerCase();
    const lastLower  = last.toLocaleLowerCase();

    await setDoc(doc(db, "users", user.uid), {
      email: email.toLowerCase(),
      displayName: displayName || null,
      firstName: first || null,
      lastName: last || null,
      firstLower, lastLower,
      firstPrefixes: makePrefixes(firstLower, 6),
      lastPrefixes:  makePrefixes(lastLower, 6),
      createdAt: Date.now(),
      profileComplete: !!(first && last),
    });

    try { await sendEmailVerification(user); } catch {}
  };

  const logout = async () => {
    await signOut(auth);
  };

  const hasRole = (...roles: Role[]) =>
    !!session && roles.some((r) => session.roles.includes(r));

  const value = useMemo(
    () => ({ session, loading, loginEmail, loginGoogle, registerEmail, logout, hasRole }),
    [session, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
