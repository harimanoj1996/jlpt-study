# JLPT Study V2: source inventory and architecture plan (Phase 0)

Date: 18 Dec 2026. Status: **Phase 0 agreed; Phase 1 (foundation) built. See §7.**

---

## 1. Source inventory

### 1.1 Files that exist

| Source | Location | What it holds | Trust level |
|---|---|---|---|
| V1 app | `index.html`, `src/*.js`, `src/styles.css` | Working app: themes, lessons, quizzes, SRS reviews, kanji deck, Train, mocks, listening, Plan, Hoshi-sensei | Working, in daily use |
| N5 vocabulary | `src/data/vocab.js` | 639 words in 52 themes / 213 lessons | Built in earlier sessions. **Not traceable to CSV row numbers** (no index stored per word) |
| N4 vocabulary | `src/data/vocab_n4.js` | 664 words | Built in earlier sessions. Source list not recorded |
| Grammar | `src/data/grammar.js`, `grammar_n4.js` | 71 N5 + 104 N4 points, 428 example sentences | Same as above |
| Kanji | `src/data/kanji.js` (+N4 block in `grammar_n4.js`) | 103 N5 + 178 N4 = 281 kanji | Same as above |
| Kanji mnemonics | `src/data/mnemonics.js` | Part-based stories for all 281 kanji | Rewritten this month, spot-checked |
| Kana | `src/data/kana.js` | 211 kana, 12 kana lessons | Good |
| Reading passages | `READINGS` in `course.js` | **8 passages only** | Thin |
| Listening | `src/data/listening.js` | 41 N4-style items (10 task, 10 point, 9 utterance, 12 quick response) | Written by AI earlier. **Not checked by a teacher.** No N5 listening |
| Audio | `audio/` | 1,543 Kokoro TTS clips, 23 MB | Generated locally |
| Theme PDFs | `PDFs/N5`, `PDFs/N4` | Printouts of the app's own theme summaries | Derived from the data above, not a separate source |
| Progress export | `~/Downloads/progress-summary-2026-12-06.json` | Summary for **one** profile, 12 days old | Summary only, no per-item history |
| V1 brief | `JLPT_N5_Learning_Plan_App_Brief.md` | Original N5 design, CSV rules, known CSV errors | Reference |
| Gemini report | `~/Downloads/JLPT N4 Learning System Design.docx` | Research, 40-theme redesign, FSRS proposal, app spec | **Reference only** (your instruction) |
| Tooling | `tts/server.py`, `tools/topdf`, `tools/mergepdf`, JavaScriptCore `jsc` | Server, PDF printer, a headless JS engine for tests | Node is **not** installed |

### 1.2 Files that are missing (I have not invented them)

| Missing file | Why it matters | What I'll do without it |
|---|---|---|
| **`jlpt-n5-complete-vocabulary.csv`** (675 rows, index 0–674) | The V1 brief names it as the N5 source of truth. Without it I can't prove every CSV row is covered, can't flag duplicates against it, and can't check the known errors (見せる, 皆さん, とても). | V1's 639 words stay as they are, marked "source: V1 data, not CSV-checked". The coverage audit waits until you send the CSV. |
| **The N5 PDF** your brief mentions | Same reason: needed to audit what V1 copied from it. | Same as above. |
| **An N4 source list** (book, list or PDF) | V1's 664 N4 words, 104 grammar points and 178 kanji have no recorded source. | I won't add N4 content. V2 marks the existing N4 items "unverified" until you name a source, or confirm that V1's N4 list is the list you want. |
| **Full backups for both profiles** | The 6 Dec export is a summary. It has no per-item review history and covers one person. | Migration will read V1's own saved data straight from the browser (V2 runs on the same localhost address, so it can). A backup file is a safety copy. |

---

## 2. What the V1 audit found

