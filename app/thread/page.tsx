"use client";

import { useRef } from "react";
import type { PointerEvent } from "react";
import { Shell, useGame } from "@/lib/game";

const N = 6;
const TOTAL = N * N;
const MARKS = 9;

type Puzzle = {
  sol: number[];
  num: Record<number, number>;
  walls: Set<string>;
};

type GameState = Puzzle & {
  path: number[];
};

// Random number
const rand = (n: number): number =>
  Math.floor(Math.random() * n);

// Create a unique key between two cells
const key = (a: number, b: number): string =>
  a < b ? `${a}-${b}` : `${b}-${a}`;

// Find neighboring cells
const near = (c: number): number[] => {
  const x = c % N;
  const y = Math.floor(c / N);

  const neighbors: number[] = [];

  if (x > 0) neighbors.push(c - 1);
  if (x < N - 1) neighbors.push(c + 1);
  if (y > 0) neighbors.push(c - N);
  if (y < N - 1) neighbors.push(c + N);

  return neighbors;
};

// Find accessible neighboring cells
const open = (
  c: number,
  walls: Set<string>
): number[] => {
  return near(c).filter(
    (d) => !walls.has(key(c, d))
  );
};

// Generate a valid path through all cells
function makePath(): number[] {
  const path: number[] = [];

  // Generate a snake-shaped path
  for (let y = 0; y < N; y++) {
    if (y % 2 === 0) {
      for (let x = 0; x < N; x++) {
        path.push(y * N + x);
      }
    } else {
      for (let x = N - 1; x >= 0; x--) {
        path.push(y * N + x);
      }
    }
  }

  // Apply random symmetry transformations
  const rotate = rand(4);
  const flip = Math.random() < 0.5;

  const transformed = path.map((cell) => {
    let x = cell % N;
    let y = Math.floor(cell / N);

    if (flip) {
      x = N - 1 - x;
    }

    for (let i = 0; i < rotate; i++) {
      const oldX = x;
      x = N - 1 - y;
      y = oldX;
    }

    return y * N + x;
  });

  if (Math.random() < 0.5) {
    transformed.reverse();
  }

  return transformed;
}

// Check whether a path is valid
function validPath(
  path: number[],
  puzzle: Puzzle
): boolean {
  if (path.length !== TOTAL) return false;

  const visited = new Set(path);

  if (visited.size !== TOTAL) return false;

  const numberedCells = Object.entries(puzzle.num);

  const start = numberedCells.find(
    ([, n]) => n === 1
  );

  const end = numberedCells.find(
    ([, n]) => n === MARKS
  );

  if (!start || !end) return false;

  if (path[0] !== Number(start[0])) return false;

  if (
    path[path.length - 1] !== Number(end[0])
  ) {
    return false;
  }

  let expectedNumber = 1;

  for (let i = 0; i < path.length; i++) {
    const cell = path[i];

    if (i > 0) {
      const previous = path[i - 1];

      if (!open(previous, puzzle.walls).includes(cell)) {
        return false;
      }
    }

    const number = puzzle.num[cell];

    if (number !== undefined) {
      if (number !== expectedNumber) {
        return false;
      }

      expectedNumber++;
    }
  }

  return expectedNumber === MARKS + 1;
}

