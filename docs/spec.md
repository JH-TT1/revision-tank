# Vision and stages

Stage 1 (built): three decks, see/practise/master stages, spaced reviews, backup, archive, updates.

## Stage 2: XP and the tank

### Question screens
- Take Tassomai as the example for layout: a progress bar for each topic, and colour coding for strong and weak questions. Original design, not a copy. Keep typed answers wherever they are reasonable, because typing helps things stick.

### Cards: do these first
Requested after testing stage 1. Show sample cards for approval before converting them all.
- **Properly typeset maths everywhere**: questions, answers, options, notes, hints and the card list. Bundle KaTeX (script, styles and only the fonts used) inside `web/index.html` so it works offline. The content security policy already allows `data:` fonts.
  - Give cards optional typeset fields beside the plain ones (`$...$` for maths), and fall back to plain text. Keep `a`, `accept` and `wrong` as plain text, because marking uses them.
  - Multiple choice currently compares button text with the answer. Compare by index once options are typeset.
  - Hints need masking inside the typeset formula, not in its source. Show a live typeset preview of what is being typed.
  - Check every converted formula against the original, and test long ones at 360px wide.
- **One concept per card, properly introduced at See it**: name, formula, one or two plain sentences on what it is and what it is for, what each symbol means, and when to use it in an exam question. Later levels stay short.
  - Split cards that teach several things at once, e.g. `s2-001` (stiffness, flexibility and their inverse relation), `s2-023`, `s2-034`, `s2-061`, `a2-024`, `a2-044`, `a2-045`, `a2-047`, `a2-052`, `a2-061`, `m2-009`, `m2-064`. Review the rest for more.
  - Order cards so that a concept comes before anything that uses it.
  - Split parts get new IDs. Keep the old ID only if the card still asks the same question. Stages already reached stay reached.

- **Only ask for typing when the answer is reasonable to type on a phone.** Set this per card (e.g. `mode: "type"` or `"choose"`), not by whether `accept` is empty.
  - Type: short formulas and single terms, roughly up to 20 characters, with one natural way to write them.
  - Choose: matrices, long or multi-part formulas, sentences and procedures (e.g. `s2-005`, the 4x4 bar stiffness matrix, `s2-002`, `s2-015`, `s2-019`, `s2-040`, `m2-008`).
  - Choose gets harder by level: Spot it has 4 clearly different options; Hint has 4 to 6 closer ones; Know it and reviews have 6 or more near-identical ones (one sign, power, index or swapped entry changed). Write a bank of near misses per card, and make sure none is also correct.
  - For matrices, a good alternative at the top level is filling one or two blanked entries from options.

### Tank
**The user likes the moving mock-up in `web/tank3d/`. Use that code in the app so the tank behaves the same: do not redraw it.**
- `models.js` species and colour forms, `scene.js` tank and plants, `sim.js` movement, `view.js` WebGL2 drawing and touch control, `test.js` clipping and pushing checks (`node web/tank3d/test.js`). `index.html` is only the mock-up page.
- `Scene.room(x,y,z)` is the distance to the nearest leaf, wood or stone. It is rebuilt whenever the planting changes, so fish always use the real gaps. The stingray moves over the sand and up the front glass as one sheet. Smaller animals give way to bigger ones.
- **Plants grow with the streak**: every planting function in `scene.js` takes a height or a count, so drive them from a growth level saved with progress. Start sparse (grass, two small swords, wood and stones), fill in over the first week until stems leave the water at 7 days, shrimp breed at 14, the lily flowers at 30, a rare colour form at 60. A missed day pauses growth and never kills anything.
- To wire in: animals come from what the user owns and has on show, with a chosen colour form each. Colour forms are shop items. Low-power care: pause when hidden, cap the pixel ratio.
- Sizes are true adult lengths, compressed by a power law so a stingray fits beside a tetra. Shoals follow an unseen leader; everything looks ahead to steer round others. Occasional light fin contact is fine, visible bouncing is not.

- Year 2 has two tanks, one per term, matched to modules by the pack's `year` and `term`:
  - **Term 1: natural Amazon tank** (the first one built).
  - **Term 2: a larger reef tank**, because term 2 has more exams. Marine species, corals and rockwork, with a higher stocking limit.
- Tanks for later years are undecided. Keep tanks as data (size, scenery, species list, stocking limit) so new ones can be added without touching old ones.
- Art: original and isometric. Glass box drawn as thin light-blue edges, open top, dusky purple background, sandy substrate with a darker cut edge, dense layered plants with some growing out above the water, shells, bubbles, surface ripples, small bright fish with shadows. The tank is 3D (isometric).
- Style approved by the user: see `tools/icon.py`, which draws the launcher icon.
  - Tank: smooth geometry with clean, straight, thin glass lines and sharp corners. Not pixelated. Front corner off-centre.
  - Fish: built from small cubes in the tank's own perspective, in the spirit of Minecraft's tropical fish: few blocks, flat colours with a lighter top and darker far side. They turn and swim in any direction. Each species keeps its real colours and a clear outline. Original models only.
  - Every fish stays fully inside the water and every plant stands on the sand without clipping. Keep the checks that enforce this.
  - Behaviour true to life (tetras shoal mid-water, corydoras forage on the bottom).
- Show the user new tank and fish designs, and get approval, before pushing them.
- Pinch to zoom, drag to look around, tap a fish to follow it and read its bio (habitat, adult size, lifespan, diet, a fact). Check facts against a source such as FishBase. Show real origins, e.g. the figure 8 puffer and archer fish are from Southeast Asia.
- XP weighted towards recall, not easy taps. `days` in the progress file already records answers, reviews and minutes, so earlier work can count.
- Each stage of a module (see, practise, master) gives one unlock token. `modules[id].stages` holds the date each was reached and is never removed. A token unlocks any species in the store; XP then buys as many of that fish as wanted.
- Neon tetras are free from the start.
- Sensible stocking limit (about 30 small fish, bigger species take more space). Choose which species and how many are on show; the rest wait in a collection.
- Species: neon tetra, cardinal tetra, figure 8 puffer, discus, archer fish, angelfish, corydoras, hatchetfish, ram, bristlenose pleco, freshwater stingray, axolotl, nerite snail, cherry shrimp and similar. Real-life compatibility does not matter.
- Fish never die or fall ill because of a missed day.

## Stage 3: habits and focus
- Changeable daily goal: 5, 15 or 45 minutes. XP for meeting it, and streaks. Streaks make the tank thrive: plants above the water at 7 days, shrimp breed at 14, flowers at 30, a rare colour variant at 60. Freeze days for planned breaks.
- Watch tank: pins the app to the screen for a chosen time and turns on Do Not Disturb (with permission, calls allowed by default). Leaving early always works but forfeits the reward.
- **Spotify or other music must keep playing during watch tank and study sessions.** Never request audio focus, keep any app sound off by default and mixed under other audio, and set Do Not Disturb so that media is still allowed. If an allowed way to change the track is possible while pinned, offer it.
- Timed boss rounds on the weakest cards.
