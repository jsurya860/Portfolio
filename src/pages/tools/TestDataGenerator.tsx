import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import PageShell from '../PageShell';
import { pageMeta } from '../../lib/seo';
import { CopyButton, DownloadButton, Field, ToolFooter, csvCell, useToolUsed } from './common';

const FIRST = ['Aarav', 'Sita', 'Ram', 'Anisha', 'Bikash', 'Pooja', 'Sanjay', 'Kritika', 'Nabin', 'Asmita', 'Rohan', 'Sneha', 'Prakash', 'Laxmi', 'Dipesh', 'Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Hiro', 'Mei', 'Omar', 'Zara'];
const LAST = ['Sharma', 'Shrestha', 'Thapa', 'Gurung', 'Rai', 'Tamang', 'Karki', 'Adhikari', 'Joshi', 'Magar', 'Bhandari', 'Khadka', 'Smith', 'Garcia', 'Kim', 'Tanaka', 'Khan', "O'Brien"];
const CITIES = ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Pokhara', 'Biratnagar', 'Butwal', 'Dharan', 'Chitwan', 'Nepalgunj', 'Dhangadhi', 'Hetauda', 'Janakpur'];
const STREETS = ['New Road', 'Lakeside', 'Durbar Marg', 'Putalisadak', 'Baneshwor', 'Jhamsikhel', 'Thamel', 'Koteshwor', 'Maharajgunj', 'Chabahil'];
const DOMAINS = ['example.com', 'example.org', 'test.example.net', 'mail.example.com'];
// Nepali mobile prefixes: NTC 984/985/986/974/975/976, Ncell 980/981/982, Smart 961/962/988.
const PREFIXES = ['984', '985', '986', '974', '975', '976', '980', '981', '982', '961', '962', '988'];

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const digits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const pad = (n: number) => String(n).padStart(2, '0');

function randomDate(fromYear: number, toYear: number) {
  const start = Date.UTC(fromYear, 0, 1);
  const end = Date.UTC(toYear, 11, 31);
  const d = new Date(start + Math.random() * (end - start));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

type FieldKey = 'name' | 'email' | 'phone' | 'dob' | 'address' | 'city' | 'username' | 'password' | 'amount' | 'uuid';

const FIELDS: { key: FieldKey; label: string }[] = [
  { key: 'name', label: 'Full name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone (Nepal)' },
  { key: 'dob', label: 'Date of birth' },
  { key: 'address', label: 'Street address' },
  { key: 'city', label: 'City' },
  { key: 'username', label: 'Username' },
  { key: 'password', label: 'Password (valid)' },
  { key: 'amount', label: 'Amount (NPR)' },
  { key: 'uuid', label: 'UUID' },
];

function makeRow(fields: FieldKey[], phoneFormat: 'local' | 'intl') {
  const first = pick(FIRST);
  const last = pick(LAST);
  const handle = `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, '');
  const all: Record<FieldKey, () => string> = {
    name: () => `${first} ${last}`,
    email: () => `${handle}${Math.floor(Math.random() * 100)}@${pick(DOMAINS)}`,
    phone: () => (phoneFormat === 'intl' ? `+977 ${pick(PREFIXES)}${digits(7)}` : `${pick(PREFIXES)}${digits(7)}`),
    dob: () => randomDate(1960, 2006),
    address: () => `${pick(STREETS)}-${Math.floor(Math.random() * 30) + 1}`,
    city: () => pick(CITIES),
    username: () => `${first.toLowerCase()}_${digits(3)}`,
    password: () => `${pick(['Blue', 'River', 'Tiger', 'Cloud', 'Mango'])}${pick(['#', '@', '!', '$'])}${digits(4)}${pick(['x', 'q', 'z'])}`,
    amount: () => (Math.round(Math.random() * 500000) / 100).toFixed(2),
    uuid: () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${digits(8)}-${digits(4)}-4${digits(3)}-8${digits(3)}-${digits(12)}`),
  };
  return Object.fromEntries(fields.map((f) => [f, all[f]()])) as Record<FieldKey, string>;
}

const EDGE_CASES: { label: string; value: string }[] = [
  { label: 'Empty string', value: '' },
  { label: 'Only spaces', value: '     ' },
  { label: 'Leading/trailing spaces', value: '  Sita Sharma  ' },
  { label: 'Apostrophe', value: "O'Brien" },
  { label: 'Hyphen and accents', value: 'Zoë Saldaña-Pérez' },
  { label: 'Devanagari', value: 'सीता शर्मा' },
  { label: 'Emoji', value: 'Test 😀🚀 user' },
  { label: 'Right-to-left text', value: 'مرحبا بالعالم' },
  { label: 'Zero-width space inside', value: 'admin\u200Buser' },
  { label: '255 characters', value: 'a'.repeat(255) },
  { label: '256 characters', value: 'a'.repeat(256) },
  { label: 'SQL-looking text', value: "' OR '1'='1' --" },
  { label: 'HTML/script-looking text', value: '<script>alert(1)</script>' },
  { label: 'Template-looking text', value: '{{7*7}} ${7*7}' },
  { label: 'Path-looking text', value: '../../etc/passwd' },
  { label: 'Formula (CSV injection)', value: '=HYPERLINK("http://example.com","click")' },
  { label: 'Email with plus', value: 'sita+test@example.com' },
  { label: 'Email, missing domain', value: 'sita@' },
  { label: 'Phone with spaces/dashes', value: '+977 984-123-4567' },
  { label: 'Negative number', value: '-1' },
  { label: 'Very large number', value: '99999999999999999999' },
  { label: 'Leap day', value: '2028-02-29' },
  { label: 'Invalid date', value: '2027-02-29' },
];

