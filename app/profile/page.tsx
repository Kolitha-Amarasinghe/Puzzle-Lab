"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Score = { game: string; day: string; seconds: number };
const GAMES = ["circuit", "ripple", "balance", "thread"];
const iso = (d: Date) => d.toISOString().slice(0, 10);

function streaks(scores: Score[]) {
  const days = [...new Set(scores.map((s) => s.day))].sort();
  let best = 0, run = 0, previous = 0;
  for (const day of days) {
    const t = Date.parse(day);
    run = t - previous === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = t;
  }
  // the streak stays alive if you solved today or yesterday (UTC)
  const alive = previous >= Date.parse(iso(new Date())) - 86400000;
  return { current: alive ? run : 0, best };
}

export default function Profile() {
  const [scores, setScores] = useState<Score[] | null>(null);
  const [message, setMessage] = useState("Loading…");

  useEffect(() => {
    const supabase = getSupabase();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setScores(null);
        setMessage("Sign in to see your profile.");
        return;
      }
      setTimeout(async () => {
        const { data, error } = await supabase.from("scores")
          .select("game, day, seconds").eq("user_id", session.user.id);
        if (error) setMessage("Couldn't load your scores.");
        else setScores(data);
      });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!scores) return <p className="p-8 text-center">{message}</p>;
  const { current, best } = streaks(scores);

  return (
    <main className="mx-auto max-w-sm p-4 text-center">
      <h1 className="text-3xl font-bold">Your profile</h1>
      <div className="my-6 grid grid-cols-3 gap-2">
        {[["🔥 Streak", current], ["⭐ Longest", best], ["✅ Solves", scores.length]].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-zinc-500/40 p-3">
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-sm text-zinc-500">{label}</p>
          </div>
        ))}
      </div>
      <h2 className="mb-2 text-xl font-bold">Best times</h2>
      {GAMES.map((game) => {
        const times = scores.filter((s) => s.game === game).map((s) => s.seconds);
        return (
          <div key={game} className="flex justify-between border-b border-zinc-500/30 py-2 capitalize">
            <span>{game}</span>
            <span>{times.length ? `${Math.min(...times)} s` : "—"}</span>
          </div>
        );
      })}
    </main>
  );
}