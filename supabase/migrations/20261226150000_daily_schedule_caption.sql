/*
  # QA Daily calendar: saved LinkedIn text

  - `caption` is the admin's own version of a day's LinkedIn post. NULL means
    the standard text from src/daily/linkedin.ts. Like the rest of the
    calendar it is publicly readable, so never put private notes in it.
  - Existing days are kept.
*/

ALTER TABLE daily_schedule ADD COLUMN IF NOT EXISTS caption text;
