import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { analyticsEnabled, initAnalytics, setConsent, storedConsent, track, trackPageView } from '../lib/analytics';

/** Sends a page view on every route change and shows the one-time cookie notice. */
export default function Analytics() {
  const location = useLocation();
  const [askConsent, setAskConsent] = useState(false);

  useEffect(() => {
    if (!analyticsEnabled()) return;
    initAnalytics();
    setAskConsent(storedConsent() === null);
  }, []);

  // Count résumé downloads and email clicks from any page without wiring every link.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a) return;
      const href = a.getAttribute('href') ?? '';
      if (href.endsWith('.pdf')) track('cv_download', { page: window.location.pathname });
      else if (href.startsWith('mailto:')) track('contact_click', { page: window.location.pathname });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    // Wait a tick so the page's useSeo has set the new title.
    const t = window.setTimeout(() => trackPageView(location.pathname, document.title), 0);
    return () => window.clearTimeout(t);
  }, [location.pathname]);

  if (!askConsent || location.pathname.startsWith('/admin')) return null;

  const choose = (v: 'granted' | 'denied') => {
    setConsent(v);
    setAskConsent(false);
  };

  return (
    <div className="consent" role="dialog" aria-label="Cookie notice">
      <p>
        I use Google Analytics to see which tools and questions help people. Allow analytics cookies?
      </p>
      <div className="consent__actions">
        <button type="button" className="consent__btn consent__btn--yes" onClick={() => choose('granted')}>Allow</button>
        <button type="button" className="consent__btn" onClick={() => choose('denied')}>No thanks</button>
      </div>
    </div>
  );
}
