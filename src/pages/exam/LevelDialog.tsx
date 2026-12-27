import { useEffect, useRef } from 'react';
import type { PaperInfo } from '../../exam/exam';
import LevelChoices from './LevelChoices';

/** Asks for the difficulty of a mock exam. */
export default function LevelDialog({ paper, scoreText, onClose }: {
  paper: PaperInfo;
  scoreText?: (id: string) => string;
  onClose: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('a')?.focus();
    return () => opener?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !box.current) return;
      // Keep Tab inside the dialog while it is open.
      const items = [...box.current.querySelectorAll<HTMLElement>('a, button')];
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="exam-modal" role="presentation" onClick={onClose}>
      <div ref={box} className="exam-modal__box card" role="dialog" aria-modal="true" aria-labelledby="level-title" onClick={(e) => e.stopPropagation()}>
        <p id="level-title" className="card-title">{paper.title}: choose your difficulty</p>
        <LevelChoices paperId={paper.id} scoreText={scoreText} />
        <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
