import { useEffect, useMemo, useState } from 'react';
import { Plus, Save, Trash2, Upload, EyeOff, Eye } from 'lucide-react';
import { deleteQaQuestion, fetchQaQuestions, upsertQaQuestions, type QaQuestionRow } from '../lib/supabase';
import { STARTER_QUESTIONS } from '../daily/questions';
import { mergeBank } from '../daily/useQuestionBank';

type ShowMessage = (type: 'success' | 'error', text: string) => void;

const fieldLabel = 'text-xs text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] uppercase font-mono';
const fieldInput = 'w-full bg-primary border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] p-3 rounded-lg focus:border-brand outline-none';

const blank = (id: string): QaQuestionRow => ({
  id,
  question: '',
  options: ['', '', '', ''],
  answer_index: 0,
  explanation: '',
  topic: 'Fundamentals',
  k_level: 'K2',
  active: true,
});

const starterRow = (id: string): QaQuestionRow | null => {
  const q = STARTER_QUESTIONS.find((s) => s.id === id);
  return q
    ? { id: q.id, question: q.question, options: q.options, answer_index: q.answer, explanation: q.explanation, topic: q.topic, k_level: q.k_level, active: true }
    : null;
};

/**
 * Admin tab for the QA Question of the Day bank. Starter questions ship with
 * the site; saving one here stores an override row with the same id. New
 * questions get new ids and join the rotation after the starter set.
 */
