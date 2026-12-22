import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HUB } from '../content/hub';
import { fetchPortfolioSettings, type PortfolioSettings } from '../lib/supabase';
import { SOCIAL_ICONS, useSocialLinks } from '../lib/useSocialLinks';

const defaultSettings: PortfolioSettings = {
  id: 'default',
  site_title: 'Surya - QA Engineer',
  site_title_alternate: 'QA Engineer',
  site_description: 'Quality Assurance Engineer',
  email: 'jsurya860@gmail.com',
};

export default function Footer() {
  const year = new Date().getFullYear();
  const socials = useSocialLinks();
  const [settings, setSettings] = useState<PortfolioSettings>(defaultSettings);

  useEffect(() => {
    fetchPortfolioSettings().then((s) => s && setSettings(s));
  }, []);

  const name = settings.site_title.split(' - ')[0];

  return (
    <footer className="relative px-5 sm:px-6 pb-10 pt-4">
      <div className="max-w-6xl mx-auto border-t border-[var(--card-border)] pt-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="home-mono" aria-hidden="true">SJ</span>
            <div className="leading-tight">
              <p className="text-sm font-bold text-[var(--text-primary)]">{name}</p>
              <p className="text-xs text-[var(--text-secondary)]">{settings.site_description}</p>
            </div>
          </div>

          <nav aria-label="Free QA practice" className="flex flex-wrap justify-center items-center gap-x-3 gap-y-1 text-[13px] text-[var(--text-secondary)]">
            {HUB.map((a, i) => (
              <Fragment key={a.to}>
                {i > 0 && <span aria-hidden="true" className="text-[var(--text-tertiary)]">·</span>}
                <Link to={a.to} className="hover:text-[var(--accent-primary)] transition-colors">{a.nav}</Link>
              </Fragment>
            ))}
          </nav>

          <ul className="flex items-center gap-1" aria-label="Find me online">
            {socials.map((l) => {
              const Icon = SOCIAL_ICONS[l.icon_type] ?? SOCIAL_ICONS.Globe;
              return (
                <li key={l.id}>
                  <a href={l.url} target={l.url.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer" aria-label={l.platform}
                    className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors">
                    <Icon className="w-[18px] h-[18px]" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="mt-6 text-center md:text-left text-xs text-[var(--text-tertiary)]">© {year} {name}. Building reliable software, one test at a time.</p>
      </div>
    </footer>
  );
}
