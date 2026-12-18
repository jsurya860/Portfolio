import { useEffect } from 'react';
import content from '../content/pages.json';

export const SITE = content.site;

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  heading?: string;
}

export function pageMeta(path: string): PageMeta {
  return content.pages.find((p) => p.path === path) ?? content.pages[0];
}

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = value;
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

/**
 * Keeps <title>, description, canonical and Open Graph tags in step with the
 * current page. The build step (scripts/postbuild.mjs) writes the same tags
 * into each page's static HTML, so crawlers see them without running JS.
 */
export function useSeo(meta: PageMeta) {
  const { path, title, description } = meta;
  useEffect(() => {
    const url = SITE.url + (path === '/' ? '/' : path);
    document.title = title;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setCanonical(url);
  }, [path, title, description]);
}
