import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

/*
 * Bug Hunt: shared types.
 *
 * A world is a small fake product (a shop, a bank, a café site...) with bugs
 * planted on purpose. Each bug belongs to exactly one difficulty level. When a
 * level is played, only that level's bugs are switched on: everything else in
 * the world behaves correctly, so a player can't stumble on another level's bug.
 *
 * Players report a bug by switching on the Bug lens and clicking the place in
 * the world where it shows. The engine finds the bug from the `data-spot`
 * attributes on the clicked element and its ancestors.
 */

export type Difficulty = 'easy' | 'intermediate' | 'hard' | 'super';
export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type WorldId = 'ui' | 'functional' | 'security' | 'sqli' | 'ctf';

export const DIFFICULTIES: { id: Difficulty; label: string; blurb: string; points: number }[] = [
  { id: 'easy', label: 'Easy', blurb: 'Visible defects. A good first hunt.', points: 10 },
  { id: 'intermediate', label: 'Intermediate', blurb: 'Use a technique: partitions, boundaries, negative input.', points: 15 },
  { id: 'hard', label: 'Hard', blurb: 'Subtle. Recalculate, repeat actions, compare screens.', points: 20 },
  { id: 'super', label: 'Super hard', blurb: 'Hidden or chained. Think like an attacker.', points: 30 },
];

export const SEVERITIES: { id: Severity; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'critical', label: 'Critical' },
];

export interface BugDef {
  id: string;
  level: Difficulty;
  title: string;
  /** The severity a good tester would give it; a matching report earns a bonus. */
  severity: Severity;
  /**
   * visible: always on screen once the level loads, report it straight away.
   * repro:   only reportable after the world calls trigger(id), i.e. the player made it happen.
   * flag:    a CTF flag; reported by typing the flag, wherever the player clicks.
   */
  kind: 'visible' | 'repro' | 'flag';
  /** For kind 'flag': the exact flag text, e.g. FLAG{...}. */
  flag?: string;
  hint: string;
  explanation: string;
  lesson: string;
  /** Optional reference label, e.g. "OWASP A03 Injection" or "WCAG 1.4.3". */
  tag?: string;
}

/** What the engine gives a world component. */
export interface WorldApi {
  level: Difficulty;
  /** True when this bug is switched on in the current level. Only then behave buggily. */
  has: (id: string) => boolean;
  /** Call when the player has just made a repro bug happen. Safe to call repeatedly. */
  trigger: (id: string) => void;
  /** Add a line to the action log (used to pre-fill "Steps to reproduce"). Optional: clicks and typed values are logged automatically. */
  log: (text: string) => void;
  /** Change the address shown in the fake browser bar. */
  setUrl: (url: string) => void;
}

/** A group of requirements: what the product should do. This is the tester's expected result. */
export interface SpecSection {
  area: string;
  items: string[];
}

export interface WorldDef {
  id: WorldId;
  /** Theme name shown on the card, e.g. "Functional". */
  name: string;
  /** The fake product, e.g. "Pustak Ghar bookshop". */
  product: string;
  tagline: string;
  /** Two or three sentences shown on the world card. */
  blurb: string;
  /** Card accent colour (hex). */
  accent: string;
  Icon: LucideIcon;
  startUrl: string;
  /** True for CTF: the report form asks for the flag. */
  flagMode?: boolean;
  /** Short mission briefing per level. */
  briefing: Record<Difficulty, string>;
  /** The requirements to test against. */
  spec: SpecSection[];
  bugs: BugDef[];
  Component: ComponentType<WorldApi>;
}
