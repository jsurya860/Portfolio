/*
  Bug Hunt: every confirmed bug counts as soon as it's reported.

  The game now sends the player's running result after each confirmed bug,
  not only when the hunt ends. submit_hunt_result() is unchanged except for
  its rate limit: one result per level every 2 seconds (was 10). The best run
  per level is still what counts, and scores are still capped server-side.
  Safe to run more than once.
*/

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

REVOKE ALL ON FUNCTION submit_hunt_result(text, text, text[], int, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION submit_hunt_result(text, text, text[], int, int) TO authenticated;
