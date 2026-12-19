import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import PageShell from '../PageShell';
import { pageMeta } from '../../lib/seo';
import { CHAPTERS, chapterPool, EXAM, type Chapter } from '../../exam/exam';
import { loadStudied, theoryFor } from '../../exam/theory';

function studiedIn(n: Chapter) {
  const done = loadStudied();
  return theoryFor(n).sections.filter((s) => done.includes(s.id)).length;
}

const K_LEVELS: Record<Chapter, string> = { 1: 'K1–K2', 2: 'K1–K2', 3: 'K1–K2', 4: 'K1–K3', 5: 'K1–K3', 6: 'K1–K2' };

const TOC: { id: string; label: string; group?: string }[] = [
  { id: 'format', label: 'Exam format', group: 'Start here' },
  { id: 'plans', label: 'Study plans' },
  ...CHAPTERS.map((c, i) => ({ id: `chapter-${c.n}`, label: `${c.n}. ${c.short}`, group: i === 0 ? 'By chapter' : undefined })),
  { id: 'glossary', label: 'Glossary', group: 'Reference' },
  { id: 'tips', label: 'Exam-day tips' },
  { id: 'official', label: 'Official sources' },
];

const PLAN_2 = [
  ['Day 1', 'Ch.1: principles, error/defect/failure, test activities and testware'],
  ['Day 2', 'Ch.1: roles, skills, whole-team approach, independence → Chapter 1 practice'],
  ['Day 3', 'Ch.2: SDLC models, TDD/ATDD/BDD, DevOps, shift left, retrospectives'],
  ['Day 4', 'Ch.2: test levels, test types, confirmation vs regression, maintenance → Chapter 2 practice'],
  ['Day 5', 'Ch.3: static testing, review process, roles and review types → Chapter 3 practice'],
  ['Day 6', 'Ch.4: equivalence partitioning and boundary value analysis'],
  ['Day 7', 'Mock exam 1 under real conditions, then read every explanation'],
  ['Day 8', 'Ch.4: decision tables and state transition testing (work every example by hand)'],
  ['Day 9', 'Ch.4: statement/branch coverage, experience-based and collaborative → Chapter 4 practice'],
  ['Day 10', 'Ch.5: planning, entry/exit criteria, estimation, prioritisation'],
  ['Day 11', 'Ch.5: risk, monitoring, reporting, configuration and defect management → Chapter 5 practice'],
  ['Day 12', 'Ch.6: tools, benefits and risks of automation → Chapter 6 practice'],
  ['Day 13', 'Mock exam 2, then revise your two weakest chapters from the result breakdown'],
  ['Day 14', 'Mock exam 3. Aim for 30+ before booking'],
];

const PLAN_4 = [
  ['Week 1', 'Chapters 1–2: read the notes below, answer the daily question every day, practise both chapters twice.'],
  ['Week 2', 'Chapters 3–4: most of the week on Chapter 4, every calculation on paper. Mock exam 1 at the weekend.'],
  ['Week 3', 'Chapters 5–6: learn the estimation and risk formulas by heart. Mock exam 2 at the weekend.'],
  ['Week 4', 'Revise weak chapters from your results, re-read the glossary, Mock exam 3, then random papers until you pass three in a row.'],
];

