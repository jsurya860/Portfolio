import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import PageShell from '../PageShell';
import { pageMeta } from '../../lib/seo';
import { CHAPTERS, EXAM } from '../../exam/exam';

const SECTIONS = [
  ['format', 'Exam format'],
  ['plans', 'Study plans'],
  ['principles', 'Principles & process'],
  ['levels', 'Test levels & types'],
  ['reviews', 'Reviews'],
  ['techniques', 'Technique cheat sheets'],
  ['management', 'Management formulas'],
  ['glossary', 'Glossary'],
  ['tips', 'Exam-day tips'],
  ['official', 'Official sources'],
] as const;

const PLAN_2 = [
  ['Day 1', 'Ch.1 Fundamentals: principles, error/defect/failure, test activities and testware', 'Chapter 1 practice'],
  ['Day 2', 'Ch.1 roles, skills, whole-team approach, independence', '10 daily questions'],
  ['Day 3', 'Ch.2 SDLC models, TDD/ATDD/BDD, DevOps, shift left, retrospectives', 'Chapter 2 practice'],
  ['Day 4', 'Ch.2 test levels, test types, confirmation vs regression, maintenance testing', 'Review your wrong answers'],
  ['Day 5', 'Ch.3 static testing, review process, roles and review types', 'Chapter 3 practice'],
  ['Day 6', 'Ch.4 equivalence partitioning and boundary value analysis', 'Boundary value calculator + Ch.4 practice'],
  ['Day 7', 'Mock exam 1 under real conditions', 'Review every explanation'],
  ['Day 8', 'Ch.4 decision tables and state transition testing', 'Work the cheat-sheet examples by hand'],
  ['Day 9', 'Ch.4 statement and branch coverage, experience-based and collaborative techniques', 'Chapter 4 practice'],
  ['Day 10', 'Ch.5 planning, entry/exit criteria, estimation, prioritisation', 'Do every formula by hand'],
  ['Day 11', 'Ch.5 risk, monitoring and control, reporting, configuration and defect management', 'Chapter 5 practice'],
  ['Day 12', 'Ch.6 tools, benefits and risks of automation', 'Chapter 6 practice'],
  ['Day 13', 'Mock exam 2, then revise your two weakest chapters', 'Chapter breakdown on the result page'],
  ['Day 14', 'Mock exam 3; aim for 30+ before booking', 'Read the exam-day tips'],
];

const PLAN_4 = [
  ['Week 1', 'Chapters 1–2. Read the syllabus sections, then the cheat sheets below. Answer the daily question every day.', 'Chapter 1 and 2 practice, twice'],
  ['Week 2', 'Chapters 3–4. Spend most of the week on Chapter 4: do every calculation on paper.', 'Chapter 3 and 4 practice; Mock exam 1 at the weekend'],
  ['Week 3', 'Chapters 5–6. Learn the estimation and risk formulas until you can write them from memory.', 'Chapter 5 and 6 practice; Mock exam 2 at the weekend'],
  ['Week 4', 'Revise weak chapters from your result breakdowns. Re-read the glossary.', 'Mock exam 3, then random papers until you pass three in a row'],
];

