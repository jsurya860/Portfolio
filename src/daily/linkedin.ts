import type { DailyQuestion } from './daily';

/*
 * LinkedIn text for the scheduled QA Daily question. The admin copies it and
 * posts it by hand: LinkedIn's API terms don't allow automated posting.
 */

const URL = 'https://joshisurya.com.np/daily';
const LETTERS = 'ABCDEF';

const OPENERS = [
  'QA question of the day. No searching, just your first answer.',
  'Testers, how would you answer this one?',
  'A quick testing question for your coffee break.',
  'Preparing for ISTQB Foundation? Try this one.',
  'One testing question. Which option would you pick, and why?',
  'Try this before you open your test cases today.',
  'Would you get this one right in an interview?',
];

const TOPIC_TAGS: Record<string, string> = {
  Fundamentals: '#TestingFundamentals',
  SDLC: '#SDLC',
  'Static testing': '#StaticTesting',
  'Test techniques': '#TestDesign',
  'Test management': '#TestManagement',
  Tools: '#TestAutomation',
  'API testing': '#APITesting',
  'Security basics': '#SecurityTesting',
};

/** The post for a date. Never says which option is correct. */
export function linkedInPost(q: DailyQuestion, day: string): string {
  const dayIndex = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  const tags = ['#SoftwareTesting', '#QA', '#ISTQB', TOPIC_TAGS[q.topic]].filter(Boolean);
  return [
    OPENERS[dayIndex % OPENERS.length],
    q.question,
    q.options.map((o, i) => `${LETTERS[i]}) ${o}`).join('\n'),
    'Comment your answer. I’ll share the correct one with an explanation tomorrow.',
    `Answer it on my site and start a streak: ${URL}`,
    tags.join(' '),
  ].join('\n\n');
}

/** The comment to add under the post the next day. */
export function linkedInAnswer(q: DailyQuestion): string {
  return [`Correct answer: ${LETTERS[q.answer]}) ${q.options[q.answer]}`, q.explanation, `Today’s question: ${URL}`]
    .filter(Boolean)
    .join('\n\n');
}
