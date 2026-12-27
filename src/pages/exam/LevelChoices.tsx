import { Link } from 'react-router-dom';
import { EXAM, hasOnePaper, LEVELS, levelMix, levelPaperId } from '../../exam/exam';

/** Links to one mock exam at each level. Every level has the same length, time and pass mark. */
export default function LevelChoices({ paperId, scoreText }: {
  paperId: string;
  scoreText?: (id: string) => string;
}) {
  return (
    <>
      <p className="muted small level-facts">
        Every level has {EXAM.questions} questions, {EXAM.minutes} minutes and a pass mark of {EXAM.passMark}.
      </p>
      <div className="level-list">
        {LEVELS.map((l) => {
          const id = levelPaperId(paperId, l.n);
          const mix = levelMix(l.n);
          return (
            <Link key={id} to={`/exam/${id}`} className="quiz-opt level-choice">
              <span className="level-choice__name">{l.name}</span>
              <span className="muted small">
                {l.about}
                {mix.length > 1 && ` For now: ${mix.map((m) => `${m.count} ${m.name}`).join(', ')}.`}
                {hasOnePaper(l.n) && ` For now, every mock exam has the same ${EXAM.questions} ${l.name} questions.`}
              </span>
              {scoreText && <span className="muted small mono">{scoreText(id)}</span>}
            </Link>
          );
        })}
      </div>
    </>
  );
}
