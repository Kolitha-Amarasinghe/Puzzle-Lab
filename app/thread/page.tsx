"use client";
import { PointerEvent, useEffect, useState } from "react";

const N = 6, TOTAL = N * N, MARKS = 9;
type Puzzle = { sol: number[]; num: Record<number, number>; walls: Set<string> };

const rand = (n: number) => Math.floor(Math.random() * n);
const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const near = (c: number) =>
  [c % N ? c - 1 : -1, c % N < N - 1 ? c + 1 : -1, c - N, c + N].filter((d) => d >= 0 && d < TOTAL);
const open = (c: number, walls: Set<string>) => near(c).filter((d) => !walls.has(key(c, d)));

// A random path through every square
function makePath() {
  let p = Array.from({ length: TOTAL }, (_, i) => {
    const y = Math.floor(i / N), x = i % N;
    return y * N + (y % 2 ? N - 1 - x : x);
  });
  for (let i = 0; i < TOTAL * 40; i++) {
    if (Math.random() < 0.5) p.reverse();
    const options = near(p[0]).filter((c) => c !== p[1]);
    const j = p.indexOf(options[rand(options.length)]);
    p = [...p.slice(0, j).reverse(), ...p.slice(j)];
  }
  return p;
}

// Finds a second solution. null = none, "unsure" = search took too long
function other({ sol, num, walls }: Puzzle): number[] | null | "unsure" {
  const seen = new Set([sol[0]]), p = [sol[0]], end = sol[TOTAL - 1];
  let steps = 0;
  const possible = (v: number) => {
    const found = new Set([v]), stack = [v];
    while (stack.length)
      for (const d of open(stack.pop()!, walls))
        if (!seen.has(d) && !found.has(d)) { found.add(d); stack.push(d); }
    return found.size === TOTAL - p.length && [...found].every(
      (c) => c === v || c === end || open(c, walls).filter((d) => !seen.has(d) || d === v).length > 1);
  };
  const go = (c: number, next: number): number[] | null | "unsure" => {
    if (++steps > 60000) return "unsure";
    if (p.length === TOTAL) return p.some((v, i) => v !== sol[i]) ? [...p] : null;
    for (const v of open(c, walls)) {
      if (seen.has(v) || (num[v] && num[v] !== next) || (v === end && p.length < TOTAL - 1) || !possible(v)) continue;
      seen.add(v); p.push(v);
      const result = go(v, next + (num[v] ? 1 : 0));
      seen.delete(v); p.pop();
      if (result !== null) return result;
    }
    return null;
  };
  return go(sol[0], 2);
}

// Add walls until only one solution is left
function make(): Puzzle {
  const sol = makePath();
  const num: Record<number, number> = {};
  for (let i = 0; i < MARKS; i++) num[sol[Math.round((i * (TOTAL - 1)) / (MARKS - 1))]] = i + 1;
  const puzzle = { sol, num, walls: new Set<string>() };
  const used = new Set(sol.slice(1).map((c, i) => key(c, sol[i])));
  for (;;) {
    const found = other(puzzle);
    if (found === null) break;
    let choices = found === "unsure" ? [] : found.slice(1).map((v, i) => key(v, found[i])).filter((e) => !used.has(e));
    if (!choices.length)
      choices = sol.flatMap((a) => open(a, puzzle.walls).map((b) => key(a, b))).filter((e) => !used.has(e));
    if (!choices.length) break;
    puzzle.walls.add(choices[rand(choices.length)]);
  }
  return puzzle;
}

const centre = (c: number) => [(c % N) * 100 + 50, Math.floor(c / N) * 100 + 50];

export default function Thread() {
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [path, setPath] = useState<number[]>([]);
  const [start, setStart] = useState(0);
  const [time, setTime] = useState(0);
  const [best, setBest] = useState(0);
  const won = puzzle !== null && path.length === TOTAL && path[TOTAL - 1] === puzzle.sol[TOTAL - 1];

  useEffect(() => {
    setPuzzle(make());
    setBest(Number(localStorage.getItem("thread-best")) || 0);
  }, []);

  useEffect(() => {
    if (path.length && !start) setStart(Date.now());
  }, [path, start]);

  useEffect(() => {
    if (!start || won) return;
    const id = setInterval(() => setTime((Date.now() - start) / 1000), 100);
    return () => clearInterval(id);
  }, [start, won]);

  useEffect(() => {
    if (!won) return;
    const t = (Date.now() - start) / 1000;
    setTime(t);
    if (!best || t < best) {
      setBest(t);
      localStorage.setItem("thread-best", String(t));
    }
  }, [won]);

  if (!puzzle) return <p className="p-8 text-center">Making a puzzle…</p>;
  const { num, walls } = puzzle;

  function move(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) / box.width) * N);
    const y = Math.floor(((e.clientY - box.top) / box.height) * N);
    if (won || x < 0 || y < 0 || x >= N || y >= N) return;
    const c = y * N + x;
    setPath((old) => {
      if (!old.length) return num[c] === 1 ? [c] : old;
      const i = old.indexOf(c);
      if (i >= 0) return old.slice(0, i + 1);
      const next = old.filter((v) => num[v]).length + 1;
      const ok = open(old[old.length - 1], walls).includes(c) &&
        (!num[c] || num[c] === next) && (num[c] !== MARKS || old.length === TOTAL - 1);
      return ok ? [...old, c] : old;
    });
  }

  function newPuzzle() {
    setPuzzle(make());
    setPath([]);
    setStart(0);
    setTime(0);
  }

  return (
    <main className="mx-auto max-w-sm p-4 text-center">
      <h1 className="text-3xl font-bold">Thread</h1>
      <p className="my-3">Drag from 1. Visit the numbers in order and fill every square.</p>
      <p className="mb-3 font-mono">
        Time: {time.toFixed(1)} s | Best: {best ? `${best.toFixed(1)} s` : "none"}
      </p>
      <svg
        viewBox={`0 0 ${N * 100} ${N * 100}`}
        className="w-full touch-none select-none rounded-xl border border-zinc-500"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
        onPointerMove={(e) => e.buttons && move(e)}
      >
        {Array.from({ length: N - 1 }, (_, i) => (
          <path key={i} d={`M${(i + 1) * 100} 0V${N * 100}M0 ${(i + 1) * 100}H${N * 100}`} stroke="gray" strokeOpacity="0.4" strokeWidth="2" />
        ))}
        <polyline points={path.map((c) => centre(c).join(",")).join(" ")} fill="none" stroke="#ec4899" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" />
        {[...walls].map((w) => {
          const [a, b] = w.split("-").map(Number);
          const [x, y] = centre(a);
          const d = b - a === 1 ? `M${x + 50} ${y - 50}v100` : `M${x - 50} ${y + 50}h100`;
          return <path key={w} d={d} stroke="currentColor" strokeWidth="10" strokeLinecap="round" />;
        })}
        {Object.entries(num).map(([c, n]) => {
          const [x, y] = centre(Number(c));
          return (
            <g key={c}>
              <circle cx={x} cy={y} r="28" fill="#27272a" />
              <text x={x} y={y + 11} textAnchor="middle" fontSize="31" fontWeight="700" fill="white">{n}</text>
            </g>
          );
        })}
      </svg>
      <p className="my-3 font-bold">{won && "Solved!"}</p>
      <button className="mr-2 rounded border px-4 py-2" onClick={() => setPath([])}>Clear</button>
      <button className="rounded border px-4 py-2" onClick={newPuzzle}>New puzzle</button>
    </main>
  );
}