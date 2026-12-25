"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "./supabase";

export default function AuthButton() {
  const [name, setName] = useState("");

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setName(session?.user.user_metadata.full_name ?? session?.user.email ?? "");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const signIn = () =>
    getSupabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });

  return name ? (
    <button onClick={() => getSupabase().auth.signOut()} className="rounded border px-3 py-1">
      {name} · Sign out
    </button>
  ) : (
    <button onClick={signIn} className="rounded border px-3 py-1">
      Sign in with Google
    </button>
  );
}