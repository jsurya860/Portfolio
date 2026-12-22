/*
  # Bug Hunt findings: real bugs players report, and the admin backlog

  Players can only score the bugs planted in each level. Anything else they
  notice (a real functional or non-functional problem in a hunt app or on the
  site) is saved here as a "finding" instead of being thrown away.

  - Players create findings for themselves only, always as 'open' with 0
    points, and read only their own.
  - The portfolio admin (is_portfolio_admin()) reads every finding and moves
    it through the backlog: open -> accepted -> fixed, or wont_fix / duplicate,
    with a note and bonus points.
  - Each signed-in player can send at most 20 findings a day.
  - hunt_leaderboard() adds the points of a player's findings to their score
    (for 'week', findings reviewed since Monday). Same signature as before.
*/

CREATE TABLE IF NOT EXISTS hunt_findings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  world       text NOT NULL CHECK (world IN ('ui', 'functional', 'ctf', 'site')),
  level       text CHECK (level IS NULL OR level IN ('easy', 'intermediate', 'hard', 'super')),
  kind        text NOT NULL CHECK (kind IN ('functional', 'non_functional')),
  severity    text CHECK (severity IS NULL OR severity IN ('low', 'medium', 'high', 'critical')),
  title       text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 120),
  steps       text NOT NULL DEFAULT '' CHECK (char_length(steps) <= 2000),
  expected    text NOT NULL DEFAULT '' CHECK (char_length(expected) <= 1000),
  actual      text NOT NULL DEFAULT '' CHECK (char_length(actual) <= 1000),
  target      text NOT NULL DEFAULT '' CHECK (char_length(target) <= 200),
  status      text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'fixed', 'wont_fix', 'duplicate')),
  admin_note  text NOT NULL DEFAULT '' CHECK (char_length(admin_note) <= 1000),
  points      int  NOT NULL DEFAULT 0 CHECK (points BETWEEN 0 AND 100),
  created_at  timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE INDEX IF NOT EXISTS hunt_findings_user_idx ON hunt_findings (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS hunt_findings_status_idx ON hunt_findings (status, created_at DESC);

ALTER TABLE hunt_findings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Players send findings" ON hunt_findings;
CREATE POLICY "Players send findings"
  ON hunt_findings FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'open'
    AND points = 0
    AND admin_note = ''
    AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "Players read their findings" ON hunt_findings;
CREATE POLICY "Players read their findings"
  ON hunt_findings FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_portfolio_admin());

DROP POLICY IF EXISTS "Admin reviews findings" ON hunt_findings;
CREATE POLICY "Admin reviews findings"
  ON hunt_findings FOR UPDATE TO authenticated
  USING (is_portfolio_admin())
  WITH CHECK (is_portfolio_admin());

DROP POLICY IF EXISTS "Admin removes findings" ON hunt_findings;
CREATE POLICY "Admin removes findings"
  ON hunt_findings FOR DELETE TO authenticated
  USING (is_portfolio_admin());

-- 20 findings a day per player.
CREATE OR REPLACE FUNCTION hunt_findings_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT count(*) FROM hunt_findings
      WHERE user_id = NEW.user_id AND created_at > now() - interval '1 day') >= 20 THEN
    RAISE EXCEPTION 'finding_limit' USING HINT = 'You can send 20 findings a day.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hunt_findings_limit ON hunt_findings;
CREATE TRIGGER hunt_findings_limit
  BEFORE INSERT ON hunt_findings
  FOR EACH ROW EXECUTE FUNCTION hunt_findings_limit();

-- Stamp the review time whenever the admin changes the status or points.
CREATE OR REPLACE FUNCTION hunt_findings_reviewed()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status OR NEW.points IS DISTINCT FROM OLD.points THEN
    NEW.reviewed_at := now();
  END IF;
  -- Only accepted or fixed findings carry points.
  IF NEW.status NOT IN ('accepted', 'fixed') THEN
    NEW.points := 0;
  END IF;
  NEW.user_id := OLD.user_id;
  NEW.created_at := OLD.created_at;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hunt_findings_reviewed ON hunt_findings;
