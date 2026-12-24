"use client";
import { useEffect, useState } from "react";

const N = 5, MID = 12;
// [direction bit, index step, opposite bit]
const DIRS = [[1, -N, 4], [2, 1, 8], [4, N, 1], [8, -1, 2]];
const inside = (i: number, d: number) =>
  d === 1 ? i >= N : d === 2 ? i % N < N - 1 : d === 4 ? i < N * (N - 1) : i % N > 0;
const turn = (m: number) => ((m << 1) | (m >> 3)) & 15;

// The same seed always gives the same "random" numbers
function seeded(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const today = () => new Date().toISOString().slice(0, 10); // UTC date

function powered(t: number[]) {
  const seen = new Set([MID]), queue = [MID];
  while (queue.length) {
    const i = queue.pop()!;
    for (const [d, step, back] of DIRS)
      if (t[i] & d && inside(i, d) && t[i + step] & back && !seen.has(i + step)) {
        seen.add(i + step);
        queue.push(i + step);
      }
  }
  return seen;
}

function make(rand: () => number) {
  const t: number[] = Array(N * N).fill(0);
  const seen = new Set([MID]);
  const edges: [number, number[]][] = [];
  const add = (i: number) =>
    DIRS.forEach((x) => inside(i, x[0]) && edges.push([i, x]));
  add(MID);
  while (edges.length) {
    const [[i, [d, step, back]]] = edges.splice(Math.floor(rand() * edges.length), 1);
    if (seen.has(i + step)) continue;
    t[i] |= d;
    t[i + step] |= back;
    seen.add(i + step);
    add(i + step);
  }
  return t.map((m) => {
    for (let k = Math.floor(rand() * 4); k > 0; k--) m = turn(m);
    return m;
  });
}

export default function Circuit() {
  const [tiles, setTiles] = useState<number[]>([]);
  const [day, setDay] = useState(""); // empty means practice mode
  const [start, setStart] = useState(0);
  const [time, setTime] = useState(0);
  const [record, setRecord] = useState(0);
  const on = powered(tiles);
  const won = on.size === N * N;

  // Daily keeps your first solve; practice keeps your best
  const storeKey = (d: string) => (d ? `circuit-daily-${d}` : "circuit-best");

  function load(d: string) {
    setDay(d);
    setTiles(make(d ? seeded(Number(d.replaceAll("-", ""))) : Math.random));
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

  function rotate(i: number) {
    const next = tiles.map((v, j) => (j === i ? turn(v) : v));
    const began = start || Date.now();
    setTiles(next);
    setStart(began);
    if (powered(next).size === N * N) {
      const t = (Date.now() - began) / 1000;
      setTime(t);
      if (!record || (!day && t < record)) {
        setRecord(t);
        localStorage.setItem(storeKey(day), String(t));
      }
    }
  }

  return (
    <main className="mx-auto max-w-sm p-4 text-center">
      <h1 className="text-3xl font-bold">Circuit</h1>
      <p className="my-3">{day ? `Daily puzzle: ${day}` : "Practice puzzle"}</p>
      <p className="mb-3 font-mono">
        Time: {time.toFixed(1)} s | {day ? "Today" : "Best"}: {record ? `${record.toFixed(1)} s` : "none"}
      </p>
      <div className="grid grid-cols-5 gap-1">
        {tiles.map((m, i) => (
          <button
            key={i}
            aria-label={`Tile ${i + 1}`}
            disabled={won}
            onClick={() => rotate(i)}
            className={`aspect-square rounded bg-zinc-800 ${on.has(i) ? "text-amber-400" : "text-zinc-500"}`}
          >
            <svg viewBox="0 0 40 40" stroke="currentColor" strokeWidth="6" fill="currentColor">
              {["20 0", "40 20", "20 40", "0 20"].map(
                (p, k) => m & (1 << k) && <path key={k} d={`M20 20L${p}`} />
              )}
              {i === MID ? <rect x="12" y="12" width="16" height="16" /> : <circle cx="20" cy="20" r="3" />}
            </svg>
          </button>
        ))}
      </div>
      <p className="my-3 font-bold">{won && "Solved!"}</p>
      <button className="mr-2 rounded border px-4 py-2" onClick={() => load(today())}>
        Today&apos;s puzzle
      </button>
      <button className="rounded border px-4 py-2" onClick={() => load("")}>
        Practice
      </button>
    </main>
  );
}