const GLOSSARY: [string, string][] = [
  ['Acceptance criteria', 'Conditions a work product must meet to be accepted by stakeholders.'],
  ['Coverage', 'The degree to which coverage items have been exercised by a test suite, as a percentage.'],
  ['Defect', 'An imperfection or deficiency in a work product (also called a bug or fault).'],
  ['Error', 'A human action that produces an incorrect result (also called a mistake).'],
  ['Entry criteria', 'Conditions that must be met before an activity can start (Definition of Ready in Agile).'],
  ['Exit criteria', 'Conditions that must be met for an activity to be considered complete (Definition of Done in Agile).'],
  ['Failure', 'An event in which a component or system does not perform a required function within specified limits.'],
  ['Impact analysis', 'Identifying the consequences of a change, to decide what regression testing is needed.'],
  ['Product risk', 'A risk affecting the quality of the product, such as incorrect calculations or poor performance.'],
  ['Project risk', 'A risk affecting the success of the project, such as delays, staff shortages or supplier problems.'],
  ['Quality assurance', 'Process-oriented, preventive activities that build confidence quality requirements will be met.'],
  ['Quality control', 'Product-oriented, corrective activities, including testing, that check quality.'],
  ['Regression', 'A degradation in quality caused by a change; regression testing looks for it.'],
  ['Root cause', 'The fundamental reason a problem occurred; removing it prevents similar defects.'],
  ['Test basis', 'The body of knowledge used for test analysis and design (requirements, user stories, code…).'],
  ['Test case', 'Preconditions, inputs, actions, expected results and postconditions derived from test conditions.'],
  ['Test charter', 'Documentation of the goal and focus of an exploratory test session.'],
  ['Test condition', 'A testable aspect of a component or system identified as a basis for testing.'],
  ['Test object', 'The work product to be tested.'],
  ['Test oracle', 'A source to determine the expected results of a test.'],
  ['Test procedure', 'A sequence of test cases in execution order, with any setup and wrap-up actions.'],
  ['Testware', 'Work products produced during the test process: plans, cases, scripts, data, reports, logs.'],
  ['Traceability', 'The relationship between the test basis and testware, such as requirements and test cases.'],
  ['Validation', 'Checking that the system meets users’ and stakeholders’ needs in its operational environment.'],
  ['Verification', 'Checking that the system meets its specified requirements.'],
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="card res-section">
      <h2 className="card-title res-h2">{title}</h2>
      <div className="res-body">{children}</div>
    </section>
  );
}

function ChapterSection({ n, children, traps }: { n: Chapter; children: ReactNode; traps: ReactNode[] }) {
  const c = CHAPTERS[n - 1];
  return (
    <section id={`chapter-${n}`} className="card res-section res-chapter">
      <div className="res-chapter__head">
        <p className="in-label">Chapter {n}</p>
        <h2 className="card-title res-h2">{c.title}</h2>
        <div className="quiz-meta" style={{ marginTop: 12, marginBottom: 0 }}>
          <span className="tag tag--accent">{c.weight} exam questions</span>
          <span className="tag">{K_LEVELS[n]}</span>
          <span className="tag">{chapterPool(n).length} practice questions here</span>
        </div>
      </div>
      <div className="res-body">{children}</div>
      <div className="res-traps">
        <p className="in-label">Common exam traps</p>
        <ul>{traps.map((t, i) => <li key={i}>{t}</li>)}</ul>
      </div>
      <div className="res-steps no-print">
        <Link className="res-step" to={`/exam/resources/chapter-${n}`}>
          <span className="res-step__n mono">1</span>
          <span>
            <span className="res-step__title">Read the theory</span>
            <span className="res-step__meta mono small">{studiedIn(n)}/{theoryFor(n).sections.length} sections studied</span>
          </span>
        </Link>
        <Link className="res-step" to={`/exam/chapter-${n}`}>
          <span className="res-step__n mono">2</span>
          <span>
            <span className="res-step__title">Practise Chapter {n}</span>
            <span className="res-step__meta mono small">{chapterPool(n).length} questions · untimed</span>
          </span>
        </Link>
      </div>
    </section>
  );
}

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-90px 0px -60% 0px' },
    );
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [ids]);
  return active;
}

const TOC_IDS = TOC.map((t) => t.id);

