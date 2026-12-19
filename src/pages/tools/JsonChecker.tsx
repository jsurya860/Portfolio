import { useMemo, useState } from 'react';
import PageShell from '../PageShell';
import { pageMeta } from '../../lib/seo';
import { CopyButton, Field, ToolFooter, useToolUsed } from './common';
import { diff, inferSchema, parseJson, validate, type Json } from './jsonTools';

type Mode = 'format' | 'validate' | 'diff';

const SAMPLE = `{
  "id": 1043,
  "status": "PAID",
  "customer": { "name": "Sita Sharma", "email": "sita@example.com" },
  "items": [
    { "sku": "TSHIRT-M", "qty": 2, "price": 1250 }
  ],
  "total": 2500,
  "createdAt": "2026-12-18T10:15:00Z"
}`;

const SAMPLE_SCHEMA = `{
  "type": "object",
  "required": ["id", "status", "customer", "items", "total"],
  "additionalProperties": false,
  "properties": {
    "id": { "type": "integer", "minimum": 1 },
    "status": { "enum": ["PENDING", "PAID", "REFUNDED"] },
    "customer": {
      "type": "object",
      "required": ["name", "email"],
      "properties": {
        "name": { "type": "string", "minLength": 1 },
        "email": { "type": "string", "format": "email" }
      }
    },
    "items": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": ["sku", "qty", "price"],
        "properties": {
          "sku": { "type": "string" },
          "qty": { "type": "integer", "minimum": 1 },
          "price": { "type": "number", "minimum": 0 }
        }
      }
    },
    "total": { "type": "number", "minimum": 0 },
    "createdAt": { "type": "string", "format": "date-time" }
  }
}`;

const SAMPLE_AFTER = SAMPLE.replace('"PAID"', '"REFUNDED"').replace('"total": 2500', '"total": "2500"').replace(',\n  "createdAt": "2026-12-18T10:15:00Z"', ',\n  "refundedAt": "2026-12-19T08:00:00Z"');