const GLOSSARY: [string, string][] = [
  ['Acceptance criteria', 'Conditions a work product must meet to be accepted by stakeholders.'],
  ['Coverage', 'The degree to which coverage items have been exercised by a test suite, as a percentage.'],
  ['Defect', 'An imperfection or deficiency in a work product (also called a bug or fault).'],
  ['Error', 'A human action that produces an incorrect result (also called a mistake).'],
  ['Entry criteria', 'Conditions that must be met before an activity can start (Definition of Ready in Agile).'],
  ['Exit criteria', 'Conditions that must be met for an activity to be considered complete (Definition of Done in Agile).'],
  ['Failure', 'An event in which a component or system does not perform a required function within specified limits.'],
  ['Impact analysis', 'Identifying and evaluating the consequences of a change, to decide what regression testing is needed.'],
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
  ['Test oracle', 'A source to determine the expected results of a test (also called an oracle).'],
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

export default function ExamResources() {
  return (
    <PageShell
      meta={pageMeta('/exam/resources')}
      eyebrow="ISTQB CTFL v4.0 · revision"
      wide
      intro={
        <p>
          Everything I would want on one page before sitting the Foundation Level exam: the format, a study plan, the techniques you
          must be able to apply, the formulas, a glossary and tips for the day. Pair it with the{' '}
          <Link className="accent" to="/exam">timed mock exams</Link>.
        </p>
      }
    >
      <nav className="res-toc no-print" aria-label="On this page">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`}>{label}</a>
        ))}
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => window.print()}>
          <Printer className="w-4 h-4" /> Print / save PDF
        </button>
      </nav>

      <Section id="format" title="Exam format">
        <p>
          {EXAM.questions} multiple-choice questions, one correct answer each, {EXAM.minutes} minutes ({EXAM.extendedMinutes} if you take it
          in a second language). Pass mark: {EXAM.passMark}/{EXAM.questions} (65%). No negative marking, so never leave a question blank.
        </p>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Chapter</th><th>Questions</th><th>Focus</th></tr></thead>
            <tbody>
              {CHAPTERS.map((c) => (
                <tr key={c.n}>
                  <td>{c.n}. {c.title}</td>
                  <td className="mono">{c.weight}</td>
                  <td className="muted">{FOCUS[c.n]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p><strong>K-levels</strong> say how deeply you need to know a topic:</p>
        <ul>
          <li><strong>K1 Remember</strong>: recall a term or fact (“Which review type…?”).</li>
          <li><strong>K2 Understand</strong>: explain, compare or classify (“What is the difference between…?”). Most questions are K2.</li>
          <li><strong>K3 Apply</strong>: use a technique on an example: boundary values, decision tables, state transitions, coverage, estimation, prioritisation.</li>
        </ul>
      </Section>

      <Section id="plans" title="Study plans">
        <p>Short on time? Use the 2-week plan (about 1.5 hours a day). Working full time? The 4-week plan needs about 5 hours a week.</p>
        <h3 className="res-h3">2-week plan</h3>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Day</th><th>Study</th><th>Practice</th></tr></thead>
            <tbody>{PLAN_2.map(([d, s, p]) => <tr key={d}><td className="mono">{d}</td><td>{s}</td><td className="muted">{p}</td></tr>)}</tbody>
          </table>
        </div>
        <h3 className="res-h3">4-week plan</h3>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Week</th><th>Study</th><th>Practice</th></tr></thead>
            <tbody>{PLAN_4.map(([d, s, p]) => <tr key={d}><td className="mono">{d}</td><td>{s}</td><td className="muted">{p}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="no-print">
          Practice links: <Link className="accent" to="/daily">question of the day</Link> ·{' '}
          {CHAPTERS.map((c, i) => (
            <span key={c.n}>{i > 0 && ' · '}<Link className="accent" to={`/exam/chapter-${c.n}`}>Chapter {c.n}</Link></span>
          ))}
        </p>
      </Section>

      <Section id="principles" title="Principles and the test process">
        <h3 className="res-h3">The seven testing principles</h3>
        <ol>
          <li><strong>Testing shows the presence, not the absence, of defects.</strong></li>
          <li><strong>Exhaustive testing is impossible</strong>: prioritise with techniques and risk.</li>
          <li><strong>Early testing saves time and money.</strong></li>
          <li><strong>Defects cluster together</strong>: a few components hold most defects (Pareto).</li>
          <li><strong>Tests wear out</strong>: repeated tests find fewer new defects, so update them.</li>
          <li><strong>Testing is context dependent.</strong></li>
          <li><strong>Absence-of-defects fallacy</strong>: a defect-free system can still fail users’ needs.</li>
        </ol>
        <h3 className="res-h3">Test activities</h3>
        <div className="table-wrap">
          <table className="data">
            <tbody>
              <tr><td>Planning</td><td className="muted">Define objectives and the approach within constraints.</td></tr>
              <tr><td>Monitoring &amp; control</td><td className="muted">Compare progress with the plan; take corrective action.</td></tr>
              <tr><td>Analysis</td><td className="muted">“What to test”: identify and prioritise test conditions from the test basis.</td></tr>
              <tr><td>Design</td><td className="muted">“How to test”: turn conditions into test cases; identify coverage items and test data needs.</td></tr>
              <tr><td>Implementation</td><td className="muted">Create test procedures and suites, test data and the environment.</td></tr>
              <tr><td>Execution</td><td className="muted">Run tests, compare actual and expected results, log and report anomalies.</td></tr>
              <tr><td>Completion</td><td className="muted">Archive testware, close the environment, record lessons learned, write the completion report.</td></tr>
            </tbody>
          </table>
        </div>
        <p><strong>Error → defect → failure</strong>: a person makes an error, which puts a defect in the work product, which may cause a failure when executed.</p>
        <p><strong>Testing vs debugging</strong>: testing triggers failures or finds defects; debugging finds the cause, fixes it and checks the fix.</p>
      </Section>

      <Section id="levels" title="Test levels and test types">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Test level</th><th>Focus</th></tr></thead>
            <tbody>
              <tr><td>Component testing (unit testing)</td><td className="muted">Components in isolation; usually developers, often with harnesses.</td></tr>
              <tr><td>Component integration testing</td><td className="muted">Interfaces and interactions between components.</td></tr>
              <tr><td>System testing</td><td className="muted">Behaviour and capabilities of the whole system, functional and non-functional.</td></tr>
              <tr><td>System integration testing</td><td className="muted">Interfaces with other systems and external services.</td></tr>
              <tr><td>Acceptance testing</td><td className="muted">Validation and readiness: user (UAT), operational (OAT), contractual and regulatory, alpha and beta.</td></tr>
            </tbody>
          </table>
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Test type</th><th>Question it answers</th></tr></thead>
            <tbody>
              <tr><td>Functional</td><td className="muted">Does it do what it should? (completeness, correctness, appropriateness)</td></tr>
              <tr><td>Non-functional</td><td className="muted">How well does it do it? (performance, usability, security, reliability, compatibility…)</td></tr>
              <tr><td>Black-box</td><td className="muted">Tests based on the specification, not the internal structure.</td></tr>
              <tr><td>White-box</td><td className="muted">Tests based on the internal structure: code, architecture, data flows.</td></tr>
              <tr><td>Confirmation testing</td><td className="muted">Is the original defect fixed? Re-run the failed test.</td></tr>
              <tr><td>Regression testing</td><td className="muted">Did the change break anything else? A strong automation candidate.</td></tr>
            </tbody>
          </table>
        </div>
        <p><strong>Maintenance testing</strong> is triggered by modifications, upgrades or migrations of the environment, and retirement. Impact analysis decides its scope.</p>
        <p><strong>Shift left</strong>: review specifications early, write tests before code (TDD, ATDD, BDD), use CI, run static analysis before dynamic testing.</p>
      </Section>

      <Section id="reviews" title="Reviews (static testing)">
        <p>Process: <strong>planning → review initiation → individual review → communication and analysis → fixing and reporting</strong>.</p>
        <p>Roles: manager, author, moderator (facilitator), scribe (recorder), reviewer, review leader.</p>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Type</th><th>Led by</th><th>Main purpose</th><th>Formality</th></tr></thead>
            <tbody>
              <tr><td>Informal review</td><td>Anyone</td><td className="muted">Detect anomalies quickly</td><td>No defined process or documented output</td></tr>
              <tr><td>Walkthrough</td><td>Author</td><td className="muted">Educate, gain consensus, generate ideas, find anomalies</td><td>Low to medium</td></tr>
              <tr><td>Technical review</td><td>Moderator</td><td className="muted">Consensus and decisions on technical problems</td><td>Medium; technically qualified reviewers</td></tr>
              <tr><td>Inspection</td><td>Moderator</td><td className="muted">Find the most anomalies; collect metrics to improve the process</td><td>Highest; full process, author cannot be leader or scribe</td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="techniques" title="Technique cheat sheets">
        <h3 className="res-h3">Equivalence partitioning (EP)</h3>
        <p>Divide inputs into partitions the system treats the same way; one value per partition is enough. Coverage = partitions tested ÷ total partitions. With several inputs, each choice coverage needs as many tests as the input with the most partitions.</p>
        <pre className="output">Age 18–60 valid → partitions: ≤17 (invalid) | 18–60 (valid) | ≥61 (invalid) → 3 tests</pre>
        <h3 className="res-h3">Boundary value analysis (BVA)</h3>
        <p>Test the edges of ordered partitions. <strong>2-value</strong>: the boundary and its closest neighbour in the next partition. <strong>3-value</strong>: the boundary and both neighbours.</p>
        <pre className="output">{`Range 18–60, whole numbers
2-value: 17, 18, 60, 61                 (4 values)
3-value: 17, 18, 19, 59, 60, 61         (6 values)
Decimals (0.01 steps): upper 999.99 → test 999.99 and 1000.00`}</pre>
        <p className="no-print">Try it: <Link className="accent" to="/tools/boundary-value-calculator">boundary value calculator</Link>.</p>
        <h3 className="res-h3">Decision table testing</h3>
        <p>Conditions × actions. Full table = product of each condition’s number of values (3 Boolean conditions → 2³ = 8 rules). Coverage = feasible columns tested ÷ feasible columns. Collapse rules where a condition does not affect the outcome.</p>
        <pre className="output">{`             R1  R2  R3  R4
Member        Y   Y   N   N
Coupon        Y   N   Y   N
-----------------------------
Discount     15% 10% 5%  0%`}</pre>
        <h3 className="res-h3">State transition testing</h3>
        <p>Model states, events and transitions. Coverage criteria, weakest to strongest:</p>
        <ul>
          <li><strong>All states</strong>: visit every state.</li>
          <li><strong>Valid transitions</strong> (0-switch): exercise every valid transition; the most widely used.</li>
          <li><strong>All transitions</strong>: every valid transition plus an attempt at every invalid one (states × events − valid). Test one invalid transition per test case.</li>
        </ul>
        <h3 className="res-h3">Statement and branch coverage</h3>
        <p>Statement coverage = executed statements ÷ all executable statements. Branch coverage = exercised branches ÷ all branches; each decision has a true and a false outcome. <strong>100% branch coverage guarantees 100% statement coverage, not the reverse.</strong> An IF with no ELSE shows why:</p>
        <pre className="output">{`fee = 10
IF express THEN
    fee = fee + 15
ENDIF
RETURN fee

Statement coverage: 1 test  (express = TRUE)
Branch coverage:    2 tests (express = TRUE and FALSE)`}</pre>
        <h3 className="res-h3">Experience-based and collaborative</h3>
        <ul>
          <li><strong>Error guessing</strong>: anticipate errors, defects and failures; fault attacks make it methodical.</li>
          <li><strong>Exploratory testing</strong>: design, run and evaluate tests at the same time, often in time-boxed sessions guided by a test charter.</li>
          <li><strong>Checklist-based testing</strong>: test against a list of conditions; keep the checklist up to date.</li>
          <li><strong>Collaborative user story writing</strong>: Card, Conversation, Confirmation; good stories are INVEST.</li>
          <li><strong>Acceptance criteria</strong>: scenario-oriented (Given/When/Then) or rule-oriented (bullet lists, input/output tables).</li>
          <li><strong>ATDD</strong>: write acceptance tests from the criteria before implementing the story.</li>
        </ul>
      </Section>

      <Section id="management" title="Management formulas and models">
        <pre className="output">{`Three-point estimate    E  = (a + 4m + b) / 6      SD = (b − a) / 6
                        a=6, m=9, b=18 → E = 10, SD = 2 → 10 ± 2

Ratio-based             test effort = dev effort × (test share ÷ dev share)
                        dev:test 3:2, dev 600 → test 400

Risk level              likelihood × impact  (higher = test earlier and more)`}</pre>
        <ul>
          <li><strong>Estimation techniques</strong>: ratio-based and extrapolation (metrics-based); Wideband Delphi and planning poker (expert-based); three-point.</li>
          <li><strong>Prioritisation</strong>: risk-based, coverage-based, requirements-based. Run the highest priority first unless a dependency forces another test to run before it.</li>
          <li><strong>Test pyramid</strong>: many small, fast, isolated tests at the bottom; fewer, slower, broader tests at the top.</li>
          <li><strong>Testing quadrants</strong>: Q1 technology-facing, supporting the team (component tests); Q2 business-facing, supporting the team (functional tests, examples); Q3 business-facing, critiquing the product (exploratory, usability, UAT); Q4 technology-facing, critiquing the product (non-functional).</li>
          <li><strong>Risk control</strong> = mitigation + monitoring. Responses: mitigate, accept, transfer, contingency plan.</li>
          <li><strong>Defect report</strong>: ID, title, date, author, test object and environment, context, steps to reproduce, expected and actual results, severity, priority, status, references.</li>
        </ul>
      </Section>

      <Section id="glossary" title="Glossary">
        <dl className="res-glossary">
          {GLOSSARY.map(([t, d]) => (
            <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
          ))}
        </dl>
      </Section>

      <Section id="tips" title="Exam-day tips">
        <ul>
          <li><strong>Pace yourself</strong>: 60 minutes for 40 questions is 90 seconds each. Answer the K1 and K2 questions first and flag the long calculations.</li>
          <li><strong>Read every option.</strong> There is one <em>best</em> answer; two options are often partly true.</li>
          <li><strong>Watch for negatives</strong> such as NOT, LEAST and FALSE, and for words like “always” and “never”.</li>
          <li><strong>Use ISTQB terms</strong>, not workplace slang. The exam says confirmation testing, not re-testing, and component testing, not unit testing.</li>
          <li><strong>Work calculations on paper</strong>: write out partitions, boundaries and table columns before looking at the options.</li>
          <li><strong>Never leave a blank.</strong> There is no negative marking.</li>
          <li><strong>Book the exam</strong> once you score 30+ on several different mock papers.</li>
        </ul>
      </Section>

      <Section id="official" title="Official sources">
        <ul>
          <li><a className="accent" href="https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/" target="_blank" rel="noopener noreferrer">ISTQB CTFL v4.0 syllabus and sample exams</a> (free downloads)</li>
          <li><a className="accent" href="https://glossary.istqb.org/" target="_blank" rel="noopener noreferrer">ISTQB Glossary</a></li>
          <li><a className="accent" href="https://www.istqb.org/" target="_blank" rel="noopener noreferrer">istqb.org</a>: find your national exam provider and book the exam</li>
        </ul>
        <p className="muted small">
          Summaries on this page are my own study notes based on the public syllabus. This site is not affiliated with or endorsed by ISTQB®. Always check the
          current syllabus before your exam.
        </p>
      </Section>
    </PageShell>
  );
}

const FOCUS: Record<number, string> = {
  1: 'Principles, test activities, error/defect/failure, roles',
  2: 'SDLC, shift left, test levels and types, maintenance',
  3: 'Static testing, review process and review types',
  4: 'EP, BVA, decision tables, state transitions, coverage, experience-based (most K3 questions)',
  5: 'Planning, estimation, risk, monitoring, defect management',
  6: 'Tool types, benefits and risks of automation',
};
