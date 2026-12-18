# V2 learning-system audit (Phase 2, 18 Dec 2026)

**Scope:** the Phase 2 build plus the new kanji card and reading tracking.
**Research input:** the Gemini report, used as one input and not as an authority.
**Ratings:** Implemented · Partial · Missing · Not yet verifiable. "Not yet verifiable" means the logic exists but no real study data exists yet to show it works.

Facts measured from the current build:
- Every question is multiple choice. There is no typed or recalled answer anywhere.
- Only 359 of 1,303 words (28%) can get a sentence-context question, because sentences come only from the grammar examples.
- Each grammar point has only 2–3 example sentences, so fill-in sentences repeat quickly.
- New kanji per lesson is already capped by V1's lesson split (at most 7). Per theme it's 11–19 for Themes 1–6, and the planner has no daily kanji limit.
- **The baseline scheduler only ever lowers an item's "ease"** (`model.js:229, 235`). In V1's course reviews nothing raises it again, so an item missed a few times stays on short intervals for good. This is the classic SM-2 "ease hell" problem, and it is real in the baseline.

---

## 1. Retrieval practice: **Partial**
| Question | Rating | Finding |
|---|---|---|
| Recall rather than recognition? | Partial | Every answer is picked from 4 options. That is recognition with elimination. Since the JLPT is also multiple choice this is not useless, but it is weaker for storing memories and lets you pass by elimination. |
| Several formats per concept? | Implemented | Vocabulary has 4 types (meaning, reading, produce, context), kanji 2 (meaning, reading in a word), grammar 2 (fill-in, meaning). The least-asked type comes next. |
| Varied enough to avoid pattern memorisation? | Partial | Options are shuffled and distractors are random. But grammar fill-ins cycle through 2–3 sentences, context questions exist for only 28% of words, and distractors are picked by theme rather than by real confusion, so they can often be ruled out by word type. |

## 2. Spaced retention: **Partial / Not yet verifiable**
| Question | Rating | Finding |
|---|---|---|
| Immediate, next-day and delayed recall measured? | Partial | All three happen: in the lesson, at 1 day, then 3 days and beyond. Statuses use the gap since the previous answer. But no screen reports accuracy *by delay*, such as first-attempt accuracy at 1 day, 1 week and 3 weeks. |
| Short-term familiarity vs durable retention? | Implemented (logic) / Not yet verifiable | Lesson scores never set status. "Retained" needs a correct answer after 7+ days; "mastered" needs 21+ days and 2 question types. |
| Repeated failures and difficult items? | Partial | Leeches (missed on 3 days within 14) go to Repair. But Repair only re-shows the same card: no contrast with what you confused it with, no note of your own, and the wrong option you chose isn't recorded. |
| Is the scheduler appropriate? | Partial | It's fine as a baseline, but it has the ease-hell flaw above, no fuzz (reviews bunch onto the same days) and a fixed 120-day cap. Evaluating FSRS is reasonable, **on your own V2 data**, once there are about 3,000–4,000 reviews. |

## 3. Vocabulary and kanji integration: **Partial → mostly Implemented**
| Question | Rating | Finding |
|---|---|---|
| Components and mnemonics? | Implemented | Parts, a part-based story and a picture or emoji for all 281 kanji. The content itself is still unverified. |
| Anchored to vocabulary? | Implemented (new) | The card shows 2–4 course words with furigana, romaji, audio and highlighting. Reading questions use words you've met. |
| Readings tracked separately? | Implemented (new) / Not yet verifiable | Taught, encountered and evidence are tracked separately. 90% of word–kanji pairs are credited; 96 are flagged, not guessed. |
| Words tested in sentences and new contexts? | Partial | Only 28% of words, always in the same few sentences. There is no "unfamiliar context" (a sentence never seen before). Reading passages don't exist in V2 yet. |
| Look-alike kanji? | Missing | No contrast practice (待/持, 買/売). The component data could find look-alikes automatically. |
| Isolated kanji testing retired? | Missing | The kanji-meaning question continues forever, even after the kanji is reliably read in words. |

## 4. Cognitive load and daily planning: **Partial**
| Question | Rating | Finding |
|---|---|---|
| Is the new-material allowance appropriate? | Partial | It's based on accuracy bands, but it counts *lessons*, not items, and lessons vary (up to 11 words, 0–7 kanji). The `dailyMinutes` setting exists but isn't used. |
| Review workload and accuracy considered? | Partial | Today's backlog cap and 7-day accuracy are used. Upcoming load isn't: a lesson today adds reviews tomorrow and in 3 days, and the planner doesn't look ahead. |
| Difficult concepts spread out? | Partial | Grammar is capped at 2 a day. **Kanji has no daily cap**: three Theme 3 lessons in one day could add about 15 kanji. |
| Enough interleaved revision of older material? | Implemented (via spacing) | Reviews mix all themes in due order. Theme review lessons are blocked by theme, which is acceptable as a checkpoint. |

## 5. Reading and listening: **Missing**
- V2 has no reading or listening screens yet. V1's 8 passages and 41 listening items (all N4-style, none N5) aren't used.
- What exists: word audio plays on meaning questions, and words and examples have 🔊 buttons. There is no *audio-first* question ("hear it, then choose the meaning").
- Progression, listening before the transcript, and using only learned vocabulary: **not applicable yet**. Any new passages need your approval first (the unverified-content rule).

