import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** The map's side panel: drawn into the page's sidebar when one is given, otherwise next to the map. */
export default function SidePanel({ host, children }: { host?: HTMLElement | null; children: ReactNode }) {
  const panel = <aside className="hm-panel" aria-live="polite">{children}</aside>;
  return host ? createPortal(panel, host) : panel;
}
