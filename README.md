# Puzzle Lab

Daily logic puzzles with leaderboards, streaks and a solver-based hint.

**Live:** https://puzzle-lab-lac.vercel.app

## Features
- Four generated puzzles: Circuit, Ripple, Balance and Thread
- Daily challenge and unlimited practice
- Google sign-in, daily leaderboards, streaks and profiles
- Thread hints using search and constraint reasoning

## Built with
Next.js, TypeScript, Tailwind CSS, Supabase and Vercel

## Run locally
1. Run `npm install`.
2. Create `.env.local` with:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```
3. Run `npm run dev` and open http://localhost:3000.

Sign-in and leaderboards also need your own Supabase database and Google sign-in set up.

## Known limitations
Puzzle solutions are not yet verified on the server.
