import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../PageShell';
import { pageMeta } from '../../lib/seo';
import { CopyButton, Field, ToolFooter, useToolUsed } from './common';

interface Row {
  value: string;
  partition: string;
  valid: boolean;
  why: string;
}

function decimals(step: number) {
  const s = String(step);
  return s.includes('.') ? s.split('.')[1].length : 0;
}

function calculate(min: number, max: number, step: number) {
  const d = decimals(step);
  const f = (n: number) => n.toFixed(d);
  const lo = min;
  const hi = max;

  const twoValue: Row[] = [
    { value: f(lo - step), partition: 'Below range', valid: false, why: 'Just below the lower boundary' },
    { value: f(lo), partition: 'Valid', valid: true, why: 'Lower boundary' },
    { value: f(hi), partition: 'Valid', valid: true, why: 'Upper boundary' },
    { value: f(hi + step), partition: 'Above range', valid: false, why: 'Just above the upper boundary' },
  ];

  const three = new Map<string, Row>();
  const add = (r: Row) => three.set(r.value, three.get(r.value) ?? r);
  add({ value: f(lo - step), partition: 'Below range', valid: false, why: 'Below the lower boundary' });
  add({ value: f(lo), partition: 'Valid', valid: true, why: 'Lower boundary' });
  add({ value: f(lo + step), partition: 'Valid', valid: true, why: 'Above the lower boundary' });
  add({ value: f(hi - step), partition: 'Valid', valid: true, why: 'Below the upper boundary' });
  add({ value: f(hi), partition: 'Valid', valid: true, why: 'Upper boundary' });
  add({ value: f(hi + step), partition: 'Above range', valid: false, why: 'Above the upper boundary' });
  const threeValue = Array.from(three.values()).sort((a, b) => Number(a.value) - Number(b.value));

  const mid = Math.round(((lo + hi) / 2) / step) * step;
  const span = hi - lo;
  const partitions: Row[] = [
    { value: f(lo - Math.max(step, Math.round(span / 2 / step) * step || step)), partition: `x < ${f(lo)}`, valid: false, why: 'Invalid: too small' },
    { value: f(mid), partition: `${f(lo)} ≤ x ≤ ${f(hi)}`, valid: true, why: 'Valid: any value inside the range' },
    { value: f(hi + Math.max(step, Math.round(span / 2 / step) * step || step)), partition: `x > ${f(hi)}`, valid: false, why: 'Invalid: too large' },
  ];

  return { twoValue, threeValue, partitions };
}

const EXTRA = [
  'Empty / blank input',
  'Non-numeric text (e.g. "abc")',
  'Leading/trailing spaces (" 18 ")',
  'Negative zero and minus sign only ("-0", "-")',
  'Decimal where an integer is expected (e.g. 18.5)',
  'Very large number (e.g. 99999999999999999999)',
  'Number with thousands separator or local digits (e.g. "1,000", "१८")',
];

