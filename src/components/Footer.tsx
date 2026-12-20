import { Linkedin, Github, Mail, Terminal, Twitter, Facebook, Instagram, Youtube, Globe } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchSocialLinks, fetchPortfolioSettings, SocialLink, PortfolioSettings } from '../lib/supabase';

const socialIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Linkedin,
  Github,
  Mail,
  Twitter,
  Facebook,
  Instagram,
  Youtube,
  Globe,
};

const defaultSocialLinks: SocialLink[] = [
  {
    id: '1',
    platform: 'LinkedIn',
    url: 'https://linkedin.com/in/jsurya860',
    icon_type: 'Linkedin',
    display_order: 1,
  },
  {
    id: '2',
    platform: 'GitHub',
    url: 'https://github.com/jsurya860',
    icon_type: 'Github',
    display_order: 2,
  },
  {
    id: '3',
    platform: 'Email',
    url: 'mailto:jsurya860@gmail.com',
    icon_type: 'Mail',
    display_order: 3,
  },
];

const defaultSettings: PortfolioSettings = {
  id: 'default',
  site_title: 'Surya - QA Engineer',
  site_title_alternate: 'QA Engineer',
  site_description: 'Quality Assurance Engineer',
  email: 'jsurya860@gmail.com',
};

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(defaultSocialLinks);
  const [settings, setSettings] = useState<PortfolioSettings>(defaultSettings);

  useEffect(() => {
    const loadData = async () => {
      const [links, sett] = await Promise.all([fetchSocialLinks(), fetchPortfolioSettings()]);

      if (links && links.length > 0) setSocialLinks(links);
      if (sett) setSettings(sett);
    };

    loadData();
  }, []);

  // Defaults render at once; saved links and settings replace them when Supabase answers.
  return (
    <footer className="relative py-10 px-6 border-t border-card bg-primary overflow-hidden">

      {/* Ambient glow */}
      <div className="absolute top-0 left-0 w-96 h-96 rounded-full blur-3xl -translate-y-1/2 pointer-events-none opacity-40 dark:opacity-20"
        style={{ background: 'radial-gradient(circle, rgb(var(--accent-rgb) / 0.12), transparent 70%)' }} />

      <div className="max-w-7xl mx-auto relative z-10">

        {/* ── Main row: brand left | socials right ── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">

          {/* Brand + tagline */}
          <div className="flex flex-col items-center sm:items-start gap-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: 'rgb(var(--accent-rgb) / 0.12)', border: '1px solid rgb(var(--accent-rgb) / 0.25)' }}>
                <Terminal className="w-3.5 h-3.5 text-[var(--accent-primary)] dark:text-[var(--accent-primary)]" />
              </div>
              <span className="text-sm font-bold text-primary tracking-tight">
                {settings.site_title.split(' - ')[0]}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] dark:text-[var(--text-secondary)]">{settings.site_description}</p>
            <p className="text-[11px] text-[var(--text-tertiary)] dark:text-[var(--text-tertiary)] italic">
              Building reliable software, one test at a time.
            </p>
          </div>

          {/* Social icons */}
          <div className="flex items-center gap-2.5">
            {socialLinks.map((link) => {
              const IconComponent = socialIconMap[link.icon_type] || Mail;
              return (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 glass-card rounded-xl hover:border-[var(--accent-primary)] hover:shadow-[0_0_14px_var(--glow-green)] transition-all duration-200 group min-w-0 max-w-full box-border overflow-hidden"
                  aria-label={link.platform}
                >
                  <IconComponent className="w-4 h-4 text-[var(--text-tertiary)] group-hover:text-[var(--accent-primary)] dark:group-hover:text-[var(--accent-primary)] transition-colors" />
                </a>
              );
            })}
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="mt-8 pt-5 border-t border-[var(--border-color)] dark:border-[rgba(91,130,186,0.08)]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-tertiary)] dark:text-[var(--text-tertiary)]">
              © {currentYear} {settings.site_title.split(' - ')[0]}. All rights reserved.
            </span>
            <nav aria-label="Free QA practice" className="flex items-center gap-3 text-xs text-[var(--text-tertiary)] dark:text-[var(--text-tertiary)]">
              <Link to="/daily" className="hover:text-[var(--accent-primary)] dark:hover:text-[var(--accent-primary)] transition-colors">QA Daily</Link>
              <span aria-hidden="true">·</span>
              <Link to="/tools" className="hover:text-[var(--accent-primary)] dark:hover:text-[var(--accent-primary)] transition-colors">Free QA tools</Link>
              <span aria-hidden="true">·</span>
              <Link to="/playground" className="hover:text-[var(--accent-primary)] dark:hover:text-[var(--accent-primary)] transition-colors">Bug Hunt</Link>
            </nav>
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)] dark:text-[var(--text-tertiary)]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-primary)] dark:bg-[var(--accent-primary)] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] dark:bg-[var(--accent-primary)]" />
              </span>
              <span>All systems operational</span>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
