# Temple Rush

An original pixel-art arcade maze game for the browser. Pick a direction and
you **slide until you hit a wall**. Grab treasure, dodge traps, outwit temple
guardians and escape the rising Surge.

- **Classic Adventure**: 15 handcrafted levels across 3 worlds (Lost Temple,
  Crystal Caverns, Shadow Sanctum). Every level is checked by a slide-graph
  solver: it can be completed, every item can be reached, and the player can
  never get stuck.
- **Endless Escape**: a procedurally generated climb. Every chunk is validated
  before you see it.
- Guest play with no sign-up, optional accounts, verified leaderboards (all-time,
  weekly, daily), XP and player levels, 6 cosmetic masks, 12 achievements,
  daily challenges with streaks.
- All art is drawn in code, all sound is synthesised with Web Audio, and all
  music is an original chiptune. No external game assets.

## Stack

Next.js 16 (App Router, JavaScript), React 19, Tailwind CSS 4, Framer Motion,
Lucide icons, Phaser 3, MongoDB Atlas + Mongoose. One Next.js app; the API is
built from Route Handlers.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

With no `MONGODB_URI` set, the game still runs completely: progress is saved
in the browser and online features show as offline.

| Script          | What it does                                     |
| --------------- | ------------------------------------------------ |
| `npm run dev`   | Development server                               |
| `npm run build` | Production build                                 |
| `npm start`     | Serve the production build                       |
| `npm run lint`  | ESLint                                           |
| `npm test`      | Node test runner (levels, generator, movement, scoring, progression, score verification, auth, validation) |
| `node scripts/level-report.mjs` | Prints the solver report and reachability overlay for every level |

## Environment variables

| Name          | Required        | Notes |
| ------------- | --------------- | ----- |
| `MONGODB_URI` | for online play | MongoDB Atlas connection string. Server-only, never sent to the client. |
| `MONGODB_DB`  | no              | Database name, default `temple-rush`. |
| `AUTH_SECRET` | in production   | 32+ random characters. Signs the session, guest and run tokens. The app refuses to sign tokens in production without it. |

## Deploying to Vercel

1. Create a MongoDB Atlas cluster and a database user. Under Network Access,
   allow Vercel (for example `0.0.0.0/0` with a strong password, or Atlas's
   Vercel integration).
2. Import the repository into Vercel (framework preset: Next.js).
3. Add `MONGODB_URI`, `MONGODB_DB` and `AUTH_SECRET` under Project → Settings →
   Environment Variables.
4. Redeploy (environment variables only apply to new deployments). `GET /api/health` should show `"online": true, "auth": "ok"`. If `auth` is `"missing"` or `"too_short"`, the secret isn't reaching that deployment.

Indexes are created by Mongoose on first use. In large deployments, create
them ahead of time and set `autoIndex` off.

## Architecture

```
src/
  app/                 pages + /api route handlers
  components/          arcade UI kit, home, game UI, profile/leaderboard
  game/
    config/            tiles (central tile ids), game constants, masks, achievements, daily challenges
    levels/            readable level maps (world1-3, demo) + parser
    art/               procedural pixel art shared by Phaser and React
    entities/          Player, Enemy (patroller/chaser/guardian), Hazard, Collectible, ExitPortal
    systems/           GridMovement, InputManager, MazeManager, MazeAnalyzer, MazeGenerator,
                       LevelManager, CollisionManager, EnemyManager, PowerUpManager,
                       ScoreManager, AudioManager, SaveManager, scoring, progression
    scenes/            Boot, Preload, Menu, ClassicGame, EndlessGame, GameOver
    createGame.js      creates the Phaser game and connects it to React (event bus + HUD store)
  lib/                 db connection, auth, validation, rate limit, score verification
  models/              User, PlayerProgress, GameScore, Achievement, DailyChallenge
tests/                 node:test suites
scripts/               level report and level repair helpers
```

### Score integrity

1. `POST /api/runs` issues a signed run token (mode, level, player, start time).
2. When the run ends, the client sends a summary with the token to `POST /api/scores`.
3. The server checks the token belongs to the caller. It rejects game time
   longer than the real time since the token was issued, completions faster
   than the level's shortest route allows, more collectibles than the level
   holds, and Endless climbs faster than the maximum slide speed or longer
   than the Surge schedule permits.
4. The score, stars, XP, coins and unlocks are **recomputed on the server**.
   Client totals are ignored. Each run token can be used only once (unique
   `runId`). Submissions are rate-limited per IP and per player.

Guest runs are stored against a signed guest cookie. On sign-up, only guest
runs that passed server verification move to the new account.
