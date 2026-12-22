# Vision and stages

Stage 1 (built): three decks, see/practise/master stages, spaced reviews, backup, archive, updates.

## Stage 2: XP and the tank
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
