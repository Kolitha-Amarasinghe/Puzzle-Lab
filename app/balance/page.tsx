"use client";
import { useEffect, useState } from "react";

const N = 5;
const CELLS = Array.from({ length: N * N }, (_, i) => i);
const LINES = [0, 1, 2, 3, 4];
type Puzzle = { values: number[]; rows: number[]; cols: number[] };

const sum = (values: number[], on: boolean[], use: (i: number) => boolean) =>
  CELLS.reduce((s, i) => s + (use(i) && on[i] ? values[i] : 0), 0);
const inRow = (r: number) => (i: number) => Math.floor(i / N) === r;
const inCol = (c: number) => (i: number) => i % N === c;
const solved = (p: Puzzle, on: boolean[]) =>
  LINES.every((k) => sum(p.values, on, inRow(k)) === p.rows[k] && sum(p.values, on, inCol(k)) === p.cols[k]);

function make(): Puzzle {
  const values = CELLS.map(() => 1 + Math.floor(Math.random() * 9));
  const keep = CELLS.map(() => Math.random() < 0.6);
  const p = {
    values,
    rows: LINES.map((k) => sum(values, keep, inRow(k))),
    cols: LINES.map((k) => sum(values, keep, inCol(k))),
  };
  return solved(p, CELLS.map(() => true)) ? make() : p;
}

export default function Balance() {
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [on, setOn] = useState<boolean[]>(CELLS.map(() => true));
  const [start, setStart] = useState(0);
  const [time, setTime] = useState(0);
  const [best, setBest] = useState(0);
  const won = puzzle !== null && solved(puzzle, on);

  useEffect(() => {
    setPuzzle(make());
    setBest(Number(localStorage.getItem("balance-best")) || 0);
  }, []);

  useEffect(() => {
    if (!start || won) return;
    const id = setInterval(() => setTime((Date.now() - start) / 1000), 100);
    return () => clearInterval(id);
  }, [start, won]);

  if (!puzzle) return null;

  function tap(i: number) {
    const next = on.map((v, j) => (j === i ? !v : v));
    const began = start || Date.now();
    setOn(next);
    setStart(began);
    if (solved(puzzle!, next)) {
      const t = (Date.now() - began) / 1000;
      setTime(t);
      if (!best || t < best) {
        setBest(t);
        localStorage.setItem("balance-best", String(t));
      }
    }
  }

  function newPuzzle() {
    setPuzzle(make());
    setOn(CELLS.map(() => true));
    setStart(0);
    setTime(0);
  }

  const target = (key: string, goal: number, now: number) => (
    <div key={key} className="flex items-center justify-center font-bold text-amber-500">
      {goal}{now === goal && " ✓"}
    </div>
  );

  return (
    <main className="mx-auto max-w-sm p-4 text-center">
      <h1 className="text-3xl font-bold">Balance</h1>
      <p className="my-3">Switch off numbers so each row and column adds up to its orange total.</p>
      <p className="mb-3 font-mono">
        Time: {time.toFixed(1)} s | Best: {best ? `${best.toFixed(1)} s` : "none"}
      </p>
      <div className="grid grid-cols-6 gap-1">
        {LINES.flatMap((r) => [
          ...LINES.map((c) => {
            const i = r * N + c;
            return (
              <button
                key={i}
                aria-pressed={on[i]}
                disabled={won}
                onClick={() => tap(i)}
                className={`aspect-square rounded border border-zinc-500 text-lg ${on[i] ? "" : "opacity-30 line-through"}`}
              >
                {puzzle.values[i]}
              </button>
            );
          }),
          target(`r${r}`, puzzle.rows[r], sum(puzzle.values, on, inRow(r))),
        ])}
        {LINES.map((c) => target(`c${c}`, puzzle.cols[c], sum(puzzle.values, on, inCol(c))))}
      </div>
      <p className="my-3 font-bold">{won && "Solved!"}</p>
      <button className="rounded border px-4 py-2" onClick={newPuzzle}>
        New puzzle
      </button>
    </main>
  );
}