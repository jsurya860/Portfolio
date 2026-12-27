/*
  Mock exams: each learner's results and current attempt, private to them.

  Mock exams use the same one-time email check as Bug Hunt and QA Daily.

  - exam_results: one row per submitted attempt, mock or practice. Every
    result is kept. An attempt is known by when it started, so submitting it
    from two tabs or devices still gives one row (the client inserts with
    ON CONFLICT DO NOTHING). Whether it passed is worked out here (65%).
  - exam_attempts: the attempt in progress, one row per learner, so it can be
    continued on another device. data is NULL when there is none.

  Isolation: row level security lets a signed-in learner read and add only
  their own rows (user_id = auth.uid()). Nobody can change or delete a result
  through the API. Scores are worked out in the browser, which is fine
  because they are shown to nobody else; a public exam leaderboard would need
  server-side marking first.
  Safe to run more than once.
*/

CREATE TABLE IF NOT EXISTS exam_results (
  user_id     uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  started_at  timestamptz NOT NULL,
  finished_at timestamptz NOT NULL,
  paper_id    text NOT NULL CHECK (paper_id ~ '^[a-z0-9-]{1,40}$'),
  title       text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  rev         int  NOT NULL DEFAULT 1 CHECK (rev > 0),
  score       int  NOT NULL CHECK (score >= 0),
  total       int  NOT NULL CHECK (total BETWEEN 1 AND 500),
  passed      boolean GENERATED ALWAYS AS (score * 20 >= total * 13) STORED,
  time_ms     bigint NOT NULL CHECK (time_ms >= 0),
  by_chapter  jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(by_chapter) = 'array' AND pg_column_size(by_chapter) < 4096),
  items       jsonb CHECK (items IS NULL OR (jsonb_typeof(items) = 'array' AND pg_column_size(items) < 65536)),
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, started_at),
  CHECK (score <= total),
  CHECK (finished_at >= started_at)
);

CREATE TABLE IF NOT EXISTS exam_attempts (
  user_id  uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  data     jsonb CHECK (data IS NULL OR (jsonb_typeof(data) = 'object' AND pg_column_size(data) < 65536)),
  saved_at timestamptz NOT NULL
);

ALTER TABLE exam_results  ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Learners read their own exam results" ON exam_results;
CREATE POLICY "Learners read their own exam results"
  ON exam_results FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Learners add their own exam results" ON exam_results;
CREATE POLICY "Learners add their own exam results"
  ON exam_results FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Learners read their own exam attempt" ON exam_attempts;
CREATE POLICY "Learners read their own exam attempt"
  ON exam_attempts FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Learners create their own exam attempt" ON exam_attempts;
CREATE POLICY "Learners create their own exam attempt"
  ON exam_attempts FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Learners update their own exam attempt" ON exam_attempts;
CREATE POLICY "Learners update their own exam attempt"
  ON exam_attempts FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON exam_results, exam_attempts FROM anon;

-- Stops one account from filling the table.
CREATE OR REPLACE FUNCTION exam_results_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT count(*) FROM exam_results WHERE user_id = NEW.user_id) >= 5000 THEN
    RAISE EXCEPTION 'exam_result_limit' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION exam_results_limit() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS exam_results_limit ON exam_results;
CREATE TRIGGER exam_results_limit
  BEFORE INSERT ON exam_results
  FOR EACH ROW EXECUTE FUNCTION exam_results_limit();