export default function JsonChecker() {
  const used = useToolUsed('json-checker');
  const [mode, setMode] = useState<Mode>('format');
  const [input, setInput] = useState(SAMPLE);
  const [schemaText, setSchemaText] = useState(SAMPLE_SCHEMA);
  const [after, setAfter] = useState(SAMPLE_AFTER);
  const [indent, setIndent] = useState(2);
  const [sortKeys, setSortKeys] = useState(false);

  const parsed = useMemo(() => parseJson(input), [input]);

  const formatted = useMemo(() => {
    if (parsed.value === undefined) return '';
    const sorter = (_k: string, v: Json) =>
      sortKeys && v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, Json>)[k]]))
        : v;
    return JSON.stringify(parsed.value, sorter, indent === 0 ? undefined : indent);
  }, [parsed.value, indent, sortKeys]);

  const schemaParsed = useMemo(() => parseJson(schemaText), [schemaText]);
  const errors = useMemo(() => {
    if (parsed.value === undefined || schemaParsed.value === undefined) return null;
    return validate(parsed.value, schemaParsed.value as never);
  }, [parsed.value, schemaParsed.value]);

  const afterParsed = useMemo(() => parseJson(after), [after]);
  const changes = useMemo(() => {
    if (parsed.value === undefined || afterParsed.value === undefined) return null;
    return diff(parsed.value, afterParsed.value);
  }, [parsed.value, afterParsed.value]);

  const tabs: [Mode, string][] = [['format', 'Format'], ['validate', 'Validate schema'], ['diff', 'Diff two responses']];

  return (
    <PageShell
      meta={pageMeta('/tools/json-checker')}
      eyebrow="Tool · API testing"
      wide
      intro={<p>Paste an API response. Format it, check it against the contract, or compare it with another response to see exactly what changed.</p>}
    >
      <div className="toolbar" style={{ marginBottom: 20 }}>
        {tabs.map(([m, label]) => (
          <button key={m} type="button" className={`btn btn--sm ${mode === m ? 'btn--primary' : 'btn--ghost'}`} onClick={() => { setMode(m); used(m); }}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid-2">
        <div className="card stack">
          <Field label={mode === 'diff' ? 'Response A (before)' : 'JSON / API response'}>
            <textarea className="in-area" style={{ minHeight: 320 }} spellCheck={false} value={input} onChange={(e) => setInput(e.target.value)} />
          </Field>
          {parsed.error ? <div className="notice notice--bad">Invalid JSON: {parsed.error}</div> : <div className="notice notice--ok">Valid JSON</div>}
        </div>

        {mode === 'format' && (
          <div className="card stack">
            <div className="toolbar">
              <select className="in-select" style={{ width: 'auto' }} value={indent} onChange={(e) => setIndent(Number(e.target.value))} aria-label="Indentation">
                <option value={2}>2 spaces</option>
                <option value={4}>4 spaces</option>
                <option value={0}>Minify</option>
              </select>
              <label className="muted small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys(e.target.checked)} /> Sort keys
              </label>
              <span style={{ flex: 1 }} />
              <CopyButton text={formatted} onCopied={() => used('copy')} />
            </div>
            <pre className="output">{formatted || '—'}</pre>
          </div>
        )}

        {mode === 'validate' && (
          <div className="card stack">
            <Field label="JSON Schema (contract)">
              <textarea className="in-area" style={{ minHeight: 320 }} spellCheck={false} value={schemaText} onChange={(e) => setSchemaText(e.target.value)} />
            </Field>
            <div className="toolbar">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={parsed.value === undefined}
                onClick={() => parsed.value !== undefined && setSchemaText(JSON.stringify(inferSchema(parsed.value), null, 2))}
              >
                Generate schema from response
              </button>
            </div>
            {schemaParsed.error && <div className="notice notice--bad">Schema is not valid JSON: {schemaParsed.error}</div>}
            {errors && (errors.length === 0 ? (
              <div className="notice notice--ok">Response matches the schema.</div>
            ) : (
              <div className="notice notice--bad">
                <strong>{errors.length} problem{errors.length > 1 ? 's' : ''}:</strong>
                <ul className="mono small" style={{ marginTop: 8, display: 'grid', gap: 4 }}>
                  {errors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            ))}
            <p className="muted small">Supports type, required, properties, additionalProperties, items, enum, const, min/max, length, pattern, format (email, uri, date, date-time, uuid), anyOf, oneOf, allOf and nullable.</p>
          </div>
        )}

        {mode === 'diff' && (
          <div className="card stack">
            <Field label="Response B (after)">
              <textarea className="in-area" style={{ minHeight: 320 }} spellCheck={false} value={after} onChange={(e) => setAfter(e.target.value)} />
            </Field>
            {afterParsed.error && <div className="notice notice--bad">Invalid JSON: {afterParsed.error}</div>}
            {changes && (changes.length === 0 ? (
              <div className="notice notice--ok">No differences.</div>
            ) : (
              <div className="table-wrap">
                <table className="data mono">
                  <thead><tr><th>Change</th><th>Path</th><th>Before</th><th>After</th></tr></thead>
                  <tbody>
                    {changes.map((c, i) => (
                      <tr key={i}>
                        <td style={{ color: c.kind === 'added' ? 'var(--accent)' : c.kind === 'removed' ? 'var(--bug)' : 'var(--warn)' }}>{c.kind}</td>
                        <td>{c.path}</td>
                        <td>{c.before ?? ''}</td>
                        <td>{c.after ?? ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <p className="muted small">A number that turned into a string (like total above) is a classic contract break that UI tests often miss.</p>
          </div>
        )}
      </div>

      <ToolFooter>
        <ul style={{ listStyle: 'disc', paddingLeft: 20 }}>
          <li>Use <strong>Generate schema</strong> on a known-good response, then tighten it: add enums, minimums and <code>additionalProperties: false</code>.</li>
          <li>Diff the same endpoint across two builds or environments to catch silent contract changes before the UI breaks.</li>
          <li>Everything runs in your browser. Responses are never uploaded, but still remove tokens and personal data before sharing screenshots.</li>
        </ul>
      </ToolFooter>
    </PageShell>
  );
}
