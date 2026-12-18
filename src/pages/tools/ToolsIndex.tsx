import { Link } from 'react-router-dom';
import { Binary, Braces, Bug, Database, ListChecks } from 'lucide-react';
import PageShell from '../PageShell';
import { pageMeta } from '../../lib/seo';

const TOOLS = [
  { path: '/tools/test-case-generator', icon: ListChecks, blurb: 'Write test cases with steps and expected results, then export to CSV for Excel/Jira or copy as Markdown.' },
  { path: '/tools/bug-report-formatter', icon: Bug, blurb: 'Turn rough notes into a clear bug report developers can reproduce. Markdown or Jira format.' },
  { path: '/tools/json-checker', icon: Braces, blurb: 'Format JSON, validate an API response against a schema and diff two responses.' },
  { path: '/tools/boundary-value-calculator', icon: Binary, blurb: 'Get the boundary values and equivalence partitions to test for any numeric range.' },
  { path: '/tools/test-data-generator', icon: Database, blurb: 'Realistic names, emails and Nepali phone numbers, plus nasty edge-case strings.' },
];

export default function ToolsIndex() {
  return (
    <PageShell
      meta={pageMeta('/tools')}
      eyebrow="Free · runs in your browser"
      wide
      intro={<p>Small tools I wanted at work, free for every tester. Nothing you type leaves your browser.</p>}
    >
      <div className="hub-grid hub-grid--3">
        {TOOLS.map(({ path, icon: Icon, blurb }) => (
          <Link key={path} to={path} className="hub-card">
            <span className="hub-card__title">
              <Icon className="w-5 h-5" style={{ color: 'var(--accent)' }} />
              {pageMeta(path).heading}
            </span>
            <span className="hub-card__desc">{blurb}</span>
            <span className="hub-card__go">Open tool →</span>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