export default function QuestionsAdmin({ showMessage, setSaving }: { showMessage: ShowMessage; setSaving: (s: boolean) => void }) {
  const [rows, setRows] = useState<QaQuestionRow[] | null>(null);
  const [tableMissing, setTableMissing] = useState(false);
  const [editing, setEditing] = useState<QaQuestionRow | null>(null);
  const [filter, setFilter] = useState('');

  const load = async () => {
    const r = await fetchQaQuestions();
    setTableMissing(r === null);
    setRows(r ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const bank = useMemo(() => mergeBank(rows), [rows]);
  const first = bank[0];
  const rowById = useMemo(() => new Map((rows ?? []).map((r) => [r.id, r])), [rows]);

  // Every question an admin can see: starters (possibly overridden) + custom rows.
  const all: { row: QaQuestionRow; source: 'starter' | 'edited' | 'custom' }[] = useMemo(() => {
    const list: { row: QaQuestionRow; source: 'starter' | 'edited' | 'custom' }[] = STARTER_QUESTIONS.map((q) => {
      const r = rowById.get(q.id);
      return r ? { row: r, source: 'edited' as const } : { row: starterRow(q.id)!, source: 'starter' as const };
    });
    for (const r of rows ?? []) if (!STARTER_QUESTIONS.some((q) => q.id === r.id)) list.push({ row: r, source: 'custom' });
    return list;
  }, [rows, rowById]);

  const shown = all.filter(({ row }) => !filter || `${row.id} ${row.question} ${row.topic}`.toLowerCase().includes(filter.toLowerCase()));

  const nextId = () => {
    const nums = all.map(({ row }) => Number(/^q(\d+)$/.exec(row.id)?.[1] ?? 0));
    return `q${String(Math.max(0, ...nums) + 1).padStart(3, '0')}`;
  };

  const save = async (row: QaQuestionRow) => {
    const opts = row.options.map((o) => o.trim()).filter(Boolean);
    if (!row.question.trim() || opts.length < 2) {
      showMessage('error', 'A question needs text and at least two options.');
      return;
    }
    if (row.answer_index >= opts.length) {
      showMessage('error', 'The correct answer must be one of the filled-in options.');
      return;
    }
    setSaving(true);
    const { created_at: _c, ...clean } = { ...row, options: opts };
    const ok = await upsertQaQuestions([clean]);
    setSaving(false);
    if (ok) {
      showMessage('success', `Saved ${row.id}.`);
      setEditing(null);
      load();
    } else {
      showMessage('error', 'Could not save. Has the qa_questions migration been applied?');
    }
  };

  const toggleActive = async (row: QaQuestionRow) => save({ ...row, active: !row.active });

  const remove = async (row: QaQuestionRow, source: string) => {
    const msg = source === 'edited' ? `Revert ${row.id} to the built-in version?` : `Delete ${row.id} permanently?`;
    if (!confirm(msg)) return;
    setSaving(true);
    const ok = await deleteQaQuestion(row.id);
    setSaving(false);
    if (ok) {
      showMessage('success', source === 'edited' ? 'Reverted.' : 'Deleted.');
      load();
    } else showMessage('error', 'Delete failed.');
  };

  const importStarters = async () => {
    if (!confirm(`Copy all ${STARTER_QUESTIONS.length} built-in questions into the database? Existing rows with the same id are overwritten.`)) return;
    setSaving(true);
    const ok = await upsertQaQuestions(STARTER_QUESTIONS.map((q) => starterRow(q.id)!));
    setSaving(false);
    if (ok) {
      showMessage('success', 'Starter questions imported.');
      load();
    } else showMessage('error', 'Import failed. Has the qa_questions migration been applied?');
  };

  if (rows === null) return <p className="font-mono text-sm animate-pulse">Loading questions…</p>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {tableMissing && (
        <div className="p-4 rounded-lg border border-yellow-500/40 bg-yellow-500/10 text-sm">
          The <code>qa_questions</code> table isn’t reachable. Apply <code>supabase/migrations/20261219090000_create_qa_questions.sql</code> in Supabase
          (SQL editor or <code>supabase db push</code>). Until then /daily uses the {STARTER_QUESTIONS.length} built-in questions.
        </div>
      )}

      <div className="bg-secondary rounded-xl p-6 border border-card space-y-3">
        <p className={fieldLabel}>Day 1 for new visitors</p>
        <p className="font-semibold">{first.id}: {first.question}</p>
        <p className="text-sm text-secondary">
          Every visitor starts on Day 1 with this question and gets the next unseen one each day after, so the bank lasts {bank.length} days per
          visitor before anything repeats. A visitor’s past days keep their questions even if you reorder or hide questions later.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <button onClick={() => setEditing(blank(nextId()))} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand text-[var(--on-accent)] font-semibold">
          <Plus className="w-4 h-4" /> New question
        </button>
        <button onClick={importStarters} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-card">
          <Upload className="w-4 h-4" /> Copy built-in questions to database
        </button>
        <input className={`${fieldInput} max-w-xs ml-auto`} placeholder="Search…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>

      {editing && (
        <div className="bg-secondary rounded-xl p-6 border border-brand/40 space-y-4">
          <p className="font-bold">Editing {editing.id}</p>
          <div className="space-y-2">
            <label className={fieldLabel}>Question</label>
            <textarea className={fieldInput} rows={3} value={editing.question} onChange={(e) => setEditing({ ...editing, question: e.target.value })} />
          </div>
          {editing.options.map((o, i) => (
            <div key={i} className="flex items-center gap-3">
              <input
                type="radio"
                name="correct"
                checked={editing.answer_index === i}
                onChange={() => setEditing({ ...editing, answer_index: i })}
                aria-label={`Option ${i + 1} is correct`}
              />
              <input
                className={fieldInput}
                placeholder={`Option ${String.fromCharCode(65 + i)}`}
                value={o}
                onChange={(e) => setEditing({ ...editing, options: editing.options.map((x, j) => (j === i ? e.target.value : x)) })}
              />
            </div>
          ))}
          <p className="text-xs text-secondary">Select the radio button next to the correct option. Empty options are dropped.</p>
          <div className="space-y-2">
            <label className={fieldLabel}>Explanation (shown after answering)</label>
            <textarea className={fieldInput} rows={3} value={editing.explanation} onChange={(e) => setEditing({ ...editing, explanation: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className={fieldLabel}>Topic</label>
              <input className={fieldInput} value={editing.topic} onChange={(e) => setEditing({ ...editing, topic: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className={fieldLabel}>K-level</label>
              <select className={fieldInput} value={editing.k_level} onChange={(e) => setEditing({ ...editing, k_level: e.target.value as QaQuestionRow['k_level'] })}>
                <option>K1</option><option>K2</option><option>K3</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => save(editing)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand text-[var(--on-accent)] font-semibold">
              <Save className="w-4 h-4" /> Save
            </button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-card">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {shown.map(({ row, source }) => (
          <div key={row.id} className={`bg-secondary rounded-lg p-4 border border-card flex gap-4 items-start ${row.active ? '' : 'opacity-50'}`}>
            <span className="font-mono text-xs text-brand w-12 flex-shrink-0 pt-1">{row.id}</span>
            <div className="flex-grow min-w-0">
              <p className="text-sm">{row.question}</p>
              <p className="text-xs text-secondary mt-1">
                {row.topic} · {row.k_level} · {source === 'starter' ? 'built-in' : source === 'edited' ? 'built-in, edited' : 'custom'}
                {!row.active && ' · hidden'}
              </p>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <button onClick={() => setEditing({ ...row, options: [...row.options, '', '', '', ''].slice(0, Math.max(4, row.options.length)) })} className="px-3 py-1 text-sm rounded border border-card">Edit</button>
              <button onClick={() => toggleActive(row)} className="p-2 rounded border border-card" title={row.active ? 'Hide from rotation' : 'Show in rotation'}>
                {row.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              {source !== 'starter' && (
                <button onClick={() => remove(row, source)} className="p-2 rounded border border-card text-red-400" title={source === 'edited' ? 'Revert to built-in' : 'Delete'}>
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
