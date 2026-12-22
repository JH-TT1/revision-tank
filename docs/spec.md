# Vision and stages

Stage 1 (built): three decks, see/practise/master stages, spaced reviews, backup, archive, updates.

## Stage 2: XP and the tank (built)

### Question screens
- Tassomai is the example for layout: a progress bar for each topic, and colours for strong (green), learning (amber), weak (red) and new (grey) cards. Original design, not a copy. Typed answers stay wherever they are reasonable to type on a phone, because typing helps things stick.
- `Core.mode` decides typing or options from the answer's length and wording; a card can override it with `mode`. Cards that are chosen get harder by level: 4 options, then 5, then up to 7 with the near misses.
- See it introduces one idea: the name, what it is for (`about`), the formula, then the note.
- `web/tex.js` turns the plain formulas into TeX and KaTeX draws them. Cards stay plain text, because marking uses it. The typed answer is previewed the same way, and hints blank out symbols inside the drawn formula.
- With the keyboard open the page is about 360 by 415 px. The question, hint, typing box and symbol bar must all fit.

### Tank
- `web/tank/`: `models.js` species and colour forms, `scene.js` tank and plants, `sim.js` movement, `view.js` WebGL2 drawing and touch, `bios.js` facts, `test.js` clipping and pushing checks (`node web/tank/test.js`). **The user approved how it looks and moves: change it only when asked.**
- `Scene.room(x,y,z)` is the distance to the nearest leaf, wood or stone, rebuilt whenever the planting changes. Animals steer by it, plan a route when they are stuck, and give way to bigger ones. Shoals follow an unseen leader. The stingray moves over the sand and up the front glass.
- Tap an animal or plant to follow it and read about it. Drag turns, pinch zooms. One canvas is shared by the home and tank screens, and nothing opaque may overlap it. It stops when it is not on screen, and is rebuilt if the phone drops the graphics.
- Sizes are true adult lengths, compressed by a power law so a stingray fits beside a tetra. Real-life compatibility does not matter.
- Art: smooth straight glass lines, dusky purple background, small cubes for the animals and plants, original models only.

### Rewards (`web/econ.js`)
- `S.tank` in the progress file holds XP, tokens, animals, goal and streak. Older backups do not have it; `Econ.ready` creates it and turns earlier revision into XP.
- Each stage of a module gives one unlock token for any species, and a bonus. XP buys as many as wanted, in any colour form. The tank has a limit; the rest wait in the collection. Neon tetras are free.
- XP is weighted towards recall. A daily goal of 5, 15 or 45 minutes pays XP and adds a streak day. Plants grow each day the goal is met: full planting at 6, stems out of the water at 7, shrimp breed at 14, the lily flowers at 30, the albino stingray at 60. Freezes cover missed days. **A missed day never takes anything away.**

### Later years
- **One Amazon tank for the whole of year 2.** There is no separate reef tank. Tanks for later years are undecided. Keep tanks as data so new ones do not touch old ones, and show the user new designs before releasing them.

## Next stage: the rest of year 2 (Easter exams) - agreed, not started
- Add the remaining year 2 modules, written from the material the user sends.
- **Plants follow the streak**: one step for each day the goal is met, fully grown at 7 days. A missed day moves them back one step and never resets them. A streak freeze protects them. Animals are never affected.
- More species, and unlock tokens for streak days as well as for module stages, so there is still something to unlock once every stage is complete. Suggested: one token every 7 streak days.
- **Light and dark mode.**
- **A cleaner interface with academic-looking text** in place of the blocky pixel font and game look. Tassomai is the reference for layout. Original design, not a copy. The tank itself keeps its style.
  - From the user's reference screenshots: white page, plenty of space, a plain humanist sans-serif, one accent colour, thin grey outlines with rounded corners.
  - Module page: a large progress ring with the number in the middle, then a list of topics as outlined rows, each with its counts and a round play button.
  - Question page: topic name in a coloured header, a row of dots for the session (green right, red wrong, grey to come), the question as plain text, then full-width outlined answers with centred text. The right one gets a green outline and a small tick badge instead of a filled block.
  - Bottom bar with icons only as heavy as they need to be. Keep typed answers, the symbol bar and the strong/learning/weak colours. Design both light and dark versions, and show the user before releasing.

## Stage 3: focus
- Watch tank: pins the app to the screen for a chosen time and turns on Do Not Disturb (with permission, calls allowed by default). Leaving early always works but forfeits the reward.
- **Spotify or other music must keep playing during watch tank and study sessions.** Never request audio focus, keep any app sound off by default and mixed under other audio, and set Do Not Disturb so that media is still allowed. If an allowed way to change the track is possible while pinned, offer it.
- Timed boss rounds on the weakest cards.
