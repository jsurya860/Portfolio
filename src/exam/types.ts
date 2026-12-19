/** ISTQB CTFL v4.0 chapter numbers. */
export type Chapter = 1 | 2 | 3 | 4 | 5 | 6;

export interface ExamQuestion {
  /** Permanent id: saved attempts refer to it. */
  id: string;
  chapter: Chapter;
  k_level: 'K1' | 'K2' | 'K3';
  question: string;
  /** Exactly four options, single best answer. */
  options: [string, string, string, string];
  /** Index into options. */
  answer: 0 | 1 | 2 | 3;
  explanation: string;
}
