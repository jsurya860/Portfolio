/*
  # QA Daily calendar: post time, and swapping two days

  - `post_time` is when the admin plans to post on LinkedIn, in the admin's own
    time zone. It is a note for the admin: nothing is posted automatically.
  - The "never scheduled twice" rule on `question_id` is now checked at the end
    of each statement instead of row by row, so two days can swap questions in
    one save. Duplicates are still refused.
  - Existing days are kept.
*/

ALTER TABLE daily_schedule ADD COLUMN IF NOT EXISTS post_time time NOT NULL DEFAULT '09:00';

ALTER TABLE daily_schedule DROP CONSTRAINT IF EXISTS daily_schedule_question_id_key;
ALTER TABLE daily_schedule
  ADD CONSTRAINT daily_schedule_question_id_key UNIQUE (question_id) DEFERRABLE INITIALLY IMMEDIATE;
