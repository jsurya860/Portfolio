/**
 * Chapter-by-chapter theory notes for the ISTQB CTFL v4.0 syllabus, in my own
 * words. Rendered by src/pages/exam/ChapterTheory.tsx.
 *
 * `body` uses a small markdown subset (see src/pages/exam/MiniMarkdown.tsx):
 * paragraphs, "### " sub-headings, "- " and "1. " lists, "| " tables,
 * "> " exam-tip callouts, ``` code blocks, **bold** and `code`.
 *
 * Section ids are permanent: visitors' "studied" ticks refer to them.
 */
import type { Chapter } from './types';

export interface TheorySection {
  id: string;
  num: string;
  title: string;
  body: string;
}

export interface ChapterTheory {
  chapter: Chapter;
  summary: string;
  sections: TheorySection[];
}

export const THEORY: ChapterTheory[] = [
  // ══════════════════════════════════════════════════════════════
  {
    chapter: 1,
    summary: 'What testing is, why it matters, the seven principles, the test activities and the people who do them.',
    sections: [
      {
        id: 't1-1',
        num: '1.1',
        title: 'What is testing?',
        body: `Software testing is a set of activities to discover defects and evaluate the quality of software work products. The work product being tested is the **test object**. Testing is more than running tests: it includes planning, analysing, designing, implementing, reporting and reviewing.

Testing can be **dynamic** (executing the software) or **static** (examining work products such as requirements or code without executing them, through reviews and static analysis).

### Typical test objectives
- Evaluate work products such as requirements, user stories, designs and code
- Trigger failures and find defects
- Ensure the required coverage of the test object
- Reduce the risk of poor software quality
- Verify that specified requirements have been met
- Verify compliance with contractual, legal and regulatory requirements
- Give stakeholders information so they can make decisions
- Build confidence in the quality of the test object
- Validate that the test object is complete and works as stakeholders expect

Objectives change with the context: the test object, test level, risks, SDLC and business factors such as time to market.

### Verification and validation
- **Verification**: does the product meet its specified requirements? ("Did we build it right?")
- **Validation**: does it meet users' and stakeholders' needs in its operational environment? ("Did we build the right thing?")

### Testing and debugging
Testing and debugging are different activities. **Testing** triggers failures (dynamic testing) or finds defects directly (static testing). **Debugging** is a development activity: reproduce the failure, diagnose the root cause, fix it. After the fix, **confirmation testing** checks that it worked and **regression testing** checks it broke nothing else.

> Exam tip: testers find failures and report them; developers debug. "The tester fixes the defect" is always a wrong option.`,
      },
      {
        id: 't1-2',
        num: '1.2',
        title: 'Why is testing necessary?',
        body: `Testing finds defects cost-effectively and provides an evaluation of quality at different stages. It helps decide whether to move to the next stage, for example to release. It also represents users indirectly, since involving real users throughout is rarely practical, and it may be required by contracts, laws or standards.

### Testing and quality assurance
| | Testing (quality control) | Quality assurance |
| --- | --- | --- |
| Focus | The product | The process |
| Approach | Corrective: find defects so they get fixed | Preventive: good processes lead to good products |
| Who | Mainly testers and developers | Everyone on the project |

Test results feed both: QC uses them to fix defects, QA uses them as feedback on how well the process works.

### Errors, defects, failures and root causes
- A person makes an **error** (mistake), for example under time pressure or with unclear requirements.
- The error leads to a **defect** (fault, bug) in a work product such as a requirement, code or a test script.
- If defective code is executed, it may cause a **failure**: the system does something it should not, or fails to do what it should.

Not every defect causes a failure, and failures can also come from environmental conditions such as radiation or electromagnetic fields.

A **root cause** is the fundamental reason a problem occurred, such as a lack of training. **Root cause analysis** finds it so that similar defects can be prevented in future.

\`\`\`
error (human)  →  defect (in the work product)  →  failure (when executed)
\`\`\``,
      },
      {
        id: 't1-3',
        num: '1.3',
        title: 'The seven testing principles',
        body: `1. **Testing shows the presence, not the absence, of defects.** Testing lowers the probability of undiscovered defects but cannot prove there are none.
2. **Exhaustive testing is impossible.** Testing every combination of inputs is not feasible except in trivial cases; use test techniques, prioritisation and risk-based testing instead.
3. **Early testing saves time and money.** Defects removed early do not cause derived defects later. Start static and dynamic testing as early as possible.
4. **Defects cluster together.** A small number of components usually contain most of the defects (the Pareto principle). Predicted and observed clusters are an input to risk-based testing.
5. **Tests wear out.** Repeating the same tests finds fewer new defects over time (formerly called the pesticide paradox). Update tests and test data, or write new ones. Automated regression tests are the exception: there, finding nothing new is the point.
6. **Testing is context dependent.** There is no single approach that works everywhere; safety-critical software is tested differently from a mobile game.
7. **Absence-of-defects fallacy.** Finding and fixing many defects does not guarantee success. A system can be defect-free and still fail to meet users' needs, so validation matters as well as verification.

> Exam tip: questions usually describe a situation and ask which principle it shows. Look for the key idea: "too many combinations" is exhaustive testing, "most bugs in two modules" is clustering, "same tests, fewer bugs" is wear-out.`,
      },
      {
        id: 't1-4',
        num: '1.4',
        title: 'Test activities, testware and test roles',
        body: `### The test activities
| Activity | What happens |
| --- | --- |
| Test planning | Define the test objectives and the approach to meet them within the constraints |
| Test monitoring and control | Continuously compare progress with the plan (monitoring) and take action to meet the objectives (control) |
| Test analysis | Analyse the test basis to identify testable features and define and prioritise **test conditions**: "what to test" |
| Test design | Turn test conditions into **test cases**, identify coverage items, test data needs and the environment: "how to test" |
| Test implementation | Create test procedures and suites, test data, and set up the test environment |
| Test execution | Run the tests, compare actual and expected results, log results and report anomalies |
| Test completion | At milestones: archive useful testware, shut down the environment, record lessons learned, write the completion report |

The activities often overlap or run in parallel and are adapted to the context. In Agile they happen in every iteration.

### Test process in context
How testing is done depends on stakeholders, team skills, business domain, technical factors, project constraints (scope, time, budget), organisational factors and the SDLC in use.

### Testware
Each activity produces work products, for example: test plan and risk register (planning), progress reports (monitoring), prioritised test conditions (analysis), test cases and test charters (design), test procedures, scripts, suites and test data (implementation), test logs and defect reports (execution), and the completion report and lessons learned (completion). Testware is managed with **configuration management**.

### Traceability
Traceability links elements of the test basis to the testware and results: requirements to test conditions to test cases to results and defects. It shows coverage, supports impact analysis when something changes, makes testing auditable and helps report on progress in business terms.

### Roles in testing
- The **test management role** owns the test process and the team: planning, monitoring and control, completion.
- The **testing role** does the engineering: analysis, design, implementation and execution.

One person can take both roles; in Agile, the team takes on many test management tasks.`,
      },
      {
        id: 't1-5',
        num: '1.5',
        title: 'Essential skills and good practices',
        body: `### Generic skills for testers
- Testing knowledge (techniques, test types) to be effective
- Thoroughness, carefulness, curiosity and attention to detail
- Good communication, active listening and being a team player
- Analytical and critical thinking, and creativity
- Technical knowledge (for example of tools) and domain knowledge

Testers often bring bad news. People can react to it as criticism of themselves (confirmation bias makes it hard to accept information that disagrees with what we believe), so testers communicate defects constructively: factual, neutral and focused on the product, not the author.

### The whole-team approach
Any team member with the right knowledge and skills can do any task, and **everyone is responsible for quality**. Testers work closely with business representatives (for example to write acceptance tests) and with developers (for example to agree the test strategy and automation approach). This improves team dynamics, communication and collaboration.

The whole-team approach is not always right: in safety-critical systems a high level of independence may be needed.

### Independence of testing
Independence ranges from none (authors test their own work), to some (colleagues from the same team), to high (testers outside the team), to very high (testers from outside the organisation).

| Benefits | Drawbacks |
| --- | --- |
| Testers see different kinds of failures because their background and biases differ from the author's | Testers may be isolated from the team, causing communication problems or an adversarial relationship |
| They can challenge or disprove the stakeholders' assumptions | Developers may lose a sense of responsibility for quality |
| | Independent testers can be seen as a bottleneck or blamed for delays |

> Exam tip: the best answer usually combines levels: developers test their own components, independent testers handle system and acceptance testing.`,
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════
  {
    chapter: 2,
    summary: 'How testing fits each lifecycle, test-first approaches, DevOps and shift left, test levels and types, and maintenance testing.',
    sections: [
      {
        id: 't2-1',
        num: '2.1',
        title: 'Testing in the context of the SDLC',
        body: `The software development lifecycle (SDLC) chosen affects testing: the scope and timing of test activities, the detail of test documentation, the choice of techniques and approach, the level of automation, and the role of the tester.

- In **sequential models** (waterfall, V-model) testers join requirement reviews and test analysis and design early, but dynamic testing cannot start until code exists.
- In **iterative and incremental models** (Agile, Scrum, Kanban) static and dynamic testing happen at every level in every iteration. Frequent change makes fast feedback and **automated regression testing** essential, and experience-based testing is common.

### Good practices in any SDLC
- For every development activity there is a corresponding test activity, so everything is quality controlled.
- Different test levels have specific and different test objectives, so testing is thorough without redundancy.
- Test analysis and design for a level starts during the matching development phase, following early testing.
- Testers review work products as soon as drafts are available, so defects are found early (shift left).

### Testing as a driver for development
| Approach | Idea |
| --- | --- |
| **TDD** (test-driven development) | Write a failing unit test first, write code to pass it, then refactor. Directs coding through tests. |
| **ATDD** (acceptance test-driven development) | Derive tests from acceptance criteria during story design, before the story is implemented. |
| **BDD** (behaviour-driven development) | Express desired behaviour as examples in a simple language, usually Given/When/Then, that stakeholders understand and that can be turned into executable tests. |

All three are test-first: tests are written before the code, and they often stay on as automated regression tests.

### DevOps and testing
DevOps brings development and operations together with a CI/CD delivery pipeline.

| Benefits for testing | Risks and challenges |
| --- | --- |
| Fast feedback on code quality and whether changes break existing code | The delivery pipeline must be defined and set up |
| CI promotes shift left: developers submit quality code with component tests and static analysis | CI/CD tools must be introduced and maintained |
| Automation supports stable test environments | Test automation needs resources and can be hard to set up and maintain |
| Better view of non-functional quality (performance, reliability) | Manual testing is still needed, especially from the user's perspective |

### Shift left
Shift left means testing earlier. Good practices: review the specification from a tester's perspective, write test cases before the code is written, use CI with fast component tests, run static analysis before dynamic testing, and start non-functional testing at component level where possible. It can cost more effort early but saves much more later.

### Retrospectives
At the end of an iteration or project the team discusses what went well, what to improve and how. For testing, benefits include higher test effectiveness and efficiency, better testware, team bonding, better test basis quality and better cooperation between developers and testers.`,
      },
      {
        id: 't2-2',
        num: '2.2',
        title: 'Test levels and test types',
        body: `**Test levels** are groups of test activities organised and managed together, each tied to a stage of development. **Test types** are groups of test activities related to specific quality characteristics. Most test types can be performed at every level.

### The five test levels
| Level | Focus | Typically by |
| --- | --- | --- |
| **Component testing** (also called unit testing) | Components in isolation; often needs harnesses or unit test frameworks | Developers in their environment |
| **Component integration testing** | Interfaces and interactions between components | Developers or testers; depends on the integration strategy (bottom-up, top-down, big-bang) |
| **System testing** | Overall behaviour and capabilities of the whole system, functional and non-functional (for example usability), often in a representative environment | An independent test team |
| **System integration testing** | Interfaces with other systems and external services | Testers, ideally in environments like production |
| **Acceptance testing** | Validation and readiness for deployment; are the business needs met? | Intended users |

Forms of acceptance testing: **user acceptance testing (UAT)**, **operational acceptance testing** (backup and restore, installation, disaster recovery, user management, maintenance tasks), **contractual and regulatory acceptance testing**, **alpha testing** (at the developer's site) and **beta testing** (at users' own sites).

### Test types
- **Functional testing**: what the system should do. Evaluates functional completeness, correctness and appropriateness.
- **Non-functional testing**: how well the system behaves. ISO/IEC 25010 characteristics: performance efficiency, compatibility, usability (interaction capability), reliability, security, maintainability, portability (flexibility) and safety. Non-functional testing should start early; some of it needs a very specific environment, such as a usability lab.
- **Black-box testing**: specification-based; tests derived from documentation outside the test object.
- **White-box testing**: structure-based; tests derived from the internal structure, such as code, architecture or data flows.

### Confirmation and regression testing
Both are triggered by changes (fixes, new features, environment changes), which is why they are called change-related testing.

- **Confirmation testing** checks that the original defect has been fixed, usually by re-running the tests that failed, possibly plus new tests.
- **Regression testing** checks that the change has not caused unwanted consequences elsewhere, including in connected systems. **Impact analysis** helps decide its scope.

Regression suites are run many times and grow with each iteration, so they are strong candidates for automation, ideally within CI.

> Exam tip: the exam uses "component testing", "confirmation testing" and "regression testing". Practitioner words like "unit test", "re-test" or "smoke test" may appear only as distractors.`,
      },
      {
        id: 't2-3',
        num: '2.3',
        title: 'Maintenance testing',
        body: `Maintenance testing is testing of a system that is already in operation, after it changes. Changes can be corrective (fixes), adaptive (to a changed environment) or perfective (improved performance or maintainability), planned or unplanned (hotfixes).

### Triggers for maintenance testing
- **Modifications**: planned enhancements, corrective changes and hotfixes
- **Upgrades or migrations** of the operational environment, for example to a new platform; this can need data conversion testing
- **Retirement** of an application, which may need testing of data archiving and of restore and retrieval procedures if data must be kept for a long time

### Scope
The scope depends on the risk of the change, the size of the existing system and the size of the change. **Impact analysis** before the change shows the intended and possible side effects and which areas need regression testing; it can also help decide whether to make the change at all.

Impact analysis is harder when specifications are out of date or missing, test cases are not documented, traceability is missing, tool support is weak, or the people involved lack domain knowledge.`,
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════
  {
    chapter: 3,
    summary: 'Finding defects without running the code: what static testing is for, the review process, the roles and the four review types.',
    sections: [
      {
        id: 't3-1',
        num: '3.1',
        title: 'Static testing basics',
        body: `In static testing the software does not need to run. Code, specifications, designs and other work products are evaluated by **manual examination** (reviews) or with **tools** (static analysis).

### What can be examined
Almost any work product: requirements specifications, epics and user stories, acceptance criteria, architecture and design documents, source code, test plans, test cases and test charters, user guides, contracts, project plans and models. A work product needs a structure that can be checked; for tool analysis it needs a formal syntax.

Work products that are hard to interpret by humans, and third-party executable code that may not be analysed for legal reasons, are not suitable.

### Value of static testing
- Finds defects in the earliest phases, when they are cheapest to fix
- Finds defects that dynamic testing cannot, such as unreachable code, poorly implemented design patterns and defects in non-executable work products
- Evaluates quality and builds confidence in work products
- Verifies requirements and helps stakeholders agree on them, reducing misunderstandings
- Static analysis can find problems in code before dynamic testing and is cheap to run, often within CI

Reviews cost effort, but the total project cost is normally much lower because fewer defects reach later phases.

### Static vs dynamic testing
| Static testing | Dynamic testing |
| --- | --- |
| Finds defects directly in work products | Causes failures, which are analysed to find defects |
| Can find defects on paths that are rarely executed or hard to reach | Needs the code to run |
| Can be applied to non-executable work products | Applies to executable work products |
| Measures characteristics that do not depend on execution, such as maintainability | Measures characteristics that depend on execution, such as performance |

Typical defects that static testing finds more easily: requirement defects (inconsistencies, ambiguities, omissions), design defects, coding defects (undefined variables, unreachable or duplicated code, excessive complexity), deviations from standards, wrong interface specifications, security vulnerabilities, and gaps in test basis coverage.`,
      },
      {
        id: 't3-2',
        num: '3.2',
        title: 'Feedback and the review process',
        body: `### Early and frequent stakeholder feedback
Frequent feedback from stakeholders communicates potential quality problems early. Without it, the product may not match what stakeholders actually want, leading to costly rework, missed deadlines, blame and even project failure. Feedback during development keeps the team focused on the features that deliver the most value.

### The review process
The ISO/IEC 20246 generic review process has five activities:

1. **Planning**: define the scope, purpose, work product, quality characteristics to evaluate, focus areas, exit criteria, standards, effort and timeframe.
2. **Review initiation**: make sure everyone is ready: access to the work product, understood roles, materials received.
3. **Individual review**: each reviewer assesses the work product on their own, using techniques such as checklist-based or scenario-based reviewing, and records anomalies, recommendations and questions.
4. **Communication and analysis**: anomalies are discussed (often in a meeting), their status, ownership and actions are decided, and the review is evaluated against its exit criteria.
5. **Fixing and reporting**: defect reports are created for corrections, the author fixes them, and results are reported; when exit criteria are met the work product can be accepted.

### Roles in reviews
| Role | Responsibility |
| --- | --- |
| Manager | Decides what is reviewed, provides resources such as staff and time |
| Author | Creates the work product and fixes it |
| Moderator (facilitator) | Runs review meetings: mediation, time management, a safe review environment |
| Scribe (recorder) | Collates anomalies from reviewers and records review information such as decisions |
| Reviewer | Performs the review; may be a project member, a subject expert or another stakeholder |
| Review leader | Takes overall responsibility: decides who is involved, organises when and where |

### Review types
| Type | Main purpose | Notes |
| --- | --- | --- |
| **Informal review** | Find anomalies | No defined process, no formal documented output |
| **Walkthrough** | Evaluate quality, build confidence, educate reviewers, gain consensus, generate ideas, motivate, find anomalies | Led by the **author**; individual review before is optional |
| **Technical review** | Gain consensus and make decisions on a technical problem, plus find anomalies and evaluate quality | Technically qualified reviewers, led by a **moderator** |
| **Inspection** | Find the maximum number of anomalies; collect metrics to improve the SDLC and the inspection process | The most formal type; follows the complete generic process; the author cannot be the review leader or scribe |

### Success factors for reviews
- Clear objectives and measurable exit criteria (never evaluating participants)
- Choosing the review type that fits the objectives, the work product and the participants
- Reviewing in small chunks so reviewers keep concentration
- Giving feedback to stakeholders and authors so they can improve
- Enough time for participants to prepare
- Management support
- Making reviews part of the organisation's culture, to promote learning and process improvement
- Training for all participants
- Facilitated meetings

> Exam tip: "led by the author" means walkthrough. "Metrics", "most formal" and "maximum anomalies" mean inspection.`,
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════
  {
    chapter: 4,
    summary: 'The biggest chapter: black-box, white-box, experience-based and collaborative test techniques, with the calculations the exam asks for.',
    sections: [
      {
        id: 't4-1',
        num: '4.1',
        title: 'Test techniques overview',
        body: `Test techniques help testers in test analysis (what to test) and test design (how to test). They give a systematic way to define test conditions, coverage items and test data, and a small but sufficient set of test cases.

| Category | Based on | Examples |
| --- | --- | --- |
| **Black-box** (specification-based) | Behaviour of the test object, without reference to its internal structure | Equivalence partitioning, boundary value analysis, decision tables, state transitions |
| **White-box** (structure-based) | Internal structure and processing of the test object | Statement testing, branch testing |
| **Experience-based** | Knowledge and experience of testers | Error guessing, exploratory testing, checklist-based testing |

Black-box test cases do not depend on how the software is designed, so they stay valid when the implementation changes but the behaviour does not. White-box tests can only be designed once the design or code exists. Experience-based techniques complement both and find defects that systematic techniques miss.`,
      },
      {
        id: 't4-2',
        num: '4.2',
        title: 'Black-box test techniques',
        body: `### Equivalence partitioning (EP)
Divide data into **partitions** that the test object should process the same way. If one value in a partition finds a defect, any other value in it should too, so one value per partition is enough. Partitions can be valid or invalid, must not overlap and must not be empty.

Coverage = partitions exercised ÷ total partitions (valid and invalid). With several input fields, **each choice coverage** needs every partition of every field at least once, so the minimum number of tests equals the largest number of partitions in any one field.

\`\`\`
Age field, valid 18–60 (whole numbers)
≤17 invalid  |  18–60 valid  |  ≥61 invalid   →  3 tests, e.g. 10, 35, 70
\`\`\`

### Boundary value analysis (BVA)
BVA tests the edges of **ordered** partitions, because developers often get boundaries wrong (for example \`<\` instead of \`<=\`).

- **2-value BVA**: each boundary value and its closest neighbour in the adjacent partition.
- **3-value BVA**: each boundary value plus both of its neighbours. It is more rigorous and can find defects 2-value misses.

\`\`\`
Valid 18–60, whole numbers
2-value: 17, 18, 60, 61               → 4 values
3-value: 17, 18, 19, 59, 60, 61       → 6 values
Coverage = boundary values exercised ÷ total boundary values
\`\`\`

The closest neighbour depends on the precision: for prices in 0.01 steps with a maximum of 999.99, the upper boundary values are 999.99 and 1000.00.

### Decision table testing
Decision tables test combinations of conditions and the actions that result. Each column is a **decision rule**: a unique combination of conditions with its actions.

- Full table: the number of rules is the product of the number of values of each condition (3 Boolean conditions → 2 × 2 × 2 = 8).
- Infeasible combinations are removed; rules where a condition does not change the outcome can be **collapsed** (shown as "–").
- Coverage = decision rules exercised ÷ feasible decision rules.

\`\`\`
                R1   R2   R3   R4
Member          Y    Y    N    N
Coupon          Y    N    Y    N
-------------------------------------
Discount        15%  10%  5%   0%
\`\`\`

### State transition testing
A state transition diagram (or table) models the states of a system and the **events** that cause **transitions** between them, sometimes with guard conditions and actions. A state table also shows invalid transitions (state/event pairs with no transition).

| Coverage criterion | Requires | Coverage items |
| --- | --- | --- |
| All states | Visiting every state | States |
| Valid transitions (0-switch) | Exercising every valid transition | Valid transitions |
| All transitions | Every valid transition exercised and every invalid one attempted | All transitions in the state table |

All transitions coverage subsumes valid transitions coverage, which subsumes all states coverage. To avoid fault masking, test only one invalid transition per test case.

> Exam tip: number of invalid transitions = (states × events) − valid transitions. A single long test case can often cover all valid transitions.`,
      },
      {
        id: 't4-3',
        num: '4.3',
        title: 'White-box test techniques',
        body: `### Statement testing and coverage
Coverage items are **executable statements**. The aim is to design tests that execute statements until the coverage target is reached.

Statement coverage = statements executed ÷ total executable statements.

100% statement coverage means every statement ran at least once, so a defect in any statement may have been triggered, but not necessarily: it may only fail with certain data. It also does not test every decision outcome.

### Branch testing and coverage
A **branch** is a transfer of control between two nodes in the control flow graph. Conditional branches come from decisions: each decision has a true and a false outcome. Coverage items are the branches.

Branch coverage = branches exercised ÷ total branches.

**Branch coverage subsumes statement coverage**: any set of tests that achieves 100% branch coverage also achieves 100% statement coverage, but not the other way round.

\`\`\`
total = price
IF member = TRUE THEN
    total = total * 0.9
ENDIF
RETURN total

100% statement coverage:  1 test   (member = TRUE runs every statement)
100% branch coverage:     2 tests  (member = TRUE and member = FALSE)
\`\`\`

The IF with no ELSE is the classic example: the false outcome runs no extra statement, so statement coverage does not need it, but branch coverage does.

\`\`\`
IF x > 0 THEN y = 1 ENDIF
IF z > 5 THEN y = y + 2 ENDIF

Test x = 3, z = 9 takes both true outcomes.
One more test with x ≤ 0 and z ≤ 5 takes both false outcomes → 100% branch coverage with 2 tests.
\`\`\`

### The value of white-box testing
- The whole implementation is taken into account, so defects can be found even when specifications are vague, outdated or incomplete.
- It gives an objective coverage measure and can be used in static testing (for example dry runs of code) as well.
- Its weakness: if the software does not implement a requirement, white-box testing cannot detect the omission. Black-box techniques are needed for that.`,
      },
      {
        id: 't4-4',
        num: '4.4',
        title: 'Experience-based test techniques',
        body: `### Error guessing
Anticipate the errors developers make, the defects that result and the failures they cause, using knowledge of:
- how the application has worked in the past
- the types of errors developers tend to make, and the defects they cause
- the types of failures in similar applications

Errors, defects and failures may relate to inputs (wrong values accepted), outputs (wrong format), logic, computation (incorrect operator), interfaces or data. **Fault attacks** make error guessing methodical: create or obtain a list of possible errors, defects and failures, then design tests that expose them.

### Exploratory testing
Tests are designed, executed and evaluated at the same time while the tester learns about the test object. It is useful when specifications are poor or missing, under time pressure, or to complement formal techniques.

**Session-based** exploratory testing uses a time-box, a **test charter** with the test objectives to guide the session, and a debriefing afterwards to discuss results. It works best for testers who are experienced, domain-aware and have strong analytical skills, curiosity and creativity.

### Checklist-based testing
Tests cover test conditions from a checklist built from experience, knowledge of what matters to users, or why and how software fails. Checklist items should not be things that can be checked automatically, things better suited as entry or exit criteria, or overly general items.

Checklists must be updated regularly: developers learn to avoid the listed mistakes, so items lose value, and new kinds of defects appear. Without detailed test cases, checklists give guidelines and consistency while still allowing variation, which can increase coverage.`,
      },
      {
        id: 't4-5',
        num: '4.5',
        title: 'Collaboration-based test approaches',
        body: `These approaches focus on avoiding defects through collaboration and communication, rather than only finding them.

### Collaborative user story writing
A user story represents a feature of value to a user or purchaser of the system. It has three critical aspects, the **3 Cs**:
- **Card**: the medium describing the story, such as an index card or a backlog entry
- **Conversation**: explains how the software will be used; can be documented or verbal
- **Confirmation**: the acceptance criteria

The usual format is "As a [role], I want [goal to be accomplished], so that I can [resulting business value for the role]". Business, development and testing write stories together, using techniques such as brainstorming and mind maps.

Good stories follow **INVEST**: Independent, Negotiable, Valuable, Estimable, Small and **Testable**. If stakeholders cannot say how to test a story, it may not be clear enough.

### Acceptance criteria
Acceptance criteria are the conditions a story must meet to be accepted. They define the scope, help reach consensus, describe positive and negative scenarios, are the basis for acceptance testing and allow accurate planning and estimation.

Two common formats:
- **Scenario-oriented**: Given/When/Then, as used in BDD
- **Rule-oriented**: a bullet-point verification list, or a tabulated input/output mapping

### Acceptance test-driven development (ATDD)
ATDD is a test-first approach: test cases are created **before** the user story is implemented, by team members with different perspectives (customers, developers, testers).

1. A **specification workshop** analyses, discusses and writes the user story and its acceptance criteria, resolving ambiguities and defects.
2. **Test cases** are created from the acceptance criteria, as examples of how the software should behave. Positive tests come first, then negative tests, then non-functional characteristics.
3. Tests are written in natural language that stakeholders understand, with the preconditions, inputs and postconditions needed. They should cover all the criteria and not go beyond them.

When the test cases follow a format a test automation framework supports, developers can automate them while implementing the feature; the acceptance tests then become executable requirements.`,
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════
  {
    chapter: 5,
    summary: 'Planning, estimating, prioritising, managing risk, monitoring and reporting, configuration management and defect management.',
    sections: [
      {
        id: 't5-1',
        num: '5.1',
        title: 'Test planning',
        body: `### Purpose and content of a test plan
A test plan describes the objectives, resources and processes for a test project. It documents how the test objectives will be reached, helps make sure the test activities meet the criteria, serves as a means of communication with stakeholders and shows that testing follows the test policy and strategy.

Planning makes testers think ahead about risks, schedules, people, tools, costs and effort. Typical content:
- Context: scope, objectives, constraints, test basis
- Assumptions and constraints
- Stakeholders: roles, responsibilities, hiring and training needs
- Communication: forms and frequency, documentation templates
- Risk register: product and project risks
- Test approach: test levels, types, techniques, deliverables, entry and exit criteria, independence, metrics, test data and environment needs
- Budget and schedule

### The tester in iteration and release planning
In **release planning** testers help write testable stories and acceptance criteria, take part in project and quality risk analyses, estimate test effort for the stories and plan testing for the release. In **iteration planning** they take part in detailed risk analysis of stories, check testability, break stories into tasks (especially testing tasks), estimate test effort and refine the functional and non-functional aspects of the test object.

### Entry and exit criteria
- **Entry criteria** define the preconditions for starting an activity: availability of resources (people, tools, environments, test data, budget, time), of testware (test basis, testable requirements, stories, test cases) and the initial quality level of the test object (for example, all smoke tests have passed).
- **Exit criteria** define what must be achieved to declare an activity complete: thoroughness measures (coverage reached, number of unresolved defects, defect density, failed tests) and binary yes/no criteria (planned tests executed, static testing done, all defects reported, regression tests automated).

Running out of time or budget can also be a valid exit criterion if stakeholders accept the risk of going live. In Agile, exit criteria are often called the **Definition of Done** and entry criteria for a user story the **Definition of Ready**.

### Estimation techniques
| Technique | How it works |
| --- | --- |
| **Ratio-based** (metrics-based) | Uses figures from previous projects, such as the development-to-test effort ratio |
| **Extrapolation** (metrics-based) | Uses measurements taken as early as possible in the current project, then extrapolates, for example average effort per iteration |
| **Wideband Delphi** (expert-based) | Experts estimate in isolation, discuss deviations, and repeat until they reach consensus. Planning poker is a variant |
| **Three-point estimation** (expert-based) | Experts give optimistic (a), most likely (m) and pessimistic (b) estimates |

\`\`\`
Three-point:  E = (a + 4m + b) / 6      SD = (b − a) / 6
              a = 6, m = 9, b = 18  →  E = 60 / 6 = 10,  SD = 12 / 6 = 2  →  10 ± 2

Ratio-based:  dev : test = 3 : 2, development effort 600 days
              test effort = 600 × 2 / 3 = 400 days
\`\`\`

### Test case prioritisation
- **Risk-based**: tests covering the most important risks run first.
- **Coverage-based**: tests achieving the highest coverage run first. In **additional coverage** prioritisation, the test with the highest coverage runs first and each next one adds the most coverage not yet achieved.
- **Requirements-based**: priority comes from the stakeholders' priority for the requirements.

Ideally tests run in priority order, but **dependencies** can force a lower-priority test to run first: if a high-priority test depends on a lower one, run the lower one first. Resource availability (tools, environments, people) can also affect the order.

### Test pyramid
The test pyramid shows that tests have different granularity. Lower layers hold small, isolated, fast tests that check a small piece of functionality, so many are needed for coverage. Higher layers hold complex, slower, high-level tests that check large pieces of functionality, so fewer are needed. A common model: unit (component) tests at the bottom, then service tests, then UI tests at the top.

### Testing quadrants
| | Supporting the team | Critiquing the product |
| --- | --- | --- |
| **Technology facing** | **Q1**: component and component integration tests, automated, in CI | **Q4**: non-functional tests (other than usability), often automated, such as performance and security |
| **Business facing** | **Q2**: functional tests, examples, story tests, prototypes and simulations, checking acceptance criteria | **Q3**: exploratory testing, usability testing, user acceptance testing, often manual |`,
      },
      {
        id: 't5-2',
        num: '5.2',
        title: 'Risk management',
        body: `A **risk** is a potential event or situation whose occurrence causes an adverse effect. It has two factors:

\`\`\`
Risk level = likelihood (probability of occurrence) × impact (the harm if it happens)
\`\`\`

Example: R1 likelihood 4, impact 2 → 8. R2 likelihood 3, impact 4 → 12. R2 has the higher risk level and is tested earlier and more thoroughly.

Risk management consists of **risk analysis** (identification and assessment) and **risk control** (mitigation and monitoring). Risk-based testing selects, prioritises and manages test activities based on risk analysis and risk control.

### Project risks and product risks
- **Project risks** affect the management and control of the project: organisational issues (delays, inaccurate estimates, cost cutting), people issues (insufficient skills, conflicts, communication problems, staff shortages), technical issues (scope creep, poor tool support) and supplier issues (third-party delivery failures, a supplier going out of business). They can affect schedule, budget or scope.
- **Product risks** relate to the quality characteristics of the product: missing or wrong functionality, incorrect calculations, runtime failures, poor architecture, inefficient algorithms, slow response times, poor user experience, security vulnerabilities. Consequences include user dissatisfaction, loss of revenue or reputation, harm to third parties, high maintenance cost and, in the worst case, physical damage, injury or death.

### Product risk analysis
Risk analysis identifies and assesses product risks to focus testing and minimise residual risk. It is done as early as possible.

- **Risk identification**: brainstorming, workshops, interviews, cause-effect diagrams.
- **Risk assessment**: categorising risks, determining likelihood, impact and level, prioritising and proposing responses. It can be quantitative (likelihood × impact) or qualitative (a risk matrix).

Results can determine the test scope, the test levels and types, the techniques and coverage, the test effort for each task, the order of testing, and whether activities other than testing could reduce the risk.

### Product risk control
- **Risk mitigation** carries out the actions proposed in assessment. Response options: mitigation by testing, risk acceptance, risk transfer, or a contingency plan.
- **Risk monitoring** checks that mitigation actions are effective, gathers information to improve the risk assessment and identifies emerging risks.

Testing mitigates product risks by selecting testers with the right experience, the right level of independence, reviews and static analysis, the right techniques and coverage, the right test types for the affected quality characteristics, and dynamic testing including regression testing.`,
      },
      {
        id: 't5-3',
        num: '5.3',
        title: 'Test monitoring, control and completion',
        body: `- **Test monitoring** gathers information about testing to assess progress and measure whether the exit criteria or the associated tasks are satisfied.
- **Test control** uses that information to give guidance and take corrective action, such as reprioritising tests when a risk becomes an issue, re-evaluating whether a test item meets entry or exit criteria after rework, adjusting the schedule, or adding resources.
- **Test completion** collects data from completed test activities to consolidate experience, testware and other information, at milestones such as the end of a test level, an iteration or a release.

### Metrics used in testing
- Project progress metrics: task completion, resource usage, test effort
- Test progress metrics: test case implementation progress, environment preparation progress, number of tests run, passed and failed, test execution time
- Product quality metrics: availability, response time, mean time to failure
- Defect metrics: number and priority of defects found and fixed, defect density, defect detection percentage
- Risk metrics: residual risk level
- Coverage metrics: requirements coverage, code coverage
- Cost metrics: cost of testing, organisational cost of quality

### Test reports
- **Test progress reports** are produced regularly during testing (daily, weekly) and include the test period, progress against the plan, impediments and workarounds, metrics, new and changed risks, and testing planned for the next period.
- A **test completion report** is prepared when a test level, iteration or project ends, ideally when the exit criteria are met. It includes a summary, an evaluation of testing and product quality against the plan, deviations, impediments, metrics, unmitigated risks and defects not fixed, and lessons learned.

Reports are tailored to their **audience**: the technical detail a test team needs differs from the status, risks and readiness a business stakeholder needs.

### Communicating test status
Options include verbal communication with team members, dashboards (CI/CD dashboards, task boards, burn-down charts), electronic channels (email, chat), online documentation and formal test reports. Formal reports suit distributed teams or regulated settings; informal channels suit close-knit teams.`,
      },
      {
        id: 't5-4',
        num: '5.4',
        title: 'Configuration management',
        body: `Configuration management (CM) provides a discipline for identifying, controlling and tracking work products such as test plans, test strategies, test conditions, test cases, test scripts, test results, test logs and test reports as **configuration items**.

For complex configuration items, such as a test environment, CM records the items it consists of, their relationships and versions. If the item is approved for testing, it becomes a **baseline** and can only be changed through a formal change control process.

To support testing properly, CM ensures that:
- All configuration items, including test items (individual parts of the test object), are uniquely identified, version controlled, tracked for changes and related to other items, so traceability is maintained through the test process
- All identified documentation and software items are referenced unambiguously in the test documentation

Continuous integration, continuous delivery, continuous deployment and the associated testing are normally implemented as part of an automated DevOps pipeline, which normally includes automated CM.

> Exam tip: the point of CM in testing is reproducibility: you can tell exactly which version of the software, environment and testware produced a result.`,
      },
      {
        id: 't5-5',
        num: '5.5',
        title: 'Defect management',
        body: `Finding defects is one of the main objectives of testing, so an established defect management process is essential. Defects are handled from discovery to closure, and the process covers the workflow and the rules for classification.

Reported **anomalies** may turn out to be real defects or something else (false positives, change requests). They are analysed and classified, a response is decided (fix it, or keep it as it is), and the report is closed.

### Objectives of a defect report
- Give the people responsible for handling the defect enough information to resolve it
- Provide a means of tracking the quality of the work product
- Provide ideas for improving the development and test process

### Typical content of a defect report (from dynamic testing)
- Unique identifier
- Title with a short summary of the anomaly
- Date observed, issuing organisation and author, including their role
- Identification of the test object and test environment
- Context: the test case being run, the test activity, the SDLC phase and other relevant information such as the test technique, checklist or test data
- Description of the failure so it can be reproduced and resolved, including the steps that detected it and any relevant logs, database dumps, screenshots or recordings
- Expected results and actual results
- **Severity** of the defect (degree of impact) on the interests of stakeholders or requirements
- **Priority** to fix
- Status of the defect, for example open, deferred, duplicate, waiting to be fixed, awaiting confirmation testing, re-opened, closed, rejected
- References, for example to the test case

Some of this content is added automatically by defect management tools. Defects found in static testing, especially in reviews, are usually documented differently, for example as review meeting notes.

> Exam tip: severity is how bad the impact is; priority is how soon it should be fixed. A typo in the company name on the home page is low severity but high priority.`,
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════
  {
    chapter: 6,
    summary: 'The kinds of tools testers use, and the benefits and risks of test automation.',
    sections: [
      {
        id: 't6-1',
        num: '6.1',
        title: 'Tool support for testing',
        body: `Test tools support and make many test activities more efficient. Types of tools:

| Tool type | Supports |
| --- | --- |
| **Management tools** | The SDLC, requirements, tests, defects and configuration management; increase efficiency of the test process |
| **Static testing tools** | Reviews and static analysis |
| **Test design and implementation tools** | Generation of test cases, test data and test procedures |
| **Test execution and coverage tools** | Automated test execution and coverage measurement |
| **Non-functional testing tools** | Non-functional testing that is hard or impossible to do manually, such as performance and load testing |
| **DevOps tools** | The DevOps delivery pipeline, workflow tracking, automated build processes, CI/CD |
| **Collaboration tools** | Communication |
| **Scalability and deployment standardisation tools** | For example virtual machines and containerisation tools |
| **Other tools** | Anything that helps testing, for example a spreadsheet |`,
      },
      {
        id: 't6-2',
        num: '6.2',
        title: 'Benefits and risks of test automation',
        body: `Simply acquiring a tool does not guarantee success. Each new tool takes effort to get real, lasting benefits, and it brings risks as well as potential benefits.

### Potential benefits
- Time saved by reducing repetitive manual work, such as running regression tests, re-entering the same test data, comparing expected and actual results, and checking against coding standards
- Prevention of simple human errors through greater consistency and repeatability, for example tests derived consistently from requirements, test data created systematically, and tests executed in the same order and frequency
- More objective assessment (such as coverage) and measures too complex for humans to derive
- Easier access to information about testing to support test management and reporting, such as statistics, graphs and aggregated data on progress, defect rates and execution time
- Reduced test execution times, giving earlier defect detection, faster feedback and faster time to market
- More time for testers to design new, deeper and more effective tests

### Potential risks
- Unrealistic expectations about the benefits of a tool, including functionality and ease of use
- Inaccurate estimates of the time, cost and effort to introduce a tool, maintain test scripts and change the existing manual test process
- Using a test tool when manual testing is more appropriate
- Relying on a tool too much, for example ignoring the need for human critical thinking
- Dependency on the tool vendor, which may go out of business, retire the tool, sell it to another vendor or give poor support
- Using an open-source tool that may be abandoned, so no further updates are available, or whose internal components need frequent updates
- The automation tool not being compatible with the development platform
- Choosing an unsuitable tool that does not meet regulatory requirements or safety standards

> Exam tip: "automation removes the need for manual testing" and "automated scripts need no maintenance" are always wrong.`,
      },
    ],
  },
];

export function theoryFor(ch: Chapter): ChapterTheory {
  return THEORY.find((t) => t.chapter === ch)!;
}

export const STUDIED_KEY = 'qa-theory-studied-v1';

export function loadStudied(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STUDIED_KEY) || '[]') as string[];
  } catch {
    return [];
  }
}

export function saveStudied(ids: string[]) {
  try {
    localStorage.setItem(STUDIED_KEY, JSON.stringify(ids));
  } catch {
    /* storage blocked: ticks last for this visit only */
  }
}
