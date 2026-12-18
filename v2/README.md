# JLPT Study V2 (Phase 2: learning, local mode)

V2 runs next to V1 and never changes it. It reads V1's content files read-only as the shared curriculum,
supports several independent users, and keeps each user's data separate. It runs locally with no cloud
services. Sign-in is a **development-only** name picker, kept behind an interface so a real login can
replace it before the app goes online.

## Run it
1. Start the app as usual: `"/Users/user/Documents/JLPT Study/Start JLPT Study.command"`
2. Open **http://localhost:8765/v2/**. V1 stays at http://localhost:8765/.

## Run the tests
```
tools/test-v2.sh
```
This runs headless in macOS's built-in JavaScriptCore, so Node isn't needed. It loads V1's own `model.js` in memory so the
parity tests can compare V2 with V1's real code. The browser version is at http://localhost:8765/v2/tests/
(the 6 parity tests skip there, because they need a controllable clock).

## Layout
| Path | What it is |
|---|---|
| `config/app.json` | Profiles, storage prefix, default scheduler, exam date, V1 keys (read-only) |
| `config/jlpt-n4-exam.json` | Booklet times, scored sections, minimums. Marked **not yet verified** against the official site |
| `config/status.json` | Gap thresholds for learning / reviewing / retained / mastered / leech |
| `config/planner.json` | Daily allowance table (used from Phase 3) |
| `core/config.js` | Loads and checks every config file. A bad file stops the app with a message |
| `core/content.js` | Builds the catalog from V1 data with V1's exact ids and lesson split; adds provenance and flags |
| `core/auth/index.js` | Auth interface plus the local dev provider (no passwords; `devOnly: true`) |
| `core/repo/user-repo.js` | One user's private data: settings plus immutable events. Fixed to one user id; export and import |
| `core/repo/content-repo.js` | Shared curriculum and app rules: read-only for learners; writing is admin-only (not in file mode) |
| `core/repo/backends.js` | Key-value backends: IndexedDB (default), localStorage, memory (tests) |
| `core/events.js` | Event types (review, lesson, override), validation, ids |
| `core/session.js` | Ties a signed-in user to their repository and the shared content |
| `core/learn/plan.js` | Today's plan: due reviews (capped), repair, new-lesson allowance with reasons, forecast |
| `core/learn/questions.js` | Questions built only from existing content: meaning, reading, produce, context, kanji, grammar fill, kana |
| `core/learn/run.js` | A study run: one event per answer; missed items come back once at the end |
| `app/study.js` | Teaching cards, questions, feedback, results |
| `core/evidence.js` | Statuses worked out from the answer log only |
| `core/exam.js` | Pass/fail from section scores, using the config rules |
| `core/scheduler/index.js` | The common scheduler interface, registry, replay and rebuild |
| `core/scheduler/v1-baseline.js` | V1's course scheduler and kanji-deck scheduler, ported. **Default** |
| `core/scheduler/fsrs-adapter.js` | ts-fsrs integration point. **Not installed, not default** |
| `app/` | Screens: Sign in, Today, Study, Themes, Progress, Content, Settings, System |
| `tests/` | Unit tests (`all.js` lists them) |

## Key design rules
- **Users are separate.** Every user record and event key sits under `jlpt2:u:<userId>:`. A user repository is fixed to one id and no call can name another. Shared content is a separate, frozen repository.
- **Events are the source of truth.** Each has a UUID and is immutable. Appending the same event again is skipped, and reusing an id with different content is refused. Reviews record time, item, grade 1–4, correct, question type, answer time and error type. Scheduler state is a cache that `rebuildCards()` can recompute from the log with any engine, so the scheduler choice can be reversed.
- **One interface for every scheduler:** `newState`, `review`, `dueAt`, `retrievability`, `available`. The app gets its engine from `config/app.json` and refuses to start with an engine that isn't available, rather than quietly falling back to another.
- **Nothing is verified yet.** All content carries `prov: 'unverified'` and the V1 file it came from.
- **V1 is read-only.** The store only writes under `jlpt2:`, and a test checks that V1's keys are untouched. V2 can *display* V1 progress counts, but importing waits for your full backups.

## Adding ts-fsrs later (after your go-ahead)
1. Put the library's browser build at `v2/vendor/ts-fsrs.js`. It exposes `window.FSRS`.
2. Uncomment the script tag in `v2/index.html`.
3. Check the adapter against that version's API (the adapter tests use a stand-in shaped like ts-fsrs).
4. The engine then shows as *available* on the System page. It stays non-default until `config/app.json` changes.

## Priority 1 trial (from 18 Dec 2026, about two weeks)
Build `p1-ui-2026-12-18`: V1-style lessons (Hoshi-sensei, steps, picture stories, grammar blocks, sentence tiles) on top of Priority 1. The trial data starts with this build. No new features during the trial; only fixes for something broken or data at risk, each with a new `build` label in `config/app.json`.
- **Settings → Data for analysis:** answers.csv, days.csv and summary.json.
- **Settings → Download my data:** the full backup, which can be imported again.
- What is measured, and its limits: `docs/v2-trial-measurement.md`.