const visible = (v: string) => v.replace(/\u200B/g, '⟨ZWSP⟩');

export default function TestDataGenerator() {
  const used = useToolUsed('test-data-generator');
  const [count, setCount] = useState(10);
  const [fields, setFields] = useState<FieldKey[]>(['name', 'email', 'phone', 'dob', 'city']);
  const [phoneFormat, setPhoneFormat] = useState<'local' | 'intl'>('intl');
  const [seed, setSeed] = useState(0);

  const rows = useMemo(
    () => Array.from({ length: Math.min(Math.max(count, 1), 500) }, () => makeRow(fields, phoneFormat)),
    // seed forces a new random set
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count, fields, phoneFormat, seed],
  );

  const csv = '\uFEFF' + [fields.join(','), ...rows.map((r) => fields.map((f) => csvCell(r[f])).join(','))].join('\r\n');
  const json = JSON.stringify(rows, null, 2);

  const toggle = (f: FieldKey) => {
    used('fields');
    setFields((fs) => (fs.includes(f) ? fs.filter((x) => x !== f) : FIELDS.map((x) => x.key).filter((k) => k === f || fs.includes(k))));
  };

  return (
    <PageShell
      meta={pageMeta('/tools/test-data-generator')}
      eyebrow="Tool · test data"
      wide
      intro={<p>Realistic fake records for forms and databases, including Nepali names, cities and mobile numbers. Plus a list of edge-case strings that break real systems.</p>}
    >
      <div className="card stack">
        <div>
          <span className="in-label">Fields</span>
          <div className="toolbar">
            {FIELDS.map((f) => (
              <button key={f.key} type="button" className={`btn btn--sm ${fields.includes(f.key) ? 'btn--primary' : 'btn--ghost'}`} onClick={() => toggle(f.key)} aria-pressed={fields.includes(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="field-row field-row--3">
          <Field label="Rows (max 500)">
            <input className="in mono" type="number" min={1} max={500} value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} />
          </Field>
          <Field label="Phone format">
            <select className="in-select" value={phoneFormat} onChange={(e) => setPhoneFormat(e.target.value as 'local' | 'intl')}>
              <option value="intl">+977 98XXXXXXXX</option>
              <option value="local">98XXXXXXXX</option>
            </select>
          </Field>
          <div style={{ alignSelf: 'end' }}>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setSeed((s) => s + 1); used('regenerate'); }}>
              <RefreshCw className="w-4 h-4" /> Regenerate
            </button>
          </div>
        </div>
        <div className="toolbar">
          <CopyButton text={json} label="Copy JSON" onCopied={() => used('copy_json')} />
          <DownloadButton filename="test-data.csv" text={csv} mime="text/csv" label="Download CSV" onDone={() => used('csv')} />
          <DownloadButton filename="test-data.json" text={json} mime="application/json" label="Download JSON" onDone={() => used('json')} />
        </div>
        {fields.length > 0 && (
          <div className="table-wrap" style={{ maxHeight: 420, overflow: 'auto' }}>
            <table className="data">
              <thead><tr>{fields.map((f) => <th key={f}>{FIELDS.find((x) => x.key === f)?.label}</th>)}</tr></thead>
              <tbody>
                {rows.slice(0, 50).map((r, i) => (
                  <tr key={i}>{fields.map((f) => <td key={f} className={f === 'uuid' || f === 'phone' ? 'mono small' : ''}>{r[f]}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 50 && <p className="muted small">Showing 50 of {rows.length}. Downloads include every row.</p>}
      </div>

      <div className="card stack">
        <p className="card-title">Edge-case strings</p>
        <p className="muted small">Paste these into every text field you test. A good app stores, shows and escapes them correctly. None of them should crash anything.</p>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Case</th><th>Value</th><th /></tr></thead>
            <tbody>
              {EDGE_CASES.map((c) => (
                <tr key={c.label}>
                  <td>{c.label}</td>
                  <td className="mono small" style={{ maxWidth: 420, wordBreak: 'break-all' }}>{c.value.length > 80 ? `${c.value.slice(0, 40)}… (${c.value.length} chars)` : visible(c.value) || <span className="muted">(empty)</span>}</td>
                  <td>{c.value && <CopyButton text={c.value} label="Copy" onCopied={() => used('edge_copy')} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ToolFooter>
        <ul style={{ listStyle: 'disc', paddingLeft: 20 }}>
          <li>All data is random and fake. Emails use reserved example domains, so nothing is ever delivered.</li>
          <li>Only use the SQL- and script-looking strings on systems you are allowed to test.</li>
          <li>CSV cells that start with <code>=</code>, <code>+</code>, <code>-</code> or <code>@</code> are escaped in downloads so spreadsheets don’t run them as formulas.</li>
        </ul>
      </ToolFooter>
    </PageShell>
  );
}
