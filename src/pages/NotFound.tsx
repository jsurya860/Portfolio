import { Link } from 'react-router-dom';
import PageShell from './PageShell';

export default function NotFound() {
  return (
    <PageShell
      meta={{ path: '/404', title: 'Page not found | Surya Joshi', description: 'This page does not exist.', heading: '404: test failed' }}
      eyebrow="Expected: page · Actual: nothing"
      intro={<p>That page doesn’t exist. Good catch, though.</p>}
    >
      <div className="toolbar">
        <Link className="btn btn--primary" to="/">Go to the homepage</Link>
        <Link className="btn btn--ghost" to="/daily">Today’s QA question</Link>
      </div>
    </PageShell>
  );
}
