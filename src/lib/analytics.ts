/**
 * Google Tag Manager (container GTM-TBZJH7PR). GA4 and any other tags are
 * configured inside GTM, not here. VITE_GTM_ID overrides the container id.
 *
 * What the site sends to the dataLayer:
 * - Consent Mode v2 defaults (analytics storage denied until the visitor
 *   accepts the cookie notice; ads always denied) and updates on choice.
 * - `virtual_page_view` on every route change, with page_path/page_title/
 *   page_location. In GTM, fire the GA4 page_view on this custom event.
 * - Custom events (quiz_answer, tool_used, bug_found, …) with their params.
 *
 * Loaded from a module, not an inline script, so the CSP stays strict.
 */

type DataLayerItem = Record<string, unknown> | IArguments;

declare global {
  interface Window {
    dataLayer?: DataLayerItem[];
  }
}

const GTM_ID = ((import.meta.env.VITE_GTM_ID as string | undefined) || 'GTM-TBZJH7PR').trim();
const CONSENT_KEY = 'analytics-consent';

export type Consent = 'granted' | 'denied';

let started = false;

/** Off in local development so testing doesn't pollute the real reports. */
export const analyticsEnabled = () => Boolean(GTM_ID) && import.meta.env.PROD;

export function storedConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

function dl(): DataLayerItem[] {
  window.dataLayer = window.dataLayer || [];
  return window.dataLayer;
}

/** Same shape as Google's gtag() helper: GTM reads consent commands in this form. */
function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  dl().push(arguments);
}

export function initAnalytics() {
  if (!analyticsEnabled() || started || typeof window === 'undefined') return;
  started = true;

  const consent = storedConsent() ?? 'denied';
  gtag('consent', 'default', {
    analytics_storage: consent,
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });

  dl().push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  // The tag script is large, so it waits until the page is up. Events pushed before then are kept in the dataLayer.
  const load = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => document.head.appendChild(s), { timeout: 3000 });
    else setTimeout(() => document.head.appendChild(s), 1500);
  };
  if (document.readyState === 'complete') load();
  else window.addEventListener('load', load, { once: true });
}

export function setConsent(value: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* private mode: choice lasts for this visit only */
  }
  if (started) {
    gtag('consent', 'update', { analytics_storage: value });
    dl().push({ event: 'consent_update', analytics_consent: value });
  }
}

export function trackPageView(path: string, title: string) {
  if (!started) return;
  dl().push({ event: 'virtual_page_view', page_path: path, page_title: title, page_location: window.location.href });
}

export type AnalyticsEvent = 'quiz_answer' | 'tool_used' | 'bug_found' | 'hunt_started' | 'hunt_false_report' | 'hunt_finished' | 'cv_download' | 'contact_click' | 'share' | 'exam_start' | 'exam_finish' | 'practice_menu' | 'map_city' | 'hunt_signin' | 'guest_start' | 'hunt_submitted' | 'hunt_finding_sent';

export function track(event: AnalyticsEvent, params: Record<string, string | number | boolean> = {}) {
  if (!started) return;
  dl().push({ event, ...params });
}
