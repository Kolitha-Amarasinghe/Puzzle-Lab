"use client";
import { useState } from "react";
import type { PointerEvent } from "react";
import { Shell, useGame } from "@/lib/game";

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

const fresh = () => ({ ...make(), path: [] as number[] });

export default function Thread() {
  const g = useGame("thread", fresh, (s) => s.path.length === TOTAL && s.path[TOTAL - 1] === s.sol[TOTAL - 1]);
  const [hint, setHint] = useState<{ at: string; text: string; cell: number } | null>(null);
  if (!g.game) return <p className="p-8 text-center">Making a puzzle…</p>;
  const game = g.game;
  const { num, walls, path } = game;
    const at = path.join() + [...walls].join();
  const shown = hint?.at === at ? hint : null;

  function explain() {
    const { sol } = game;
    if (!path.length) return setHint({ at, cell: sol[0], text: "Start on number 1." });

    let k = 0;
    while (k < path.length && path[k] === sol[k]) k++;
    if (k < path.length)
      return setHint({ at, cell: sol[k - 1], text: "Your line goes wrong here. Drag back to the ringed square." });

    const head = path[k - 1], cell = sol[k];
    const wanted = path.filter((v) => num[v]).length + 1;
    const legal = open(head, walls).filter((c) => !path.includes(c) &&
      (!num[c] || num[c] === wanted) && (num[c] !== MARKS || path.length === TOTAL - 1));
    const way = cell - head === 1 ? "right" : head - cell === 1 ? "left" : cell > head ? "down" : "up";

    let reason = "searching ahead, the other choices can't complete the puzzle.";
    if (legal.length === 1) reason = "it's the only legal move.";
    else if (cell !== sol[TOTAL - 1] && open(cell, walls).filter((c) => !path.includes(c)).length === 1)
      reason = "if you skip that square now, it becomes a dead end.";

    setHint({ at, cell, text: `Go ${way}: ${reason}` });
  }

  function move(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) / box.width) * N);
    const y = Math.floor(((e.clientY - box.top) / box.height) * N);
    if (g.won || x < 0 || y < 0 || x >= N || y >= N) return;
    const target = y * N + x;
    let next = path;
    for (let tries = 0; tries < N; tries++) {
      let c = target;
      const head = next[next.length - 1];
      // if the finger jumped along a row or column, fill one square at a time
      if (head !== undefined && !next.includes(target)) {
        if (Math.floor(head / N) === y) c = head + Math.sign(target - head);
        else if (head % N === x) c = head + Math.sign(target - head) * N;
      }
      const i = next.indexOf(c);
      if (!next.length) {
        if (num[c] === 1) next = [c];
      } else if (i >= 0) {
        next = next.slice(0, i + 1);
      } else if (open(next[next.length - 1], walls).includes(c) &&
        (!num[c] || num[c] === next.filter((v) => num[v]).length + 1) &&
        (num[c] !== MARKS || next.length === TOTAL - 1)) {
        next = [...next, c];
      }
      if (c === target) break;
    }
    if (next.join() !== path.join()) g.play({ ...game, path: next });
  }

  return (
    <Shell {...g} title="Thread" help="Drag from 1, in order, and fill every square.">
      <svg viewBox={`0 0 ${N * 100} ${N * 100}`}
        className="w-full touch-none select-none rounded-xl border border-zinc-500"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
        onPointerMove={(e) => e.buttons && move(e)}>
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
        {shown && (
          <circle cx={centre(shown.cell)[0]} cy={centre(shown.cell)[1]} r="44"
          fill="none" stroke="#f59e0b" strokeWidth="8" />
        )}
      </svg>
      {!g.day && !g.won && (
        <button className="mt-3 mr-2 rounded-full border px-4 py-2" onClick={explain}>💡 Hint</button>
      )}
      {shown && <p className="mt-2 text-amber-500">{shown.text}</p>}
      <button className="mt-3 rounded-full border px-4 py-2" onClick={() => g.play({ ...game, path: [] })}>
        Clear path
      </button>
    </Shell>
  );
}