// Computes the landing page's course summary from the full content.
import { COURSE_STATS, LESSONS, LEVELS, lessonsOfLevel } from '../src/content';
import { PRONUNCIATION } from '../src/content/pronunciation';
import { READINGS } from '../src/content/readings';
import { allItemsForLesson } from '../src/lib/practice';
import type { CourseSummary } from '../src/content/summary-types';

export function courseSummary(): CourseSummary {
  return {
    lessons: COURSE_STATS.lessons,
    words: COURSE_STATS.words,
    exercises: LESSONS.reduce((n, r) => n + allItemsForLesson(r.lesson).length, 0),
    sounds: PRONUNCIATION.length,
    readers: READINGS.length,
    levels: LEVELS.map((l) => ({
      id: l.id,
      title: l.title,
      description: l.description,
      hours: l.hours,
      lessons: lessonsOfLevel(l.id).length,
      sample: l.units[0]?.lessons[0]?.objectives[0],
    })),
  };
}