## 6. Learning measurement: **Partial**
| Question | Rating | Finding |
|---|---|---|
| Introduced / practised / recalled / retained / applied in context? | Partial | The statuses are new, learning, reviewing, retained, mastered and leech. "Introduced" and "practised" are merged into learning. "Applied in context" isn't its own measure; context answers only count towards the 2-question-type rule for mastered. |
| Lesson scores confused with mastery? | Implemented (kept separate) | A lesson score only decides whether that lesson is offered again. |
| Evidence of real improvement? | Missing / Not yet verifiable | Shown today: 7-day accuracy, status counts, mistake types. **Not shown:** accuracy at each delay, words alone vs in sentences, leech rate, and trends over weeks. Without these, nobody can tell whether you're improving or just keeping up. |

---

## Where I disagree with Gemini, and why
1. **The 40-theme rebuild with new 8-kanji lists.** The diagnosis is right: kanji are front-loaded. The fix invents curriculum and breaks stable ids. A daily *kanji* cap in the planner solves the overload without touching content.
2. **The hard 72-hour "Gate 2" exam (≥80% overall, ≥75% per skill).** This is an arbitrary gate and blocks progress. Spaced reviews already produce delayed evidence continuously. Report it instead of gating on it.
3. **Grading by response time** (≤2.5 s easy, >7 s hard, "≤6 s proof of retention"). With multiple choice, time mostly measures how fast you read four options. It's noisy, and harsh on a beginner. It should be a weak signal, which is how V2 uses it now (slower than 15 s counts as "hard").
4. **The FSRS claims** ("20–30% fewer reviews", benchmark win rates). They're plausible, but they come from simulations on Anki data, and the report itself notes FSRS needs about 1,000+ reviews before it adapts to you. Decide on a replay of *your* V2 history, not on the report.
5. **Template question pools with slot substitution.** These generate new Japanese sentences by machine, which is exactly the unverified-content risk you ruled out. Use existing examples now, plus sentences you approve later.
6. **75–90 minutes a day.** That isn't sustainable alongside a full-time job. Keep 60–70 minutes. If that isn't enough for N4 in July 2027, the readiness engine should say so, rather than the plan quietly demanding more.
7. **The curriculum audit details** (Theme 26 "numbering drift", grammar prerequisites in the wrong order). These came from older PDFs. Some may be right, but they should be checked against the current data, not assumed. The prerequisite question is worth a proper check.
8. **Community quotes and pass-rate figures.** These are unverifiable. They don't change any design decision here.

**Where Gemini is right and V2 is behind:**
- Recall over recognition.
- Look-alike contrast.
- Retiring isolated kanji cards once the kanji is reliably read in words.
- Measuring accuracy by delay, and words alone vs in sentences.
- Leech repair with a real intervention, not just more of the same.
- Listening every day, starting early.

---

## Prioritised improvement plan
Each step uses only existing content unless marked otherwise, and keeps the time budget in mind.

**Priority 1: biggest learning gain, no new content**
1. **Measure what matters.** A Progress panel showing:
   - first-attempt accuracy by delay (same day, 1 day, 2–6 days, 7–20 days, 21+ days)
   - accuracy on words alone vs in sentences
   - leech rate
   - weekly trend

   Store the option you chose with each wrong answer.
2. **Real recall.** Typed kana answers for readings (romaji input converts to kana) and for "produce". Multiple choice stays for meaning and grammar, matching the exam.
3. **A daily kanji cap and load-aware allowance.**
   - The allowance counts new *items*, including new kanji, not lessons.
   - It looks 3 days ahead at upcoming reviews.
   - It uses `dailyMinutes` with your measured seconds per answer.
4. **Audio-first questions.** Hear a word or example sentence before seeing any text, then choose the meaning. This is daily listening using existing audio.

**Priority 2: sharper practice**

5. **Better Repair.** Show your wrong choice side by side with the right one. Let you write your own note (stored per user). Then test it in a different format.
6. **Look-alike kanji and better distractors.** Find look-alike pairs from the component data; distractors use the same word type.
7. **A kanji handoff.** Once a kanji is "retained", stop asking its isolated meaning. Test it through words instead, including choosing the right kanji spelling for a kana word.

**Priority 3: needs content decisions from you**

8. **Reading and listening (Phase 4).**
   - An admin review screen; you approve V1's 8 passages and 41 listening items, or new drafts, one at a time.
   - Audio plays first, and the transcript appears only after you answer.
   - Difficulty ordered by the vocabulary and grammar you've already learned.
9. **More context sentences.** Only from approved sources, to lift context coverage above 28%.

**Priority 4: scheduler evaluation (after about 6–8 weeks of V2 use)**

10. Replay your V2 history through three schedulers and compare predicted recall, workload and lapses:
    - the V1 baseline
    - a corrected baseline that lets ease recover after correct answers
    - FSRS, if you approve downloading it

    Nothing changes until we've reviewed the results.

**Not proposed:** the 40-theme rebuild, hard gates, response-time grading, machine-generated sentences, or more daily time.

---

## Status update: Priority 1 built (18 Dec 2026)
1. **Measures.** The Progress page now has:
   - first-try accuracy by delay
   - accuracy on its own vs in a sentence (answers given a day or more later only)
   - a week-by-week trend
   - leech rate
   - the most frequent wrong answers

   Wrong answers now record what was given.
2. **Typed recall.** Readings, kanji-in-word readings and "produce" are answered by typing; romaji converts to kana live. Meaning and grammar questions stay multiple choice. It can be switched off per user in Settings.
3. **Planner.** New material is now limited by items, not just lessons. The limit is the smallest of three: the accuracy band, the time left in your daily minutes, and room in the next 3 days' reviews. There is also a daily limit of 8 new kanji. The Today page explains which limit applied.
4. **Listen-first.** Vocabulary questions can be audio-only (hear it, choose the meaning). This can be switched off per user. Sentence listening is still Phase 4.

The new values (8 new kanji a day, item allowances, time estimates) are starting values. They should be re-checked against real use after 2–3 weeks.
