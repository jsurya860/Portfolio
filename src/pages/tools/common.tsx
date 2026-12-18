import { useRef, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { track } from '../../lib/analytics';

/** Counts a tool as "used" once per page view, on the first real action. */
export function useToolUsed(tool: string) {
  const sent = useRef(false);
  return (action: string) => {
    if (sent.current) return;
    sent.current = true;
    track('tool_used', { tool, action });
  };
}

export function CopyButton({ text, label = 'Copy', onCopied }: { text: string; label?: string; onCopied?: () => void }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      onCopied?.();
      window.setTimeout(() => setDone(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <button type="button" className="btn btn--primary btn--sm" onClick={copy} disabled={!text}>
      {done ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      {done ? 'Copied' : label}
    </button>
  );
}

export function downloadText(filename: string, text: string, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DownloadButton({ filename, text, mime, label, onDone }: {
  filename: string;
  text: string;
  mime?: string;
  label: string;
  onDone?: () => void;
}) {
  return (
    <button
      type="button"
      className="btn btn--ghost btn--sm"
      disabled={!text}
      onClick={() => {
        downloadText(filename, text, mime);
        onDone?.();
      }}
    >
      <Download className="w-4 h-4" /> {label}
    </button>
  );
}

/** RFC 4180 CSV cell; also neutralises spreadsheet formula injection. */
export function csvCell(value: string): string {
  let v = value;
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="in-label">{label}</span>
      {children}
      {hint && <span className="muted small" style={{ display: 'block', marginTop: 6 }}>{hint}</span>}
    </label>
  );
}

export function ToolFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="card">
      <p className="card-title">How to use it well</p>
      <div className="muted" style={{ marginTop: 10, lineHeight: 1.65 }}>{children}</div>
    </div>
  );
}
