"use client";
import { useEffect, useState } from "react";

const N = 5;
const COLORS = ["bg-white text-black", "bg-teal-500 text-white", "bg-violet-600 text-white"];
const MARKS = ["", "●", "◆"];

function ripple(board: number[], i: number) {
  const next = [...board];
  const hit = [i, i - N, i + N, i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1];
  for (const j of hit) if (j >= 0 && j < N * N) next[j] = (next[j] + 1) % 3;
  return next;
}

function make() {
  let b: number[] = Array(N * N).fill(0);
  do {
    for (let k = 0; k < 6; k++) b = ripple(b, Math.floor(Math.random() * N * N));
  } while (b.every((v) => v === 0));
  return b;
}

export default function Ripple() {
  const [tiles, setTiles] = useState<number[]>([]);
  const [start, setStart] = useState(0);
  const [time, setTime] = useState(0);
  const [best, setBest] = useState(0);
  const won = tiles.length > 0 && tiles.every((v) => v === 0);

  useEffect(() => {
    setTiles(make());
    setBest(Number(localStorage.getItem("ripple-best")) || 0);
  }, []);

  useEffect(() => {
    if (!start || won) return;
    const id = setInterval(() => setTime((Date.now() - start) / 1000), 100);
    return () => clearInterval(id);
  }, [start, won]);

  function tap(i: number) {
    const next = ripple(tiles, i);
    const began = start || Date.now();
    setTiles(next);
    setStart(began);
    if (next.every((v) => v === 0)) {
      const t = (Date.now() - began) / 1000;
      setTime(t);
      if (!best || t < best) {
        setBest(t);
        localStorage.setItem("ripple-best", String(t));
      }
    }
  }

  function newPuzzle() {
    setTiles(make());
    setStart(0);
    setTime(0);
  }

  return (
    <main className="mx-auto max-w-sm p-4 text-center">
      <h1 className="text-3xl font-bold">Ripple</h1>
      <p className="my-3">Each tap shifts a tile and its neighbours: white, teal, violet. Make them all white.</p>
      <p className="mb-3 font-mono">
        Time: {time.toFixed(1)} s | Best: {best ? `${best.toFixed(1)} s` : "none"}
      </p>
      <div className="grid grid-cols-5 gap-1">
        {tiles.map((v, i) => (
          <button
            key={i}
            aria-label={`Tile ${i + 1}, colour ${v}`}
            disabled={won}
            onClick={() => tap(i)}
            className={`aspect-square rounded border border-zinc-400 text-xl ${COLORS[v]}`}
          >
            {MARKS[v]}
          </button>
        ))}
      </div>
      <p className="my-3 font-bold">{won && "Solved!"}</p>
      <button className="rounded border px-4 py-2" onClick={newPuzzle}>
        New puzzle
      </button>
    </main>
  );
}