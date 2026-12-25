"use client";
import { Shell, useGame } from "@/lib/game";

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
  const g = useGame("ripple", make, (t) => t.every((v) => v === 0));
  if (!g.game) return null;
  const tiles = g.game;

  return (
    <Shell {...g} title="Ripple" help="Each tap shifts a tile and its neighbours: white, teal, violet. Make them all white.">
      <div className="grid grid-cols-5 gap-1">
        {tiles.map((v, i) => (
          <button
            key={i}
            aria-label={`Tile ${i + 1}, colour ${v}`}
            disabled={g.won}
            onClick={() => g.play(ripple(tiles, i))}
            className={`aspect-square rounded border border-zinc-400 text-xl ${COLORS[v]}`}
          >
            <span key={v} className="pop inline-block">{MARKS[v]}</span>
          </button>
        ))}
      </div>
    </Shell>
  );
}