# CTFL mock exam improvement plan

Written 27 December 2026 for joshisurya.com.np. Status: phases 1 (corrections and fixed lists) and 2 (engine) are built on the branch `feature/mock-exam-phase-1`. Phase 3 is built too: `ec01`–`ec40` are reviewed and in use, and papers 1–3 are at revision 2. Phases 4–6 are not started.

This document says what to fix, which questions to write, how the difficulty levels work and how to tell learners when they are ready. It is meant to be followed phase by phase.

**Contents**

1. [Goal and what we can promise](#1-goal-and-what-we-can-promise)
2. [Where the site is today](#2-where-the-site-is-today)
3. [Fix these first](#3-fix-these-first)
4. [The six papers and their difficulty](#4-the-six-papers-and-their-difficulty)
5. [Questions to add](#5-questions-to-add)
6. [Rules for writing questions](#6-rules-for-writing-questions)
7. [Twelve sample questions](#7-twelve-sample-questions)
8. [Changes to the mock engine](#8-changes-to-the-mock-engine)
9. [Changes learners will see](#9-changes-learners-will-see)
10. [Readiness score and real pass rates](#10-readiness-score-and-real-pass-rates)
11. [Automatic checks](#11-automatic-checks)
12. [Build order](#12-build-order)
13. [Appendices](#appendix-a-writing-checklist)

---

## 1. Goal and what we can promise

**Goal:** a learner who studies the theory, works through the papers and reaches "Ready" should have a strong chance of passing CTFL v4.0.

**The site must not promise a guaranteed pass.** The exam is run by others, the questions are unseen, and the result depends on the learner. A guarantee would be untrue and would damage trust the first time someone fails. The site offers two things instead:

- a **readiness score** based on papers the learner has not seen before
- later, a **real pass rate** from learners who report their result

Targets to aim for:

| Measure | Today | Target |
|---|---|---|
| Exam questions | 120 | 280 |
| Full mock papers | 3 | 6 |
| Learning objectives (LOs) with no usable question | 9 of 64 | 0 |
| Fewest usable questions for any LO | 0 | 3 |
| Papers matching the official blueprint | 0 of 3 | 6 of 6 |
| "Select TWO" questions | 0 | 14 |
| Questions where the correct option is the single longest | 63 of 120 (53%) | 30% or less per paper |

## 2. Where the site is today

**Strong points to keep**

- The theory covers every section of the syllabus.
- Question count, time, extended time, pass mark and chapter split match the real exam.
- No wrong answer keys were found, and every question has an explanation.
- The timer, saved progress, flags, keyboard control and review screen work well.

**Weak points**

1. **All 120 questions are used exactly once in the three papers.** Random mocks and chapter practice reuse them, so later scores partly measure memory.
2. **53 of the 120 also belong to QA Daily.** Regular visitors may have seen the answers already.
3. **These LOs have no question:** 1.2.1, 1.4.2, 1.4.5, 2.1.1, 4.1.1, 5.1.2 and 5.3.3. LOs 4.5.3 (ATDD) and 5.5.1 (defect reports) have questions, but none at the K3 level the syllabus asks for.
4. **Six questions only test recall of a K3 topic:** `eb15`, `eb21`, `q027`, `q040`, `q044`, `q046`. They are fine for practice but should not fill a K3 place in a paper.
5. **There are no "Select TWO" questions.** The main 40 questions of official sample exam A contain two.
6. **Learners can often guess by length.** The correct option is the single longest in 63 questions. Chance alone would give about 30.

The mapping of questions to LOs is a reading of the syllabus, not an official one. It is in [Appendix C](#appendix-c-existing-questions-mapped-to-learning-objectives), so check it before building on it.

## 3. Fix these first

| # | Problem | Fix | Where |
|---|---|---|---|
| 1 | `ea17` calls "change-related testing" an ISTQB test type. The v4.0 syllabus lists four: functional, non-functional, black-box and white-box. | Rewrite the question (suggested text below) | `src/exam/bank-a.ts` |
| 2 | 35 K-level labels do not match the syllabus | Relabel using the table below | `bank-a.ts`, `bank-b.ts`, `src/daily/questions.ts` |
| 3 | A score of 26/40 says "Pass. You are on track for the real exam." | "Pass on this paper. Aim for 32 or more on papers you have not seen before you book." | `src/pages/exam/ExamRunner.tsx` |
| 4 | The submit pop-up is see-through, so the question shows through its text | Give `.exam-modal__box` the solid background `var(--ink-2)` | `src/pages/pages.css` |
| 5 | Timed papers show the chapter and K-level on every question. The real exam gives no such hint. | Show the tags in chapter practice and in the review, not during a timed paper | `ExamRunner.tsx` |
| 6 | The pages say every question has one correct answer | Change the wording when "Select TWO" goes live, not before | `ExamHub.tsx`, `ExamResources.tsx`, `ExamRunner.tsx` |

**Suggested rewrite of `ea17`** (same id, correct answer still second)

> Which pair names two of the four test types described in the CTFL v4.0 syllabus?
>
> - Component testing and system testing
> - **Non-functional testing and white-box testing**
> - Alpha testing and beta testing
> - Regression testing and acceptance testing
>
> The four test types are functional, non-functional, black-box and white-box testing. Component, system and acceptance testing are test levels. Alpha and beta testing are forms of acceptance testing. Regression testing is triggered by changes and is described separately.

**K-level relabelling**

| Now | Should be | Questions |
|---|---|---|
| K1 | K2 | `ea06`, `ea09`, `ea10`, `ea16`, `ea19`, `ea24`, `ea31`, `ea32`, `eb17`, `eb26`, `eb32`, `q004`, `q007`, `q009`, `q017`, `q020`, `q033`, `q036`, `q047`, `q050` |
| K2 | K1 | `ea05`, `ea23`, `ea34`, `eb24`, `eb28`, `q005`, `q015`, `q016`, `q038`, `q042`, `q049` |
| K3 | K1 | `eb33` |
| K3 | K2 | `eb08`, `eb09`, `q030` |

Two things to know about this table:

- The K-level of a question comes from its LO. Some questions moved from K1 to K2 still read like simple recall. Rewrite those as short scenarios when you next edit them.
- Edit daily questions in place. **Never reorder, insert into or remove from `src/daily/questions.ts`**, because that changes the question for every past and future day. Edits made in the Supabase admin do not reach the exam: `exam.ts` reads the starter file only.

## 4. The six papers and their difficulty

| Paper | Level | Who it is for | "Select TWO" |
|---|---|---|---|
| Mock exam 1, 2 | Foundation | Finished the theory once | 1 each |
| Mock exam 3, 4 | Exam level | Passed a Foundation paper | 2 each |
| Mock exam 5, 6 | Challenge | Passed an Exam level paper | 2 each |

**Every paper keeps the same official mix.** Only the wording, distractors and number of steps change.

| Chapter | Questions | K1 | K2 | K3 |
|---|---|---|---|---|
| 1 Fundamentals of testing | 8 | 2 | 6 | 0 |
| 2 Testing throughout the SDLC | 6 | 2 | 4 | 0 |
| 3 Static testing | 4 | 2 | 2 | 0 |
| 4 Test analysis and design | 11 | 0 | 6 | 5 |
| 5 Managing the test activities | 9 | 1 | 5 | 3 |
| 6 Test tools | 2 | 1 | 1 | 0 |
| **Total** | **40** | **8** | **24** | **8** |

**What each level means**

| | Foundation (1) | Exam level (2) | Challenge (3) |
|---|---|---|---|
| Question text | One or two plain sentences | A short scenario | A scenario with a detail that matters |
| Distractors | Clearly wrong once you know the topic | Real ISTQB terms used in the wrong place | Two options look right until you check the wording |
| K3 questions | One step | Two steps | Three or more steps, or two rules combined |
| Example, boundary values | List the 2-value set for 18–60 | Work out the coverage of a given test set | Find which test to add to reach 100% 3-value coverage |

Challenge must never mean outside the syllabus, trick wording or tiny details. If a question is hard because it is unclear, rewrite it.

Existing questions now have a first difficulty rating from 1 to 3, which still needs your review. If paper 3 turns out too easy, swap in stronger questions covering the same LO group.

## 5. Questions to add

**160 new questions, in three groups**

| Group | Count | Ids | File |
|---|---|---|---|
| Gaps in papers 1–3 | 24 | `ec01`–`ec24` | `src/exam/bank-c.ts` |
| Practice only | 16 | `ec25`–`ec40` | `src/exam/bank-c.ts` |
| Paper 4 | 40 | `ed01`–`ed40` | `src/exam/bank-d.ts` |
| Paper 5 | 40 | `ee01`–`ee40` | `src/exam/bank-e.ts` |
| Paper 6 | 40 | `ef01`–`ef40` | `src/exam/bank-f.ts` |

Filling the gaps moves 24 existing questions out of papers 1–3. Together with the 16 new ones they make a practice-only set of 40. The total is 240 in papers plus 40 for practice: 280.

**New questions by chapter and level**

| Chapter | K1 | K2 | K3 | Total |
|---|---|---|---|---|
| 1 | 8 | 23 | 0 | 31 |
| 2 | 9 | 15 | 0 | 24 |
| 3 | 7 | 6 | 0 | 13 |
| 4 | 0 | 22 | 21 | 43 |
| 5 | 7 | 21 | 15 | 43 |
| 6 | 3 | 3 | 0 | 6 |
| **Total** | **34** | **90** | **36** | **160** |

Every single question to write is listed in [Appendix A](#appendix-a-writing-checklist), and the make-up of papers 1–3 is in [Appendix B](#appendix-b-papers-1-to-3-revision-2).

**The official exam also has rules inside each chapter.** Papers must follow them, and the lists in the appendices do.

| Chapter | Questions per paper, by LO group |
|---|---|
| 1 | 1 K1 from 1.1.1, 1.2.2; 1 K1 from 1.5.2; 1 K2 from 1.1.2, 1.2.1, 1.2.3; 1 K2 from 1.3.1; 3 K2 from 1.4.1, 1.4.2, 1.4.3, 1.4.4, 1.4.5; 1 K2 from 1.5.1, 1.5.3 |
| 2 | 1 K1 from 2.1.2; 1 K1 from 2.1.3; 1 K2 from 2.2.1, 2.2.2; 1 K2 from 2.2.3, 2.3.1; 1 K2 from 2.1.1, 2.1.6; 1 K2 from 2.1.4, 2.1.5 |
| 3 | 2 K1 from 3.1.1, 3.2.1, 3.2.3, 3.2.5; 1 K2 from 3.1.2, 3.1.3; 1 K2 from 3.2.2, 3.2.4 |
| 4 | 1 K2 from 4.1.1; 2 K2 from 4.3.1, 4.3.2, 4.3.3; 2 K2 from 4.4.1, 4.4.2, 4.4.3; 1 K2 from 4.5.1, 4.5.2; 5 K3 from 4.2.1, 4.2.2, 4.2.3, 4.2.4, 4.5.3 |
| 5 | 1 K1 from 5.1.2, 5.1.6, 5.2.1, 5.3.1; 1 K2 from 5.1.1, 5.1.3; 1 K2 from 5.1.7; 1 K2 from 5.2.2, 5.2.3, 5.2.4; 1 K2 from 5.3.2, 5.3.3; 1 K2 from 5.4.1; 3 K3 from 5.1.4, 5.1.5, 5.5.1 |
| 6 | 1 K2 from 6.1.1; 1 K1 from 6.2.1 |

These groups come from ISTQB's Exam Structure Tables v1.18 (May 2026). The PDF layout is dense and two groups were inferred from the chapter totals (5.1.7 alone, and 5.3.2 with 5.3.3). ISTQB now offers v1.21, so **compare the CTFL pages of v1.21 with this table before writing any question**.

## 6. Rules for writing questions

**Content**

1. Write original questions. Do not copy, translate or lightly reword ISTQB sample questions or paid question banks.
2. One question tests one LO. Name it before you start writing.
3. Use CTFL v4.0 terms: component testing, confirmation testing, defect, work product.
4. Everything needed to answer is in the question. Do not refer to another question, because the order is shuffled.
5. Avoid "all of the above", "none of the above", double negatives and jokes. Put NOT or LEAST in capitals, and use them rarely.
6. Use local examples such as mobile wallet payments, bus tickets or exam marks, without real company names.

**Options**

7. Four options with one correct answer, or five options with exactly two for "Select TWO".
8. Keep options similar in length and grammar. In each paper the correct option may be the single longest in at most 12 of 40 questions.
9. Every distractor should be a mistake a real learner makes, such as mixing up severity and priority.
10. For calculations, build distractors from typical slips: a forgotten boundary, the wrong ratio, an addition error.

**Explanations**

11. Say why the answer is right, then give one short reason for each wrong option.
12. Link to the theory section, for example `t4-2`.
13. Show the working for every calculation.

**Review, for every question**

1. The writer checks it against the syllabus section.
2. A second person answers it **without seeing the key**.
3. If they choose differently, or say two options could be right, fix it or drop it.
4. For K3, the second person redoes the calculation on paper.
5. Read the whole paper once in order, to catch one question giving away another.

## 7. Twelve sample questions

These cover the seven untested LOs, the three thin K3 topics and the "Select TWO" format. Each has a place in the checklist and can be used as written after the review above.

### Sample 1: LO 1.2.1, K2, Foundation (`ec26`)

A company builds a ticketing app for bus passengers. It cannot afford to involve real passengers throughout the project. How does testing help in this situation?

- A. Testers keep passengers' needs in view during development
- B. Testers fix the defects that passengers would otherwise report
- C. Testing proves that passengers will accept the finished app
- D. Testing removes the need for acceptance testing before release

**Answer: A.** Testing gives users indirect representation in the project. B is debugging, which is not a testing activity. C is wrong because testing cannot prove acceptance. D is wrong because acceptance testing is still needed.

Theory: `t1-2`

### Sample 2: LO 1.4.2, K2, Exam level (`ed06`)

Two teams in the same company test very differently. Team A tests software for heart monitors and keeps detailed records. Team B tests an internal lunch-ordering app and records very little. Which contextual factor best explains the difference?

- A. Organizational structure
- B. Business domain
- C. Availability of test tools
- D. Availability of team members

**Answer: B.** The business domain covers how critical the test object is, its risks and its legal regulations, and these differ greatly here. A is the same for both teams. Nothing in the scenario points to C or D.

Theory: `t1-4`

### Sample 3: LO 1.4.5, K2, Exam level (`ed05`)

On an Agile team, Rina compares progress with the test plan and agrees corrective actions. Bikash analyses user stories and designs test cases. Which statement is correct?

- A. Both perform the testing role, because Agile teams have no test management
- B. Rina's tasks may only be done by a test manager from outside the team
- C. Rina performs the test management role and Bikash the testing role
- D. Both perform the test management role, because both work on the test plan

**Answer: C.** Monitoring and control belong to the test management role. Analysis and design belong to the testing role. A and B are wrong because an Agile team can handle some test management tasks itself. D is wrong because analysis and design are testing role tasks.

Theory: `t1-4`

### Sample 4: LO 2.1.1, K2, Foundation (`ec03`)

A project moves from a sequential model to short iterations that each deliver a working increment. Which change to testing should the team expect?

- A. More detailed test documentation in every iteration
- B. Dynamic testing only after the last iteration
- C. Fewer test levels, because each increment is small
- D. More regression testing, supported by automation

**Answer: D.** Frequent increments need fast feedback and extensive regression testing. A is wrong because lightweight documentation is usual in Agile. B describes sequential models. C is wrong because all test levels may be performed in each iteration.

Theory: `t2-1`

### Sample 5: LO 4.1.1, K2, Challenge (`ee19`)

A team rewrites a tax calculation module in a new programming language. The required behaviour does not change. Which existing test cases are most likely to stay useful as they are?

- A. Those designed to cover the branches of the old code
- B. Those derived from the specified tax rules
- C. Those designed to run every statement of the old code
- D. None, because a new implementation needs new test cases

**Answer: B.** Black-box test cases depend on specified behaviour, not on the implementation. A and C are white-box and depend on the old code's structure. D is wrong because the required behaviour is the same.

Theory: `t4-1`

### Sample 6: LO 5.1.2, K1, Foundation (`ec34`)

Which activity is a typical contribution of a tester to release planning?

- A. Helping to write testable user stories and acceptance criteria
- B. Breaking down user stories into testing tasks for the iteration
- C. Fixing the defects that were left from the previous release
- D. Approving the budget for the whole project

**Answer: A.** In release planning, testers help write testable user stories and acceptance criteria. B belongs to iteration planning. C is development work. D is a management decision.

Theory: `t5-1`

### Sample 7: LO 5.3.3, K2, Exam level (`ed34`)

A test team is split between Kathmandu and Toronto, and their working hours hardly overlap. Which way of communicating test status suits this team best?

- A. A quick verbal update whenever someone has news
- B. A whiteboard in the Kathmandu office, updated every morning
- C. An online dashboard together with written reports
- D. One detailed completion report at the end of the project

**Answer: C.** Distributed teams need communication that works without meeting face to face. A needs people to be available at the same time. B is not visible to the Toronto team. D comes too late to show ongoing status.

Theory: `t5-3`

### Sample 8: LO 4.5.3, K3, Challenge (`ee25`)

User story: "As a library member, I want to renew a borrowed book online, so that I can keep it longer."

Acceptance criteria:
1. A book can be renewed at most twice.
2. A book reserved by another member cannot be renewed.
3. Each renewal adds 14 days to the due date.

Which test case is a correct acceptance test for this story? In each case the book is due on 10 May and the member asks to renew it.

- A. Renewed twice before, not reserved. Expected: new due date 24 May
- B. Renewed once before, not reserved. Expected: new due date 24 May
- C. Never renewed, reserved by another member. Expected: new due date 24 May
- D. Never renewed, not reserved. Expected: an email arrives within one minute

**Answer: B.** One earlier renewal is allowed, there is no reservation, and 10 May + 14 days = 24 May. A breaks criterion 1. C breaks criterion 2. D checks something that is not in the story, and ATDD tests should not go beyond the story.

Theory: `t4-5`

### Sample 9: LO 5.5.1, K3, Exam level (`ed36`)

The specification says code SAVE10 takes 10% off the cart total. A tester writes this defect report:

- ID: 207, date, tester's name and role
- Title: SAVE10 discount is not applied
- Test object and environment: web shop build 3.2.1, Chrome, test server
- Test case: TC-114
- Steps: add two items of Rs 500 each, enter SAVE10, open the cart
- Actual result: the total is Rs 1,000
- Severity: high. Priority: high. Status: open

Which important information is missing?

- A. The line of code that contains the defect
- B. The name of the developer who wrote the code
- C. The release in which the fix will be delivered
- D. The expected result: a total of Rs 900

**Answer: D.** The report gives the actual result but not the expected one: Rs 1,000 less 10% is Rs 900. A is found later, during debugging. B is not part of a defect report and invites blame. C is decided after the defect has been analysed.

Theory: `t5-5`

### Sample 10: LO 5.1.5, K3, Challenge (`ee37`)

Four test cases cover these branches:

- TC1: b1, b2, b3, b4, b5
- TC2: b3, b4, b5, b6
- TC3: b6, b7
- TC4: b1, b2, b8

The team uses additional coverage prioritization. In which order should the test cases run?

- A. TC1, TC2, TC4, TC3
- B. TC1, TC3, TC4, TC2
- C. TC1, TC4, TC3, TC2
- D. TC3, TC4, TC2, TC1

**Answer: B.** TC1 covers the most branches (5), so it runs first. After it, TC3 adds two new branches (b6, b7), while TC2 and TC4 add one each. TC4 then adds b8, and TC2 adds nothing. A orders by total coverage instead (5, 4, 3, 2). C runs TC4 before TC3 although it adds less. D starts with the smallest test case.

Theory: `t5-1`

### Sample 11: LO 2.1.5, K2, Exam level, "Select TWO" (`ed14`)

Which TWO of the following are examples of shift left?

- A. Reviewing the specification before coding starts
- B. Running performance tests only in the week before release
- C. Running static analysis before dynamic testing
- D. Collecting feedback from users after the release
- E. Ending system testing early to save time

Select TWO options.

**Answer: A and C.** Shift left means testing earlier in the SDLC. A and C both find defects earlier. B leaves performance testing until late. D happens after release. E cuts testing short, and shift left does not mean skipping later testing.

Theory: `t2-1`

### Sample 12: LO 5.2.2, K2, Exam level, "Select TWO" (`ed33`)

A company is developing an online pharmacy. Which TWO of the following are product risks?

- A. Two testers may leave the team before release
- B. The dosage calculator may show a wrong dose for children
- C. The payment supplier may deliver its component late
- D. The test effort may have been underestimated
- E. Patient records may be visible to other users

Select TWO options.

**Answer: B and E.** Product risks concern the quality of the product, here functional correctness (B) and security (E). A, C and D are project risks: people, supplier and estimation problems.

Theory: `t5-2`


## 8. Changes to the mock engine

### 8.1 Fix each paper's question list (do this before adding any question)

`fixedPaper()` in `src/exam/exam.ts` shuffles the whole chapter pool and takes a slice. **Adding one question to a chapter changes the shuffle, so papers 1–3 would silently become different papers.** Learners' best scores would then belong to papers that no longer exist, and an unfinished attempt could reload with different questions.

Add `src/exam/papers.ts`:

```ts
export type Level = 1 | 2 | 3; // Foundation, Exam level, Challenge

export interface PaperDef {
  id: string;        // 'paper-1' … 'paper-6', permanent
  rev: number;       // raise it whenever the list changes
  level: Level;
  questions: string[]; // exactly 40 ids
}
```

- `fixedPaper()` then looks the ids up and no longer shuffles the pool.
- Keep the current behaviour as revision 1: freeze the ordered list of today's 120 ids as `LEGACY_POOL` and use the old draw for any saved session that has no revision. This works for fixed, random and chapter sessions.
- Publish the lists in Appendix B as revision 2, once the 24 gap questions exist.
- Save `rev` with every result. Show older results in the history as "earlier version", and do not mix them into "Best".

### 8.2 Question shape

```ts
export interface ExamQuestion {
  id: string;
  chapter: Chapter;
  lo: string;            // '4.2.2'
  k_level: 'K1' | 'K2' | 'K3';
  difficulty: 1 | 2 | 3;
  question: string;
  options: string[];     // 4, or 5 for "Select TWO"
  answer: number[];      // [2], or [0, 3]
  explanation: string;
  optionNotes?: string[]; // why each option is right or wrong
  practiceOnly?: true;   // recall-only or loose fit: never in a new paper
}
```

`fromDaily()` needs a small table giving `lo` and `difficulty` for each daily id: `src/exam/daily-meta.ts`. Leave the daily file's own shape alone, because QA Daily and the LinkedIn script use it.

There is no `theoryId` field, because the theory section follows from the objective: `4.2.2` is explained in `t4-2`. The check script confirms that the section exists.

### 8.3 "Select TWO"

- Options behave as checkboxes, not radio buttons. Show "Select TWO options" under the question.
- A third choice is not accepted until one is cleared.
- A question counts as answered only when two options are chosen. The submit pop-up lists half-answered questions separately.
- The mark is given only if both are right, with no partial credit. Confirm this against ISTQB's current Exam Structures and Rules document.
- Keys become 1–5 and A–E.
- `withShuffledOptions()` must shuffle four or five options and move every answer index. It uses a fixed list of four today.
- `score()` compares sets, not single numbers.

### 8.4 Saved data

- Saved answers change from a number to a list, so use `qa-exam-session-v2` and `qa-exam-history-v2`. Convert the old data once and leave the old keys in place.
- History keeps only the latest 50 results. Store each paper's **first** timed attempt separately under `qa-exam-first-v1`, because the readiness score depends on it.
- Save per question: id, whether it was right, and seconds spent.

### 8.5 Keep unseen papers unseen

Random mocks and chapter practice may use only:

- the 40 practice-only questions
- papers 1 and 2
- any paper the learner has already submitted

That gives 120 questions from the first day. The random mock must follow the LO groups in section 5, not just the chapter totals.

**Limit to accept:** all questions are in the site's JavaScript, so a determined person can read them. That is fine for free practice, and hiding them would need a server.

### 8.6 Practice by difficulty

Built. On `/exam`, learners pick All levels, Foundation, Exam level or Challenge, then practise up to 20 mixed questions or one chapter. The ids are permanent: `practice-level-2`, `chapter-4-level-2`. Challenge has 40 questions. When papers 3–6 follow the rule in 8.5, `practicePool()` must follow it too.

Mock exams also ask for a level: a pop-up on `/exam` offers Foundation, Exam level or Challenge. Every choice has 40 questions, 60 minutes and a pass mark of 26. There is no mixed paper any more: the addresses `paper-1` to `paper-3` and `random` ask for a level, and only continue attempts that were started before levels existed, so the lists in `papers.ts` must stay. The papers (`paper-1-level-3`, `random-level-3`) are drawn by `levelDraw()`, which keeps the chapter weighting but not the LO groups in section 5. If a chapter has too few questions at a level, the nearest level fills the gap and the pop-up says so. Since `eg01` to `eg44` were added from `bank-g.ts`, every level fills a whole paper with its own questions. Challenge has exactly 40, so all its mock exams are the same, and the pop-up says so. About 80 more Challenge questions would make its three mock exams different; Exam level also repeats many (27 to 33 shared between any two).

### 8.7 Progress in the database

Built. Mock exams and practice use the same email sign-in and account as Bug Hunt and QA Daily. `supabase/migrations/20261227090000_exam_progress.sql` adds two private tables: `exam_results` (every submitted attempt) and `exam_attempts` (the one in progress). Run it in Supabase before deploying. Until then the pages use the browser's copy and send it later.

The browser keeps a copy per learner. Results saved there before accounts existed move to the first learner who signs in. Scores are worked out in the browser, so a public exam leaderboard would need server-side marking first. The readiness score in section 10 can use `exam_results`, where the first attempt at a paper is the one with the earliest `started_at`.

### 8.8 New pages

- Add `/exam/paper-4`, `/exam/paper-5` and `/exam/paper-6` to `src/content/pages.json`. `scripts/postbuild.mjs` then creates their pages and sitemap entries.
- Update the hub text in `src/content/hub.json` and the "3 fixed papers + a random one" line on the homepage.

## 9. Changes learners will see

**Exam hub (`ExamHub.tsx`)**

- Papers grouped under Foundation, Exam level and Challenge, each with one line saying who it is for.
- One recommended next step: a chapter to revise, the next paper, or an official sample exam.
- Papers stay open to everyone. If someone skips ahead, a note says "This works best after a Foundation paper."

**Before a paper**

- Say whether this attempt counts towards readiness: "Your first timed attempt counts. Retakes are for practice."

**Results (`Result` in `ExamRunner.tsx`)**

- Keep the score and chapter bars, and add K1, K2 and K3 results.
- "Revise these first": up to three weakest LOs, each with links to its theory section and practice set.
- Show the note for the option the learner chose, not only the correct answer.
- "Retry my mistakes": an untimed set of the wrong and skipped questions.
- Time per question, marking any over 3 minutes.

**Study plans (`ExamResources.tsx`)**

| Stage | 4-week plan | 2-week plan |
|---|---|---|
| Theory and chapter practice | Weeks 1–2 | Days 1–7 |
| Mock exams 1 and 2, then revise weak LOs | End of week 2 | Days 8–9 |
| Mock exams 3 and 4 | Week 3 | Days 10–11 |
| Mock exams 5 and 6 | Early week 4 | Day 12 |
| Official ISTQB sample exams A–D, timed | Rest of week 4 | Days 13–14 |

Replace the current "Aim for 30+ before booking" with the readiness rule. The official sample exams stay the last step because they are the closest thing to the real exam.

**Design rules that apply** (from `docs/design-standards.md`): sentence case, no exclamation marks, tokens only, one green primary button per area. The pass line stays at 65%, so do not draw a second line at 80%.

## 10. Readiness score and real pass rates

### 10.1 What counts

Only the **first** attempt at papers 3–6, taken with the timer and submitted. Papers 1 and 2 do not count, because they contain QA Daily questions.

### 10.2 The rule

Check from top to bottom and stop at the first match.

| Result | Rule |
|---|---|
| Not enough data | Fewer than two counted attempts |
| Ready | The last two are both 32/40 or more, and every chapter is at 65% or more across the two together |
| Not yet | The last two average below 28/40 |
| Nearly ready | Anything else |

Examples:

| Last two attempts | Weakest chapter | Result |
|---|---|---|
| 33, 34 | 71% | Ready |
| 36, 33 | 50% | Nearly ready |
| 35, 29 | 70% | Nearly ready |
| 27, 28 | 67% | Not yet (average 27.5) |

- **The limits of 28 and 32 are starting guesses**, about 5% and 15% above the pass mark. Change them once real results exist.
- Chapter 6 has only two questions per paper, so one slip can hold back "Ready". Say which chapter is the reason, so the learner can fix it.

### 10.3 Collecting real results

- After "Ready" or "Nearly ready", invite learners to report back after the real exam.
- Ask only for: passed or not, score if they want to share it, and the exam month. Do not ask for certificates or candidate numbers.
- Reuse the email sign-in from Bug Hunt (`sendCode` and `verifyCode` in `src/lib/huntApi.ts`).
- New table `exam_outcomes`, one row per person, protected like `daily_progress`: people read and write only their own row. Visitors see totals only, through a database function.
- Store the readiness result at the time of reporting, so the score can be tested against reality.
- Say on the form what is stored and why, and let people delete it.
- Remind everyone who opted in, not only those who passed. Otherwise the pass rate will look better than it is.

### 10.4 What the site may say

| Say | Do not say |
|---|---|
| "Ready: your last two unseen papers were 33 and 34 out of 40." | "Guaranteed pass" |
| "26 of 31 learners who reported a result passed (self-reported)." | "84% success rate" with no count |
| "Practice papers in the format of the CTFL v4.0 exam." | "Real exam questions" |
| "Not affiliated with or endorsed by ISTQB®." | Anything suggesting approval |

The figures are only examples. Publish a pass rate only after **30 or more reports**, always with the count and "self-reported".

## 11. Automatic checks

`scripts/check-exam-bank.mjs` runs at the start of `npm run build`. To run it alone, use `npm run check:exam`.

**Stop the build if:**

- [ ] an id is used twice, or an id in a paper does not exist
- [ ] a paper does not have exactly 40 questions, or breaks the chapter, K-level or LO group rules
- [ ] a question appears in two papers
- [ ] a daily question (`q…`) appears in papers 3–6
- [ ] a question has the wrong number of options, repeated options, or an invalid answer
- [ ] a K-level does not match its LO, except for questions marked as recall practice
- [ ] an LO has fewer than 3 usable questions
- [ ] an explanation is missing, or the theory section for its LO does not exist
- [ ] a paper has the wrong number of "Select TWO" questions

**Warn if:**

- [ ] the correct option is the single longest in more than 12 questions of a paper. Make this a hard stop once papers 1–3 are fixed.
- [ ] two questions have nearly the same text

On that measure, papers 1–3 as listed in Appendix B start at 18, 12 and 20, before counting their new questions. Shorten correct options or strengthen distractors in the questions listed at the end of Appendix C.

**Browser tests.** `docs/design-standards.md` asks for a Playwright check, but no test files are tracked in the repo. Cover at least these flows:

1. Start a paper, answer, reload, and find the answers still there.
2. Answer a "Select TWO": two right, one right, only one chosen, and a third click.
3. Let the timer run out and check the paper submits itself.
4. Open an unfinished attempt saved by the old version.
5. Complete two counted papers and check the readiness result. Retake one and check it does not change.
6. Check that random and chapter practice never show a question from an unfinished paper 3–6.
7. Repeat the main flow on a 390px screen, in light and dark, using only the keyboard.

## 12. Build order

Each phase can go live on its own.

| Phase | Work | Done when |
|---|---|---|
| 1. Corrections and fixed lists | Items 1–5 in section 3, `papers.ts` with today's papers frozen | Papers 1–3 have the same questions as before, an old unfinished attempt still opens, and adding a test question changes no paper |
| 2. Engine | New question shape, "Select TWO", saved data v2, check script | Tests 1–4 pass and old history is still visible |
| 3. First 40 questions | `ec01`–`ec40`, then papers 1–3 revision 2 | The check script passes for papers 1–3. Until papers 4–6 exist, the LO minimum is a warning only |
| 4. Papers 4, 5 and 6 | 40 questions each, released one at a time | Every question has passed the two-person review, and the full check passes after paper 6 |
| 5. Results, hub and readiness | Sections 9 and 10.1–10.2 | Tests 5–7 pass |
| 6. Real results | Section 10.3–10.4 | A signed-in learner can add, change and delete a result, and nobody can read another person's |

**If time is short,** do phases 1–3 first. They fix the errors, close every gap in papers 1–3 and add 40 questions.

**After launch**

- Every month, look at any question that more than 80% or fewer than 25% of learners get right on a first attempt. Very low scores often mean an unclear question or a wrong key. This needs anonymous right/wrong counts per question, sent only with analytics consent. The site does not collect these today.
- Add a "Report a problem with this question" link in the review.
- When ISTQB publishes a new syllabus or exam table, compare it with sections 4 and 5 first.

---

## Appendix A: writing checklist

160 questions. Tick each one after its second review. Level: 1 Foundation, 2 Exam level, 3 Challenge. "TWO" means a "Select TWO" question. "Sample" means a draft is in section 7.

### Gaps in papers 1–3 (24)

| Id | Paper | LO | K | Level | Format |
|---|---|---|---|---|---|
| [ ] `ec01` | 1 | 1.5.2 | K1 | 1 | TWO |
| [ ] `ec02` | 1 | 2.1.2 | K1 | 1 |  |
| [ ] `ec03` | 1 | 2.1.1 | K2 | 1 | sample 4 |
| [ ] `ec04` | 1 | 4.1.1 | K2 | 1 |  |
| [ ] `ec05` | 1 | 5.5.1 | K3 | 1 |  |
| [ ] `ec06` | 1 | 5.1.5 | K3 | 1 |  |
| [ ] `ec07` | 2 | 1.5.2 | K1 | 1 |  |
| [ ] `ec08` | 2 | 1.4.2 | K2 | 1 |  |
| [ ] `ec09` | 2 | 1.5.1 | K2 | 1 |  |
| [ ] `ec10` | 2 | 2.1.2 | K1 | 1 |  |
| [ ] `ec11` | 2 | 2.1.1 | K2 | 1 |  |
| [ ] `ec12` | 2 | 2.1.4 | K2 | 1 | TWO |
| [ ] `ec13` | 2 | 3.1.1 | K1 | 1 |  |
| [ ] `ec14` | 2 | 4.1.1 | K2 | 1 |  |
| [ ] `ec15` | 2 | 5.1.7 | K2 | 1 |  |
| [ ] `ec16` | 2 | 5.3.3 | K2 | 1 |  |
| [ ] `ec17` | 2 | 5.4.1 | K2 | 1 |  |
| [ ] `ec18` | 2 | 5.5.1 | K3 | 1 |  |
| [ ] `ec19` | 2 | 5.1.5 | K3 | 1 |  |
| [ ] `ec20` | 2 | 5.1.4 | K3 | 1 |  |
| [ ] `ec21` | 3 | 2.1.3 | K1 | 2 |  |
| [ ] `ec22` | 3 | 4.1.1 | K2 | 2 |  |
| [ ] `ec23` | 3 | 4.4.3 | K2 | 2 | TWO |
| [ ] `ec24` | 3 | 5.4.1 | K2 | 2 | TWO |

### Practice only (16)

| Id | LO | K | Level | Format |
|---|---|---|---|---|
| [ ] `ec25` | 1.1.2 | K2 | 1 | TWO |
| [ ] `ec26` | 1.2.1 | K2 | 1 | sample 1 |
| [ ] `ec27` | 1.2.3 | K2 | 3 | TWO |
| [ ] `ec28` | 4.2.3 | K3 | 1 |  |
| [ ] `ec29` | 4.2.4 | K3 | 2 |  |
| [ ] `ec30` | 4.5.3 | K3 | 3 |  |
| [ ] `ec31` | 4.5.3 | K3 | 1 |  |
| [ ] `ec32` | 4.5.3 | K3 | 2 |  |
| [ ] `ec33` | 4.5.3 | K3 | 3 |  |
| [ ] `ec34` | 5.1.2 | K1 | 1 | sample 6 |
| [ ] `ec35` | 5.1.6 | K1 | 2 | TWO |
| [ ] `ec36` | 5.2.1 | K1 | 3 |  |
| [ ] `ec37` | 5.2.3 | K2 | 1 |  |
| [ ] `ec38` | 5.2.4 | K2 | 2 | TWO |
| [ ] `ec39` | 5.3.1 | K1 | 3 |  |
| [ ] `ec40` | 5.5.1 | K3 | 1 |  |

### Paper 4, Exam level (40)

| Id | LO | K | Level | Format |
|---|---|---|---|---|
| [ ] `ed01` | 1.2.2 | K1 | 2 |  |
| [ ] `ed02` | 1.5.2 | K1 | 2 |  |
| [ ] `ed03` | 1.2.1 | K2 | 2 |  |
| [ ] `ed04` | 1.3.1 | K2 | 2 |  |
| [ ] `ed05` | 1.4.5 | K2 | 2 | sample 3 |
| [ ] `ed06` | 1.4.2 | K2 | 2 | sample 2 |
| [ ] `ed07` | 1.4.4 | K2 | 2 |  |
| [ ] `ed08` | 1.5.3 | K2 | 2 |  |
| [ ] `ed09` | 2.1.2 | K1 | 2 |  |
| [ ] `ed10` | 2.1.3 | K1 | 2 |  |
| [ ] `ed11` | 2.2.2 | K2 | 2 |  |
| [ ] `ed12` | 2.2.3 | K2 | 2 |  |
| [ ] `ed13` | 2.1.6 | K2 | 2 |  |
| [ ] `ed14` | 2.1.5 | K2 | 2 | TWO, sample 11 |
| [ ] `ed15` | 3.2.1 | K1 | 2 |  |
| [ ] `ed16` | 3.2.5 | K1 | 2 |  |
| [ ] `ed17` | 3.1.3 | K2 | 2 |  |
| [ ] `ed18` | 3.2.2 | K2 | 2 |  |
| [ ] `ed19` | 4.1.1 | K2 | 2 |  |
| [ ] `ed20` | 4.3.1 | K2 | 2 |  |
| [ ] `ed21` | 4.3.3 | K2 | 2 |  |
| [ ] `ed22` | 4.4.1 | K2 | 2 |  |
| [ ] `ed23` | 4.4.2 | K2 | 2 |  |
| [ ] `ed24` | 4.5.1 | K2 | 2 |  |
| [ ] `ed25` | 4.5.3 | K3 | 2 |  |
| [ ] `ed26` | 4.2.3 | K3 | 2 |  |
| [ ] `ed27` | 4.2.4 | K3 | 2 |  |
| [ ] `ed28` | 4.2.1 | K3 | 2 |  |
| [ ] `ed29` | 4.2.2 | K3 | 2 |  |
| [ ] `ed30` | 5.1.2 | K1 | 2 |  |
| [ ] `ed31` | 5.1.1 | K2 | 2 |  |
| [ ] `ed32` | 5.1.7 | K2 | 2 |  |
| [ ] `ed33` | 5.2.2 | K2 | 2 | TWO, sample 12 |
| [ ] `ed34` | 5.3.3 | K2 | 2 | sample 7 |
| [ ] `ed35` | 5.4.1 | K2 | 2 |  |
| [ ] `ed36` | 5.5.1 | K3 | 2 | sample 9 |
| [ ] `ed37` | 5.1.5 | K3 | 2 |  |
| [ ] `ed38` | 5.1.4 | K3 | 2 |  |
| [ ] `ed39` | 6.1.1 | K2 | 2 |  |
| [ ] `ed40` | 6.2.1 | K1 | 2 |  |

### Paper 5, Challenge (40)

| Id | LO | K | Level | Format |
|---|---|---|---|---|
| [ ] `ee01` | 1.1.1 | K1 | 3 |  |
| [ ] `ee02` | 1.5.2 | K1 | 3 |  |
| [ ] `ee03` | 1.1.2 | K2 | 3 |  |
| [ ] `ee04` | 1.3.1 | K2 | 3 |  |
| [ ] `ee05` | 1.4.5 | K2 | 3 |  |
| [ ] `ee06` | 1.4.2 | K2 | 3 |  |
| [ ] `ee07` | 1.4.3 | K2 | 3 |  |
| [ ] `ee08` | 1.5.1 | K2 | 3 |  |
| [ ] `ee09` | 2.1.2 | K1 | 3 |  |
| [ ] `ee10` | 2.1.3 | K1 | 3 |  |
| [ ] `ee11` | 2.2.2 | K2 | 3 |  |
| [ ] `ee12` | 2.2.3 | K2 | 3 |  |
| [ ] `ee13` | 2.1.1 | K2 | 3 |  |
| [ ] `ee14` | 2.1.4 | K2 | 3 |  |
| [ ] `ee15` | 3.1.1 | K1 | 3 |  |
| [ ] `ee16` | 3.2.1 | K1 | 3 |  |
| [ ] `ee17` | 3.1.2 | K2 | 3 | TWO |
| [ ] `ee18` | 3.2.2 | K2 | 3 |  |
| [ ] `ee19` | 4.1.1 | K2 | 3 | sample 5 |
| [ ] `ee20` | 4.3.1 | K2 | 3 |  |
| [ ] `ee21` | 4.3.3 | K2 | 3 |  |
| [ ] `ee22` | 4.4.3 | K2 | 3 |  |
| [ ] `ee23` | 4.4.1 | K2 | 3 |  |
| [ ] `ee24` | 4.5.2 | K2 | 3 |  |
| [ ] `ee25` | 4.5.3 | K3 | 3 | sample 8 |
| [ ] `ee26` | 4.2.3 | K3 | 3 |  |
| [ ] `ee27` | 4.2.4 | K3 | 3 |  |
| [ ] `ee28` | 4.2.1 | K3 | 3 |  |
| [ ] `ee29` | 4.2.2 | K3 | 3 |  |
| [ ] `ee30` | 5.1.2 | K1 | 3 |  |
| [ ] `ee31` | 5.1.1 | K2 | 3 | TWO |
| [ ] `ee32` | 5.1.7 | K2 | 3 |  |
| [ ] `ee33` | 5.2.3 | K2 | 3 |  |
| [ ] `ee34` | 5.3.2 | K2 | 3 |  |
| [ ] `ee35` | 5.4.1 | K2 | 3 |  |
| [ ] `ee36` | 5.5.1 | K3 | 3 |  |
| [ ] `ee37` | 5.1.5 | K3 | 3 | sample 10 |
| [ ] `ee38` | 5.1.4 | K3 | 3 |  |
| [ ] `ee39` | 6.1.1 | K2 | 3 |  |
| [ ] `ee40` | 6.2.1 | K1 | 3 |  |

### Paper 6, Challenge (40)

| Id | LO | K | Level | Format |
|---|---|---|---|---|
| [ ] `ef01` | 1.2.2 | K1 | 3 |  |
| [ ] `ef02` | 1.5.2 | K1 | 3 |  |
| [ ] `ef03` | 1.2.1 | K2 | 3 |  |
| [ ] `ef04` | 1.3.1 | K2 | 3 |  |
| [ ] `ef05` | 1.4.4 | K2 | 3 | TWO |
| [ ] `ef06` | 1.4.5 | K2 | 3 |  |
| [ ] `ef07` | 1.4.2 | K2 | 3 |  |
| [ ] `ef08` | 1.5.3 | K2 | 3 |  |
| [ ] `ef09` | 2.1.2 | K1 | 3 |  |
| [ ] `ef10` | 2.1.3 | K1 | 3 |  |
| [ ] `ef11` | 2.2.2 | K2 | 3 |  |
| [ ] `ef12` | 2.3.1 | K2 | 3 | TWO |
| [ ] `ef13` | 2.1.6 | K2 | 3 |  |
| [ ] `ef14` | 2.1.5 | K2 | 3 |  |
| [ ] `ef15` | 3.2.3 | K1 | 3 |  |
| [ ] `ef16` | 3.2.5 | K1 | 3 |  |
| [ ] `ef17` | 3.1.3 | K2 | 3 |  |
| [ ] `ef18` | 3.2.2 | K2 | 3 |  |
| [ ] `ef19` | 4.1.1 | K2 | 3 |  |
| [ ] `ef20` | 4.3.1 | K2 | 3 |  |
| [ ] `ef21` | 4.3.3 | K2 | 3 |  |
| [ ] `ef22` | 4.4.2 | K2 | 3 |  |
| [ ] `ef23` | 4.4.3 | K2 | 3 |  |
| [ ] `ef24` | 4.5.1 | K2 | 3 |  |
| [ ] `ef25` | 4.5.3 | K3 | 3 |  |
| [ ] `ef26` | 4.2.3 | K3 | 3 |  |
| [ ] `ef27` | 4.2.4 | K3 | 3 |  |
| [ ] `ef28` | 4.2.1 | K3 | 3 |  |
| [ ] `ef29` | 4.2.2 | K3 | 3 |  |
| [ ] `ef30` | 5.3.1 | K1 | 3 |  |
| [ ] `ef31` | 5.1.1 | K2 | 3 |  |
| [ ] `ef32` | 5.1.7 | K2 | 3 |  |
| [ ] `ef33` | 5.2.2 | K2 | 3 |  |
| [ ] `ef34` | 5.3.3 | K2 | 3 |  |
| [ ] `ef35` | 5.4.1 | K2 | 3 |  |
| [ ] `ef36` | 5.5.1 | K3 | 3 |  |
| [ ] `ef37` | 5.1.5 | K3 | 3 |  |
| [ ] `ef38` | 5.1.4 | K3 | 3 |  |
| [ ] `ef39` | 6.1.1 | K2 | 3 |  |
| [ ] `ef40` | 6.2.1 | K1 | 3 |  |


## Appendix B: papers 1 to 3, revision 2

Each list has 40 ids and follows the official groups. New questions are in bold.

**Paper 1** (6 new)

- Chapter 1: `q005`, **`ec01`**, `q001`, `q002`, `q007`, `q009`, `q057`, `q010`
- Chapter 2: **`ec02`**, `q015`, `q012`, `q013`, **`ec03`**, `q011`
- Chapter 3: `q021`, `ea28`, `q019`, `q020`
- Chapter 4: **`ec04`**, `q029`, `q028`, `q032`, `q031`, `q036`, `q023`, `q025`, `q026`, `q024`, `q058`
- Chapter 5: `q038`, `q041`, `q043`, `q039`, `eb31`, `q047`, `q045`, **`ec05`**, **`ec06`**
- Chapter 6: `q050`, `q049`

**Paper 2** (14 new)

- Chapter 1: `q060`, **`ec07`**, `q004`, `q003`, `q008`, `ea09`, **`ec08`**, **`ec09`**
- Chapter 2: **`ec10`**, `q016`, `q014`, `q017`, **`ec11`**, **`ec12`**
- Chapter 3: `ea30`, **`ec13`**, `q022`, `ea24`
- Chapter 4: **`ec14`**, `q030`, `eb09`, `q033`, `q034`, `q035`, `eb07`, `eb11`, `eb05`, `eb10`, `eb12`
- Chapter 5: `q042`, `eb18`, **`ec15`**, `q048`, **`ec16`**, **`ec17`**, **`ec18`**, **`ec19`**, **`ec20`**
- Chapter 6: `ea32`, `ea34`

**Paper 3** (4 new)

- Chapter 1: `ea05`, `ea11`, `ea06`, `ea01`, `ea07`, `ea10`, `ea08`, `ea12`
- Chapter 2: `ea13`, **`ec21`**, `ea14`, `ea19`, `ea22`, `ea21`
- Chapter 3: `ea23`, `ea25`, `ea29`, `ea26`
- Chapter 4: **`ec22`**, `eb08`, `eb16`, `eb14`, **`ec23`**, `eb17`, `eb02`, `eb06`, `eb01`, `eb04`, `eb03`
- Chapter 5: `eb24`, `eb19`, `eb25`, `eb26`, `eb29`, **`ec24`**, `eb20`, `eb23`, `eb22`
- Chapter 6: `ea31`, `ea33`

**Existing questions that move to practice only (24):** `ea02`, `ea03`, `ea04`, `ea15`, `ea16`, `ea17`, `ea18`, `ea20`, `ea27`, `eb13`, `eb15`, `eb21`, `eb27`, `eb28`, `eb30`, `eb32`, `eb33`, `q006`, `q018`, `q027`, `q037`, `q040`, `q044`, `q046`

Paper 3 has no QA Daily questions. Papers 1 and 2 contain 46, and the other 7 move to practice.

## Appendix C: existing questions mapped to learning objectives

"Usable" leaves out the six recall-only questions and `eb28`. `eb28` asks about test control, which fits 5.3.1 only loosely, so it is kept for practice.

| LO | K | Usable now | New | After | Existing questions |
|---|---|---|---|---|---|
| 1.1.1 | K1 | 2 | 1 | 3 | `q005`, `q060` |
| 1.1.2 | K2 | 1 | 2 | 3 | `q004` |
| 1.2.1 | K2 | 0 | 3 | 3 | none |
| 1.2.2 | K1 | 1 | 2 | 3 | `ea05` |
| 1.2.3 | K2 | 2 | 1 | 3 | `ea06`, `q001` |
| 1.3.1 | K2 | 7 | 3 | 10 | `ea01`, `ea02`, `ea03`, `ea04`, `q002`, `q003`, `q006` |
| 1.4.1 | K2 | 5 | 0 | 5 | `ea07`, `ea08`, `ea09`, `q007`, `q008` |
| 1.4.2 | K2 | 0 | 4 | 4 | none |
| 1.4.3 | K2 | 2 | 1 | 3 | `ea10`, `q009` |
| 1.4.4 | K2 | 1 | 2 | 3 | `q057` |
| 1.4.5 | K2 | 0 | 3 | 3 | none |
| 1.5.1 | K2 | 1 | 2 | 3 | `ea12` |
| 1.5.2 | K1 | 1 | 5 | 6 | `ea11` |
| 1.5.3 | K2 | 1 | 2 | 3 | `q010` |
| 2.1.1 | K2 | 0 | 3 | 3 | none |
| 2.1.2 | K1 | 1 | 5 | 6 | `ea13` |
| 2.1.3 | K1 | 2 | 4 | 6 | `q015`, `q016` |
| 2.1.4 | K2 | 1 | 2 | 3 | `ea21` |
| 2.1.5 | K2 | 1 | 2 | 3 | `q011` |
| 2.1.6 | K2 | 1 | 2 | 3 | `ea22` |
| 2.2.1 | K2 | 5 | 0 | 5 | `ea14`, `ea15`, `ea16`, `q012`, `q018` |
| 2.2.2 | K2 | 2 | 3 | 5 | `ea17`, `q014` |
| 2.2.3 | K2 | 2 | 2 | 4 | `ea18`, `q013` |
| 2.3.1 | K2 | 3 | 1 | 4 | `ea19`, `ea20`, `q017` |
| 3.1.1 | K1 | 1 | 2 | 3 | `ea23` |
| 3.1.2 | K2 | 2 | 1 | 3 | `q019`, `q022` |
| 3.1.3 | K2 | 1 | 2 | 3 | `ea29` |
| 3.2.1 | K1 | 1 | 2 | 3 | `ea30` |
| 3.2.2 | K2 | 1 | 3 | 4 | `ea24` |
| 3.2.3 | K1 | 2 | 1 | 3 | `ea25`, `q021` |
| 3.2.4 | K2 | 3 | 0 | 3 | `ea26`, `ea27`, `q020` |
| 3.2.5 | K1 | 1 | 2 | 3 | `ea28` |
| 4.1.1 | K2 | 0 | 6 | 6 | none |
| 4.2.1 | K3 | 4 | 3 | 7 | `eb01`, `eb10`, `q025`, `q058` |
| 4.2.2 | K3 | 6 | 3 | 9 | `eb02`, `eb03`, `eb11`, `eb13`, `q023`, `q024` |
| 4.2.3 | K3 | 3 | 4 | 7 | `eb04`, `eb05`, `q026` |
| 4.2.4 | K3 | 3 | 4 | 7 | `eb06`, `eb07`, `eb12`, `q027` (recall) |
| 4.3.1 | K2 | 1 | 3 | 4 | `q028` |
| 4.3.2 | K2 | 4 | 0 | 4 | `eb08`, `eb09`, `q029`, `q030` |
| 4.3.3 | K2 | 1 | 3 | 4 | `eb16` |
| 4.4.1 | K2 | 2 | 2 | 4 | `eb14`, `q031` |
| 4.4.2 | K2 | 2 | 2 | 4 | `q032`, `q033` |
| 4.4.3 | K2 | 1 | 3 | 4 | `q034` |
| 4.5.1 | K2 | 2 | 2 | 4 | `q036`, `q037` |
| 4.5.2 | K2 | 2 | 1 | 3 | `eb17`, `q035` |
| 4.5.3 | K3 | 0 | 7 | 7 | `eb15` (recall) |
| 5.1.1 | K2 | 1 | 3 | 4 | `eb18` |
| 5.1.2 | K1 | 0 | 3 | 3 | none |
| 5.1.3 | K2 | 3 | 0 | 3 | `eb19`, `eb32`, `q041` |
| 5.1.4 | K3 | 3 | 4 | 7 | `eb20`, `eb21` (recall), `eb22`, `q044` (recall), `q045` |
| 5.1.5 | K3 | 1 | 5 | 6 | `eb23` |
| 5.1.6 | K1 | 2 | 1 | 3 | `eb24`, `q042` |
| 5.1.7 | K2 | 2 | 4 | 6 | `eb25`, `q043` |
| 5.2.1 | K1 | 2 | 1 | 3 | `eb33`, `q038` |
| 5.2.2 | K2 | 1 | 2 | 3 | `q039` |
| 5.2.3 | K2 | 1 | 2 | 3 | `eb27` |
| 5.2.4 | K2 | 2 | 1 | 3 | `eb26`, `q048` |
| 5.3.1 | K1 | 1 | 2 | 3 | `eb28` (loose fit), `eb30` |
| 5.3.2 | K2 | 2 | 1 | 3 | `eb29`, `eb31` |
| 5.3.3 | K2 | 0 | 3 | 3 | none |
| 5.4.1 | K2 | 1 | 5 | 6 | `q047` |
| 5.5.1 | K3 | 0 | 6 | 6 | `q040` (recall), `q046` (recall) |
| 6.1.1 | K2 | 3 | 3 | 6 | `ea31`, `ea32`, `q050` |
| 6.2.1 | K1 | 3 | 3 | 6 | `ea33`, `ea34`, `q049` |

**Correct option is the single longest (63 questions):** `ea01`, `ea03`, `ea06`, `ea07`, `ea08`, `ea10`, `ea11`, `ea12`, `ea13`, `ea16`, `ea18`, `ea19`, `ea20`, `ea21`, `ea22`, `ea23`, `ea25`, `ea27`, `ea29`, `ea30`, `ea31`, `ea33`, `ea34`, `eb05`, `eb14`, `eb15`, `eb17`, `eb18`, `eb24`, `eb27`, `eb28`, `eb29`, `eb30`, `eb31`, `eb32`, `q002`, `q004`, `q005`, `q009`, `q010`, `q011`, `q012`, `q014`, `q015`, `q018`, `q019`, `q021`, `q022`, `q027`, `q028`, `q032`, `q033`, `q034`, `q035`, `q036`, `q039`, `q041`, `q042`, `q046`, `q047`, `q049`, `q057`, `q060`

## Sources

- [ISTQB CTFL syllabus v4.0.1](https://www.istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf)
- [ISTQB Exam Structure and Rules Tables v1.18](https://istqb.org/wp-content/uploads/2026/05/ISTQB_Exam-Structure-and-Rules-Tables_v1.18.pdf)
- [ISTQB CTFL v4.0 page](https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0), with the latest tables and sample exams A–D

These are practice materials written independently. The site is not affiliated with or endorsed by ISTQB®.
