import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import PageShell from '../PageShell';
import { pageMeta } from '../../lib/seo';
import { CopyButton, DownloadButton, Field, ToolFooter, csvCell, useToolUsed } from './common';

interface Step {
  action: string;
  expected: string;
}

interface TestCase {
  id: string;
  title: string;
  priority: 'High' | 'Medium' | 'Low';
  type: 'Functional' | 'Negative' | 'Boundary' | 'UI' | 'API' | 'Regression';
  preconditions: string;
  data: string;
  steps: Step[];
}

const blankCase = (n: number): TestCase => ({
  id: `TC-${String(n).padStart(3, '0')}`,
  title: '',
  priority: 'Medium',
  type: 'Functional',
  preconditions: '',
  data: '',
  steps: [{ action: '', expected: '' }],
});

const EXAMPLE: TestCase = {
  id: 'TC-001',
  title: 'Login succeeds with a valid email and password',
  priority: 'High',
  type: 'Functional',
  preconditions: 'A registered, active user exists. User is logged out.',
  data: 'Email: tester@example.com / Password: Valid@123',
  steps: [
    { action: 'Open the login page', expected: 'Login form shows email, password and Sign in button' },
    { action: 'Enter a valid email and password', expected: 'Password is masked' },
    { action: 'Click Sign in', expected: 'User lands on the dashboard and sees their name' },
  ],
};

function toMarkdown(feature: string, cases: TestCase[]): string {
  const out: string[] = [`# Test cases: ${feature || 'Untitled feature'}`, ''];
  for (const c of cases) {
    out.push(`## ${c.id}: ${c.title || '(no title)'}`);
    out.push(`**Priority:** ${c.priority} · **Type:** ${c.type}`);
    if (c.preconditions) out.push(`**Preconditions:** ${c.preconditions}`);
    if (c.data) out.push(`**Test data:** ${c.data}`);
    out.push('', '| # | Step | Expected result |', '|---|------|-----------------|');
    c.steps.forEach((s, i) => out.push(`| ${i + 1} | ${s.action.replace(/\|/g, '\\|')} | ${s.expected.replace(/\|/g, '\\|')} |`));
    out.push('');
  }
  return out.join('\n');
}

