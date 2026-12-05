import { describe, expect, it } from 'vitest';
import { COURSE_SUMMARY } from '../src/content/summary';
import { courseSummary } from './summary-source';

describe('landing course summary', () => {
  it('matches the course content (regenerate with: npx vite-node scripts/gen-summary.ts)', () => {
    expect(JSON.parse(JSON.stringify(COURSE_SUMMARY))).toEqual(JSON.parse(JSON.stringify(courseSummary())));
  });
});
