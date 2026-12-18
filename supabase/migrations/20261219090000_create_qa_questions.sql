/*
  # QA Question of the Day bank

  - `qa_questions` holds questions for /daily. Ids are text so the starter
    questions bundled in src/daily/questions.ts (q001…) can be imported and
    then edited here; rows with a new id extend the bank.
  - Everyone can read every row (an inactive row hides a starter question of
    the same id, so the client must see it). Writes are limited to the
    portfolio admin through is_portfolio_admin() from
    20260712120000_restrict_writes_to_admin.sql.
*/

CREATE TABLE IF NOT EXISTS qa_questions (
  id text PRIMARY KEY,
  question text NOT NULL,
  options jsonb NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) BETWEEN 2 AND 6),
  answer_index smallint NOT NULL CHECK (answer_index >= 0),
  explanation text NOT NULL DEFAULT '',
  topic text NOT NULL DEFAULT 'General',
  k_level text NOT NULL DEFAULT 'K2' CHECK (k_level IN ('K1', 'K2', 'K3')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (answer_index < jsonb_array_length(options))
);

ALTER TABLE qa_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read questions" ON qa_questions;
CREATE POLICY "Public can read questions"
  ON qa_questions FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin can create questions" ON qa_questions;
CREATE POLICY "Admin can create questions"
  ON qa_questions FOR INSERT TO authenticated
  WITH CHECK (is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can update questions" ON qa_questions;
CREATE POLICY "Admin can update questions"
  ON qa_questions FOR UPDATE TO authenticated
  USING (is_portfolio_admin())
  WITH CHECK (is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can delete questions" ON qa_questions;
CREATE POLICY "Admin can delete questions"
  ON qa_questions FOR DELETE TO authenticated
  USING (is_portfolio_admin());
