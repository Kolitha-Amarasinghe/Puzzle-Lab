import Link from "next/link";

const puzzles = [
  { href: "/circuit", name: "Circuit", text: "Rotate the wires to power every tile." },
  { href: "/ripple", name: "Ripple", text: "Tap tiles until the whole board turns white." },
  { href: "/balance", name: "Balance", text: "Switch off numbers to hit every total." },
  { href: "/thread", name: "Thread", text: "Draw one path through every square." },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-6 text-center">
      <h1 className="mt-8 text-5xl font-bold">Puzzle Lab</h1>
      <p className="mt-3 text-zinc-500">Pick a puzzle and beat your best time.</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {puzzles.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            className="rounded-xl border border-zinc-500/40 p-6 text-left transition hover:-translate-y-1 hover:border-amber-500"
          >
            <h2 className="text-2xl font-semibold">{p.name}</h2>
            <p className="mt-2 text-sm text-zinc-500">{p.text}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
