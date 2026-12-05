# Temple Rush: task tracker

Status key: ✅ done · ⚠️ done with caveats · ⏳ outstanding

## Phase 1: Foundation ✅
- ✅ Next.js App Router project in JavaScript (TypeScript removed), Tailwind 4, ESLint, `@/*` alias
- ✅ Retro arcade design system: palette, pixel fonts (Press Start 2P / VT323 / Space Mono), pixel borders, CRT overlay, arcade buttons, inputs, reduced-motion support
- ✅ Header, footer, starfield, providers (`AppProvider`)

## Phase 2: Game engine ✅
- ✅ Phaser 3 set up for the App Router: created once, cleaned up on unmount, React ↔ Phaser event bus + HUD store
- ✅ Central tile config (`src/game/config/tiles.js`) with readable character legend
- ✅ Deterministic slide-until-blocked `GridMovement` (no mid-slide turning, buffered input, frame-rate independent)
- ✅ Keyboard (arrows/WASD/Space/P/Esc/R), swipe, optional on-screen D-pad, no page scrolling during play
- ✅ Scenes: Boot, Preload, Menu, ClassicGame, EndlessGame, GameOver
- ✅ Systems: Input, GridMovement, Maze, Level, Collision, Enemy/Trap, PowerUp, Score, Audio, Save
- ✅ Pausing on tab hide; the scene clock only runs while playing

## Phase 3: Content ✅
- ✅ 15 levels in 3 worlds (+ homepage demo level), separate data files
- ✅ Slide-graph solver (`MazeAnalyzer`): exit reachable, all items reachable, no soft-locks, shortest route
- ✅ Collectibles: coins, energy orbs, secret gems; power-ups: speed, shield, magnet, slow time, extra life
- ✅ Enemies: patrollers, chasers (BFS pathfinding + warning), Temple Guardian (shockwave pulses)
- ✅ Hazards: static spikes, timed spikes, lasers, crushing walls, saw blades, doors + switches, checkpoints
- ✅ Mask Pulse ability (spend energy orbs to stun enemies)
- ✅ Endless Escape: procedural chunks, rising Surge, ramping difficulty
  - Generator validation is conservative (it never relies on terrain not yet generated) and forbids full-height open columns, so every slide stays within two neighbouring chunks
  - Stress run: 150 seeds × 30 chunks gave 0 stuck runs and 0 unreachable items out of 59,425; 0.75% of chunks fall back to an open "sanctuary" chamber

## Phase 4: Website ✅
- ✅ Home: animated hero, PLAY NOW, live demo you can play, status indicators, features, worlds, leaderboard preview
- ✅ Game page: HUD (level, score, coins, timer, lives, energy, power-ups), pause, restart, sound, fullscreen, mode select, level-complete and game-over overlays with rewards
- ✅ Level select: worlds, lock state, stars, best score/time, par, difficulty, world progress
- ✅ Leaderboard: Endless/Classic, all-time/weekly/daily, per-level filter, empty and offline states (only real verified runs, no seeded entries)
- ✅ How to Play with pixel diagrams and a playable demo
- ✅ Profile: avatar, level/XP, stats, daily challenge + streak, achievements, mask shop/equip, best times, login/sign-up, guest nickname, audio settings
- ✅ About, Privacy, Terms, Credits, 404

## Phase 5: Backend ✅ / ⚠️
- ✅ Models: User, PlayerProgress, GameScore, Achievement, DailyChallenge
- ✅ Auth: scrypt password hashing, HMAC-signed httpOnly session cookie, signed guest id cookie
- ✅ Run tokens + server-side score recomputation and plausibility checks; runId is unique so a token can't be replayed
- ✅ Rate limiting: per IP (in memory) and per player (database)
- ✅ Progress, masks, achievements, daily challenge APIs; client-sent currency/XP is never trusted
- ✅ Guest → account migration of server-verified guest runs only
- ⚠️ **Not yet run against a real MongoDB.** No database was configured during development. The offline paths were verified (APIs return 503, the game falls back to local saves), and score verification rejected a fast-forwarded run, but register → login → submit → leaderboard has not been exercised end to end. Do this first once `MONGODB_URI` is set.

## Phase 6: Audio ✅
- ✅ Procedural SFX for every action, a chiptune theme per world, faster Endless theme
- ✅ Master/music/SFX volume and mute, saved locally; audio stays off until the player turns it on

## Phase 7: Quality ✅
- ✅ `npm test`: 61 tests (levels, generator, movement, scoring, progression, score verification, auth, validation)
- ✅ `npm run lint` is clean
- ✅ `npm run build` succeeds (25 routes)
- ✅ Browser-verified: movement, buffering, coin pickup, a full 1-1 clear with rewards and unlock, Endless climb and game over, every page renders

## Outstanding / known limitations ⏳
- ⏳ End-to-end test of the online flow against MongoDB Atlas (see Phase 5)
- ⚠️ Mobile layout reworked and checked at emulated sizes (375×812, 360×640, 780×360 landscape): compact one-row toolbar and HUD, full-screen menus/results on phones, D-pad only during a run, side-mounted D-pad in landscape with the site header hidden, canvas refits on rotation/resize
- ⏳ Real-device mobile testing (touch, swipe, D-pad, iOS Safari address bar). Only tested at emulated sizes.
- ⏳ 60 fps was not measured: the development preview pane throttles animation frames, so gameplay was checked by stepping the game loop manually
- ⏳ The per-IP rate limiter lives in memory per serverless instance. The per-player database limit is the real backstop. Use Redis/Upstash for a global IP limit if needed.
- ⏳ Rare Endless chunks take up to ~90 ms to generate (median is a few ms). Chunks are generated well ahead, but moving generation to a Web Worker would remove the occasional hitch.
- ⏳ No self-service account deletion or password reset yet (the privacy page says to contact the operator)
- ⏳ No moderation tools for usernames

## Assets
Nothing to replace: every sprite, tile, effect, sound and music track is produced in code
(`src/game/art/sprites.js`, `src/game/systems/AudioManager.js`). Fonts are Google Fonts under the
SIL Open Font License, served through `next/font`.
