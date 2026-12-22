# Adding or changing a module

One file per module: `content/packs/<id>.json`. Look at `s2.json` for a full example.

| Field | Meaning |
|---|---|
| `id` | Short and permanent, e.g. `s3`. Must match the file name |
| `version` | Whole number. Raise it with every change, or phones will not download it |
| `title`, `year`, `term` | Shown and used for ordering |
| `exam` | Optional, `YYYY-MM-DD`. The user can change it in the app |
| `intro` | One sentence about the formula sheet |
| `tiers` | Optional names for the tiers, e.g. `{"Q": "Standard results"}` |

Each card: `id`, `topic`, `tier`, `q`, `a`, `accept`, `wrong`, `note`.

- **`id`** is `<pack id>-<number>` and is what progress is attached to. Never reuse, renumber or change one. Rewording a card is safe; give a genuinely different question a new ID.
- **`tier`**: `K` must know (not on the formula sheet), `Q` on the sheet but quicker to know, `S` how to use the sheet (multiple choice only).
- **`accept`**: other ways to type the answer. Case, spaces, `*` and full stops are ignored, Greek letters match their names, and `½`, `1/2` and `0.5` match. Write a time derivative as `thetadot`. An empty list makes the card multiple choice only.
- **`wrong`**: exactly three plausible distractors, all different from the answer.
- **`note`**: one or two sentences on why, or the usual slip.

Then run `node tools/build.js` and `node --test tests/*.test.js`, commit everything including `content/`, and push to `main`. Phones pick it up within about six hours, or at once from Settings > Check for updates.
