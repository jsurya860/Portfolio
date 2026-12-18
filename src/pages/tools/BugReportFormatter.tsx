import { useMemo, useState } from 'react';
import PageShell from '../PageShell';
import { pageMeta } from '../../lib/seo';
import { CopyButton, Field, ToolFooter, useToolUsed } from './common';

type Format = 'markdown' | 'jira';

interface Bug {
  title: string;
  severity: 'Critical' | 'Major' | 'Minor' | 'Trivial';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  environment: string;
  build: string;
  preconditions: string;
  steps: string;
  expected: string;
  actual: string;
  frequency: 'Always' | 'Sometimes' | 'Once';
  evidence: string;
  notes: string;
}

const initial: Bug = {
  title: 'Checkout total ignores the discount code when quantity is changed',
  severity: 'Major',
  priority: 'P2',
  environment: 'Staging · Chrome 131 · Windows 11',
  build: 'v2.4.1 (build 812)',
  preconditions: 'Logged in as a customer with one item in the cart',
  steps: '- apply code SAVE10\n- change quantity from 1 to 2\n- look at the order total',
  expected: 'Total = 2 × price − 10%',
  actual: 'Total = 2 × price (discount removed, code still shown as applied)',
  frequency: 'Always',
  evidence: 'screenshot-total.png, HAR file',
  notes: '',
};

/** "- foo", "1. foo", "* foo" or plain lines → clean numbered steps. */
function parseSteps(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
    .map((l) => l.charAt(0).toUpperCase() + l.slice(1));
}

function titleWarnings(b: Bug): string[] {
  const w: string[] = [];
  if (b.title.trim().length < 15) w.push('Title is very short. Say what fails and where.');
  if (/\b(doesn.?t work|not working|broken|issue|problem)\b/i.test(b.title)) w.push('Title is vague ("not working", "issue"). Describe the actual wrong behaviour.');
  if (parseSteps(b.steps).length < 2) w.push('Add at least two concrete steps to reproduce.');
  if (!b.expected.trim() || !b.actual.trim()) w.push('Expected and actual result are both needed.');
  if (b.expected.trim() && b.expected.trim() === b.actual.trim()) w.push('Expected and actual result are identical.');
  if (!b.environment.trim()) w.push('Add the environment (app version, browser/device, OS).');
  return w;
}

function render(b: Bug, f: Format): string {
  const steps = parseSteps(b.steps);
  if (f === 'jira') {
    return [
      `h2. ${b.title}`,
      '',
      `*Severity:* ${b.severity}   *Priority:* ${b.priority}   *Reproducible:* ${b.frequency}`,
      `*Environment:* ${b.environment || '-'}`,
      `*Build:* ${b.build || '-'}`,
      '',
      'h3. Preconditions',
      b.preconditions || '-',
      '',
      'h3. Steps to reproduce',
      ...steps.map((s) => `# ${s}`),
      '',
      'h3. Expected result',
      b.expected || '-',
      '',
      'h3. Actual result',
      b.actual || '-',
      '',
      'h3. Evidence',
      b.evidence || '-',
      ...(b.notes ? ['', 'h3. Notes', b.notes] : []),
    ].join('\n');
  }
  return [
    `## ${b.title}`,
    '',
    `**Severity:** ${b.severity} · **Priority:** ${b.priority} · **Reproducible:** ${b.frequency}`,
    `**Environment:** ${b.environment || '-'}  `,
    `**Build:** ${b.build || '-'}`,
    '',
    '### Preconditions',
    b.preconditions || '-',
    '',
    '### Steps to reproduce',
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    '',
    '### Expected result',
    b.expected || '-',
    '',
    '### Actual result',
    b.actual || '-',
    '',
    '### Evidence',
    b.evidence || '-',
    ...(b.notes ? ['', '### Notes', b.notes] : []),
  ].join('\n');
}

