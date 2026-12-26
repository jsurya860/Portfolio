/*
  # QA Daily calendar

  - `daily_schedule` gives a date one question for everybody, so /daily and the
    LinkedIn post for that date match. Dates without a row fall back to the
    per-player order in src/daily/daily.ts.
  - `question_id` is UNIQUE: a question can never be scheduled twice.
  - `question_id` has no foreign key, because starter questions may exist only
    in src/daily/questions.ts and not in qa_questions.
  - `posted_at` is when the admin marked the LinkedIn post as published.
  - Everyone can read; only the portfolio admin can write.
*/

CREATE TABLE IF NOT EXISTS daily_schedule (
  day date PRIMARY KEY,
  question_id text NOT NULL UNIQUE,
  posted_at timestamptz
);

ALTER TABLE daily_schedule ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read schedule" ON daily_schedule;
CREATE POLICY "Public can read schedule"
  ON daily_schedule FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin can create schedule" ON daily_schedule;
CREATE POLICY "Admin can create schedule"
  ON daily_schedule FOR INSERT TO authenticated
  WITH CHECK (is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can update schedule" ON daily_schedule;
CREATE POLICY "Admin can update schedule"
  ON daily_schedule FOR UPDATE TO authenticated
  USING (is_portfolio_admin())
  WITH CHECK (is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can delete schedule" ON daily_schedule;
CREATE POLICY "Admin can delete schedule"
  ON daily_schedule FOR DELETE TO authenticated
  USING (is_portfolio_admin());
