import { useEffect, useState } from 'react';
import { Facebook, Github, Globe, Instagram, Linkedin, Mail, Twitter, Youtube } from 'lucide-react';
import { fetchSocialLinks, type SocialLink } from './supabase';

export const SOCIAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Linkedin, Github, Mail, Twitter, Facebook, Instagram, Youtube, Globe,
};

export const DEFAULT_SOCIAL_LINKS: SocialLink[] = [
  { id: '1', platform: 'LinkedIn', url: 'https://linkedin.com/in/jsurya860', icon_type: 'Linkedin', display_order: 1 },
  { id: '2', platform: 'GitHub', url: 'https://github.com/jsurya860', icon_type: 'Github', display_order: 2 },
  { id: '3', platform: 'Email', url: 'mailto:jsurya860@gmail.com', icon_type: 'Mail', display_order: 3 },
];

let cache: Promise<SocialLink[] | null> | null = null;

/** Social links from Supabase (fetched once per page), defaults until they arrive. */
export function useSocialLinks() {
  const [links, setLinks] = useState<SocialLink[]>(DEFAULT_SOCIAL_LINKS);
  useEffect(() => {
    let alive = true;
    cache ??= fetchSocialLinks();
    cache.then((l) => alive && l && l.length > 0 && setLinks(l));
    return () => {
      alive = false;
    };
  }, []);
  return links;
}
