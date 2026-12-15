import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

// Нэвтэрсэн хэрэглэгч болон түүний профайлыг (role) бүх компонентод хүргэнэ.
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(userId) {
    if (!userId) {
      setProfile(null);
      return;
    }
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();
    // Профайл олдохгүй бол энгийн хэрэглэгч гэж үзнэ (хуудас гацахаас сэргийлнэ)
    setProfile(data ?? { id: userId, role: "user" });
  }

  useEffect(() => {
    // 1) Хуудас ачаалахад одоогийн session-ийг авна
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session?.user.id);
      setLoading(false);
    });

    // 2) Нэвтрэх / гарах бүрт session шинэчлэгдэнэ
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      // Callback дотор шууд await хийхгүй (Supabase-ийн зөвлөмж)
      setTimeout(() => loadProfile(newSession?.user.id), 0);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    isAdmin: profile?.role === "admin",
    loading,
    signOut: () => supabase.auth.signOut(),
    refreshProfile: () => loadProfile(session?.user.id),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
