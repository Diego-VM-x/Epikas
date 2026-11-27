import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { usarFirebase } from "../lib/env";
import { supabase } from "../lib/supabase";
import type { UsuarioApp } from "../types";

interface Perfil {
  id: string;
  email: string;
  nombre: string | null;
  telefono: string | null;
  role: "user" | "admin";
}

interface AuthContextType {
  user: UsuarioApp | User | null;
  perfil: Perfil | null;
  loading: boolean;
  signUp: (email: string, password: string, nombre: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function aUsuarioApp(u: {
  uid: string;
  email: string | null;
  displayName?: string | null;
}): UsuarioApp {
  return { id: u.uid, uid: u.uid, email: u.email, nombre: u.displayName ?? null };
}

async function fetchPerfilFirebase(uid: string): Promise<Perfil | null> {
  const snap = await getDoc(doc(db, "perfiles", uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    id: uid,
    email: String(data.email ?? ""),
    nombre: (data.nombre as string | null) ?? null,
    telefono: (data.telefono as string | null) ?? null,
    role: data.role === "admin" ? "admin" : "user",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UsuarioApp | User | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [loading, setLoading] = useState(true);
  const usaFirebase = usarFirebase("auth");

  const isAdmin = perfil?.role === "admin";

  useEffect(() => {
    if (usaFirebase) {
      return onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          setUser(aUsuarioApp(fbUser));
          setPerfil(await fetchPerfilFirebase(fbUser.uid));
        } else {
          setUser(null);
          setPerfil(null);
        }
        setLoading(false);
      });
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        void supabase
          .from("perfiles")
          .select("*")
          .eq("id", session.user.id)
          .single()
          .then(({ data }) => setPerfil(data as Perfil | null));
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setPerfil(null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [usaFirebase]);

  async function signUp(email: string, password: string, nombre: string) {
    if (usaFirebase) {
      try {
        await createUserWithEmailAndPassword(auth, email, password);
        return { error: null };
      } catch (e) {
        return { error: e as Error };
      }
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { nombre } },
    });
    return { error };
  }

  async function signIn(email: string, password: string) {
    if (usaFirebase) {
      try {
        await signInWithEmailAndPassword(auth, email, password);
        return { error: null };
      } catch (e) {
        return { error: e as Error };
      }
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  }

  async function signInWithGoogle() {
    if (usaFirebase) {
      try {
        await signInWithPopup(auth, new GoogleAuthProvider());
        return { error: null };
      } catch (e) {
        return { error: e as Error };
      }
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    return { error };
  }

  async function signOut() {
    if (usaFirebase) {
      await firebaseSignOut(auth);
    } else {
      await supabase.auth.signOut();
    }
    setUser(null);
    setPerfil(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, perfil, loading, signUp, signIn, signInWithGoogle, signOut, isAdmin }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