export default function BugReportFormatter() {
  const used = useToolUsed('bug-report-formatter');
  const [bug, setBug] = useState<Bug>(initial);
  const [format, setFormat] = useState<Format>('markdown');
  const set = <K extends keyof Bug>(k: K, v: Bug[K]) => {
    used('edit');
    setBug((b) => ({ ...b, [k]: v }));
  };

  const out = useMemo(() => render(bug, format), [bug, format]);
  const warnings = titleWarnings(bug);

  return (
    <PageShell
      meta={pageMeta('/tools/bug-report-formatter')}
      eyebrow="Tool · defect reporting"
      wide
      intro={<p>A bug that can’t be reproduced doesn’t get fixed. Fill this in, paste your rough steps in any format, and copy a report developers can act on.</p>}
    >
      <div className="grid-2">
        <div className="card stack">
          <Field label="Title (what fails, where, when)">
            <input className="in" value={bug.title} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <div className="field-row field-row--3">
            <Field label="Severity">
              <select className="in-select" value={bug.severity} onChange={(e) => set('severity', e.target.value as Bug['severity'])}>
                <option>Critical</option><option>Major</option><option>Minor</option><option>Trivial</option>
              </select>
            </Field>
            <Field label="Priority">
              <select className="in-select" value={bug.priority} onChange={(e) => set('priority', e.target.value as Bug['priority'])}>
                <option>P1</option><option>P2</option><option>P3</option><option>P4</option>
              </select>
            </Field>
            <Field label="Reproducible">
              <select className="in-select" value={bug.frequency} onChange={(e) => set('frequency', e.target.value as Bug['frequency'])}>
                <option>Always</option><option>Sometimes</option><option>Once</option>
              </select>
            </Field>
          </div>
          <div className="field-row field-row--2">
            <Field label="Environment">
              <input className="in" value={bug.environment} onChange={(e) => set('environment', e.target.value)} placeholder="Staging · Chrome 131 · Windows 11" />
            </Field>
            <Field label="Build / version">
              <input className="in" value={bug.build} onChange={(e) => set('build', e.target.value)} />
            </Field>
          </div>
          <Field label="Preconditions">
            <input className="in" value={bug.preconditions} onChange={(e) => set('preconditions', e.target.value)} />
          </Field>
          <Field label="Steps to reproduce" hint="One per line. Bullets or numbers are cleaned up for you.">
            <textarea className="in-area" value={bug.steps} onChange={(e) => set('steps', e.target.value)} />
          </Field>
          <div className="field-row field-row--2">
            <Field label="Expected result">
              <textarea className="in-area" style={{ minHeight: 80 }} value={bug.expected} onChange={(e) => set('expected', e.target.value)} />
            </Field>
            <Field label="Actual result">
              <textarea className="in-area" style={{ minHeight: 80 }} value={bug.actual} onChange={(e) => set('actual', e.target.value)} />
            </Field>
          </div>
          <Field label="Evidence (screenshots, logs, video)">
            <input className="in" value={bug.evidence} onChange={(e) => set('evidence', e.target.value)} />
          </Field>
          <Field label="Notes (optional)">
            <input className="in" value={bug.notes} onChange={(e) => set('notes', e.target.value)} />
          </Field>
        </div>

        <div className="card stack">
          <div className="toolbar">
            <button type="button" className={`btn btn--sm ${format === 'markdown' ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setFormat('markdown')}>Markdown</button>
            <button type="button" className={`btn btn--sm ${format === 'jira' ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setFormat('jira')}>Jira markup</button>
            <span style={{ flex: 1 }} />
            <CopyButton text={out} label="Copy report" onCopied={() => used(`copy_${format}`)} />
          </div>
          {warnings.length > 0 ? (
            <div className="notice notice--bad">
              <strong>Before you file it:</strong>
              <ul style={{ listStyle: 'disc', paddingLeft: 20, marginTop: 6 }}>
                {warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
            </div>
          ) : (
            <div className="notice notice--ok">Looks reproducible. Good report.</div>
          )}
          <pre className="output">{out}</pre>
        </div>
      </div>

      <ToolFooter>
        <p><strong>Severity</strong> is how badly the system is affected; <strong>priority</strong> is how soon the business needs it fixed. A typo in the company name is low severity but high priority.</p>
        <p style={{ marginTop: 10 }}>Attach evidence a developer can use without asking you: the exact data, a screenshot with the URL visible, console errors or the network response.</p>
      </ToolFooter>
    </PageShell>
  );
}
