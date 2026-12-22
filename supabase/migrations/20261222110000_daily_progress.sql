/*
  QA Daily: each player's progress, private to them.

  QA Daily now needs the same one-time email check as Bug Hunt. A player's
  Day 1, the question given each day, their answers and practice attempts are
  kept here as one JSON document per player, so the streak follows them to
  any device.

  Isolation: row level security lets a signed-in player read, create and
  change only their own row (user_id = auth.uid()). Anonymous visitors and
  other players can't see any of it. There is no leaderboard for QA Daily, so
  nothing here is shared.
  Safe to run more than once.
*/

CREATE TABLE IF NOT EXISTS daily_progress (
  user_id    uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  data       jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object' AND pg_column_size(data) < 262144),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE daily_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Players read their own daily progress" ON daily_progress;
CREATE POLICY "Players read their own daily progress"
  ON daily_progress FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Players create their own daily progress" ON daily_progress;
CREATE POLICY "Players create their own daily progress"
  ON daily_progress FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Players update their own daily progress" ON daily_progress;
CREATE POLICY "Players update their own daily progress"
  ON daily_progress FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON daily_progress FROM anon;
