/*
  # Bug Hunt: players, results and the Top Tester leaderboard

  1. Tables
    - hunt_levels: every bug the game plants, by world and level, with its
      points. Submissions are checked against it. Seeded below; keep it in
      step with the game with `node scripts/hunt-seed.mjs --check`.
    - hunt_players: one row per verified player, with a public nickname.
      Created automatically when the player's email is verified (trigger on
      auth.users), from the nickname they chose when signing up, so every
      player is on the board from the start.
    - hunt_results: each player's best run per world and level.
    - hunt_runs: every accepted submission (for "this week" and rate limits).

  2. Trust
    - Scores are worked out in the browser, so nobody writes results
      directly. submit_hunt_result() keeps only real bug ids for the level,
      caps the score at what those bugs can earn (points + 5 report bonus
      each), rejects impossibly fast runs and rate-limits submissions.
    - Players read only their own rows. The leaderboard is served by
      hunt_leaderboard(), which exposes nicknames and totals, never emails
      or user ids.
    - The portfolio admin (is_portfolio_admin()) can delete rows to remove
      a cheater.

  3. Auth settings needed (Supabase dashboard)
    - Authentication > Providers > Email: allow sign-ups. Players sign in
      with an emailed code (OTP) sent by the hunt-otp Edge Function.
*/

-- Tables ---------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hunt_levels (
  world  text NOT NULL,
  level  text NOT NULL CHECK (level IN ('easy', 'intermediate', 'hard', 'super')),
  bug_id text NOT NULL,
  points int  NOT NULL CHECK (points > 0),
  PRIMARY KEY (world, level, bug_id)
);