/** One row per step, the layout Jira/Xray, Zephyr and Excel imports expect. */
function toCsv(feature: string, cases: TestCase[]): string {
  const rows = [['Feature', 'Test ID', 'Title', 'Priority', 'Type', 'Preconditions', 'Test Data', 'Step #', 'Step', 'Expected Result']];
  for (const c of cases) {
    c.steps.forEach((s, i) => {
      rows.push([feature, c.id, c.title, c.priority, c.type, c.preconditions, c.data, String(i + 1), s.action, s.expected]);
    });
  }
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export default function TestCaseGenerator() {
  const used = useToolUsed('test-case-generator');
  const [feature, setFeature] = useState('Login');
  const [cases, setCases] = useState<TestCase[]>([EXAMPLE]);

  const update = (i: number, patch: Partial<TestCase>) => {
    used('edit');
    setCases((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  };
  const updateStep = (i: number, si: number, patch: Partial<Step>) =>
    update(i, { steps: cases[i].steps.map((s, k) => (k === si ? { ...s, ...patch } : s)) });

  const md = useMemo(() => toMarkdown(feature, cases), [feature, cases]);
  const csv = useMemo(() => toCsv(feature, cases), [feature, cases]);
  const slug = (feature || 'test-cases').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <PageShell
      meta={pageMeta('/tools/test-case-generator')}
      eyebrow="Tool · test design"
      wide
      intro={<p>Write test cases the way reviewers like them: one action per step, one observable expected result per step. Export when you’re done.</p>}
    >
      <div className="card stack">
        <Field label="Feature / module">
          <input className="in" value={feature} onChange={(e) => setFeature(e.target.value)} placeholder="e.g. Checkout" />
        </Field>
      </div>

      {cases.map((c, i) => (
        <div className="card stack" key={i}>
          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <span className="tag tag--accent">{c.id}</span>
            {cases.length > 1 && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setCases(cases.filter((_, j) => j !== i))}>
                <Trash2 className="w-4 h-4" /> Remove
              </button>
            )}
          </div>
          <Field label="Title (what is verified)">
            <input className="in" value={c.title} onChange={(e) => update(i, { title: e.target.value })} placeholder="Verify that…" />
          </Field>
          <div className="field-row field-row--3">
            <Field label="Test ID">
              <input className="in" value={c.id} onChange={(e) => update(i, { id: e.target.value })} />
            </Field>
            <Field label="Priority">
              <select className="in-select" value={c.priority} onChange={(e) => update(i, { priority: e.target.value as TestCase['priority'] })}>
                <option>High</option><option>Medium</option><option>Low</option>
              </select>
            </Field>
            <Field label="Type">
              <select className="in-select" value={c.type} onChange={(e) => update(i, { type: e.target.value as TestCase['type'] })}>
                <option>Functional</option><option>Negative</option><option>Boundary</option><option>UI</option><option>API</option><option>Regression</option>
              </select>
            </Field>
          </div>
          <div className="field-row field-row--2">
            <Field label="Preconditions">
              <input className="in" value={c.preconditions} onChange={(e) => update(i, { preconditions: e.target.value })} />
            </Field>
            <Field label="Test data">
              <input className="in" value={c.data} onChange={(e) => update(i, { data: e.target.value })} />
            </Field>
          </div>
          <div>
            <span className="in-label">Steps</span>
            <div className="stack">
              {c.steps.map((s, si) => (
                <div key={si} className="field-row field-row--2" style={{ alignItems: 'start' }}>
                  <input className="in" value={s.action} onChange={(e) => updateStep(i, si, { action: e.target.value })} placeholder={`Step ${si + 1}: action`} aria-label={`Step ${si + 1} action`} />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="in" value={s.expected} onChange={(e) => updateStep(i, si, { expected: e.target.value })} placeholder="Expected result" aria-label={`Step ${si + 1} expected result`} />
                    {c.steps.length > 1 && (
                      <button type="button" className="btn btn--ghost btn--sm" aria-label={`Remove step ${si + 1}`} onClick={() => update(i, { steps: c.steps.filter((_, k) => k !== si) })}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: 12 }} onClick={() => update(i, { steps: [...c.steps, { action: '', expected: '' }] })}>
              <Plus className="w-4 h-4" /> Add step
            </button>
          </div>
        </div>
      ))}

      <div className="card stack">
        <div className="toolbar">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setCases([...cases, blankCase(cases.length + 1)])}>
            <Plus className="w-4 h-4" /> Add test case
          </button>
          <span style={{ flex: 1 }} />
          <CopyButton text={md} label="Copy Markdown" onCopied={() => used('copy_md')} />
          <DownloadButton filename={`${slug}-test-cases.csv`} text={csv} mime="text/csv" label="Download CSV" onDone={() => used('csv')} />
          <DownloadButton filename={`${slug}-test-cases.md`} text={md} mime="text/markdown" label="Download .md" onDone={() => used('download_md')} />
        </div>
        <pre className="output">{md}</pre>
      </div>

      <ToolFooter>
        <ul style={{ listStyle: 'disc', paddingLeft: 20 }}>
          <li>Start the title with what is verified, so the list reads like a checklist.</li>
          <li>One action and one expected result per step. "Works correctly" is not an expected result.</li>
          <li>Write negative and boundary cases too. The <a className="accent" href="/tools/boundary-value-calculator">boundary value calculator</a> gives you the values.</li>
          <li>The CSV has one row per step with the test fields repeated, which most Jira test plugins and Excel import cleanly.</li>
        </ul>
      </ToolFooter>
    </PageShell>
  );
}