1. **Scheduler.** V1 uses an SM-2-style "ease" scheduler (`model.js:208–235`), plus a second, separate one for the kanji deck. Each item keeps `hist` (past answers with timestamps). That history is enough to rebuild FSRS memory states when migrating.
2. **Statuses can overstate.** V1 marks "mastered" from a short run of correct answers. Under your rule, V2 will not inherit "mastered". It will work statuses out again from the answer history.
3. **Kanji are front-loaded.** Each kanji is taught in the first lesson that uses it, so Themes 1–6 carry 11–19 kanji each and late N4 themes carry 0–4. Gemini's audit spotted the same thing. Fixing it means pacing kanji intake and spreading it out, without moving kanji between themes.
4. **Reading and listening are thin.** There are 8 passages and 41 listening items. This is the biggest content gap for the exam. I won't fill it by generating large amounts of unchecked Japanese (see §5).
5. **Two duplicate entries:** 十 and 一日 each appear twice in N5. These match the brief's "possible duplicates" note. I'll flag them and leave them in place.
6. **Mocks.** V1 builds mocks from its item banks. It has no booklet timings and no 120/60 section scores. V2 needs both.

---

## 3. What I'm taking from the Gemini report (reference only)

**Adopting:**
- **Exam structure:** 25 / 55 / 35 minutes and the 120 + 60 scoring with 38 / 19 / 90 minimums. These are stored in a config file you can edit, not in code.
- **Listening is its own fail gate.** Listening appears in every daily plan.
- **Error types:** missed it, reading wrong, meaning wrong, confused with a look-alike, grammar mix-up.
- **Kanji move on to words.** After a kanji is stable on its own, test it inside its words.
- **Leech repair.** Items with 3 or more lapses go through a repair step instead of repeated blind quizzing.
- **Look-alike pairs.** These are tags on existing items only.
- **A "mature retention" metric** (how well you recall items with long intervals).
- **FSRS** behind a swappable interface.

**Not adopting:**
- **The 40-theme rebuild with new 8-kanji lists.** That would invent curriculum and break the stable theme ids your progress depends on.
- **Next.js / Postgres.** Your brief rules these out.
- **A hard 72-hour gate before themes unlock.** I'll use soft delayed checks instead, as agreed in Stage 2.
- **FSRS grades taken from answer speed alone.** Speed will be logged and shown, but it only nudges grades.
- **Converting raw scores to official scores.** The real exam uses IRT scaling, which can't be reproduced, so V2 shows raw percentages with safety margins and never a predicted official score.
- **The community quotes and pass-rate figures.** I couldn't verify them, and your rules say no outside research.

---

## 4. Architecture

**Shape:** V2 lives in a new `v2/` folder next to V1 and runs on the same server at `http://localhost:8765/v2/`. V1 keeps working unchanged until you decide to retire it.

```
v2/
  index.html
  app/            UI views (plain JS ES modules, no build step)
  core/           pure logic with no DOM, unit-tested
    content.js      loads V1 data files as-is and adds V2 overlays (tags, provenance, look-alike pairs)
    store.js        versioned save per profile: localStorage key "jlpt-v2-<profile>"; never writes V1 keys
    scheduler/
      index.js      interface: init(item) / review(state, grade, now) / retrievability(state, now)
      legacy.js     V1 algorithm ported, so results can be compared
      fsrs.js       adapter around a vendored ts-fsrs build (see question 3)
    evidence.js     works out statuses from the answer log (rules in §4.2)
    planner.js      daily plan and new-item allowance
    readiness.js    readiness engine (§4.4)
    migrate.js      V1 → V2 import and the migration report
  config/
    jlpt-n4-exam.json   timings, sections, points, minimums, raw-score margins (all editable)
    planner.json        allowance table, caps, daily minutes target
  tests/            run headless with tools/test.sh (JavaScriptCore) and in the browser at /v2/tests/
```

### 4.1 Daily plan (from the Stage 2 design)

