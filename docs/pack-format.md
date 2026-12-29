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

Each card: `id`, `topic`, `tier`, `q`, `a`, `accept`, `wrong`, `note`, `about`, and sometimes `ask`, `near`, `mode` or `order`.

- **`id`** is `<pack id>-<number>` and is what progress is attached to. Never reuse, renumber or change one. Rewording a card is safe; give a genuinely different question a new ID.
- **`tier`**: `K` must know (not on the formula sheet), `Q` on the sheet but quicker to know, `S` how to use the sheet (multiple choice only).
- **`accept`**: other ways to type the answer. Case, spaces, `*` and full stops are ignored, Greek letters match their names, and `½`, `1/2` and `0.5` match. Write a time derivative as `thetadot`. On a hint, typing only the missing symbols in order also counts. An empty list makes the card multiple choice only. So does an answer that is long or has any words in it. Set `mode` to `choose` for a formula that is slow to type on a phone.
- **`essential`**: `true` for a card an exam cannot be done without: it is asked often, is not on the sheet and cannot be worked out quickly. About a quarter of a module. The daily exam target is to master these, and only to see the others once. A pack that marks none counts every card. Raise the version when changing them.
- **`wrong`**: exactly three plausible distractors, all different from the answer.
- **`note`**: one or two sentences on why, or the usual slip. Other facts to learn, such as the remaining cases in a set, get cards of their own instead.
- **`about`**: one to three plain sentences shown the first time: what the idea is for, what the symbols mean, when to use it. One idea per card; split a card that teaches two.
- **`near`**: about three wrong answers that differ from the right one in a single sign, power, index or word. Needed for every card that is chosen rather than typed. Check that none is also correct, and give every option the same form, so that the right one does not stand out.
- **`ask`**: shown under the question when the answer is typed from memory, so that it is clear what to give: the form, the symbols and how many parts. Starting with a small letter, it carries on from the names in the answer (`using r and θ` shows as `x = …, y = …, using r and θ`); starting with a capital, it stands alone (`Whole equation, using ρ and u`). Needed whenever `q` is only a title. Without one the app says something general, such as `One word`. Never give the answer away.
- **`blocks`, `decoys`, `lead`**: for a formula that is slow to type. It is put together from `blocks` (in the right order) with `decoys` mixed in: swapped subscripts, signs and powers. At least three decoys, and none may also be right. `lead` is the fixed start, such as `G =`. Keep `mode` as `choose` on these cards, for older screens.
- **`key`**: what the letters in the question and answer stand for (`b: bars; r: support reactions`), shown under the question at every level. Leave out letters that have a card of their own. Never give the answer away.
- **`mode`**: `type` or `choose`, only to overrule the automatic choice. **`order`**: a number, only if the card should come somewhere other than its place in the file.

Write formulas as plain text, e.g. `ω_n = (nπ/L)² √(EI/ρA)`, `∂u/∂y`, `[a b; c d]` for a matrix. They are typeset automatically: `M_n1`, `p₀₂` and `C_p` get subscripts, and `a/b` becomes a fraction, with everything touching the slash on each side. Look at new cards in the app before releasing them.

Then run `node tools/build.js` and `node --test tests/*.test.js`, commit everything including `content/` to a branch, and merge to `main` once the workflow passes. Phones pick it up within about six hours, or at once from Settings > Check for updates.
