"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "./supabase";

type Props = { game: string; day: string; time: number; won: boolean };
type Row = { player_name: string; seconds: number };

export default function Leaderboard({ game, day, time, won }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const started = time > 0;

  async function refresh() {
    const { data } = await getSupabase().from("scores").select("player_name, seconds")
      .eq("game", game).eq("day", day).order("seconds").limit(10);
    setRows(data ?? []);
  }

  useEffect(() => {
    if (day && started) getSupabase().rpc("start_puzzle", { p_game: game }).then();
  }, [game, day, started]);

  useEffect(() => {
    if (!day) return;
    if (won) getSupabase().rpc("finish_puzzle", { p_game: game }).then(refresh);
    else refresh();
  }, [game, day, won]);

  if (!day) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">Today&apos;s leaderboard</h2>
      {rows.length === 0 && <p>No solvers yet.</p>}
      <ol className="mt-2 list-inside list-decimal">
        {rows.map((r, i) => <li key={i}>{r.player_name}: {r.seconds} s</li>)}
      </ol>
      <p className="mt-2 text-sm text-zinc-500">Sign in before your first move to be ranked.</p>
    </section>
  );
}