Each day runs in this order:
1. Overdue items (capped at 1.5× a normal day).
2. Due items.
3. 3–5 repair items.
4. New items, with an allowance based on your recent accuracy (≥85% → 2–3 lessons, 75–85% → 1–2, 70–75% → 1, <70% → 0, and at least 1 lesson unless you're in catch-up mode).
5. A same-day recap.
6. 10 minutes of reading or listening.

Limits and controls:
- At most 2 new grammar points a day.
- New kanji are paced separately, so a kanji-heavy lesson can be split across days.
- You can override the allowance; the override is logged.
- "Return after a break" mode applies when you've missed more than 3 days.

### 4.2 Statuses (worked out from evidence, never inherited)

| Status | Rule |
|---|---|
| new | Never answered |
| learning | Answered, with no correct answer yet after a gap of at least 1 day |
| reviewing | Correct after a gap of at least 1 day |
| retained | Correct after a gap of at least 7 days, and the most recent answer was correct |
| mastered | Correct after a gap of 21–30 days or more, in at least 2 different question types, with no lapse since |
| leech | 3 or more lapses in 14 days. Goes to repair. |

### 4.3 Migration
- Read each V1 profile's saved data.
- Turn every `hist` entry into a review-log entry.
- Replay the log through the chosen scheduler to get today's state.
- Work out statuses with the rules in §4.2.
- Copy lesson completion as it is.
- Never change V1 data.
- Before anything is imported, download a V1 backup.
- Produce `migration-report-<profile>.md` with counts before and after, items that moved down from V1's "mastered", and anything that couldn't be mapped.

### 4.4 Readiness engine (N4 vs N5 registration)

It outputs one of three verdicts, with the reasons listed. It never registers you and never decides for you.

**N4 Ready** requires all of the following:
- **Coverage:** at least 90% of N4 items taught.
- **Retention:** mature retention of at least 85%, from at least 300 eligible reviews.
- **Mocks:** at least 2 full timed N4 mocks in the last 21 days. Each must be at least 60% raw on Language Knowledge + Reading and at least 60% raw on Listening. These margins sit well above the 38/120 and 19/60 minimums because raw scores can't be converted to scaled ones. The thresholds are in the config file.

**N5 Recommended:** by the decision date you set, your mocks or retention are clearly below those bars, or Listening is below 45% raw on 2 or more mocks.

**Not yet conclusive:** anything else, including too few mocks or reviews to judge. It also tells you what evidence would settle it.

All thresholds live in config and have unit tests. The methodology document will say plainly what the engine can and can't know.

---

## 5. Content policy for V2
- **Existing content** is kept and tagged with its provenance: CSV-checked, V1-unverified, or supplemental.
- **No new N4 vocabulary, grammar or kanji** without a source you name.
- **New reading or listening items** may be drafted only from vocabulary and grammar already in the app. They start marked "draft, unverified" and stay out of mocks and the readiness engine until you approve each one in a review screen.
- **The known CSV errors** are flagged, never silently fixed.

## 6. Phases
| Phase | Delivers | Blocked by |
|---|---|---|
| 1 Foundation | `v2/` skeleton, content loader, store, scheduler interface + legacy + FSRS, exam config, test runner, migration + report | ts-fsrs download (question 3) for the FSRS engine only |
| 2 Learning | Theme and lesson flow reusing V1 content, question types, error types, kanji-to-word handoff, look-alike contrast | — |
| 3 Retention / daily plan | Planner, allowance, repair/leech, single "Next" dashboard | — |
| 4 Reading, listening, assessment | Timed 3-booklet mock, scored 120/60, reader and listening player, draft-review screen | More checked content to be useful |
| 5 Readiness | Engine, explanation page, decision-date setting | Enough real mock data |
| 6 Validation | Test report, run guide, inventory, migration report, methodology doc | — |

---

## 7. Phase 1 status (18 Dec 2026)

**Built** (see `v2/README.md`):
- App structure
- Config system with validation
- Content catalog with provenance
- Local storage with a per-profile answer log
- Statuses worked out from evidence
- Exam rules
- Scheduler interface, with the V1 baseline as the default and an integration point for ts-fsrs (not installed)
- App shell
- 61 automated tests

**Your decisions applied:**
- The V1 scheduler is the baseline and default.
- FSRS is not installed, not the default, and doesn't change any scheduling.
- No curriculum content has been added.
- All content is marked unverified.
- V1 is untouched: no V1 file has changed since Phase 0.
- No migration has run.

**Test results:**
- `tools/test-v2.sh` (JavaScriptCore): 61 passed, 0 failed.
- Browser (`/v2/tests/`): all pass, with the 6 V1-parity tests skipped by design.

The parity tests confirm three things against V1's own code:
- V2's lessons, ids and kanji/grammar placement match V1 exactly.
- The ported scheduler matches V1's `grade()` on 2,000 random answer sequences.
- The kanji-deck port matches V1's flashcard deck.

**Findings that affect the scheduler comparison:**
- V1 keeps only the **last 12 answers per item** (`hist` is trimmed). Older history for well-practised items is lost, so replays start part-way through their history.
- V1 records no question type and no answer time. Imported answers therefore can't reach "mastered" in V2 until new V2 evidence exists.
- V1's three grades (wrong / almost / correct) map to again / hard / good. V1 never gives "easy".

**Content flags (not changed):**
- 京 isn't used in any V1 word.
- 十 and 一日 each appear twice with different readings.

**Next, once you're ready:**
1. Send the full V1 backups for both profiles. Then build the import (dry run and report first).
2. Run the scheduler comparison: replay the imported history through the V1 baseline, and through FSRS if you approve installing it, then report the results.
3. Phase 2 (learning screens).

---

## 8. Multi-user refactor and Phase 2 (18 Dec 2026)

**Direction changes from you:**
- V1 migration deferred: V2 starts fresh.
- Built multi-user-ready, local only.
- Sign-in kept simple.

See `docs/v2-multiuser-architecture.md` for the design.

**Refactor milestone:**
- Auth interface with a development-only local provider.
- Per-user repository fixed to one user id.
- Shared, frozen content repository.
- Immutable, uniquely identified events that are safe to replay.
- Per-user export and import.
- An IndexedDB backend, now the default, because localStorage (about 5 MB) would fill after roughly 25,000 answers.

**Phase 2 milestone:**
- **Today:** a single "Next" button. It shows due reviews (missed first, capped), repair for leeches, and the new-lesson allowance with its reason (accuracy band, backlog, return after a break, grammar limit), plus the kana track and a 7-day forecast.
- **Lessons:** teaching cards (audio, kanji mnemonics, grammar notes and examples), then one question per item, with missed items returning at the end. A lesson counts as done at 70% (80% for checkpoints).
- **Reviews, repair and recap** run through the same study engine.
- **Question types:**
  - Vocabulary: meaning, reading, produce, and context (a blank in an existing example sentence).
  - Kanji: meaning, and reading inside a word.
  - Grammar: fill in the target in an existing example, and pattern meaning.
  - Kana: reading.
- **Question choice:** the type least asked so far comes next, so evidence spreads across types (this is needed for "mastered").
- **Grading:** wrong → again, right but slower than 15 s → hard, right → good. Each answer records its question type, time taken and error type.
- **Progress page:** statuses by type and level, and kinds of mistake.

**Content rule:** questions use only existing catalog text. A test checks that every option and sentence comes from the catalog. No new curriculum was added.

**Tests:**
- `tools/test-v2.sh`: 91 passed, 0 failed, 1 skipped (the IndexedDB test, which needs a browser).
- Browser page: 86 passed, 0 failed, 6 skipped (the V1-parity tests, which need the headless runner).

**Not yet done:**
- Phase 3 refinements: overdue spreading beyond the cap, contrast pairs.
- Phase 4: reading and listening, and the timed mock test.
- Phase 5: readiness.
- Real login and hosting.
- The FSRS comparison (deferred along with V1 history).