export default function ExamResources() {
  const active = useActiveSection(TOC_IDS);
  return (
    <PageShell
      meta={pageMeta('/exam/resources')}
      eyebrow="ISTQB CTFL v4.0 · revision"
      wide
      intro={
        <p>
          Study for the Foundation Level exam chapter by chapter: a summary of each chapter and its exam traps here, the full theory on its own page, then a practice set to test yourself.
          Pair it with the <Link className="accent" to="/exam">timed mock exams</Link>.
        </p>
      }
    >
      <div className="res-layout">
        <nav className="res-side no-print" aria-label="On this page">
          {TOC.map((t) => (
            <div key={t.id}>
              {t.group && <p className="in-label res-side__group">{t.group}</p>}
              <a href={`#${t.id}`} className={active === t.id ? 'is-active' : ''}>{t.label}</a>
            </div>
          ))}
          <button type="button" className="btn btn--ghost btn--sm res-side__print" onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> Print / save PDF
          </button>
        </nav>

        <div className="res-content">
          <Section id="format" title="Exam format">
            <p>
              {EXAM.questions} multiple-choice questions, one correct answer each, {EXAM.minutes} minutes ({EXAM.extendedMinutes} if you take it in a second
              language). Pass mark: {EXAM.passMark}/{EXAM.questions} (65%). No negative marking, so never leave a question blank.
            </p>
            <div className="res-chapters">
              {CHAPTERS.map((c) => (
                <a key={c.n} href={`#chapter-${c.n}`} className="res-chapter-card">
                  <span className="mono small" style={{ color: 'var(--fg-3)' }}>Chapter {c.n}</span>
                  <span className="res-chapter-card__title">{c.title}</span>
                  <span className="res-chapter-card__meta">
                    <span className="res-weight"><span style={{ width: `${(c.weight / 11) * 100}%` }} /></span>
                    <span className="mono small">{c.weight} Qs</span>
                  </span>
                </a>
              ))}
            </div>
            <p><strong>K-levels</strong> say how deeply you need to know a topic:</p>
            <ul>
              <li><strong>K1 Remember</strong>: recall a term or fact (“Which review type…?”).</li>
              <li><strong>K2 Understand</strong>: explain, compare or classify (“What is the difference between…?”). Most questions are K2.</li>
              <li><strong>K3 Apply</strong>: use a technique on an example. These come from Chapters 4 and 5.</li>
            </ul>
          </Section>

          <Section id="plans" title="Study plans">
            <p>Short on time? Use the 2-week plan (about 1.5 hours a day). Working full time? The 4-week plan needs about 5 hours a week.</p>
            <h3 className="res-h3">2-week plan</h3>
            <div className="table-wrap">
              <table className="data">
                <tbody>{PLAN_2.map(([d, s]) => <tr key={d}><td className="mono" style={{ whiteSpace: 'nowrap' }}>{d}</td><td>{s}</td></tr>)}</tbody>
              </table>
            </div>
            <h3 className="res-h3">4-week plan</h3>
            <div className="table-wrap">
              <table className="data">
                <tbody>{PLAN_4.map(([d, s]) => <tr key={d}><td className="mono" style={{ whiteSpace: 'nowrap' }}>{d}</td><td>{s}</td></tr>)}</tbody>
              </table>
            </div>
          </Section>

          <ChapterSection
            n={1}
            traps={[
              'Error, defect and failure are not interchangeable: a person makes an error, the work product contains a defect, running it may cause a failure.',
              'Testing finds failures and defects; debugging finds and fixes the cause. Testers do not debug.',
              'QA is process-oriented and preventive; testing is quality control, product-oriented and corrective.',
              '“Tests wear out” is the v4.0 name for the pesticide paradox. Both may appear.',
            ]}
          >
            <h3 className="res-h3">Why test, and what testing is</h3>
            <ul>
              <li><strong>Test objectives</strong>: evaluate work products, trigger failures and find defects, ensure coverage, reduce risk, verify requirements, check compliance, give stakeholders information, build confidence, validate.</li>
              <li><strong>Verification</strong> = built right (meets the specification). <strong>Validation</strong> = right thing built (meets users’ needs).</li>
              <li>Testing is either <strong>dynamic</strong> (executing the software) or <strong>static</strong> (reviews and static analysis).</li>
              <li><strong>Root cause analysis</strong> finds the fundamental reason an error happened so similar defects are prevented.</li>
            </ul>
            <h3 className="res-h3">The seven principles</h3>
            <ol>
              <li>Testing shows the presence, not the absence, of defects.</li>
              <li>Exhaustive testing is impossible: prioritise with techniques and risk.</li>
              <li>Early testing saves time and money.</li>
              <li>Defects cluster together (Pareto).</li>
              <li>Tests wear out: update them to keep finding defects.</li>
              <li>Testing is context dependent.</li>
              <li>Absence-of-defects fallacy: a defect-free system can still fail users’ needs.</li>
            </ol>
            <h3 className="res-h3">Test activities and testware</h3>
            <div className="table-wrap">
              <table className="data">
                <tbody>
                  <tr><td>Planning</td><td className="muted">Objectives and approach → test plan</td></tr>
                  <tr><td>Monitoring &amp; control</td><td className="muted">Compare progress with the plan, take action → progress reports</td></tr>
                  <tr><td>Analysis</td><td className="muted">“What to test”: test conditions, prioritised</td></tr>
                  <tr><td>Design</td><td className="muted">“How to test”: test cases, coverage items, test data needs</td></tr>
                  <tr><td>Implementation</td><td className="muted">Procedures, suites, test data, environment</td></tr>
                  <tr><td>Execution</td><td className="muted">Run, compare actual vs expected, log, report defects</td></tr>
                  <tr><td>Completion</td><td className="muted">Archive testware, lessons learned → completion report</td></tr>
                </tbody>
              </table>
            </div>
            <h3 className="res-h3">People and skills</h3>
            <ul>
              <li><strong>Roles</strong>: the test management role (process, team, planning, control) and the testing role (analysis, design, implementation, execution).</li>
              <li><strong>Whole-team approach</strong>: anyone with the skills can do any task; quality is everyone’s responsibility.</li>
              <li><strong>Independence</strong> brings different viewpoints and less bias, but can cause isolation and slow feedback.</li>
              <li><strong>Traceability</strong> links test basis and testware, supporting coverage evaluation and impact analysis.</li>
            </ul>
          </ChapterSection>

          <ChapterSection
            n={2}
            traps={[
              'Confirmation testing re-runs the failed test to check the fix; regression testing checks nothing else broke.',
              'Component integration (between components) vs system integration (with other systems and external services).',
              'Maintenance testing is for systems already in operation: modifications, upgrades/migrations and retirement.',
              'Say “component testing”, with “unit testing” only as the alternative name.',
            ]}
          >
            <h3 className="res-h3">Testing in any lifecycle</h3>
            <ul>
              <li>Every development activity has a corresponding test activity; each test level has its own objectives.</li>
              <li>Test analysis and design start during the matching development activity; testers review drafts early.</li>
              <li><strong>Test-first approaches</strong>: TDD (unit tests first), ATDD (acceptance tests from acceptance criteria), BDD (Given/When/Then).</li>
              <li><strong>DevOps</strong>: CI/CD pipelines give fast feedback and automated regression, but need a pipeline and maintained automation.</li>
              <li><strong>Shift left</strong>: review specifications, write tests before code, use CI, static analysis before dynamic testing.</li>
              <li><strong>Retrospectives</strong> improve the test process, testware quality and collaboration.</li>
            </ul>
            <h3 className="res-h3">Test levels</h3>
            <div className="table-wrap">
              <table className="data">
                <tbody>
                  <tr><td>Component testing (unit testing)</td><td className="muted">Components in isolation; usually developers, often with harnesses</td></tr>
                  <tr><td>Component integration testing</td><td className="muted">Interfaces and interactions between components</td></tr>
                  <tr><td>System testing</td><td className="muted">Whole system, functional and non-functional, often by an independent team</td></tr>
                  <tr><td>System integration testing</td><td className="muted">Interfaces with other systems and external services</td></tr>
                  <tr><td>Acceptance testing</td><td className="muted">Validation and readiness: UAT, operational (OAT), contractual and regulatory, alpha and beta</td></tr>
                </tbody>
              </table>
            </div>
            <h3 className="res-h3">Test types</h3>
            <ul>
              <li><strong>Functional</strong>: what the system does. <strong>Non-functional</strong>: how well (performance, usability, security, reliability, compatibility, maintainability, portability).</li>
              <li><strong>Black-box</strong>: from the specification. <strong>White-box</strong>: from the internal structure.</li>
              <li><strong>Confirmation and regression testing</strong> are change-related and apply at every level.</li>
              <li><strong>Impact analysis</strong> decides the scope of regression testing for a change.</li>
            </ul>
          </ChapterSection>

          <ChapterSection
            n={3}
            traps={[
              'The walkthrough is led by the author; technical reviews and inspections are led by a moderator.',
              'Inspection is the most formal type and collects metrics; in it the author cannot be the review leader or scribe.',
              'Static testing finds defects directly; dynamic testing finds failures that are then traced to defects.',
            ]}
          >
            <h3 className="res-h3">Why static testing</h3>
            <ul>
              <li>Finds defects early, before code runs, when they are cheapest to fix.</li>
              <li>Works on almost any readable work product: requirements, user stories, designs, code, test plans, contracts.</li>
              <li>Finds defects that dynamic testing struggles with: ambiguities and contradictions in requirements, unreachable code, deviations from standards, maintainability problems.</li>
              <li>Early and frequent stakeholder feedback prevents misunderstandings about requirements.</li>
            </ul>
            <h3 className="res-h3">Review process</h3>
            <p><strong>Planning → review initiation → individual review → communication and analysis → fixing and reporting</strong></p>
            <p>Roles: manager, author, moderator (facilitator), scribe (recorder), reviewer, review leader.</p>
            <h3 className="res-h3">Review types</h3>
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>Type</th><th>Led by</th><th>Main purpose</th></tr></thead>
                <tbody>
                  <tr><td>Informal review</td><td>Anyone</td><td className="muted">Find anomalies quickly; no defined process or documented output</td></tr>
                  <tr><td>Walkthrough</td><td>Author</td><td className="muted">Educate, gain consensus, generate ideas, find anomalies</td></tr>
                  <tr><td>Technical review</td><td>Moderator</td><td className="muted">Technically qualified reviewers reach consensus and make technical decisions</td></tr>
                  <tr><td>Inspection</td><td>Moderator</td><td className="muted">Most formal: find the most anomalies, collect metrics, improve the process</td></tr>
                </tbody>
              </table>
            </div>
            <h3 className="res-h3">Success factors</h3>
            <p>Clear objectives and measurable exit criteria, the right review type, small chunks, time to prepare, management support, training, and a culture of learning, never of evaluating participants.</p>
          </ChapterSection>

          <ChapterSection
            n={4}
            traps={[
              '2-value BVA tests the boundary and its closest neighbour; 3-value adds the neighbour on the other side.',
              '100% branch coverage guarantees 100% statement coverage, never the reverse.',
              'An IF with no ELSE needs 1 test for statement coverage but 2 for branch coverage.',
              'All transitions coverage includes attempting invalid transitions; valid transitions coverage does not.',
              'With several inputs, each choice coverage needs as many tests as the input with the most partitions, not the product.',
            ]}
          >
            <h3 className="res-h3">Equivalence partitioning (EP)</h3>
            <p>Divide inputs into partitions the system treats the same way; one value per partition. Coverage = partitions tested ÷ total partitions, valid and invalid.</p>
            <pre className="output">Age 18–60 valid → ≤17 (invalid) | 18–60 (valid) | ≥61 (invalid) → 3 tests</pre>
            <h3 className="res-h3">Boundary value analysis (BVA)</h3>
            <pre className="output">{`Range 18–60, whole numbers
2-value: 17, 18, 60, 61                 (4 values)
3-value: 17, 18, 19, 59, 60, 61         (6 values)
Decimals in 0.01 steps, max 999.99 → 999.99 and 1000.00`}</pre>
            <p className="no-print">Try it: <Link className="accent" to="/tools/boundary-value-calculator">boundary value calculator</Link>.</p>
            <h3 className="res-h3">Decision table testing</h3>
            <p>Rules = product of each condition’s number of values (3 Boolean conditions → 8). Coverage = feasible columns tested ÷ feasible columns. Collapse columns where a condition does not change the outcome.</p>
            <pre className="output">{`             R1  R2  R3  R4
Member        Y   Y   N   N
Coupon        Y   N   Y   N
-----------------------------
Discount     15% 10% 5%  0%`}</pre>
            <h3 className="res-h3">State transition testing</h3>
            <ul>
              <li><strong>All states</strong>: visit every state.</li>
              <li><strong>Valid transitions</strong> (0-switch): exercise every valid transition; the most common.</li>
              <li><strong>All transitions</strong>: every valid transition plus every invalid one attempted (states × events − valid), one invalid transition per test.</li>
            </ul>
            <h3 className="res-h3">Statement and branch coverage</h3>
            <pre className="output">{`fee = 10
IF express THEN
    fee = fee + 15
ENDIF
RETURN fee

Statement coverage: 1 test  (express = TRUE)
Branch coverage:    2 tests (express = TRUE and FALSE)`}</pre>
            <p>White-box techniques work even with vague specifications, but cannot find requirements that were never implemented.</p>
            <h3 className="res-h3">Experience-based and collaborative</h3>
            <ul>
              <li><strong>Error guessing</strong>, made methodical with fault attacks (list possible errors, defects and failures, then design tests).</li>
              <li><strong>Exploratory testing</strong>: design, run and evaluate together, in time-boxed sessions guided by a test charter.</li>
              <li><strong>Checklist-based testing</strong>: keep the checklist up to date.</li>
              <li><strong>User stories</strong>: Card, Conversation, Confirmation; INVEST. Acceptance criteria are scenario-oriented (Given/When/Then) or rule-oriented (lists, tables).</li>
              <li><strong>ATDD</strong>: write acceptance tests from the criteria before the story is implemented.</li>
            </ul>
          </ChapterSection>

          <ChapterSection
            n={5}
            traps={[
              'Entry criteria = Definition of Ready; exit criteria = Definition of Done.',
              'Ratio-based uses previous projects; extrapolation uses early data from the current project.',
              'Run the highest-priority test first unless a dependency forces another test to run before it.',
              'Collecting metrics is monitoring; acting on them (reprioritising, re-planning) is control.',
              'Product risks affect quality; project risks affect the project (schedule, staff, suppliers).',
            ]}
          >
            <h3 className="res-h3">Planning</h3>
            <ul>
              <li><strong>Test plan</strong>: context, scope, objectives, stakeholders, communication, risk register, approach, entry and exit criteria, budget and schedule.</li>
              <li>In iterative development: release planning and iteration planning; testers help write testable stories and acceptance criteria.</li>
            </ul>
            <h3 className="res-h3">Estimation formulas</h3>
            <pre className="output">{`Three-point   E  = (a + 4m + b) / 6      SD = (b − a) / 6
              a=6, m=9, b=18 → E = 10, SD = 2 → 10 ± 2

Ratio-based   test effort = dev effort × (test share ÷ dev share)
              dev:test 3:2, dev 600 → test 400`}</pre>
            <p>Other techniques: extrapolation (metrics-based), Wideband Delphi and planning poker (expert-based).</p>
            <h3 className="res-h3">Prioritisation and models</h3>
            <ul>
              <li>Risk-based, coverage-based (including additional coverage) and requirements-based prioritisation.</li>
              <li><strong>Test pyramid</strong>: many small, fast, isolated tests at the bottom; fewer, slower, broader tests at the top.</li>
              <li><strong>Testing quadrants</strong>: Q1 technology-facing, supporting the team (component tests); Q2 business-facing, supporting the team (functional tests); Q3 business-facing, critiquing the product (exploratory, usability, UAT); Q4 technology-facing, critiquing the product (non-functional).</li>
            </ul>
            <h3 className="res-h3">Risk management</h3>
            <pre className="output">Risk level = likelihood × impact   (higher → test earlier and more thoroughly)</pre>
            <ul>
              <li>Risk analysis = identification + assessment. Risk control = mitigation + monitoring.</li>
              <li>Responses: mitigate by testing, accept, transfer, contingency plan.</li>
            </ul>
            <h3 className="res-h3">Monitoring, reporting and support</h3>
            <ul>
              <li>Progress reports are regular; the completion report comes at the end of a level, iteration or project. Tailor reports to the audience.</li>
              <li><strong>Configuration management</strong> identifies and versions test items and testware so results can be reproduced.</li>
              <li><strong>Defect report</strong>: ID, title, date, author, test object and environment, steps to reproduce, expected and actual results, severity, priority, status, references.</li>
            </ul>
          </ChapterSection>

          <ChapterSection
            n={6}
            traps={[
              'Automation does not replace manual testing and always needs maintenance.',
              'Vendor and open-source risks: the vendor may go out of business or the project may be suspended.',
            ]}
          >
            <h3 className="res-h3">Tool categories</h3>
            <ul>
              <li><strong>Test management</strong>: requirements, tests, defects, traceability, reporting.</li>
              <li><strong>Static testing</strong>: reviews and static analysis.</li>
              <li><strong>Test design and implementation</strong>: generate test cases, data and procedures.</li>
              <li><strong>Test execution and coverage</strong>: run automated tests and measure coverage.</li>
              <li><strong>Non-functional testing</strong>: performance, load, security.</li>
              <li><strong>DevOps</strong>: pipelines, workflow tracking, automated builds, CI/CD.</li>
              <li><strong>Collaboration</strong>, and <strong>scalability and deployment standardisation</strong> (virtual machines, containers).</li>
            </ul>
            <h3 className="res-h3">Benefits and risks of automation</h3>
            <div className="grid-2">
              <div>
                <p><strong>Benefits</strong></p>
                <ul>
                  <li>Less repetitive manual work, more consistency</li>
                  <li>Objective measures such as coverage</li>
                  <li>Easier access to test information</li>
                  <li>Faster execution and earlier feedback</li>
                </ul>
              </div>
              <div>
                <p><strong>Risks</strong></p>
                <ul>
                  <li>Unrealistic expectations</li>
                  <li>Underestimating time, cost and maintenance</li>
                  <li>Over-reliance on the tool, ignoring critical thinking</li>
                  <li>Vendor or open-source project disappearing</li>
                </ul>
              </div>
            </div>
          </ChapterSection>

          <Section id="glossary" title="Glossary">
            <dl className="res-glossary">
              {GLOSSARY.map(([t, d]) => (
                <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
              ))}
            </dl>
          </Section>

          <Section id="tips" title="Exam-day tips">
            <ul>
              <li><strong>Pace yourself</strong>: 90 seconds a question. Answer the K1 and K2 questions first and flag the long calculations.</li>
              <li><strong>Read every option.</strong> There is one <em>best</em> answer; two options are often partly true.</li>
              <li><strong>Watch for negatives</strong> such as NOT, LEAST and FALSE, and for “always” and “never”.</li>
              <li><strong>Use ISTQB terms</strong>, not workplace slang: confirmation testing, not re-testing; component testing, not unit testing.</li>
              <li><strong>Work calculations on paper</strong> before looking at the options.</li>
              <li><strong>Never leave a blank.</strong> There is no negative marking.</li>
              <li><strong>Book the exam</strong> once you score 30+ on several different mock papers.</li>
            </ul>
          </Section>

          <Section id="official" title="Official sources">
            <ul>
              <li><a className="accent" href="https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/" target="_blank" rel="noopener noreferrer">ISTQB CTFL v4.0 syllabus and sample exams</a> (free downloads)</li>
              <li><a className="accent" href="https://glossary.istqb.org/" target="_blank" rel="noopener noreferrer">ISTQB Glossary</a></li>
              <li><a className="accent" href="https://www.istqb.org/" target="_blank" rel="noopener noreferrer">istqb.org</a>: find your exam provider and book the exam</li>
            </ul>
            <p className="muted small">
              These are my own study notes based on the public syllabus. This site is not affiliated with or endorsed by ISTQB®. Always check the current syllabus before your exam.
            </p>
          </Section>
        </div>
      </div>
    </PageShell>
  );
}
