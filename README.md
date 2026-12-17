# Girly Devil

A cute platform game that wants to trick you. The floor drops, the door moves, and the level remembers what you did last time.

- 130 story levels in 13 realms, plus trials, a daily level and three first-person modes in 3D
- Easy, medium and hard, on a keyboard or with touch buttons on a phone
- Plain JavaScript with Canvas for the platform levels and three.js for the 3D rooms
- Forgiving jumps: coyote time and jump buffering
- Leaderboards with ghost replays of the best run (Supabase, protected by row-level security; the database checks each time against its recording)

## Screenshots

<p align="center">
  <img src="docs/screenshots/menu-laptop.webp" width="88%" alt="The menu on a laptop" />
</p>

<p align="center">
  <img src="docs/screenshots/level-laptop.webp" width="88%" alt="A story level on a laptop" />
</p>

<p align="center">
  <img src="docs/screenshots/labyrinth-laptop.webp" width="88%" alt="The Labyrinth, in 3D on a laptop" />
</p>

On a phone: the menus fit the phone held upright, and levels are played sideways, full screen, with touch controls.

<p align="center">
  <img src="docs/screenshots/menu-phone.webp" width="27%" alt="The menu on a phone held upright" />
  &nbsp;
  <img src="docs/screenshots/map-phone.webp" width="27%" alt="The map of the story, running down the phone" />
</p>

<p align="center">
  <img src="docs/screenshots/level-phone.webp" width="70%" alt="A level on a phone held sideways, with the touch controls" />
</p>

## Run it
```bash
npm install
cp .env.example .env   # Supabase keys, needed for accounts and leaderboards
npm run dev
npm run test:smoke     # browser test
npm run test:leaderboard   # the leaderboard rules (needs TEST_DATABASE_URL, a throwaway PostgreSQL)
```

Levels are text maps in `src/levels.js`. Physics, traps and drawing are in `src/game.js`.
