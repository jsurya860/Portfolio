/** ISTQB CTFL v4.0 chapter numbers. */
export type Chapter = 1 | 2 | 3 | 4 | 5 | 6;

export type KLevel = 'K1' | 'K2' | 'K3';

/** 1 Foundation, 2 Exam level, 3 Challenge. */
export type Difficulty = 1 | 2 | 3;

export interface ExamQuestion {
  /** Permanent id: saved attempts refer to it. */
  id: string;
  chapter: Chapter;
  /** Syllabus learning objective, for example '4.2.2'. */
  lo: string;
  k_level: KLevel;
  difficulty: Difficulty;
  question: string;
  /** Four options, or five for a "Select TWO" question. */
  options: string[];
  /** Indexes into options, ascending: one, or two for "Select TWO". */
  answer: number[];
  explanation: string;
  /** Why each option is right or wrong, in the order of options. */
  optionNotes?: string[];
  /** Useful practice, but below the level its LO asks for or a loose fit: never put it in a new paper. */
  practiceOnly?: true;
}
