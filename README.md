# Girly Devil

A cute platform game that wants to trick you. The floor drops, the door moves, and the level remembers what you did last time.

- Plain JavaScript with Canvas for the platform levels and three.js for the 3D rooms
- Forgiving jumps: coyote time and jump buffering
- Leaderboards with ghost replays of the best run (Supabase, protected by row-level security; the database checks each time against its recording)

## Run it
```bash
npm install
cp .env.example .env   # Supabase keys, needed for accounts and leaderboards
npm run dev
npm run test:smoke     # browser test
npm run test:leaderboard   # the leaderboard rules (needs TEST_DATABASE_URL, a throwaway PostgreSQL)
```

Levels are text maps in `src/levels.js`. Physics, traps and drawing are in `src/game.js`.
