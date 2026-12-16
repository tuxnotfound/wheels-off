# Wheels Off: skate slice

A Three.js + react-three-fiber skateboarding game in an anime look: a kid skates through
an endless small Japanese town, carving down streets, taking corners and ollieing over
road junk. The town is painted 2D art (facades, props, obstacles) mapped onto simple 3D
shapes, and the character is a VRM model made in VRoid Studio. **See [ART.md](ART.md) for how
the art and the character are made and replaced.**

## Landing page

The game opens on a landing page over the attract ride: the kid cruises the town on their own,
carving and throwing ollies and kickflips, with the camera drifting around the front of them.
It shows the title, the two modes, the keys, and the hi-scores going round on a marquee, over
PRESS SPACE TO START. Space (or any key) rolls off in arcade (**F** in free roam), or click a mode; the page clears away as the camera
swings round behind the kid into the chase. **R** opens the hi-scores from there, **M** the music.
Keys that leave or move around the page (Cmd, Ctrl, Alt, Shift, Tab, Esc) never start the ride.
On a phone or tablet (a touch screen with no mouse) the modes are tapped and the keys row is
left out; on a narrow screen (a phone held upright) or a short one (on its side) the mode cards
show their names only. Upright, the chase camera sits closer and lower (`CHASE_TALL` in
`GameCanvas.tsx`), so the kid reads big on a narrow screen and rides above the slider.

## Controls

- **Speed takes care of itself** (since 2026-10-26): once you ride, the kid gets going from 0 to
  top speed on their own (4.5 m/s², top speed in about 3.8 s) and holds it. Nothing pushes or
  brakes; W and S do nothing. A wipeout, or a missed turn in the time trial, brings the kid to a
  stop, and they get going again. The attract ride under the landing page still cruises.
- **On a phone, held upright** (`src/game/TouchControls.tsx`): a slider along the bottom, as
  wide as the street. Its knob is the kid: drawn right under them every frame, through the camera
  as it is and the lens, through corners and wipeouts too. On a touch screen the chase camera
  follows only part of the kid's line across the street (`lane.f` in `GameCanvas.tsx`, about 40%
  upright), just enough that a main street's lane fits the screen, so the kid rides across the
  screen. An alley's slider is shorter than a main street's. The thumb sets the line the kid
  rides to, and the knob follows the kid there at their own carve speed, so it trails a quick
  thumb. The line stays when the thumb lifts, so the kid holds it until the thumb moves it (a
  corner or a wipeout can push them off; they ride back). A thumb held in the slider's outer
  tenth or past its end turns into that side street. Lifting the thumb and landing it again
  within 0.6 s is an ollie, twice quickly a kickflip; that landing doesn't move the line. A
  second finger's tap ollies too. The slider claims its touches, so iOS raises no magnifier,
  and it stays, hidden, under a card while a thumb is still down. The HUD's
  pause and music chips sit just above it and take taps, and every card has buttons where the
  keyboard has keys (roll on, back, sign, skip, go again), pinned to the bottom of the screen
  while a tall card scrolls, and deaf to taps for its first 0.5 s.
- **A / D** (or ←/→) carve across the lane. Hold toward a side street as you reach an
  intersection to turn into it (arrows at the bottom show which turns exist).
- **Space** ollie, twice quickly to kickflip. Only tricks over obstacles score: each clear
  adds the combo (an ollie over the third obstacle in a row scores 3, a kickflip double), and
  the points pop up in gold over the trick's name. A kickflip over nothing scores nothing.
  Hitting an obstacle is a wipeout (the word varies: BAILED!, SLAMMED!, ATE IT! and more)
  that ends the run: score and combo go back to 0. A run starts on quieter streets: 40% of
  the obstacles at first, all of them about a minute in (1 km), and quiet again after each
  wipeout, once the blocks already in view pass (`src/game/ramp.ts`). FULL SPEED! pops up when the speedster
  clock starts (above 58 km/h), unless a streak broke less than 5 s before.
