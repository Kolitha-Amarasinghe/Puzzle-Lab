export default function Home() {
  return (
    <main className="mx-auto max-w-xl p-8 text-center">
      <h1 className="text-4xl font-bold">Puzzle Lab</h1>
      <p className="mt-3">New puzzles to solve, coming soon.</p>
      <a href="/circuit" className="mt-6 inline-block rounded border px-4 py-2">Play Circuit</a>
      <a href="/ripple" className="mt-6 ml-2 inline-block rounded border px-4 py-2">Play Ripple</a>
      <a href="/balance" className="mt-6 ml-2 inline-block rounded border px-4 py-2">Play Balance</a>
    </main>
  );
}
