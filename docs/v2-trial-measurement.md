# Priority 1 trial: what is measured, and its limits

**Trial:** about two weeks from 18 Dec 2026, on build `p1-2026-12-18`. There are no feature changes during the trial. Fixes go in only if something is broken or data is at risk, and any fix gets a new build label.

**Build `p1-2026-12-18b` (18 Dec 2026):** audio only. V2 now plays the saved voice clips first, so it works on the GitHub Pages website without the local voice server. Clips for every vocabulary word, kana and grammar example V2 reads aloud were pre-made. Nothing about questions, scheduling or measurement changed, so answers from `p1-2026-12-18` and `p1-2026-12-18b` can be analysed together.

**Build `p1-ui-2026-12-18` (18 Dec 2026): the trial starts here.** At the learners' request, V1's interactive presentation was brought into V2 before any real study began:
- Hoshi-sensei introduces each lesson and reads each step aloud, highlighting the sentence and the card being read. V1's own scripts are used, and auto-reading can be switched off in Settings.
- Lessons go step by step: intro → new words (6 at a time) → kanji picture stories → grammar structure blocks → sentence-building tiles → questions → summary.
- Theme colours and icons, a welcome header with an exam countdown, and a score ring with a line from Sensei at the end.

What did not change: the questions, how answers are checked, what is saved, the scheduler and the planner limits.

What this means for the analysis:
- Teaching now takes longer per lesson, so `teachMs` in session events is not comparable with earlier builds.
- The sentence-building tiles are practice only. They save no answer events, but their time counts in the session's teaching time.
- Answers from earlier builds are test runs only and should be left out. The trial period starts with this build.

## What is recorded
Every event is saved the moment it happens, for each user separately, in this browser's IndexedDB. Events are never edited.

| Event | When | Fields used for analysis |
|---|---|---|
| `review` | each answer | item, question type (`qtype`), `mode` (typed or choice), correct, grade, `ms` (time to answer), `facet` (which kanji reading), `err` (kind of mistake), `given` (what you chose or typed, wrong answers only), `ctx` (lesson, review, repair or recap), `build` |
| `lesson` | a lesson is finished | lesson, score, number of first attempts, build |
| `session` | a lesson, review, repair or recap run is finished | mode, total `ms`, `teachMs` (time on the teaching cards), number of answers, build |

**Settings → Data for analysis** downloads three files. Downloading changes nothing.
- `answers.csv`: one row per answer, with the item's type, level, theme and lesson, hours since you last saw the item, the delay group, and whether it was a first attempt or a retry.
- `days.csv`: one row per day: answers, first-try and delayed accuracy, new items (vocabulary, kanji, grammar), review and lesson answers, lessons finished, and time as session minutes, teaching minutes and answer minutes.
- `summary.json`: everything the trial review covers, listed below. It also includes the planner limits, status rules and settings that were in force, and which builds wrote the data.

**Settings → Download my data (backup)** is the full event log. It can be imported back into the app without creating duplicates.

## How each review question will be answered
| Review area | Source |
|---|---|
| Accuracy by delay | `summary.accuracyByDelay.all`, or the `delay_bucket` column in `answers.csv` |
| Vocabulary retention | `accuracyByDelay.vocab`, `statuses.vocab` |
| Kanji reading retention | `accuracyByDelay.kanjiReadings`, `statuses.kanjiReadings` (per reading) |
| Standalone vs contextual | `standaloneVsContext` (delayed answers only) |
| Typed recall accuracy | `typedVsChoice`, `accuracyByDelay.typed` |
| Listening | `accuracyByDelay.listening`, `byQuestionType.listen` |
| Review workload and study time | `days` / `days.csv` |
| Items that keep causing difficulty | `difficultItems` (missed on 2 or more days), `frequentWrongAnswers`, `leeches` |

## Known limitations
**What two weeks can and can't show**
1. **Two weeks can't measure long-term retention.** The 21+ day group will be empty, and the 7–20 day group will hold only the first week's items. "Retained" needs a correct answer after a 7+ day gap and "mastered" needs a 21+ day gap, so few items can reach either. The trial mainly shows short-term retention at 1–6 days, plus early signs at 7+ days.
2. **The delays aren't random.** The scheduler decides when items return. Items you know well come back later, so later delay groups hold easier items, which flatters accuracy at long delays. Compare groups with care, and use the per-item rows in `answers.csv` for anything precise.
3. **The sample is small.** Expect a few hundred to a couple of thousand answers per user. Percentages from fewer than about 30 answers in a group are noise. The `n` beside every figure shows how many answers it rests on.

**How answers are classified**

4. **First attempt vs retry.** An answer within 30 minutes of the previous answer on the same item counts as a retry and is left out of the accuracy figures. Sitting a lesson and then the recap within 30 minutes also counts as a retry.
5. **Multiple choice can be guessed.** With 4 options, a blind guess is right 25% of the time, so choice accuracy overstates what you know compared with typed accuracy.
6. **Typed vs choice isn't a like-for-like comparison.** Typed questions are always readings and "produce", while choice questions are mostly meanings. Compare typed and choice within the same question type (`typedVsChoice.byQuestionType`), not overall.
7. **Typed answers are matched exactly.** A small slip such as がこう for がっこう counts as wrong. The `given` field keeps the text, so typos can be told apart from real errors later. Words with the same English meaning are accepted for "produce" questions (8 such pairs in the course).
8. **Listening depends on the audio.** If the voice server isn't running, the browser's own Japanese voice is used, which is lower quality. An answer given after audio failed to play can't be told apart from a real mistake. Replays aren't counted.
9. **Kanji readings only count from reading questions.** A reading's progress counts only kanji-reading questions on that exact reading. Words with whole-word readings (such as 今日) and readings not in the kanji's list never count. Those 96 cases are listed on the Content page.
10. **Standalone vs contextual coverage is uneven.** Only 28% of words have a sentence question, and those sentences come from grammar examples, so the "in a sentence" group covers a narrower set of words.

**Study time**

11. **Time is approximate.**
    - `ms` runs from when the question appears to when you answer. A tab left open counts as one long answer, so time totals cap each answer at 60 seconds, while the raw `ms` is kept.
    - Session minutes include breaks.
    - A run you leave without finishing writes no `session` event; its answers are still saved, and its time shows only in answer minutes.
    - Teaching time is recorded only for runs started on this build.
    - The planner's own time estimate uses the median answer time from the last 14 days, and only after 100 answers.
12. **Data from before the trial is mixed in.** Answers from before 18 Dec have no `build`, `mode` or `given`. They're labelled `before-p1` and should be left out of the trial analysis. That data comes from test runs.

**Planner behaviour during the trial**

13. **The planner doesn't change its own limits.** All limits are in `config/planner.json`; System lists the values in force. The only things measured from you are:
    - 7-day accuracy, which picks the allowance band, but only after 100 answers in 7 days (raised from 20 for the trial)
    - seconds per answer, but only after 100 answers in 14 days

    Before that, the starting values apply. Changing a value after the trial should go with a new build label, so data from before and after can be compared.

**Where the data lives**

14. **Data is kept in one browser.** Clearing site data, switching browsers or using private mode loses it. The app asks the browser to keep the storage permanently; Settings shows whether the browser agreed. Today reminds you to download a backup when none has been downloaded in 7 days.
15. **Content is unverified.** All vocabulary, kanji and grammar are still unverified against the missing source lists. Mistakes in the content would show up as "difficult items".
