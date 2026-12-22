import { useEffect, useState } from 'react';

/** True while the media query matches; follows resizes and rotation. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** Phones and small tablets: below Tailwind's `md` (768px). */
export const useIsMobile = () => useMediaQuery('(max-width: 767px)');