// Find another solution
function other(
  puzzle: Puzzle
): number[] | null | "unsure" {
  const { sol, num, walls } = puzzle;

  const start = sol[0];
  const end = sol[TOTAL - 1];

  const seen = new Set<number>([start]);
  const path: number[] = [start];

  let steps = 0;
  const MAX_STEPS = 60000;

  // Check whether remaining cells are reachable
  const possible = (v: number): boolean => {
    const found = new Set<number>([v]);
    const stack = [v];

    while (stack.length > 0) {
      const current = stack.pop()!;

      for (const d of open(current, walls)) {
        if (!seen.has(d) && !found.has(d)) {
          found.add(d);
          stack.push(d);
        }
      }
    }

    if (found.size !== TOTAL - path.length) {
      return false;
    }

    return [...found].every((c) => {
      if (c === v || c === end) return true;

      return (
        open(c, walls).filter(
          (d) => !seen.has(d) || d === v
        ).length > 1
      );
    });
  };

  const search = (
    current: number,
    nextNumber: number
  ): number[] | null | "unsure" => {
    steps++;

    if (steps > MAX_STEPS) {
      return "unsure";
    }

    if (path.length === TOTAL) {
      if (!validPath(path, puzzle)) {
        return null;
      }

      const different = path.some(
        (v, i) => v !== sol[i]
      );

      return different ? [...path] : null;
    }

    for (const v of open(current, walls)) {
      if (seen.has(v)) continue;

      if (
        num[v] !== undefined &&
        num[v] !== nextNumber
      ) {
        continue;
      }

      if (
        v === end &&
        path.length < TOTAL - 1
      ) {
        continue;
      }

      if (!possible(v)) continue;

      seen.add(v);
      path.push(v);

      const result = search(
        v,
        nextNumber + (num[v] !== undefined ? 1 : 0)
      );

      path.pop();
      seen.delete(v);

      if (result !== null) {
        return result;
      }
    }

    return null;
  };

  return search(start, 2);
}

// Generate puzzle
function make(): Puzzle {
  const sol = makePath();

  const num: Record<number, number> = {};

  // Place numbered checkpoints
  for (let i = 0; i < MARKS; i++) {
    const index = Math.round(
      (i * (TOTAL - 1)) / (MARKS - 1)
    );

    num[sol[index]] = i + 1;
  }

  const puzzle: Puzzle = {
    sol,
    num,
    walls: new Set<string>(),
  };

  // Edges belonging to the correct solution
  const used = new Set<string>();

  for (let i = 1; i < sol.length; i++) {
    used.add(key(sol[i - 1], sol[i]));
  }

  // Add walls until the puzzle is unique
  const MAX_ATTEMPTS = 150;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const found = other(puzzle);

    if (found === null) {
      break;
    }

    let choices: string[] = [];

    if (found !== "unsure") {
      for (let i = 1; i < found.length; i++) {
        const edge = key(found[i - 1], found[i]);

        if (
          !used.has(edge) &&
          !puzzle.walls.has(edge)
        ) {
          choices.push(edge);
        }
      }
    }

    // Fallback: block unused edges
    if (choices.length === 0) {
      for (let a = 0; a < TOTAL; a++) {
        for (const b of near(a)) {
          const edge = key(a, b);

          if (
            !used.has(edge) &&
            !puzzle.walls.has(edge)
          ) {
            choices.push(edge);
          }
        }
      }
    }

    if (choices.length === 0) {
      break;
    }

    const selected = choices[rand(choices.length)];

    puzzle.walls.add(selected);
  }

  return puzzle;
}

// Get center coordinates of a cell
const centre = (c: number): [number, number] => {
  const x = (c % N) * 100 + 50;
  const y = Math.floor(c / N) * 100 + 50;

  return [x, y];
};

// Create fresh game
const fresh = (): GameState => ({
  ...make(),
  path: [],
});