- **P** pause: the pause card, with how to play and the top of each leaderboard, of all time
  and this week (P to play on); below it, the other two modes to try, as smaller copies
  of the landing page's cards with their keys (A arcade, F free roam, T time trial), which can
  also be clicked. The P and M chips in the corner show both keys during the ride. **R** high scores: both leaderboards in full, from anywhere,
  this week's first (← → or A D switch to all time; R to go back, P to ride). A run that
  makes a leaderboard asks for a name 1.5 s after the wipeout, once WIPEOUT has played: Enter
  signs it (as John Doe when blank), the skip button skips it and the run goes on no board. The same card offers the run to share: a post on X with
  the line and the link filled in, or the same copied for anywhere else.
- **M** music on or off (remembered in this browser). Before the first key press or click the
  browser keeps it silent, so M then starts it rather than turning it off.
- **F** free roam: the same endless town with no obstacles and no scores. F on the landing page
  rolls off in free roam; F on the pause screen rolls on in the other mode. Leaving arcade for
  free roam ends the run, as a wipeout does. F mid-ride does nothing.
- **T** time trial: this week's course, 600 m through the week's town to a checkered finish,
  against the clock: straights of 2 to 4 blocks, each ending in a turn into a side street that
  a big arrow on that side of the screen (TURN LEFT, TURN RIGHT) shows about 2.4 s out. Along the course every other side street is built over, so its
  turns are the only ones there. Past each one, three rows
  of barriers close the road ahead, so riding straight on ends in the wall, "MISSED THE TURN!",
  and a respawn 25 m before the turn at cruising speed (the clock runs on). A countdown, then
  GO; a wipeout only costs speed. T mid-ride goes back to the start line, as does the restart
  chip in the corner (it can be clicked, and never takes the keyboard's focus). At the
  finish, a time that makes the week's top 10 asks for a name (Enter signs, the skip button skips), with
  the run to share. A gold ghost rides along: the fastest run you know of this week, the
  board's leader or your own best if it's faster (a best you didn't sign). G turns it off and
  on (remembered in this browser; the ghost chip in the corner too). On the pause card, A, F and T switch between the three modes.

## How it's built

- **`src/game/sim.ts`**: the skate sim as plain mutable state, stepped once per frame with
  no React. It rides street centerlines plus a lateral carve. Turns follow a true
  quarter-circle arc through the intersection, so position and heading never snap. The arc
  swings wide enough to clear the curb. It also handles ollie physics (buffered jump),
  obstacle clear/hit, and scoring.
- **`src/game/GameCanvas.tsx`**: canvas, lights, and a camera anchor that trails the skater's
  position and heading on damped springs. The world is moved and rotated so the anchor sits
  at the origin, and the chase camera widens with speed and rolls into carves. Before anyone
  takes over, the camera holds the landing shot: low in front of the kid, drifting from side to
  side, kept over the road, and on a wide screen aimed so the kid rides right of the title. It
  renders three blocks behind (`BEHIND_LANDING`) instead of one, since it looks back down the
  street. Taking over swings it round the kid, on the side of the street with more room, into
  the chase in 1.5 s. Frames come from `FrameLoop` and `pacer.ts`: every display refresh up
  to 144 Hz, every other one on a 240 Hz screen, and none while the game is paused, when the
  last frame stays on screen.
- **`src/game/autopilot.ts`**: the attract ride behind the landing page. It drives the same
  input as the keyboard: straight down the first street (no carving near an intersection, so it
  never turns), a carve every few seconds, and an ollie or a kickflip every 3.5 to 7.5 s. The
  ride counts no ad impressions and pops no toasts.
- **`src/game/records.ts`**: personal records, kept in `localStorage` across sessions: the
  best run score, and the longest unbroken time at full speed, above 58 km/h (the sim
  counts the live streak). The HUD shows each record, with a trophy, under its live value.
  While a run is beating a record, the record follows the live value in red, with a pulsing
  flame by the live value. A run lasts until a wipeout, and that is when its records are
  set: 1.5 s after the wipeout (`WIPEOUT_HOLD`), the trophies pop and a "NEW RECORD!" banner with the values drops in at the top. A
  first run, with no record yet, beats nothing. Open `/?reset-records` to start over (it
  clears the records, this browser's copy of the leaderboards, the remembered name and the
  music setting).
- **`src/game/leaderboard.ts`**: the arcade high score tables, top 10 by run score
  ("trickster") and by time at full speed ("speedster"), shared by every player through the
  API below. Each is kept twice: of all time, and of this week, which starts empty every
  Monday at 00:00 UTC (weeks named the ISO way, 2026-W42, by `weekOf` in
  `shared/leaderboard.ts`). The browser keeps the last copy it saw (`localStorage`), so the
  game opens on it and plays on without the API, signing runs into that copy. A browser that
  has never reached the API starts from the default table: TUX on top of both (200 points,
  1:32.0), then made-up locals, and an empty week. Each all-time table's top entry is the
  world record (WR), shown under the PR in the HUD with a crown; a run beating it shows as YOU
  with a blue flame. The boards are fetched at load, at each wipeout and when a card opens, at
  most once a minute.
- **`worker/`, `migrations/`, `shared/`**: the API, a Cloudflare Worker on D1 (SQLite), run
  only for `/api/*`. GET `/api/leaderboard` returns both top 10s of all time (`boards`) and of
  this week (`week`, with its `id`); POST signs a run (`{ name, score, streak }`) and returns
  them. A run is one row in `runs`, signed into the week it reaches the API in (`week`), and
  each board is the top 10 rows by one column, of all time or of this week. The default table
  belongs to no week. Scores come from the client, so the API only turns away the
  absurd (over 1,000,000 points or an hour at full speed), names that break the rules, and
  more than 60 runs an hour from one address. `shared/leaderboard.ts` holds the name rules
  both sides apply: letters, digits, spaces and `.-_!?'`, up to 12, with a word filter. The
  name entry asks for another name when the filter turns one away. `/api/trial`
  (`worker/trial.ts`, the `trials` table) keeps the time trial's week: GET returns the 10
  fastest times and the fastest run's ghost; POST signs a time with its ghost, which has to
  back it up (`checkTrial` in `shared/trial.ts`): start on the line, get going no faster than
  the measured start, cover no more ground in any 3 s than top speed allows (carving across the
  street can't add to that, its width caps it), and ride the course's length, with a respawn's
  jump back never counted as progress. That floors a forged ghost at the measured start and top
  speed all the way, about 36 s; a bot that clears every obstacle and makes every turn rode
  38.8 s on 2026-W42's course. The check doesn't know the obstacles or the turns.
- **`src/game/plays.ts`, `worker/play.ts`, `shared/play.ts`**: the play tracker, one row in
  `plays` per page visit that rides. The visit gets a random session id, in memory only, when
  the landing page is left; POST `/api/play` makes its row then and raises its counts after each
  run (an arcade run ended, a time trial finished), every minute of riding, and when the page is
  hidden or closed (`sendBeacon`). The row holds where the visit came from (the link's `?ref`,
  else the referring site, else `direct`; the ref is then taken out of the address bar), the
  runs, the seconds ridden (pauses left out), the week and the day. A player is the salted
  address hash the rate limits already use, so nothing is stored in the browser for it. One
  address opens at most 30 sessions an hour. The weekly reads are under Deploy, Plays.
- **`src/game/course.ts`**: the time trial's course, laid out from the week's seed: legs of 2
  to 4 blocks, each turning at the first intersection with a side street (a side picked by the
  seed, the other if it has none), until 600 m; the last straight at least 2 blocks. It tells
  the street generator the course's turns (`branchOpen` in `streetGen.ts`: on a course street,
  in the time trial, only the course's own side street opens; the others are built over in the
  block plans, left out of the drawn side streets, and can't be turned into) and the walls past
  each turn (`obstaclesFor` adds them to a block's obstacles, on the course only),
  and tells the trial where the kid is along it, when they missed a turn and where they go back.
- **`src/game/trial.ts`, `src/world/TrialView.tsx`, `shared/trial.ts`**: the time trial. The
  kid waits on the start line (`resetToStart` in the sim) through a 3 s countdown; from GO the
  run is recorded as a ghost, the kid's world position every 0.1 s of sim time (interpolated
  between frames, a respawn marked), until the clock stops on the frame the finish line is
  crossed. Times are sim time,
  so frame rate doesn't change them: the same push-held run on the first, straight course came
  out at 27.81 to 27.83 s at 45, 98 and 121 fps. Your best of the week and its ghost stay in `localStorage`; the week's
  board and the fastest run's ghost come from `/api/trial`; the faster of the two rides along. A ghost is the kid's own
  silhouette (`src/world/silhouette.ts`): the character and board as they stand on the start
  line, frozen once per session into one static mesh, drawn see-through in one flat layer
  (a depth-only pass first), bent with the world's curve. It hides through the countdown, then
  never hides: whole while ahead, faint once level with the kid or behind. The acceleration starts
  at GO, from a standstill, the same for everyone (automatic speed); measured frame by frame it
  stays under the check's start ceiling at every second (2.27 m at 1 s against 2.88).
- **Challenge links** (`challengeLink` and `useChallenge` in `src/game/trial.ts`,
  `worker/challenge.ts`, the `challenges` table): sharing a finished time trial run, on the
  board or not, puts it up once (POST `/api/challenge`, checked as the board checks a run, at
  most 20 an hour from one address) and shares `/?c=<id>&ref=challenge` in place of the game's
  link. The X tab opens inside the click and goes to X once the link is back; "copy" hands the
  clipboard a `ClipboardItem` still waiting on the link, which Safari asks for. A failed upload
  shares the plain link. A visit by such a link (GET `/api/challenge?id=`) gets a banner on the
  landing page with whose run it is and its time, "PRESS T TO TAKE THE CHALLENGE", and races that
  run's ghost in place of the fastest one, with a VS line in the trial's HUD. A challenge from a
  past week gets a note instead, since the course has changed. `?c` leaves the address bar.
  The table comes with `0006_challenges.sql`, applied like the others (Deploy) before the push.
- **`src/game/TouchControls.tsx`, `src/player/touch.ts`**: the ride on a touch screen. `touchDevice`
  is the same `(hover: none) and (pointer: coarse)` query the styles use. The controls feed the
  same `input` as the keys (`touchSteer` and `jumpPress` in `src/player/input.ts`), so the sim
  doesn't know which drove it; `sliderTick` steers toward the thumb's line each frame, and
  `laneOnScreen` (`GameCanvas.tsx`), once the camera is set, moves the slider and the knob. Only the keys' steer (`input.turnX`) asks to turn into a side street: a thumb's steer
  is fractional and only corrects the line, so the slider asks at its ends (`askTurn`). They sit over the canvas and under the HUD, and go while a
  card covers the ride. On a touch screen the renderer starts without supersampling, at the
  screen's own resolution (capped at 2x), for a phone's GPU.
- **`src/game/mode.ts`**: the mode: arcade, free roam or the time trial. In free roam the sim skips obstacles,
  scores nothing and counts no full speed time, and the HUD shows the speed alone. The attract
  ride runs under the same rules, whichever mode the player then picks. Blocks laid
  out during free roam keep no obstacles for good, so back in arcade none drops in right in
  front of the rider: they return with the blocks that rise over the horizon.
- **`src/game/arcadeStore.ts`, `Arcade.tsx`**: the landing page, then the cards over the ride,
  all in the title card's look, with scores and names in arcade type (Press Start 2P). The
  pause card (P) shows the top of each leaderboard, of all time and this week; the hi-scores
  card (R) shows both in full, with your PRs, this week's or of all time; the landing page's
  marquee leads with this week's leaders. The HUD
  panels are labelled with the board they feed (TRICKSTER, SPEEDSTER). Pause and the name entry hold the sim still and take the
  keyboard from it (`input.blocked`). A run that makes a table gets the name entry instead
  of the PR banner, with where it places this week and of all time and the run to share
  (`shareLine`: its best place and a dare, posted on X through the intent link or copied); a
  world record or the week's first place gets a burst (rays, flash, stars) behind it.
- **`src/audio/`**: the music, with no audio files. `lofi.ts` composes lo-fi hip hop live in
  Web Audio: each tune picks a key, a tempo and a loop of four jazz chords, played on an FM
  electric piano over a boom-bap beat and a bass that follows the kick. A tune runs 32 bars
  (keys-only intro, melody in the second half, a breakdown without drums), then the next one
  starts in another key. A tape (pitch wobble, soft saturation) and vinyl crackle give the lo-fi
  sound. `music.ts` starts it on the first key press or click (browsers allow sound only after
  one), turns it off and on with M, muffles it under the landing page and the cards, and
  stops it while the tab is hidden.
- **`src/art/art.ts`**: the art pipeline. It loads `public/art/manifest.json`, preloads
  every image before the game boots, and provides unlit painted materials (the art carries
  its own shading) plus a shadow-pass material that respects cut-out silhouettes.
- **`src/world/streetGen.ts`**: the town as a deterministic function of street seeds:
  side-streets, lots picked from the building art that fits, walls and trees for the gaps,
  sidewalk props, obstacles, street names. Every street grows from the start street, whose
  seed (`START_SEED`) comes from the week, so the town changes every Monday with the weekly
  boards and everyone rides the same one all week.
- **`src/ads/`**: advertising. Slots (rooftop billboards, over-street banners, wall posters,
  nobori flags, van sides) are filled from `public/art/ads.json`, and impressions are
  counted and dispatched as `wheelsoff:ad-impression` events. **See [ADS.md](ADS.md).**
- **`src/world/vehicles.tsx`**: parked kei trucks, kei cars, delivery vans (with ad sides),
  scooters and bicycles. Rounded toon bodies, detailed down to yellow kei plates; the cars are
  painted when the manifest has art for them, and the scooter and the bicycle are in
  `src/world/bikes.tsx`.
- **`src/world/Tree3D.tsx`**: 3D sakura (and green) trees, with toon-shaded branches under
  a canopy of camera-facing, sun-lit blossom clusters. Three shared shapes, so any number of
  trees costs three geometries.
- **`src/world/Block.tsx`, `painted.tsx`, `parts.tsx`, `ObstacleView.tsx`**: one memoized
  component per street block (keyed `seed:k`). Only new blocks mount and nothing
  re-renders. Each building is its painted front as a cut-out card plus a plain 3D body
  behind it. Props and obstacles are cards or crossed cards. Road, sidewalks, paint, poles
  and wires stay 3D. Once a block mounts, `bake.ts` merges its static parts into a few meshes:
  one for every plain toon part, its color moved into the vertices, and one per textured
  material, so a block is a few draw calls instead of a hundred. Obstacles (each merged on its
  own, since a hit knocks it flying), nobori flags and ad faces are marked `LIVE` and stay apart.
- **`src/look/`**: the look.
  - Cel shading: `gradientMap.ts` is a hard two-tone ramp (lit or shade, no gradient).
    Shade gets no direct light, so a cool tinted ambient alone colors it. One sun casts
    shadows, and its shadow frustum follows the view (`Lights` in `GameCanvas.tsx`).
  - `materials.ts` holds the toon materials plus a vertex patch that bends the world into a
    small planet. `curvedDepth` applies the same bend in the shadow pass.
  - `textures.ts` draws the 止まれ road text and overpass sign on canvas.
  - `timeOfDay.ts` is the one palette for the time of day (golden hour): sun direction and
    color, tinted shade, sky, fog, and the color grade. `Sky.tsx` paints the sky from it.
  - `Petals.tsx` is the falling sakura: 900 petals in one draw call, animated entirely in
    the vertex shader and wrapped in a box that follows the camera anchor.
  - `PostFX.tsx` is one full-screen pass for the fisheye lens, the ink lines (from depth
    discontinuities and color steps), the golden-hour grade and the vignette. The scene is
    rendered supersampled (up to 1.75x, within a pixel budget), with no MSAA, and filtered
    down here, and ink weight tapers with distance so far objects stay clean. On a machine that
    can't hold the frame rate, quality steps down: the supersampling first, then the
    resolution, to 1x on a high-DPI screen (0.75x on a 1x one). The canvas follows the
    screen's pixel ratio when the window moves to another screen.
- **`src/player/`**: the skater.
  - `pose.ts` turns the sim into one pose per frame (including an occasional kick while
    coasting with no keys held) (sideways stance, push cycle, carve
    lean, ollie tuck and board pop, landing squash, wipeout wobble).
  - `Skater.tsx` places the board and hands the pose to a rider.
  - `VrmRider.tsx` retargets the pose onto a VRM's humanoid bones and runs its spring
    bones. `ProceduralRider.tsx` is the code-built fallback kid.
- **`scripts/make-placeholders.mjs`**: regenerates the placeholder SVG art and manifest.
  **`scripts/make-ads.mjs`** regenerates the placeholder ad campaign (all brands fictional).

## Run

Vite 8 needs Node `^20.19` or `>=22.12`; `.nvmrc` pins Node 22 (your global Node is untouched).

```bash
nvm use 22          # one-time: nvm install 22
npm install
npm run dev -- --port 5180   # (5173 may be taken by another project)
```

```bash
npm run typecheck   # tsc -b --noEmit
npm run build       # tsc -b && vite build
```

The leaderboard API runs next to it under wrangler, which Vite proxies `/api` to. Without
it the game plays on its own copy of the boards (and Vite logs a proxy error per fetch).

```bash
cp .dev.vars.example .dev.vars   # once: the local IP_SALT
npm run db:migrate               # once, and after each new migration: a local D1 in .wrangler/
npm run build && npm run api     # the API on 8788 (it also serves dist)
```

In dev, `window.__sim` exposes the live sim state for poking at from the console, and
`/?week=2026-W43` opens another week's town (the boards stay this week's).

`public/preview.jpg` is the link preview the page's head points X, WhatsApp and Discord to
(Open Graph tags, a large image card). It is a 1200×630 headless screenshot of the landing page
on `/?week=2026-W50` (the cherry tree town), with `.landing__go`, `.landing__chips`,
`.landing__start` and `.marquee` hidden so only the title stays over the ride.
For search engines the head carries a canonical link to the bare URL, so `?ref=` links count
as one page, next to `public/robots.txt` and a one-page `public/sitemap.xml`. Shared runs link
to `/?ref=share`. `/tt` redirects to `/?ref=tiktok`, the address typed off TikTok clips, where no
link can be clicked (`SHORT` in `worker/index.ts`).
Open `/?vrm=<file under public/art/>` to try a VRM character without editing the manifest.

## Deploy

The game runs on a Cloudflare Worker, `wheels-off` (`wrangler.toml`): the built game in `dist`
as static assets, and `worker/` for `/api/*` and the short addresses. Workers Builds deploys it from GitHub on
each push to `main`, with `npm run build` as the build command and `npx wrangler deploy` as
the deploy command (both in the Worker's build settings in the dashboard). It is live at
https://playwheelsoff.com, a custom domain in `wrangler.toml`; workers.dev is off.

The leaderboard database, set up once (done 2026-10-08):

1. `npx wrangler login`
2. `npx wrangler d1 create wheels-off --location weur`, then its id in `wrangler.toml`.
3. `npx wrangler d1 migrations apply wheels-off --remote`: the `runs` table and the default
   table. Run it again after each new migration, before the push that needs it
   (`0004_trials.sql`, the time trial's table, before the time trial ships; `0005_plays.sql`,
   the play tracker's table, before it ships).
4. `openssl rand -hex 32 | npx wrangler secret put IP_SALT`. Without it the API signs runs
   with no rate limit and logs a warning.

Builds of other branches upload preview versions bound to the same database, so a run played
on a preview signs onto the real boards.

### Leaderboards: moderation

Hide a run, and it drops off both boards; the next run in line moves up.

```bash
npx wrangler d1 execute wheels-off --remote --command "SELECT id, name, score, streak, created_at FROM runs WHERE seeded = 0 ORDER BY id DESC LIMIT 20"
npx wrangler d1 execute wheels-off --remote --command "UPDATE runs SET hidden = 1 WHERE id = 42"
```

`UPDATE runs SET hidden = 1 WHERE seeded = 1` retires the default table once real runs fill
the boards.

### Leaderboards: past weeks and months

A week's runs stay in `runs` after its boards start over, so any week or month reads back.
The top of a week, and the best run of each month:

```bash
npx wrangler d1 execute wheels-off --remote --command "SELECT name, score, streak FROM runs WHERE hidden = 0 AND week = '2026-W42' ORDER BY score DESC LIMIT 10"
npx wrangler d1 execute wheels-off --remote --command "SELECT substr(created_at, 1, 7) AS month, name, max(score) AS score FROM runs WHERE hidden = 0 AND seeded = 0 GROUP BY month"
```

### Plays: who rides, from where, and who comes back

`plays` holds one row per page visit that rides (`src/game/plays.ts`). A player is an
`ip_hash`, so the counts are close, not exact: a home address that changes looks like a new
player, and a shared network counts as one. My own rides count as source `me` once a browser is
marked: open `https://playwheelsoff.com/?me=1` once in each browser I play in (`?me=0` unmarks
it, and `?reset-records` clears the mark with the rest). The queries below leave `me` out. The
itch.io frame can't be marked this way, so my rides there still count as `itch`. The week's visits by source, with players, runs,
the average ride and the long sessions (3 minutes or more):

```bash
npx wrangler d1 execute wheels-off --remote --command "SELECT source, count(*) AS sessions, count(DISTINCT ip_hash) AS players, sum(runs) AS runs, round(avg(seconds)) AS avg_seconds, sum(seconds >= 180) AS long_sessions FROM plays WHERE week = '2026-W43' AND source != 'me' GROUP BY source ORDER BY players DESC"
```

Returning players by the week they first rode: new players, and how many rode again on
another day within 14 days of their first (the last two weeks are still filling in), with the
source of their first visit:

```bash
npx wrangler d1 execute wheels-off --remote --command "WITH first AS (SELECT ip_hash, min(day) AS day, min(week) AS week, (SELECT source FROM plays q WHERE q.ip_hash = p.ip_hash ORDER BY created_at LIMIT 1) AS source FROM plays p WHERE ip_hash IS NOT NULL AND source != 'me' GROUP BY ip_hash), days AS (SELECT f.ip_hash, f.week, f.source, count(DISTINCT p.day) AS n FROM first f JOIN plays p ON p.ip_hash = f.ip_hash AND p.source != 'me' AND p.day <= date(f.day, '+14 days') GROUP BY f.ip_hash) SELECT week, source, count(*) AS new_players, sum(n >= 2) AS came_back FROM days GROUP BY week, source ORDER BY week, new_players DESC"
```

### Portals: the itch.io and CrazyGames builds

`npm run build:itch` builds the game for itch.io into `dist-itch` and packs
`wheels-off-itch.zip` (`scripts/portal-zip.mjs`), the file to upload as an HTML game played in
the browser. `npm run build:crazygames` does the same for CrazyGames (`dist-crazygames`,
`wheels-off-crazygames.zip`), for its Basic Launch, which needs no SDK. That build has no share
buttons: CrazyGames allows no in-game link to a playable web version of a game, and the shared
links open playwheelsoff.com (`SHARE_LINKS` in `src/site.ts`). Nor has it the town's "YOUR AD
HERE" signs, since CrazyGames allows no outside ads in a Basic Launch (`AD_SPACE_SIGNS`). Its
privacy link stays, which CrazyGames allows. A portal runs the game in its frame, on its own host and in a subfolder, so:

- Every file loads by a relative path: Vite's base is `./`, the code goes through `asset()` in
  `src/site.ts`, and `public/fonts/fonts.css` points at its files relatively. Absolute paths
  (`/art/...`) would miss the subfolder. The same build runs on playwheelsoff.com.
- With `VITE_PORTAL=itch`, the API, the privacy chip and every shared link point back at
  playwheelsoff.com (`api()` and `SITE` in `src/site.ts`), and the play tracker records the
  visit's source as `itch`.
- The Worker answers itch.io's game host (`https://html-classic.itch.zone`, and any `itch.zone`
  host, as itch.io's staff suggest) and any `crazygames.com` host with CORS headers on `/api/*`,
  and turns other origins' preflights away (`worker/cors.ts`). Play counts post as plain text, so they need no preflight.
- The zip leaves out the local test model, source maps, the privacy page, `robots.txt` and the
  sitemap, and the script stops if the build breaks itch.io's rules (absolute paths in
  `index.html`, over 1,000 files, over 500 MB, a file over 200 MB). On 2026-10-16: 182 files,
  10 MB, 5 MB zipped.

To try a portal build locally, from another origin and a subfolder as itch.io serves it:

```bash
VITE_PORTAL=itch VITE_SITE=http://localhost:8788 npx vite build --outDir /tmp/itchroot/html/1 --emptyOutDir
npm run build && npx wrangler dev --port 8788 --var CORS_ORIGINS:http://localhost:8800
cd /tmp/itchroot && python3 -m http.server 8800   # then open http://localhost:8800/html/1/index.html
```

`npm run media:crazygames` makes CrazyGames' covers and preview videos in `preview-media/`
(`scripts/preview-media.mjs`, about 6 minutes): two silent 18 s videos, 1920x1080 and 1080x1620
(the phone layout), each opening on its cover, the title over the attract ride, then arcade at
top speed; and the covers, those first frames and an 800x800 one. It runs the game on a dev server
built as the CrazyGames one, with the API on a dead address so no test run reaches the boards or
the tracker. Frames are drawn on a virtual clock (`scripts/virtual-clock.js`), so the video stays
smooth however slowly they render, and a script rides, jumping every obstacle in its line; a take
with a wipeout is ridden again. It needs ffmpeg (`brew install ffmpeg`) and Playwright's Chromium
(`npx playwright-core install chromium`).

`npm run shots -- <label>` shoots the same moments of the same ride every time, for judging a
change to the look: the landing, three arcade frames at top speed, one just after a landing, and
a phone held upright, in `art-shots/<label>/` (`scripts/art-shots.mjs`, about 30 s). The clock is
virtual from the page's first script and `Math.random` is seeded, so nothing depends on how fast
the page loads. Shoot `before` first; any other label then also writes `art-shots/compare-<label>/`,
before over after. A second argument goes on the game's address, such as `'?vrm=<file>'`.

`npm run art:import -- <image> --id <id> --width <m>` brings a facade from an image model into
the town (`scripts/import-art.mjs`; ART.md, Generating with an image model). `?facade=<id>`, in
dev only, stands it on about half the lots it fits, and `npm run shots -- <label> '?facade=<id>'`
shoots the same ride with it.

`npm run art:vrm -- <export.vrm> public/art/character.vrm --author tuxnotfound` slims a VRoid
export into the game's kid (`scripts/shrink-vrm.mjs`; ART.md, Character). `?vrm=_dev/<file>.vrm`
rides a model kept in the gitignored `public/art/_dev/`.

### Later: accounts and billboard sales

Both go in the same API and database: a new migration per table (users, ad bookings) and a
route in `worker/index.ts` with its own module beside it. A run takes a nullable `user_id` then, so the anonymous
runs before accounts stay on the boards. Ads come from one URL already (`loadAds` in
`src/ads/ads.ts`, `/art/ads.json` today), so a `/api/ads` serving the sold creatives in the
same shape is a one-line swap in the game.

## Gotchas worth knowing

- `PostFX` renders from a `useFrame(cb, 1)`. Any priority > 0 **disables r3f's automatic
  rendering**, which is why that callback calls `gl.render` itself. Everything else stays at
  the default priority, where same-priority callbacks run in mount order. That is why
  `SimDriver` is mounted before `World`.
- Long flat meshes must be tessellated or the curvature patch leaves them as straight chords.
  An untessellated road sags below the ground plane and the ground pokes through.
- The canvas is `flat` (no tone mapping): ACES washes out the flat anime palette.
- Riders bind their pose function in a `useLayoutEffect`. React detaches refs during the
  commit, but passive effect cleanups run later, so a frame can land in between and call
  an unmounted rider's apply.
- Every shadow caster needs `customDepthMaterial = curvedDepth`. The stock depth material
  renders the world unbent, and shadows then slide away from their objects with distance.

## Next steps

1. Sound effects: board roll, pop, landing, ambient town.
2. Grindable curbs and rails, manuals, a trick-and-score loop beyond ollies.
3. Pedestrians and cyclists, day/evening palettes.
