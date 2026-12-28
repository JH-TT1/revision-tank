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
- `web/tank/`: `models.js` species and colour forms, `scene.js` tank and plants, `sim.js` movement, `view.js` WebGL2 drawing and touch, `bios.js` facts, `test.js` clipping and pushing checks (`node web/tank/test.js`). **The user approved how it looks and moves.** Change it only when asked, and show a preview before it goes to `main`.
- `Scene.room(x,y,z)` is the distance to the nearest leaf, wood or stone, rebuilt whenever the planting changes. Animals steer by it, plan a route when they are stuck, and give way to bigger ones. Shoals follow an unseen leader. The stingray moves over the sand and up the front glass.
- Tap an animal or plant to follow it and read about it. Drag turns, pinch zooms. One canvas is shared by the home and tank screens, and nothing opaque may overlap it. It stops when it is not on screen, and is rebuilt if the phone drops the graphics.
- Sizes are true adult lengths, compressed by a power law so a stingray fits beside a tetra. Real-life compatibility does not matter.
- Art: smooth straight glass lines, dusky purple background (pale grey in light mode, `View.ROOM`), small cubes for the animals and plants, original models only.

### Rewards (`web/econ.js`)
- `S.tank` in the progress file holds XP, tokens, animals, goal and streak. Older backups do not have it; `Econ.ready` creates it and turns earlier revision into XP.
- Each stage of a module gives one unlock token for any species, and a bonus. XP buys as many as wanted, in any colour form. Neon tetras are free.
- **Five tanks**, small to river, bought in order with XP (`Econ.TANKS`, layouts in `Scene.SIZES`). Buying one moves the animals up, and every tank bought stays, to be stocked and changed at any time, so small fish can have a small home. An animal lives in one tank or rests. `Econ.NEED` is the smallest tank a species can live in: discus, oscars, piranhas and the knifefish wait for the large tank, rays and arowanas for the giant one, where they are also drawn nearer their real size.
- Each tank is more detailed than the one before, in the same style. The two largest are wide and shallow, built round the upright, broken stump of a drowned tree with spreading roots. Keep moss on it to a few muted flecks. The large tank is the original design.
- Each tank's bed can be river gravel, fine pale sand or black volcanic sand (`View.BEDS`), free to change. Carpets of baby tears and java moss, and large jagged rocks (`crag`), grow in number with the tank. `tests/plants.test.js` checks that floating plants are joined to their roots.
- An eye at the top of the tank page hides everything but the tank. Animals can still be tapped, and it stays that way until the eye or the back button is pressed.
- The fish count on the tank page opens a list of who lives there; a row finds one of them. An animal's card can be folded down to its name and stays folded for the next.
- Learning happens in short sessions (`Core.shortSession`): 15 steps, about 4 to 5 minutes, one bar segment for each, then stop. New ideas (at most 4) alternate with half-learned cards and due reviews, and each card comes back later in the same session. Cards need not be mastered in one sitting. Reviews come 12 at a time.
- The Learn button on the home screen rotates between modules (`Core.suggest`): turns are shared by cards left over days to the exam squared, so every module comes up and the nearest exam most. A session counts as a turn after 5 answers, wherever it was started. A module drops out once mastered or once its exam has passed.
- Each module shows the cards a day that would master it by the day before its exam (`Core.pace`), once the exam is within 30 days. `Core.quota` is today's share: a bar on the home screen adds up every module, each module has its own, and the end of a session shows only the modules it was about. `Core.untilSession` runs short sessions back to back and only stops when that share is mastered; it is offered on the module page and at the end of a session, and can be left at any time. The target is fixed by how many cards were mastered when the day began (`day.from`, kept at the first answer), a card missed in review counts against it, and extra cards in one module never make up for another.
- Unlock tokens: one for every 15 cards mastered (`Econ.EVERY`), one for every 2 hours of finished study timer sessions (`Econ.HOURS`), one for each module stage, one for every 7 days of a streak, and one for every 40 reviews answered right on or after their due day (`Econ.KEEP`, counted in `S.tank.kept`), so fish keep coming once everything is mastered.
- **Challenges** (`Econ.CHALLENGES`), in their own section at the bottom of the shop: real colour forms, and the arapaima, that only come with one kind of effort: modules fully mastered, reviews kept, study timer hours or the best streak. Never fantasy colours. A challenge species needs no token once reached. Reached challenges are kept for good.
- **Third set of species**: keyhole, firemouth, severum, eartheater, uaru and peacock bass cichlids; fahaka puffer; silver dollar; bichir; electric eel; alligator gar; red-tail catfish; arapaima; Amano and bamboo shrimp, sterbai and panda corys, mystery snail, pom pom crab. Only fully aquatic animals. Every model is checked against what the real animal looks like, and every one has visible eyes (eye rows must be whole numbers).
- Symbols stand in for words where they are familiar (back, close, reset, streak, count). Anything that could be unclear keeps its words, and every symbol has a spoken label.
- XP: 45 minutes a day (cards and timer) earns about 900 XP. At that pace the medium tank comes in about a week, the large one in about six weeks, the giant one in about five months and the river tank after more than a year. Three hours a day in exam season brings them in about 3, 13, 38 and 100 days. A mastered card asked before it is due earns 2 XP. Simulate before changing prices.
- XP is weighted towards recall. A daily goal pays XP and adds a streak day. It is chosen as about 5, 15 or 45 minutes but met by 8, 25 or 75 right answers (`Econ.RIGHTS`, counted in `day.done`), so neither an idle screen nor wrong answers can meet it. Reading a new card does not count, and a mastered card counts once a day.
- **Plants follow the streak**: each day the goal is met adds growth, more for a bigger goal, so they are fully grown after 7 days at 45 minutes, 14 at 15 or 21 at 5 (`Econ.GROW` out of `Econ.FULL`, kept in `S.tank.plants`). Goals can be mixed. Freezes cover missed days for the streak and the plants. With none left, each missed day takes back one day's growth at the current goal. Saves from before this hold `grown`, 0 to 7, which `Econ.mend` converts. Animals are never affected.
- Every 7 streak days earns an unlock token, on top of the module stages. Shrimp breed at 14 days, the lily flowers at 30, the albino stingray arrives at 60.

