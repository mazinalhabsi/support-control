import type { Bi, CEFR } from './types';

export interface LevelSummary {
  id: CEFR;
  title: Bi;
  description: Bi;
  hours: number;
  lessons: number;
  /** The first lesson's first objective: what you will be able to do. */
  sample?: Bi;
}

export interface CourseSummary {
  lessons: number;
  words: number;
  exercises: number;
  sounds: number;
  readers: number;
  levels: LevelSummary[];
}