export default function BoundaryCalculator() {
  const used = useToolUsed('boundary-value-calculator');
  const [name, setName] = useState('Age');
  const [minS, setMinS] = useState('18');
  const [maxS, setMaxS] = useState('60');
  const [stepS, setStepS] = useState('1');

  const min = Number(minS);
  const max = Number(maxS);
  const step = Number(stepS);
  const error =
    [minS, maxS, stepS].some((s) => s.trim() === '' || Number.isNaN(Number(s)))
      ? 'Enter numbers for minimum, maximum and step.'
      : step <= 0
        ? 'Step must be greater than 0 (1 for whole numbers, 0.01 for money).'
        : min >= max
          ? 'Minimum must be less than maximum.'
          : (max - min) / step > 1e9
            ? 'That range is too large for the chosen step.'
            : null;

  const result = useMemo(() => (error ? null : calculate(min, max, step)), [error, min, max, step]);

  const asText = result
    ? [
        `${name}: valid range ${minS}–${maxS} (step ${stepS})`,
        '',
        'Equivalence partitions:',
        ...result.partitions.map((r) => `  ${r.partition.padEnd(24)} → test ${r.value} (${r.valid ? 'valid' : 'invalid'})`),
        '',
        '2-value BVA: ' + result.twoValue.map((r) => r.value).join(', '),
        '3-value BVA: ' + result.threeValue.map((r) => r.value).join(', '),
      ].join('\n')
    : '';

  const Table = ({ rows }: { rows: Row[] }) => (
    <div className="table-wrap">
      <table className="data">
        <thead><tr><th>Value</th><th>Partition</th><th>Expected</th><th>Why</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.value + r.why}>
              <td className="mono">{r.value}</td>
              <td>{r.partition}</td>
              <td style={{ color: r.valid ? 'var(--accent)' : 'var(--bug)' }}>{r.valid ? 'Accept' : 'Reject'}</td>
              <td className="muted">{r.why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <PageShell
      meta={pageMeta('/tools/boundary-value-calculator')}
      eyebrow="Tool · ISTQB test techniques"
      wide
      intro={<p>Enter the valid range of an input. You get the equivalence partitions and the boundary values to test, using both the 2-value and 3-value methods from the ISTQB syllabus.</p>}
    >
      <div className="card">
        <div className="field-row field-row--3" style={{ gridTemplateColumns: undefined }}>
          <Field label="Input name">
            <input className="in" value={name} onChange={(e) => { setName(e.target.value); used('edit'); }} />
          </Field>
          <Field label="Minimum valid value">
            <input className="in mono" inputMode="decimal" value={minS} onChange={(e) => { setMinS(e.target.value); used('edit'); }} />
          </Field>
          <Field label="Maximum valid value">
            <input className="in mono" inputMode="decimal" value={maxS} onChange={(e) => { setMaxS(e.target.value); used('edit'); }} />
          </Field>
        </div>
        <div style={{ marginTop: 16, maxWidth: 320 }}>
          <Field label="Step (smallest change)" hint="1 for whole numbers, 0.01 for money, 0.1 for one decimal.">
            <input className="in mono" inputMode="decimal" value={stepS} onChange={(e) => setStepS(e.target.value)} />
          </Field>
        </div>
      </div>

      {error && <div className="notice notice--bad" style={{ marginTop: 20 }}>{error}</div>}

      {result && (
        <>
          <div className="card stack">
            <div className="toolbar" style={{ justifyContent: 'space-between' }}>
              <p className="card-title">Equivalence partitions</p>
              <CopyButton text={asText} label="Copy all" onCopied={() => used('copy')} />
            </div>
            <Table rows={result.partitions} />
          </div>
          <div className="grid-2" style={{ marginTop: 20 }}>
            <div className="card stack">
              <p className="card-title">2-value boundary values</p>
              <p className="muted small">Each boundary plus its closest neighbour in the next partition.</p>
              <Table rows={result.twoValue} />
            </div>
            <div className="card stack">
              <p className="card-title">3-value boundary values</p>
              <p className="muted small">Each boundary plus both neighbours. Catches more off-by-one mistakes.</p>
              <Table rows={result.threeValue} />
            </div>
          </div>
        </>
      )}

      <div className="card">
        <p className="card-title">Also try these (they break real forms)</p>
        <ul className="muted" style={{ listStyle: 'disc', paddingLeft: 20, marginTop: 10, lineHeight: 1.8 }}>
          {EXTRA.map((e) => <li key={e}>{e}</li>)}
        </ul>
      </div>

      <ToolFooter>
        <p>Developers often write <code>&gt;</code> where they meant <code>&gt;=</code>. Boundary values catch exactly that, which is why ISTQB exams ask about them so often.</p>
        <p style={{ marginTop: 10 }}>Test yourself: today’s <Link className="accent" to="/daily">QA Question of the Day</Link> might be about boundaries.</p>
      </ToolFooter>
    </PageShell>
  );
}
