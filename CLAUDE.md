# Revision Tank

Android app: a small Java shell around one HTML page. The user installs the APK on their own phone and builds up progress over several years, so **never break the progress file**.

- `web/`: screens (`app.js`), revision engine (`core.js`, no DOM), XP, shop and streaks (`econ.js`, no DOM), formulas (`tex.js`), the 3D tank (`tank/`), styles, KaTeX (`vendor/`). Edit these, not `content/web/`.
- `content/`: what phones download from `main`. `packs/*.json` are edited by hand (see `docs/pack-format.md`); `manifest.json` and `web/index.html` come from `node tools/build.js`.
- `app/`: the shell. `docs/spec.md`: the vision and what each later stage must include.

## Three ways a change reaches the phone
1. Module or card change: raise the pack's `version`.
2. Screen change: edit `web/`, run the build. The app offers a restart.
3. Shell change (permissions, `MainActivity.java`): raise `versionCode` and `versionName`. The workflow signs it and publishes a release. If the screens then depend on it, raise `MIN_SHELL` in `tools/build.js`.

## Rules
- Phones read `main`. Push to a branch first and merge once the workflow passes.
- Run `node --test tests/*.test.js` and `node tools/build.js` before each commit, and `node web/tank/test.js` after touching the tank.
- Never change `applicationId`, card IDs, `files/data`, or the shape of the progress file without a migration that also accepts old backups.
- The signing key is only in the repository secrets and the user's backup. Never commit it, and never generate a new one: phones would refuse the update.
- The repository is public. No personal details, past papers or copied lecture notes.
- British spelling, but "percent".
