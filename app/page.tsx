"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const art: Record<string, string> = {
  circuit: "M20 20H80V80H20ZM20 50H80M50 20V80M0 35H20M80 65H100M35 0V20M65 80V100",
  ripple: "M50 42a8 8 0 1 0 .1 0M50 28a22 22 0 1 0 .1 0M50 12a38 38 0 1 0 .1 0",
  balance: "M10 10H90V90H10ZM10 37H90M10 63H90M37 10V90M63 10V90",
  thread: "M15 15H85V38H30V62H85V85H15V38",
};

const puzzles = [
  { id: "circuit", name: "Circuit", text: "Rotate the wires to power every tile." },
  { id: "ripple", name: "Ripple", text: "Tap tiles until the whole board turns white." },
  { id: "balance", name: "Balance", text: "Switch off numbers to hit every total." },
  { id: "thread", name: "Thread", text: "Draw one path through every square." },
];

type Score = { game: string; seconds: number };

function Panel({ title, rows }: { title: string; rows: [string, string | number][] }) {
  return (
    <aside className="border border-zinc-700 bg-black/60 p-3 text-left">
      <h2 className="mb-2 border-b border-zinc-700 pb-2 font-mono text-xs uppercase">{title}</h2>
      {rows.map(([label, value]) => (
        <div key={label} className="mt-2 border border-zinc-800 p-2">
          <p className="font-mono text-[10px] uppercase text-zinc-500">{label}</p>
          <p className="font-bold">{value}</p>
        </div>
      ))}
      <svg viewBox="0 0 100 40" className="mt-3 w-full text-zinc-600" aria-hidden="true">
        <path d="M0 30L15 22L30 27L45 12L60 24L75 8L100 16" fill="none" stroke="currentColor" />
      </svg>
    </aside>
  );
}

export default function Home() {
  const [total, setTotal] = useState<number | null>(null);
  const [today, setToday] = useState<Score[]>([]);

  useEffect(() => {
    const supabase = getSupabase();
    const day = new Date().toISOString().slice(0, 10);
    supabase.from("scores").select("*", { count: "exact", head: true })
      .then(({ count }) => setTotal(count));
    supabase.from("scores").select("game, seconds").eq("day", day).order("seconds")
      .then(({ data }) => setToday(data ?? []));
  }, []);

  const fastest = (game: string) => {
    const top = today.find((s) => s.game === game);
    return top ? `${top.seconds} s` : "—";
  };

  return (
    <main
      className="min-h-screen w-full bg-zinc-950 px-4 py-10 text-center text-zinc-100"
      style={{
        backgroundImage:
          "linear-gradient(#ffffff0a 1px, transparent 1px), linear-gradient(90deg, #ffffff0a 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }}
    >
      <h1 className="text-5xl font-bold">Puzzle Lab</h1>
      <p className="mt-3 text-zinc-400">Pick a puzzle and beat your best time.</p>
      <p className="mt-3 inline-block border border-zinc-700 px-3 py-1 font-mono text-xs text-zinc-500">
        NEW DAILY PUZZLES AT 00:00 UTC
      </p>

      <div className="mx-auto mt-8 grid max-w-7xl items-start gap-4 lg:grid-cols-[200px_1fr_200px]">
        <div className="order-2 lg:order-1">
          <Panel title="Lab analytics" rows={[["Total solves", total ?? "—"], ["Solved today", today.length]]} />
        </div>

        <div className="order-1 grid gap-4 md:grid-cols-2 lg:order-2">
          {puzzles.map((p) => (
            <Link
              key={p.id}
              href={`/${p.id}`}
              className="flex items-center justify-between gap-3 border border-zinc-600 bg-black/70 p-5 text-left hover:border-amber-500"
            >
              <div>
                <h2 className="text-2xl font-bold">{p.name}</h2>
                <p className="mt-2 text-sm text-zinc-400">{p.text}</p>
                <div className="mt-4 inline-block border border-zinc-700 px-3 py-1">
                  <p className="font-mono text-[10px] text-zinc-500">FASTEST TODAY</p>
                  <p className="font-bold">{fastest(p.id)}</p>
                </div>
              </div>
              <svg viewBox="0 0 100 100" className="w-24 shrink-0 text-zinc-500" aria-hidden="true">
                <path d={art[p.id]} fill="none" stroke="currentColor" strokeWidth="3" />
              </svg>
            </Link>
          ))}
        </div>

        <div className="order-3">
          <Panel title="Solver engine" rows={[["Puzzle types", 4], ["AI hints", "Thread"]]} />
        </div>
      </div>
    </main>
  );
}