### Look
- Light and dark, matching the phone unless set in Settings. Source Serif for titles, questions and card text, because it sits well beside the formulas; Source Sans for everything that is pressed. One teal accent. The tank keeps its dusky background in both modes.
- Module page: a progress ring in the four colours, then topics as outlined rows with a play button. Questions: a coloured header with the topic, dots for the session, outlined answers with a tick or cross badge.
- The shell colours the phone's status and navigation bars (`Native.bars`, `Native.night`, from version code 7). Older shells still work and keep dusky bars.

### Later years
- **One Amazon tank for the whole of year 2.** There is no separate reef tank. Tanks for later years are undecided. Keep tanks as data so new ones do not touch old ones, and show the user new designs before releasing them.

## Next stage: the rest of year 2 (Easter exams) - agreed, not started
- Add the remaining year 2 modules, written from the material the user sends.

### Study timer
- For work away from the app. The phone turns sideways and shows the whole chosen tank, with nothing to touch except holding a button to stop early. Set lengths from 15 to 90 minutes, or any time from 5 to 240, at 6 XP a minute. The time counts towards unlock tokens and is kept separate from the daily goal, which only counts right answers in the app.
- `S.study` holds the finishing time, so sleep, a restart or a closed app changes nothing. More than a minute in other apps, or stopping early, forfeits the reward and nothing else.
- The shell (from version code 7) pins the app, turns on Do Not Disturb if allowed and puts it back afterwards, and measures time in other apps, ignoring sleep. **Music must keep playing**: never request audio focus.

## Later
- Timed boss rounds on the weakest cards.
- Later ideas, not agreed in detail: a website with the study notes in the same style, and a weekly planner that reads the user's calendars and deadlines. Neither may put personal data or lecture material in this public repository.
