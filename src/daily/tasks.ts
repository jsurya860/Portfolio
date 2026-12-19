/**
 * Daily QA Task bank: one hands-on task a day where the visitor works out an
 * answer (boundary values, decision tables, coverage, estimates) instead of
 * picking A–D. Checked automatically.
 *
 * The task for a day is bank[dayIndex % bank.length], so NEVER reorder,
 * insert into or remove from this list, and never change an id. Add new
 * tasks only at the END. Every answer has been worked out by hand; the
 * working is in each task's solution.
 */

export type TaskField =
  /** One number. "75" and "75%" are both accepted. */
  | { kind: 'number'; id: string; label: string; answer: number; unit?: string }
  /** A set of numbers in any order, separated by commas or spaces. */
  | { kind: 'numbers'; id: string; label: string; answer: number[] }
  /** Pick one option. */
  | { kind: 'choice'; id: string; label: string; options: string[]; answer: number };

export interface DailyTask {
  id: string;
  technique: string;
  /** CTFL v4.0 chapter the task belongs to (links to the theory page). */
  chapter: 4 | 5;
  title: string;
  /** Mini-markdown: paragraphs, ``` code, | tables, - lists. */
  brief: string;
  fields: TaskField[];
  /** Mini-markdown worked solution shown after checking. */
  solution: string;
}

