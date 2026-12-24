"use client";
import { Shell, useGame } from "@/lib/game";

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

const fresh = () => ({ puzzle: make(), on: CELLS.map(() => true) });

export default function Balance() {
  const g = useGame("balance", fresh, (s) => solved(s.puzzle, s.on));
  if (!g.game) return null;
  const { puzzle, on } = g.game;

  const target = (key: string, goal: number, now: number) => (
    <div key={key} className="flex items-center justify-center font-bold text-amber-500">
      {goal}{now === goal && " ✓"}
    </div>
  );

  return (
    <Shell {...g} title="Balance" help="Switch off numbers to match each row and column total.">
      <div className="grid grid-cols-6 gap-1">
        {LINES.flatMap((r) => [
          ...LINES.map((c) => {
            const i = r * N + c;
            return (
              <button key={i} disabled={g.won} aria-pressed={on[i]}
                onClick={() => g.play({ puzzle, on: on.map((v, j) => (j === i ? !v : v)) })}
                className={`aspect-square rounded border border-zinc-500 text-lg ${on[i] ? "" : "opacity-30 line-through"}`}>
                {puzzle.values[i]}
              </button>
            );
          }),
          target(`r${r}`, puzzle.rows[r], sum(puzzle.values, on, inRow(r))),
        ])}
        {LINES.map((c) => target(`c${c}`, puzzle.cols[c], sum(puzzle.values, on, inCol(c))))}
      </div>
    </Shell>
  );
}