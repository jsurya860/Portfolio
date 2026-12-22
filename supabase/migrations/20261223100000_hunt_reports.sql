/*
  # Bug Hunt report history

  Every confirmed report of a planted bug is kept, once per player and bug.
  Replaying a level starts with the bugs already reported (they can't be
  reported again), and the reports page lists the player's history.

  - Players add their own reports only, and only for a bug that really
    belongs to that level (checked against hunt_levels). A second report of
    the same bug is ignored (unique key, the client inserts with
    ON CONFLICT DO NOTHING).
  - Players read their own history; the portfolio admin reads all of it.
  - Nobody edits a report. The admin can delete one.
*/

CREATE TABLE IF NOT EXISTS hunt_reports (
  user_id    uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  world      text NOT NULL,
  level      text NOT NULL CHECK (level IN ('easy', 'intermediate', 'hard', 'super')),
  bug_id     text NOT NULL,
  title      text NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  severity   text CHECK (severity IS NULL OR severity IN ('low', 'medium', 'high', 'critical')),
  steps      text NOT NULL DEFAULT '' CHECK (char_length(steps) <= 2000),
  expected   text NOT NULL DEFAULT '' CHECK (char_length(expected) <= 1000),
  actual     text NOT NULL DEFAULT '' CHECK (char_length(actual) <= 1000),
  flag       text NOT NULL DEFAULT '' CHECK (char_length(flag) <= 200),
  bonus      int  NOT NULL DEFAULT 0 CHECK (bonus BETWEEN 0 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, world, level, bug_id),
  FOREIGN KEY (world, level, bug_id) REFERENCES hunt_levels (world, level, bug_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS hunt_reports_user_idx ON hunt_reports (user_id, created_at DESC);

ALTER TABLE hunt_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Players save their reports" ON hunt_reports;
CREATE POLICY "Players save their reports"
  ON hunt_reports FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Players read their reports" ON hunt_reports;
CREATE POLICY "Players read their reports"
  ON hunt_reports FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_portfolio_admin());

DROP POLICY IF EXISTS "Admin removes reports" ON hunt_reports;
CREATE POLICY "Admin removes reports"
  ON hunt_reports FOR DELETE TO authenticated
  USING (is_portfolio_admin());