export const TASKS: DailyTask[] = [
  {
    id: 'k01',
    technique: 'Boundary value analysis',
    chapter: 4,
    title: 'Boundary values for an age field',
    brief: `A sign-up form has an **Age** field that accepts whole numbers from **18 to 65** inclusive. Anything else is rejected.

Use **2-value boundary value analysis**: for each boundary, test the boundary value and its closest neighbour in the next partition.`,
    fields: [{ kind: 'numbers', id: 'values', label: 'All 2-value BVA test values', answer: [17, 18, 65, 66] }],
    solution: `The partitions are: invalid (17 and below), valid (18 to 65), invalid (66 and above).

- Lower boundary: **18**, and its neighbour in the invalid partition, **17**
- Upper boundary: **65**, and its neighbour in the invalid partition, **66**

Answer: **17, 18, 65, 66**.`,
  },
  {
    id: 'k02',
    technique: 'Boundary value analysis',
    chapter: 4,
    title: '3-value boundaries for a quantity field',
    brief: `A shopping cart lets you order a **Quantity** from **1 to 99** (whole numbers).

Use **3-value boundary value analysis**: for each boundary, test the boundary value and **both** of its neighbours.`,
    fields: [{ kind: 'numbers', id: 'values', label: 'All 3-value BVA test values', answer: [0, 1, 2, 98, 99, 100] }],
    solution: `- Boundary **1**: test 0, 1 and 2
- Boundary **99**: test 98, 99 and 100

Answer: **0, 1, 2, 98, 99, 100**. 3-value BVA is more thorough than 2-value: the extra values (2 and 98) catch mistakes such as \`==\` written where \`>=\` was meant.`,
  },
  {
    id: 'k03',
    technique: 'Equivalence partitioning',
    chapter: 4,
    title: 'Partitions for a password length rule',
    brief: `A password must be **8 to 20 characters** long. Treat the length as a whole number from 0 upwards and look only at the length rule.`,
    fields: [
      { kind: 'number', id: 'valid', label: 'Number of valid partitions', answer: 1 },
      { kind: 'number', id: 'invalid', label: 'Number of invalid partitions', answer: 2 },
      { kind: 'number', id: 'tests', label: 'Minimum tests for 100% equivalence partition coverage', answer: 3 },
    ],
    solution: `| Partition | Lengths | Valid? |
|---|---|---|
| Too short | 0 to 7 | Invalid |
| Allowed | 8 to 20 | Valid |
| Too long | 21 and more | Invalid |

One valid and two invalid partitions. 100% EP coverage means every partition is exercised at least once, so you need **3** tests, for example lengths 5, 12 and 25.`,
  },
  {
    id: 'k04',
    technique: 'Equivalence partitioning',
    chapter: 4,
    title: 'Shipping fee partitions',
    brief: `An online shop charges shipping by **order total** in whole rupees:

| Order total | Shipping |
|---|---|
| 1 to 999 | Rs 100 |
| 1000 to 4999 | Rs 50 |
| 5000 and above | Free |

A total of 0 or less is rejected as an error.`,
    fields: [
      { kind: 'number', id: 'valid', label: 'Number of valid partitions', answer: 3 },
      { kind: 'number', id: 'tests', label: 'Minimum tests for 100% equivalence partition coverage', answer: 4 },
    ],
    solution: `There are three **valid** partitions (one per shipping fee) and one **invalid** partition (0 or less).

Every partition needs at least one test: **4** tests, for example totals -5, 500, 2000 and 8000.`,
  },
  {
    id: 'k05',
    technique: 'Boundary value analysis',
    chapter: 4,
    title: 'Boundaries between shipping fees',
    brief: `Same shop as the shipping fee rule:

| Order total (whole rupees) | Result |
|---|---|
| 0 or less | Rejected |
| 1 to 999 | Rs 100 shipping |
| 1000 to 4999 | Rs 50 shipping |
| 5000 and above | Free shipping |

Use **2-value boundary value analysis** across all the boundaries.`,
    fields: [{ kind: 'numbers', id: 'values', label: 'All 2-value BVA test values', answer: [0, 1, 999, 1000, 4999, 5000] }],
    solution: `Each boundary sits between two partitions, and 2-value BVA tests the value on each side:

- Rejected | Rs 100: **0** and **1**
- Rs 100 | Rs 50: **999** and **1000**
- Rs 50 | Free: **4999** and **5000**

The last partition has no upper limit, so it adds no boundary. Answer: **0, 1, 999, 1000, 4999, 5000**.`,
  },
  {
    id: 'k06',
    technique: 'Statement and branch coverage',
    chapter: 4,
    title: 'Statement vs branch coverage',
    brief: `Look at this code:

\`\`\`
read amount
discount = 0
if amount > 1000 then
    discount = 10
endif
print discount
\`\`\`

Work out the **minimum** number of test cases needed for each kind of coverage.`,
    fields: [
      { kind: 'number', id: 'stmt', label: 'Minimum tests for 100% statement coverage', answer: 1 },
      { kind: 'number', id: 'branch', label: 'Minimum tests for 100% branch coverage', answer: 2 },
    ],
    solution: `- **Statement coverage**: one test with amount > 1000 (say 1500) runs every statement, including \`discount = 10\`. So **1**.
- **Branch coverage**: the decision \`amount > 1000\` has a true and a false outcome. The false outcome skips the \`if\` body and needs its own test (say 500). So **2**.

This is why 100% branch coverage guarantees 100% statement coverage, but not the other way round.`,
  },
  {
    id: 'k07',
    technique: 'State transition testing',
    chapter: 4,
    title: 'ATM PIN entry',
    brief: `An ATM gives you three tries to enter your PIN.

- A correct PIN on any try grants access.
- A wrong PIN on the 1st or 2nd try asks again.
- A wrong PIN on the 3rd try retains the card.

States: **Try 1**, **Try 2**, **Try 3**, **Access granted**, **Card retained**. Events: **correct PIN**, **wrong PIN**. A test starts at Try 1 and ends when it reaches Access granted or Card retained.`,
    fields: [
      { kind: 'number', id: 'transitions', label: 'Number of valid transitions', answer: 6 },
      { kind: 'number', id: 'tests', label: 'Minimum tests to cover every valid transition', answer: 4 },
      { kind: 'choice', id: 'state', label: 'State after: wrong PIN, wrong PIN, correct PIN', options: ['Try 3', 'Access granted', 'Card retained'], answer: 1 },
    ],
    solution: `| From | Event | To |
|---|---|---|
| Try 1 | correct | Access granted |
| Try 1 | wrong | Try 2 |
| Try 2 | correct | Access granted |
| Try 2 | wrong | Try 3 |
| Try 3 | correct | Access granted |
| Try 3 | wrong | Card retained |

**6** valid transitions. Each of the three "correct" transitions ends a test, and so does the final "wrong", so you need **4** tests:

1. correct
2. wrong, correct
3. wrong, wrong, correct
4. wrong, wrong, wrong

Wrong, wrong, correct ends in **Access granted**.`,
  },
  {
    id: 'k08',
    technique: 'Decision table testing',
    chapter: 4,
    title: 'Loan approval rules',
    brief: `A bank decides loan applications with two conditions:

- **Employed?** (yes / no)
- **Credit score 700 or more?** (yes / no)

Rules: employed with a score of 700 or more is **approved**. Employed with a lower score goes to **manual review**. Anyone not employed is **rejected**, whatever their score.`,
    fields: [
      { kind: 'number', id: 'full', label: 'Columns (rules) in the full decision table', answer: 4 },
      { kind: 'number', id: 'collapsed', label: 'Columns after merging rules that give the same result', answer: 3 },
      { kind: 'choice', id: 'outcome', label: 'Outcome for: employed, score 640', options: ['Approve', 'Manual review', 'Reject'], answer: 1 },
    ],
    solution: `Two yes/no conditions give 2 × 2 = **4** columns:

| | R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| Employed | Y | Y | N | N |
| Score ≥ 700 | Y | N | Y | N |
| Result | Approve | Review | Reject | Reject |

R3 and R4 give the same result, and the score doesn't matter when not employed. They merge into one column with "–" (don't care) for the score, leaving **3** columns.

Employed with 640 is R2: **manual review**.`,
  },
  {
    id: 'k09',
    technique: 'Three-point estimation',
    chapter: 5,
    title: 'Estimating test effort',
    brief: `Your team estimates the test effort for a release:

- Optimistic (a): **6** days
- Most likely (m): **9** days
- Pessimistic (b): **18** days

Use the three-point estimation formula from the CTFL syllabus.`,
    fields: [
      { kind: 'number', id: 'e', label: 'Estimate E, in days', answer: 10, unit: 'days' },
      { kind: 'number', id: 'sd', label: 'Standard deviation SD, in days', answer: 2, unit: 'days' },
    ],
    solution: `- E = (a + 4m + b) / 6 = (6 + 36 + 18) / 6 = 60 / 6 = **10** days
- SD = (b − a) / 6 = (18 − 6) / 6 = **2** days

So the estimate is reported as 10 ± 2 days.`,
  },
  {
    id: 'k10',
    technique: 'Risk-based testing',
    chapter: 5,
    title: 'Which risk to test first',
    brief: `Risk level = likelihood × impact, each scored 1 (low) to 5 (high).

| Risk | Likelihood | Impact |
|---|---|---|
| R1: wrong tax on invoices | 4 | 3 |
| R2: slow report export | 2 | 5 |
| R3: typo on the login page | 5 | 2 |
| R4: payments fail at checkout | 3 | 5 |`,
    fields: [
      { kind: 'number', id: 'r1', label: 'Risk level of R1', answer: 12 },
      { kind: 'choice', id: 'first', label: 'Which risk should get the most testing first?', options: ['R1', 'R2', 'R3', 'R4'], answer: 3 },
    ],
    solution: `| Risk | Level |
|---|---|
| R1 | 4 × 3 = **12** |
| R2 | 2 × 5 = 10 |
| R3 | 5 × 2 = 10 |
| R4 | 3 × 5 = **15** |

**R4** has the highest risk level, so it gets the most testing, first. Note that R2 and R3 tie: likelihood and impact both matter, not just one of them.`,
  },
  {
    id: 'k11',
    technique: 'Test case prioritisation',
    chapter: 5,
    title: 'Ordering tests with a dependency',
    brief: `Priority 1 is the highest. Run the highest-priority tests first, but a test can only run after the tests it depends on.

| Test | Priority | Depends on |
|---|---|---|
| TC1 | 3 | – |
| TC2 | 1 | TC4 |
| TC3 | 2 | – |
| TC4 | 3 | – |`,
    fields: [
      { kind: 'choice', id: 'first', label: 'Which test runs first?', options: ['TC1', 'TC2', 'TC3', 'TC4'], answer: 3 },
      { kind: 'choice', id: 'third', label: 'Which test runs third?', options: ['TC1', 'TC2', 'TC3', 'TC4'], answer: 2 },
    ],
    solution: `TC2 has the highest priority but needs TC4 first, so the order is:

1. **TC4** (needed by TC2)
2. TC2 (priority 1)
3. **TC3** (priority 2)
4. TC1 (priority 3)`,
  },
  {
    id: 'k12',
    technique: 'Statement and branch coverage',
    chapter: 4,
    title: 'Nested decisions',
    brief: `\`\`\`
if loggedIn then
    if isAdmin then
        show adminPanel
    else
        show dashboard
    endif
endif
\`\`\`

Work out the **minimum** number of test cases.`,
    fields: [
      { kind: 'number', id: 'stmt', label: 'Minimum tests for 100% statement coverage', answer: 2 },
      { kind: 'number', id: 'branch', label: 'Minimum tests for 100% branch coverage', answer: 3 },
    ],
    solution: `- **Statements**: \`show adminPanel\` and \`show dashboard\` can't run in the same test. Logged-in admin plus logged-in non-admin cover everything: **2**.
- **Branches**: those two tests cover loggedIn = true and both outcomes of isAdmin. The false outcome of \`loggedIn\` still needs a test (a visitor who is not logged in): **3**.`,
  },
  {
    id: 'k13',
    technique: 'Coverage measurement',
    chapter: 4,
    title: 'Measuring statement coverage',
    brief: `A function has **20** executable statements. Your first test suite runs **15** of them.

You then add a test that runs **3** statements no earlier test reached.`,
    fields: [
      { kind: 'number', id: 'before', label: 'Statement coverage before the new test (%)', answer: 75, unit: '%' },
      { kind: 'number', id: 'after', label: 'Statement coverage after the new test (%)', answer: 90, unit: '%' },
    ],
    solution: `- Before: 15 / 20 = **75%**
- After: (15 + 3) / 20 = 18 / 20 = **90%**

Only statements that no test had reached yet raise coverage. Re-running statements that are already covered adds nothing.`,
  },
  {
    id: 'k14',
    technique: 'Decision table testing',
    chapter: 4,
    title: 'Free coffee rule',
    brief: `A café gives a free coffee when **(member AND weekday) OR birthday**.

Conditions: **Member?**, **Weekday?**, **Birthday?** (each yes / no).`,
    fields: [
      { kind: 'number', id: 'full', label: 'Columns in the full decision table', answer: 8 },
      { kind: 'number', id: 'yes', label: 'How many of those columns give a free coffee?', answer: 5 },
      { kind: 'choice', id: 'case', label: 'Member, at the weekend, not their birthday', options: ['Free coffee', 'No free coffee'], answer: 1 },
    ],
    solution: `Three yes/no conditions give 2³ = **8** columns.

- Birthday = yes: free in all **4** of those columns.
- Birthday = no: free only when member = yes and weekday = yes, which is **1** column.

4 + 1 = **5**. A member at the weekend without a birthday gets **no free coffee**.`,
  },
  {
    id: 'k15',
    technique: 'State transition testing',
    chapter: 4,
    title: 'Order status model',
    brief: `An order can be in 5 states: **Created**, **Paid**, **Shipped**, **Delivered**, **Cancelled**. There are 4 events: **pay**, **ship**, **deliver**, **cancel**.

Valid transitions:

- Created –pay→ Paid
- Created –cancel→ Cancelled
- Paid –ship→ Shipped
- Paid –cancel→ Cancelled (refund)
- Shipped –deliver→ Delivered

A state table lists every state against every event.`,
    fields: [
      { kind: 'number', id: 'cells', label: 'Cells in the full state table', answer: 20 },
      { kind: 'number', id: 'invalid', label: 'Cells that are invalid transitions', answer: 15 },
      { kind: 'choice', id: 'state', label: 'State after: pay, cancel', options: ['Paid', 'Shipped', 'Cancelled', 'Created'], answer: 2 },
    ],
    solution: `- 5 states × 4 events = **20** cells.
- 5 of them are valid transitions, so **15** cells are invalid (for example "ship" while Created). Invalid transitions are worth testing too: the system should refuse them.
- Created –pay→ Paid –cancel→ **Cancelled**.`,
  },
  {
    id: 'k16',
    technique: 'Boundary value analysis',
    chapter: 4,
    title: 'A strict "more than" rule',
    brief: `Orders **over Rs 500** get free delivery. Totals are whole rupees. The developer has to decide between \`> 500\` and \`>= 500\`.

Use **2-value boundary value analysis** on this one boundary.`,
    fields: [{ kind: 'numbers', id: 'values', label: 'The 2-value BVA test values', answer: [500, 501] }],
    solution: `"Over 500" means 500 does **not** qualify and 501 does. The boundary is between the partitions "500 or less" and "501 or more", so test **500 and 501**.

If the code says \`>= 500\` by mistake, the test with 500 catches it.`,
  },
  {
    id: 'k17',
    technique: 'Equivalence partitioning',
    chapter: 4,
    title: 'Each Choice coverage',
    brief: `A search form has three independent inputs. You have already found their partitions:

| Input | Partitions |
|---|---|
| Category | 4 |
| Sort order | 3 |
| Page size | 2 |

**Each Choice coverage** means every partition of every input is used in at least one test. One test can use one partition from each input.`,
    fields: [{ kind: 'number', id: 'tests', label: 'Minimum tests for 100% Each Choice coverage', answer: 4 }],
    solution: `Each test can cover one partition of every input at the same time, so the input with the most partitions decides the count: **4**.

Example: tests 1 to 4 each use a different category, cycle through the 3 sort orders (repeating one) and through the 2 page sizes.`,
  },
  {
    id: 'k18',
    technique: 'Estimation',
    chapter: 5,
    title: 'Ratio-based estimate',
    brief: `On your last two similar projects, development and test effort were in the ratio **3 : 2**.

The new project's development effort is estimated at **600 hours**. Estimate the test effort with the ratio technique.`,
    fields: [{ kind: 'number', id: 'hours', label: 'Estimated test effort (hours)', answer: 400, unit: 'hours' }],
    solution: `Test effort = 600 × 2 / 3 = **400 hours**.

Ratio-based estimation works well when you have data from similar earlier projects in the same organisation.`,
  },
  {
    id: 'k19',
    technique: 'Test monitoring',
    chapter: 5,
    title: 'Are the exit criteria met?',
    brief: `The exit criteria for system testing are:

- at least **95%** of planned tests passed, and
- **no open critical** defects.

Of 200 planned tests, **190** passed. One **critical** defect is still open.`,
    fields: [
      { kind: 'number', id: 'rate', label: 'Pass rate (%)', answer: 95, unit: '%' },
      { kind: 'choice', id: 'met', label: 'Are the exit criteria met?', options: ['Yes', 'No'], answer: 1 },
    ],
    solution: `- Pass rate: 190 / 200 = **95%**, so the first criterion is met.
- One critical defect is open, so the second is not.

Every exit criterion must be met: the answer is **no**. Stakeholders can still decide to release with the risk documented, but that is a decision, not "criteria met".`,
  },
  {
    id: 'k20',
    technique: 'Boundary value analysis',
    chapter: 4,
    title: 'Username length',
    brief: `A username must be **3 to 15 characters** long.`,
    fields: [
      { kind: 'numbers', id: 'two', label: 'Lengths to test with 2-value BVA', answer: [2, 3, 15, 16] },
      { kind: 'number', id: 'three', label: 'How many lengths does 3-value BVA test?', answer: 6 },
    ],
    solution: `- 2-value: **2, 3, 15, 16**
- 3-value adds the inner neighbours 4 and 14: 2, 3, 4, 14, 15, 16, which is **6** lengths.`,
  },
  {
    id: 'k21',
    technique: 'Coverage measurement',
    chapter: 4,
    title: 'Measuring branch coverage',
    brief: `A module has **4** decisions, each with a true and a false outcome. Your tests have exercised these outcomes:

| Decision | True | False |
|---|---|---|
| D1 | yes | yes |
| D2 | yes | no |
| D3 | yes | yes |
| D4 | no | yes |`,
    fields: [
      { kind: 'number', id: 'total', label: 'Total branch outcomes', answer: 8 },
      { kind: 'number', id: 'pct', label: 'Branch coverage achieved (%)', answer: 75, unit: '%' },
    ],
    solution: `4 decisions × 2 outcomes = **8** branches. 6 of them were exercised (2 + 1 + 2 + 1).

6 / 8 = **75%**. To reach 100%, add tests for D2 = false and D4 = true.`,
  },
  {
    id: 'k22',
    technique: 'Test monitoring',
    chapter: 5,
    title: 'Requirements coverage',
    brief: `The traceability matrix links tests to requirements. Of **40** requirements, **34** have at least one test linked to them.`,
    fields: [
      { kind: 'number', id: 'pct', label: 'Requirements coverage (%)', answer: 85, unit: '%' },
      { kind: 'number', id: 'gap', label: 'Requirements with no test', answer: 6 },
    ],
    solution: `34 / 40 = **85%** coverage, and 40 − 34 = **6** requirements are untested.

Traceability shows exactly which 6 they are, so you can judge the risk of leaving them out or add tests for them.`,
  },
  {
    id: 'k23',
    technique: 'Boundary value analysis',
    chapter: 4,
    title: 'Decimal boundary',
    brief: `A thermometer app shows a **fever alert** for temperatures **above 37.5 °C**. Readings are shown to one decimal place (steps of 0.1).

Use **2-value boundary value analysis** on the alert boundary.`,
    fields: [{ kind: 'numbers', id: 'values', label: 'The 2-value BVA test values', answer: [37.5, 37.6] }],
    solution: `With steps of 0.1, the closest values on each side are **37.5** (no alert) and **37.6** (alert).

The step size decides the neighbour: with whole numbers it would be 37 and 38, with two decimals 37.50 and 37.51.`,
  },
  {
    id: 'k24',
    technique: 'Three-point estimation',
    chapter: 5,
    title: 'Estimating a regression run',
    brief: `Estimates for a full manual regression run:

- Optimistic (a): **2** days
- Most likely (m): **5** days
- Pessimistic (b): **14** days`,
    fields: [
      { kind: 'number', id: 'e', label: 'Estimate E, in days', answer: 6, unit: 'days' },
      { kind: 'number', id: 'sd', label: 'Standard deviation SD, in days', answer: 2, unit: 'days' },
    ],
    solution: `- E = (2 + 4 × 5 + 14) / 6 = 36 / 6 = **6** days
- SD = (14 − 2) / 6 = **2** days

The estimate (6) is higher than the most likely value (5) because the pessimistic case is far away.`,
  },
];
