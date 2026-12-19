import type { ReactNode } from 'react';

/**
 * Renders the small markdown subset used by the theory notes:
 * paragraphs, "### " headings, "- " and "1. " lists, "| " tables,
 * "> " tip callouts, ``` code blocks, **bold** and `code`.
 */

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(m[1] !== undefined ? <strong key={m.index}>{m[1]}</strong> : <code key={m.index} className="md-code">{m[2]}</code>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

export default function MiniMarkdown({ source }: { source: string }) {
  const lines = source.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  const take = (test: (l: string) => boolean) => {
    const got: string[] = [];
    while (i < lines.length && test(lines[i])) got.push(lines[i++]);
    return got;
  };

  while (i < lines.length) {
    const line = lines[i];
    const key = blocks.length;
    if (!line.trim()) {
      i++;
    } else if (line.startsWith('```')) {
      i++;
      const code = take((l) => !l.startsWith('```'));
      i++;
      blocks.push(<pre key={key} className="output md-pre">{code.join('\n')}</pre>);
    } else if (line.startsWith('### ')) {
      blocks.push(<h3 key={key} className="res-h3">{inline(line.slice(4))}</h3>);
      i++;
    } else if (line.startsWith('- ')) {
      const items = take((l) => l.startsWith('- '));
      blocks.push(<ul key={key}>{items.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}</ul>);
    } else if (/^\d+\. /.test(line)) {
      const items = take((l) => /^\d+\. /.test(l));
      blocks.push(<ol key={key}>{items.map((l, j) => <li key={j}>{inline(l.replace(/^\d+\. /, ''))}</li>)}</ol>);
    } else if (line.startsWith('|')) {
      const rows = take((l) => l.startsWith('|')).filter((r) => !/^\|\s*-/.test(r));
      const [head, ...body] = rows.map(cells);
      blocks.push(
        <div key={key} className="table-wrap">
          <table className="data">
            <thead><tr>{head.map((c, j) => <th key={j}>{inline(c)}</th>)}</tr></thead>
            <tbody>{body.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else if (line.startsWith('> ')) {
      const quote = take((l) => l.startsWith('> ')).map((l) => l.slice(2)).join(' ');
      blocks.push(<p key={key} className="md-tip">{inline(quote)}</p>);
    } else {
      const para = take((l) => !!l.trim() && !/^(```|### |- |\d+\. |\||> )/.test(l));
      blocks.push(<p key={key}>{inline(para.join(' '))}</p>);
    }
  }
  return <>{blocks}</>;
}
