import { ReactNode, useEffect, useState } from "react";
import Leaderboard from "./leaderboard";

const today = () => new Date().toISOString().slice(0, 10); // UTC date

// Makes Math.random repeatable while the daily puzzle is being built
function seeded<T>(seed: string, make: () => T): T {
  let a = 0;
  for (const ch of seed) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
  const real = Math.random;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try { return make(); } finally { Math.random = real; }
}

export function useGame<T>(name: string, make: () => T, solved: (g: T) => boolean) {
  const [game, setGame] = useState<T | null>(null);
  const [day, setDay] = useState("");
  const [start, setStart] = useState(0);
  const [time, setTime] = useState(0);
  const [record, setRecord] = useState(0);
  const won = game !== null && solved(game);
  const storeKey = (d: string) => (d ? `${name}-daily-${d}` : `${name}-best`);

  function load(d: string) {
    setDay(d);
    setGame(d ? seeded(name + d, make) : make());
    setRecord(Number(localStorage.getItem(storeKey(d))) || 0);
    setStart(0);
    setTime(0);
  }

  useEffect(() => load(today()), []);

  useEffect(() => {
    if (!start || won) return;
    const id = setInterval(() => setTime((Date.now() - start) / 1000), 100);
    return () => clearInterval(id);
  }, [start, won]);

  useEffect(() => {
    if (!won || !start) return;
    const t = (Date.now() - start) / 1000;
    setTime(t);
    if (!record || (!day && t < record)) {
      setRecord(t);
      localStorage.setItem(storeKey(day), String(t));
    }
  }, [won]);

  function play(next: T) {
    setStart((s) => s || Date.now());
    setGame(next);
  }

  return { game, play, load, won, day, time, record };
}

type ShellProps = ReturnType<typeof useGame<any>> & { title: string; help: string; children: ReactNode };

export function Shell({ title, help, day, time, record, won, load, children }: ShellProps) {
  return (
    <main className="mx-auto max-w-sm p-4 text-center">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="my-2">{help}</p>
      <p>{day ? `Daily puzzle: ${day}` : "Practice puzzle"}</p>
      <p className="mb-3 font-mono">
        Time: {time.toFixed(1)} s | {day ? "Today" : "Best"}: {record ? `${record.toFixed(1)} s` : "none"}
      </p>
      {children}
      <p className="my-3 font-bold">{won && "Solved!"}</p>
      <button className="mr-2 rounded border px-4 py-2" onClick={() => load(new Date().toISOString().slice(0, 10))}>
        Today&apos;s puzzle
      </button>
      <button className="rounded border px-4 py-2" onClick={() => load("")}>Practice</button>
      <Leaderboard game={title.toLowerCase()} day={day} time={time} won={won} />
    </main>
  );
}