// Main component
export default function Thread() {
  const g = useGame(
    "thread",
    fresh,
    (s: GameState) => validPath(s.path, s)
  );

  const dragging = useRef(false);

  if (!g.game) {
    return (
      <p className="p-8 text-center">
        Making a puzzle…
      </p>
    );
  }

  const game = g.game as GameState;

  const { num, walls, path } = game;

  // Handle pointer movement
  function move(e: PointerEvent<SVGSVGElement>) {
    if (g.won) return;

    const svg = e.currentTarget;
    const point = svg.createSVGPoint();

    point.x = e.clientX;
    point.y = e.clientY;

    const matrix = svg.getScreenCTM();

    if (!matrix) return;

    const local = point.matrixTransform(
      matrix.inverse()
    );

    const x = Math.floor(local.x / 100);
    const y = Math.floor(local.y / 100);

    if (
      x < 0 ||
      y < 0 ||
      x >= N ||
      y >= N
    ) {
      return;
    }

    const c = y * N + x;

    const index = path.indexOf(c);

    let next = path;

    // Start from number 1
    if (path.length === 0) {
      if (num[c] === 1) {
        next = [c];
      }
    }

    // Backtracking
    else if (index >= 0) {
      if (index < path.length - 1) {
        next = path.slice(0, index + 1);
      }
    }

    // Move to a new cell
    else {
      const last = path[path.length - 1];

      const numberedCount = path.filter(
        (v) => num[v] !== undefined
      ).length;

      const expectedNumber = numberedCount + 1;

      const canMove = open(last, walls).includes(c);

      const validNumber =
        num[c] === undefined ||
        num[c] === expectedNumber;

      const validEnd =
        num[c] !== MARKS ||
        path.length === TOTAL - 1;

      if (
        canMove &&
        validNumber &&
        validEnd
      ) {
        next = [...path, c];
      }
    }

    if (next !== path) {
      g.play({
        ...game,
        path: next,
      });
    }
  }

  // Pointer down
  function handlePointerDown(
    e: PointerEvent<SVGSVGElement>
  ) {
    dragging.current = true;

    e.currentTarget.setPointerCapture(
      e.pointerId
    );

    move(e);
  }

  // Pointer move
  function handlePointerMove(
    e: PointerEvent<SVGSVGElement>
  ) {
    if (!dragging.current) return;

    move(e);
  }

  // Pointer up
  function handlePointerUp(
    e: PointerEvent<SVGSVGElement>
  ) {
    dragging.current = false;

    if (
      e.currentTarget.hasPointerCapture(e.pointerId)
    ) {
      e.currentTarget.releasePointerCapture(
        e.pointerId
      );
    }
  }

  // Clear current path
  function clearPath() {
    dragging.current = false;

    g.play({
      ...game,
      path: [],
    });
  }

  return (
    <Shell
      {...g}
      title="Thread"
      help="Drag from 1, connect the numbers in order, and fill every square."
    >
      <svg
        viewBox={`0 0 ${N * 100} ${N * 100}`}
        className="w-full touch-none select-none rounded-xl border border-zinc-500"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          touchAction: "none",
          userSelect: "none",
        }}
      >
        {/* Grid lines */}
        {Array.from(
          { length: N - 1 },
          (_, i) => (
            <path
              key={`grid-${i}`}
              d={`
                M${(i + 1) * 100} 0
                V${N * 100}
                M0 ${(i + 1) * 100}
                H${N * 100}
              `}
              stroke="gray"
              strokeOpacity="0.4"
              strokeWidth="2"
            />
          )
        )}

        {/* Player path */}
        <polyline
          points={path
            .map((c) => centre(c).join(","))
            .join(" ")}
          fill="none"
          stroke="#ec4899"
          strokeWidth="34"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />

        {/* Walls */}
        {[...walls].map((w) => {
          const [a, b] = w
            .split("-")
            .map(Number);

          const [x, y] = centre(a);

          const d =
            b - a === 1
              ? `M${x + 50} ${y - 50}v100`
              : `M${x - 50} ${y + 50}h100`;

          return (
            <path
              key={w}
              d={d}
              stroke="currentColor"
              strokeWidth="10"
              strokeLinecap="round"
              pointerEvents="none"
            />
          );
        })}

        {/* Numbered checkpoints */}
        {Object.entries(num).map(
          ([c, n]) => {
            const [x, y] = centre(Number(c));

            return (
              <g
                key={c}
                pointerEvents="none"
              >
                <circle
                  cx={x}
                  cy={y}
                  r="28"
                  fill="#27272a"
                />

                <text
                  x={x}
                  y={y + 11}
                  textAnchor="middle"
                  fontSize="31"
                  fontWeight="700"
                  fill="white"
                >
                  {n}
                </text>
              </g>
            );
          }
        )}
      </svg>

      {/* Clear button */}
      <button
        type="button"
        className="mt-3 rounded border px-4 py-2 hover:bg-zinc-800 hover:text-white transition-colors"
        onClick={clearPath}
      >
        Clear path
      </button>
    </Shell>
  );
}