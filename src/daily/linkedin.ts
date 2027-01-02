import type { DailyQuestion } from './daily';

/*
 * LinkedIn text for the scheduled QA Daily question. scripts/linkedin-buffer.mjs
 * sends it to Buffer, or the admin copies it and posts it by hand. The site
 * never calls LinkedIn itself: LinkedIn's API terms don't allow automated posting.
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

/** Added after the fixed and topic tags, one set a day, so posts reach different readers. */
const EXTRA_TAGS = [
  ['#QualityAssurance', '#TestAutomation', '#AITesting', '#QACommunity'],
  ['#CTFL', '#QualityEngineering', '#ManualTesting', '#TechCareers'],
  ['#QAEngineer', '#AutomationTesting', '#GenAI', '#InterviewPreparation'],
  ['#SoftwareQuality', '#ISTQBFoundation', '#FutureOfTesting', '#LearningInPublic','ISTQB','NSTQB'],
];

/** The standard post for a date. Never says which option is correct. */
export function linkedInPost(q: DailyQuestion, day: string): string {
  const dayIndex = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  const tags = [
    ...new Set(['#SoftwareTesting', '#QA', '#ISTQB', TOPIC_TAGS[q.topic], ...EXTRA_TAGS[dayIndex % EXTRA_TAGS.length]].filter(Boolean)),
  ];
  return [
    OPENERS[dayIndex % OPENERS.length],
    q.question,
    q.options.map((o, i) => `${LETTERS[i]}) ${o}`).join('\n'),
    'Comment your answer. I’ll share the correct one with an explanation tomorrow.',
    `Answer it on my site and start a streak: ${URL}`,
    tags.join(' '),
  ].join('\n\n');
}

/** Opens a post with the previous day's answer. */
export function yesterdaysAnswer(q: DailyQuestion): string {
  return [`Yesterday’s answer: ${LETTERS[q.answer]}) ${q.options[q.answer]}`, q.explanation].filter(Boolean).join('\n');
}

/** Exactly what goes on LinkedIn: yesterday's answer, when there was a question, then the day's post. */
export function fullPost(q: DailyQuestion, day: string, caption: string | null, yesterday?: DailyQuestion): string {
  const body = caption?.trim() || linkedInPost(q, day);
  return yesterday ? `${yesterdaysAnswer(yesterday)}\n\n———\n\n${body}` : body;
}

/** The comment to add under the post, when no post follows the next day. */
export function linkedInAnswer(q: DailyQuestion): string {
  return [`Correct answer: ${LETTERS[q.answer]}) ${q.options[q.answer]}`, q.explanation, `Today’s question: ${URL}`]
    .filter(Boolean)
    .join('\n\n');
}