CREATE TABLE IF NOT EXISTS hunt_players (
  user_id    uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  nickname   text NOT NULL CHECK (nickname ~ '^[A-Za-z0-9_]{3,20}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS hunt_players_nickname_key ON hunt_players (lower(nickname));

CREATE TABLE IF NOT EXISTS hunt_results (
  user_id    uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  world      text NOT NULL,
  level      text NOT NULL,
  found      text[] NOT NULL DEFAULT '{}',
  total      int NOT NULL,
  score      int NOT NULL CHECK (score >= 0),
  seconds    int NOT NULL CHECK (seconds >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, world, level)
);

CREATE TABLE IF NOT EXISTS hunt_runs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  world       text NOT NULL,
  level       text NOT NULL,
  found_count int NOT NULL,
  total       int NOT NULL,
  score       int NOT NULL,
  seconds     int NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hunt_runs_user_level_idx ON hunt_runs (user_id, world, level, created_at DESC);
CREATE INDEX IF NOT EXISTS hunt_runs_created_idx ON hunt_runs (created_at);

-- Row level security ---------------------------------------------------

ALTER TABLE hunt_levels  ENABLE ROW LEVEL SECURITY;
ALTER TABLE hunt_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE hunt_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE hunt_runs    ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read hunt levels" ON hunt_levels;
CREATE POLICY "Anyone can read hunt levels"
  ON hunt_levels FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Players read their own profile" ON hunt_players;
CREATE POLICY "Players read their own profile"
  ON hunt_players FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_portfolio_admin());

DROP POLICY IF EXISTS "Players create their own profile" ON hunt_players;
CREATE POLICY "Players create their own profile"
  ON hunt_players FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Players rename themselves" ON hunt_players;
CREATE POLICY "Players rename themselves"
  ON hunt_players FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Admin can remove players" ON hunt_players;
CREATE POLICY "Admin can remove players"
  ON hunt_players FOR DELETE TO authenticated
  USING (is_portfolio_admin());

DROP POLICY IF EXISTS "Players read their own results" ON hunt_results;
CREATE POLICY "Players read their own results"
  ON hunt_results FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can remove results" ON hunt_results;
CREATE POLICY "Admin can remove results"
  ON hunt_results FOR DELETE TO authenticated
  USING (is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can read runs" ON hunt_runs;
CREATE POLICY "Admin can read runs"
  ON hunt_runs FOR SELECT TO authenticated
  USING (is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can remove runs" ON hunt_runs;
CREATE POLICY "Admin can remove runs"
  ON hunt_runs FOR DELETE TO authenticated
  USING (is_portfolio_admin());

-- No INSERT/UPDATE policies on hunt_results or hunt_runs: only
-- submit_hunt_result() (SECURITY DEFINER) writes them.

-- A board profile for every verified player --------------------------

CREATE OR REPLACE FUNCTION hunt_create_player()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text := NEW.raw_user_meta_data ->> 'nickname';
  v_try  int := 0;
BEGIN
  IF EXISTS (SELECT 1 FROM hunt_players WHERE user_id = NEW.id) THEN
    RETURN NEW;
  END IF;
  IF v_name IS NULL OR v_name !~ '^[A-Za-z0-9_]{3,20}$' THEN
    v_name := 'tester_' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  END IF;
  -- If the name is taken, add a random number; the player can rename later.
  WHILE EXISTS (SELECT 1 FROM hunt_players WHERE lower(nickname) = lower(v_name)) AND v_try < 8 LOOP
    v_name := left(regexp_replace(v_name, '_[0-9]{4}$', ''), 15) || '_' || (1000 + floor(random() * 9000))::int;
    v_try := v_try + 1;
  END LOOP;
  INSERT INTO hunt_players (user_id, nickname) VALUES (NEW.id, v_name)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN others THEN
  -- Never block a sign-in because of the game.
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hunt_player_on_verify ON auth.users;
CREATE TRIGGER hunt_player_on_verify
  AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW
  WHEN (NEW.email_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION hunt_create_player();

-- Submitting a run -----------------------------------------------------

CREATE OR REPLACE FUNCTION submit_hunt_result(
  p_world text,
  p_level text,
  p_bug_ids text[],
  p_score int,
  p_seconds int
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v_total   int;
  v_points  int;
  v_found   text[];
  v_n       int;
  v_score   int;
  v_seconds int := greatest(coalesce(p_seconds, 0), 0);
  v_last    timestamptz;
  v_old     hunt_results%ROWTYPE;
  v_old_n   int;
  v_had     boolean;
  v_best    boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sign in to submit a result.' USING ERRCODE = '28000';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM hunt_players WHERE user_id = v_uid) THEN
    RAISE EXCEPTION 'Pick a nickname first.' USING ERRCODE = 'P0001';
  END IF;

  SELECT count(*), max(points) INTO v_total, v_points
  FROM hunt_levels WHERE world = p_world AND level = p_level;
  IF v_total = 0 THEN
    RAISE EXCEPTION 'Unknown level.' USING ERRCODE = '22023';
  END IF;

  -- Keep only real bugs of this level, once each.
  SELECT coalesce(array_agg(DISTINCT b ORDER BY b), '{}') INTO v_found
  FROM unnest(coalesce(p_bug_ids, '{}')) AS b
  WHERE EXISTS (
    SELECT 1 FROM hunt_levels l
    WHERE l.world = p_world AND l.level = p_level AND l.bug_id = b
  );
  v_n := coalesce(array_length(v_found, 1), 0);

  -- No more than the found bugs can earn, report bonus included.
  v_score := least(greatest(coalesce(p_score, 0), 0), v_n * (v_points + 5));

  IF v_n > 0 AND v_seconds < v_n * 2 THEN
    RAISE EXCEPTION 'That run was too fast to be real.' USING ERRCODE = '22023';
  END IF;

  SELECT max(created_at) INTO v_last
  FROM hunt_runs WHERE user_id = v_uid AND world = p_world AND level = p_level;
  -- Each confirmed bug is sent as it's reported, so allow one every 2 seconds.
  IF v_last IS NOT NULL AND v_last > now() - interval '2 seconds' THEN
    RAISE EXCEPTION 'Slow down: one result every 2 seconds.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO hunt_runs (user_id, world, level, found_count, total, score, seconds)
  VALUES (v_uid, p_world, p_level, v_n, v_total, v_score, v_seconds);

  -- Keep the best run: more bugs found, then the higher score.
  SELECT * INTO v_old FROM hunt_results
  WHERE user_id = v_uid AND world = p_world AND level = p_level;
  v_had := FOUND;
  v_old_n := coalesce(array_length(v_old.found, 1), 0);
  IF NOT v_had OR v_n > v_old_n OR (v_n = v_old_n AND v_score > v_old.score) THEN
    INSERT INTO hunt_results (user_id, world, level, found, total, score, seconds, updated_at)
    VALUES (v_uid, p_world, p_level, v_found, v_total, v_score, v_seconds, now())
    ON CONFLICT (user_id, world, level) DO UPDATE
      SET found = excluded.found, total = excluded.total, score = excluded.score,
          seconds = excluded.seconds, updated_at = now();
    v_best := true;
  END IF;

  RETURN jsonb_build_object('best', v_best, 'score', v_score, 'found', v_n, 'total', v_total);
END;
$$;

-- The leaderboard ------------------------------------------------------

-- p_period: 'all' (sum of each player's best per level; every player is
-- listed, new ones with 0) or 'week' (best per level among runs since
-- Monday, UTC; players who played this week).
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
    SELECT rank() OVER (ORDER BY coalesce(t.score, 0) DESC, coalesce(t.bugs, 0) DESC) AS place,
           p.nickname,
           coalesce(t.score, 0) AS score,
           coalesce(t.levels, 0) AS levels,
           coalesce(t.bugs, 0) AS bugs,
           coalesce(t.perfect, 0) AS perfect,
           (p.user_id = auth.uid()) AS is_me
    FROM hunt_players p
    LEFT JOIN totals t USING (user_id)
    WHERE p_period <> 'week' OR t.user_id IS NOT NULL
  )
  SELECT place, nickname, score, levels, bugs, perfect, coalesce(is_me, false)
  FROM ranked
  WHERE place <= least(greatest(coalesce(p_limit, 20), 1), 100) OR is_me
  ORDER BY place, nickname;
$$;

CREATE OR REPLACE FUNCTION hunt_my_rank(p_period text DEFAULT 'all')
RETURNS TABLE (place bigint, score bigint, levels bigint, bugs bigint, perfect bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT l.place, l.score, l.levels, l.bugs, l.perfect
  FROM hunt_leaderboard(1, p_period) l
  WHERE l.is_me;
$$;

REVOKE ALL ON FUNCTION submit_hunt_result(text, text, text[], int, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION submit_hunt_result(text, text, text[], int, int) TO authenticated;
REVOKE ALL ON FUNCTION hunt_leaderboard(int, text) FROM public;
GRANT EXECUTE ON FUNCTION hunt_leaderboard(int, text) TO anon, authenticated;
REVOKE ALL ON FUNCTION hunt_my_rank(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION hunt_my_rank(text) TO authenticated;

-- Seed: every bug in the game (generated by scripts/hunt-seed.mjs) ----

DELETE FROM hunt_levels;
INSERT INTO hunt_levels (world, level, bug_id, points) VALUES
  ('ctf', 'easy', 'e-base64-voucher', 10),
  ('ctf', 'easy', 'e-cookie', 10),
  ('ctf', 'easy', 'e-robots', 10),
  ('ctf', 'easy', 'e-source-comment', 10),
  ('ctf', 'hard', 'h-exif', 20),
  ('ctf', 'hard', 'h-jwt-payload', 20),
  ('ctf', 'hard', 'h-layered', 20),
  ('ctf', 'hard', 'h-traversal', 20),
  ('ctf', 'intermediate', 'i-cookie-admin', 15),
  ('ctf', 'intermediate', 'i-js-endpoint', 15),
  ('ctf', 'intermediate', 'i-rot13', 15),
  ('ctf', 'intermediate', 'i-split-flag', 15),
  ('ctf', 'super', 's-chain-login', 30),
  ('ctf', 'super', 's-expired-token', 30),
  ('ctf', 'super', 's-fragments', 30),
  ('ctf', 'super', 's-xor', 30),
  ('functional', 'easy', 'badge-stale', 10),
  ('functional', 'easy', 'coupon-stack', 10),
  ('functional', 'easy', 'phone-message', 10),
  ('functional', 'easy', 'search-case', 10),
  ('functional', 'hard', 'double-order', 20),
  ('functional', 'hard', 'qty-stock', 20),
  ('functional', 'hard', 'shipping-boundary', 20),
  ('functional', 'hard', 'vat-before-discount', 20),
  ('functional', 'intermediate', 'email-no-domain', 15),
  ('functional', 'intermediate', 'password-length', 15),
  ('functional', 'intermediate', 'qty-negative', 15),
  ('functional', 'intermediate', 'sort-string', 15),
  ('functional', 'super', 'order-total-mismatch', 30),
  ('functional', 'super', 'status-wrong', 30),
  ('functional', 'super', 'stock-not-decremented', 30),
  ('ui', 'easy', 'broken-image', 10),
  ('ui', 'easy', 'button-cutoff', 10),
  ('ui', 'easy', 'copyright-year', 10),
  ('ui', 'easy', 'hero-typo', 10),
  ('ui', 'easy', 'price-format', 10),
  ('ui', 'hard', 'dark-ignored', 20),
  ('ui', 'hard', 'date-format', 20),
  ('ui', 'hard', 'focus-outline', 20),
  ('ui', 'hard', 'hover-wrong', 20),
  ('ui', 'hard', 'tooltip-wrong', 20),
  ('ui', 'intermediate', 'card-misaligned', 15),
  ('ui', 'intermediate', 'icon-mismatch', 15),
  ('ui', 'intermediate', 'low-contrast', 15),
  ('ui', 'intermediate', 'placeholder-label', 15),
  ('ui', 'super', 'layout-shift', 30),
  ('ui', 'super', 'long-name-break', 30),
  ('ui', 'super', 'mobile-overflow', 30),
  ('ui', 'super', 'modal-no-close', 30),
  ('ui', 'super', 'toast-covers', 30);