CREATE TRIGGER hunt_findings_reviewed
  BEFORE UPDATE ON hunt_findings
  FOR EACH ROW EXECUTE FUNCTION hunt_findings_reviewed();

-- The admin backlog shows who sent each finding (nickname only).
CREATE OR REPLACE FUNCTION hunt_findings_backlog()
RETURNS TABLE (
  id uuid, nickname text, world text, level text, kind text, severity text,
  title text, steps text, expected text, actual text, target text,
  status text, admin_note text, points int, created_at timestamptz, reviewed_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT f.id, coalesce(p.nickname, 'unknown'), f.world, f.level, f.kind, f.severity,
         f.title, f.steps, f.expected, f.actual, f.target,
         f.status, f.admin_note, f.points, f.created_at, f.reviewed_at
  FROM hunt_findings f
  LEFT JOIN hunt_players p ON p.user_id = f.user_id
  WHERE is_portfolio_admin()
  ORDER BY (f.status = 'open') DESC, f.created_at DESC
  LIMIT 500;
$$;

REVOKE ALL ON FUNCTION hunt_findings_backlog() FROM public, anon;
GRANT EXECUTE ON FUNCTION hunt_findings_backlog() TO authenticated;

-- Leaderboard: same as before, plus the points of each player's findings.
CREATE OR REPLACE FUNCTION hunt_leaderboard(p_limit int DEFAULT 20, p_period text DEFAULT 'all')
RETURNS TABLE (
  place     bigint,
  nickname  text,
  score     bigint,
  levels    bigint,
  bugs      bigint,
  perfect   bigint,
  is_me     boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH per_level AS (
    SELECT r.user_id, r.score, cardinality(r.found) AS n, r.total
    FROM hunt_results r
    WHERE p_period <> 'week'
    UNION ALL
    SELECT x.user_id, max(x.score), max(x.found_count), max(x.total)
    FROM hunt_runs x
    WHERE p_period = 'week' AND x.created_at >= date_trunc('week', now())
    GROUP BY x.user_id, x.world, x.level
  ),
  bonus AS (
    SELECT f.user_id, sum(f.points)::bigint AS pts
    FROM hunt_findings f
    WHERE f.points > 0
      AND (p_period <> 'week' OR f.reviewed_at >= date_trunc('week', now()))
    GROUP BY f.user_id
  ),
  totals AS (
    SELECT user_id,
           sum(score)::bigint AS score,
           count(*) FILTER (WHERE n * 2 >= total) AS levels,
           sum(n)::bigint AS bugs,
           count(*) FILTER (WHERE n = total) AS perfect
    FROM per_level
    GROUP BY user_id
  ),
  ranked AS (
    SELECT rank() OVER (ORDER BY coalesce(t.score, 0) + coalesce(b.pts, 0) DESC, coalesce(t.bugs, 0) DESC) AS place,
           p.nickname,
           coalesce(t.score, 0) + coalesce(b.pts, 0) AS score,
           coalesce(t.levels, 0) AS levels,
           coalesce(t.bugs, 0) AS bugs,
           coalesce(t.perfect, 0) AS perfect,
           (p.user_id = auth.uid()) AS is_me
    FROM hunt_players p
    LEFT JOIN totals t USING (user_id)
    LEFT JOIN bonus b USING (user_id)
    WHERE p_period <> 'week' OR t.user_id IS NOT NULL OR b.user_id IS NOT NULL
  )
  SELECT place, nickname, score, levels, bugs, perfect, coalesce(is_me, false)
  FROM ranked
  WHERE place <= least(greatest(coalesce(p_limit, 20), 1), 100) OR is_me
  ORDER BY place, nickname;
$$;
