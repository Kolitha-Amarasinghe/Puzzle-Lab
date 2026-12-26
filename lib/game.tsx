import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import Leaderboard from "./leaderboard";
import { getSupabase } from "./supabase";

const today = () => new Date().toISOString().slice(0, 10); // UTC date

// Makes Math.random repeatable while the daily puzzle is being built
function seeded<T>(seed: string, make: () => T): T {
  let a = 0;
  for (const ch of seed) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
  const real = Math.random;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try { return make(); } finally { Math.random = real; }
}

export function useGame<T>(name: string, make: () => T, solved: (g: T) => boolean) {
  const [game, setGame] = useState<T | null>(null);
  const [day, setDay] = useState("");
  const [start, setStart] = useState(0);
  const [time, setTime] = useState(0);
  const [record, setRecord] = useState(0);
  const won = game !== null && solved(game);
  const storeKey = (d: string) => (d ? `${name}-daily-${d}` : `${name}-best`);

  function load(d: string) {
    setDay(d);
    setGame(d ? seeded(name + d, make) : make());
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

  useEffect(() => {
    if (!won || !start) return;
    const t = (Date.now() - start) / 1000;
    setTime(t);
    if (!record || (!day && t < record)) {
      setRecord(t);
      localStorage.setItem(storeKey(day), String(t));
    }
  }, [won]);

  function play(next: T) {
    setStart((s) => s || Date.now());
    setGame(next);
  }

  return { game, play, load, won, day, time, record };
}

type ShellProps = ReturnType<typeof useGame<any>> & { title: string; help: string; children: ReactNode };

const GAMES = ["circuit", "ripple", "balance", "thread"];
const TIPS: Record<string, string> = {
  circuit: "Start with the edges. A wire can never point outside the board.",
  ripple: "Tapping the same tile three times changes nothing. Order doesn't matter either.",
  balance: "Begin with the smallest and largest totals. They have the fewest options.",
  thread: "Check corners first. Each has only two ways in or out.",
};
const BOX = "rounded border border-zinc-700 bg-black/70 p-4";

export function Shell({ title, help, day, time, record, won, load, children }: ShellProps) {
  const [copied, setCopied] = useState(false);
  const [played, setPlayed] = useState(false);
  const [left, setLeft] = useState("");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const id = title.toLowerCase();

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setPlayed(false);
    if (!day || !signedIn) return;
    (async () => {
      const supabase = getSupabase();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase.from("scores").select("seconds")
        .eq("user_id", session.user.id).eq("game", id).eq("day", day);
      setPlayed(!!data?.length);
    })();
  }, [day, id, signedIn]);

  // countdown to the next daily puzzle (00:00 UTC)
  useEffect(() => {
    const tick = () => {
      const mins = Math.ceil((86400000 - (Date.now() % 86400000)) / 60000);
      setLeft(`${Math.floor(mins / 60)}h ${mins % 60}m`);
    };
    tick();
    const timer = setInterval(tick, 30000);
    return () => clearInterval(timer);
  }, []);

  const locked = day !== "" && !won && (record > 0 || played);

  const signIn = () =>
    getSupabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href },
    });

  async function share() {
    const text = `${title} ${day || "practice"}: solved in ${time.toFixed(1)} s\n${location.href}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="grid w-full items-start justify-center gap-4 lg:grid-cols-[15rem_24rem_15rem]">
      <main className="mx-auto max-w-sm p-4 text-center lg:order-2">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-sm text-zinc-500">{day ? `Daily puzzle · ${day}` : "Practice"}</p>
        <div className="my-3 flex justify-between rounded border border-zinc-500/40 px-4 py-2 font-mono">
          <span>⏱ {time.toFixed(1)} s</span>
          <span>🏆 {record ? `${record.toFixed(1)} s` : "—"}</span>
        </div>
        {signedIn === null ? (
          <p className="p-6">Loading…</p>
        ) : !signedIn ? (
          <div className="rounded border border-amber-500 p-6">
            <p className="mb-3">🔒 Sign in to play this puzzle.</p>
            <button className="rounded bg-amber-500 px-5 py-2 font-semibold text-black" onClick={signIn}>
              Sign in with Google
            </button>
          </div>
        ) : locked ? (
          <p className="rounded border border-amber-500 p-6">
            ✅ You&apos;ve solved today&apos;s puzzle. Try Practice, or come back tomorrow.
          </p>
        ) : (
          <div className="board">{children}</div>
        )}
        {signedIn && won && (
          <div className="pop my-4 rounded border border-amber-500 p-4">
            <p className="text-2xl font-bold">🎉 Solved in {time.toFixed(1)} s</p>
            <button className="mt-2 rounded bg-amber-500 px-6 py-2 font-semibold text-black" onClick={share}>
              {copied ? "Copied!" : "Share result"}
            </button>
          </div>
        )}
        <div className="mt-4 flex justify-center gap-2">
          <button className="rounded border px-4 py-2" onClick={() => load(today())}>
            Today&apos;s puzzle
          </button>
          <button className="rounded border px-4 py-2" onClick={() => load("")}>Practice</button>
        </div>
      </main>

      <aside className="mx-3 space-y-4 lg:order-1 lg:mx-0 lg:mt-6">
        <div className={BOX}>
          <h2 className="font-bold">How to play</h2>
          <p className="mt-2 text-sm">{help}</p>
        </div>
        <div className={BOX}>
          <h2 className="font-bold">💡 Tip</h2>
          <p className="mt-2 text-sm">{TIPS[id]}</p>
        </div>
        <div className={BOX}>
          <h2 className="font-bold">Next daily puzzle</h2>
          <p className="mt-2 font-mono text-2xl">{left}</p>
        </div>
      </aside>

      <aside className="mx-3 mb-6 space-y-4 lg:order-3 lg:mx-0 lg:mt-6">
        <div className={`${BOX} text-center [&>section]:mt-0`}>
          <Leaderboard game={id} day={day} time={time} won={won} />
          {!day && <p className="text-sm">Practice solves aren&apos;t ranked.</p>}
        </div>
        <div className={BOX}>
          <h2 className="font-bold">More puzzles</h2>
          {GAMES.filter((g) => g !== id).map((g) => (
            <Link key={g} href={`/${g}`} className="mt-2 block capitalize hover:text-amber-500">
              {g} →
            </Link>
          ))}
        </div>
      </aside>
    </div>
  );
}