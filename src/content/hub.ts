import { BookOpen, Bug, ClipboardCheck, HelpCircle, Wrench, type LucideIcon } from 'lucide-react';
import areas from './hub.json';

/**
 * The free practice areas, in one place. The learning pages' menu and footer,
 * the homepage Practice section, the floating Practice button, the homepage
 * footer and the build script (scripts/postbuild.mjs reads hub.json) all use
 * this list, so names and links always match.
 */
export type HubId = 'daily' | 'exam' | 'resources' | 'tools' | 'hunt';

export interface HubArea {
  id: HubId;
  to: string;
  /** Full name, e.g. "ISTQB Mock Exam". */
  name: string;
  /** Short label for menus, e.g. "Mock Exam". */
  nav: string;
  note: string;
  /** A few words for compact menus. */
  hint: string;
  /** Match the path exactly in menus (so /exam isn't active on /exam/resources). */
  end?: boolean;
  Icon: LucideIcon;
}

const ICONS: Record<HubId, LucideIcon> = {
  daily: HelpCircle,
  exam: ClipboardCheck,
  resources: BookOpen,
  tools: Wrench,
  hunt: Bug,
};

export const HUB: HubArea[] = (areas as Omit<HubArea, 'Icon'>[]).map((a) => ({ ...a, Icon: ICONS[a.id] }));

export const hubArea = (id: HubId): HubArea => HUB.find((a) => a.id === id)!;
