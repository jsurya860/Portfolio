/*
  Bug Hunt sign-in codes: rate limit for the hunt-otp Edge Function.

  The function sends codes with EmailJS, so Supabase's own email limits don't
  apply. This keeps it from being used to flood an inbox:
    - one code per email per minute, twenty per email per hour
    - twenty per IP address per hour
  Emails and IPs are stored only as SHA-256 hashes and kept for a day.
  Only the service role (the Edge Function) can call it.
*/

CREATE TABLE IF NOT EXISTS hunt_otp_requests (
  id bigserial PRIMARY KEY,
  email_hash text NOT NULL,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hunt_otp_requests_email ON hunt_otp_requests (email_hash, created_at);
CREATE INDEX IF NOT EXISTS hunt_otp_requests_ip ON hunt_otp_requests (ip_hash, created_at);

-- No policies: nobody but the service role can read or write it.
ALTER TABLE hunt_otp_requests ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION hunt_otp_allow(p_email text, p_ip text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := encode(sha256(convert_to(lower(trim(coalesce(p_email, ''))), 'UTF8')), 'hex');
  v_ip    text := encode(sha256(convert_to(coalesce(p_ip, ''), 'UTF8')), 'hex');
BEGIN
  DELETE FROM hunt_otp_requests WHERE created_at < now() - interval '1 day';

  IF EXISTS (SELECT 1 FROM hunt_otp_requests WHERE email_hash = v_email AND created_at > now() - interval '60 seconds') THEN
    RETURN false;
  END IF;
  IF (SELECT count(*) FROM hunt_otp_requests WHERE email_hash = v_email AND created_at > now() - interval '1 hour') >= 20 THEN
    RETURN false;
  END IF;
  IF (SELECT count(*) FROM hunt_otp_requests WHERE ip_hash = v_ip AND created_at > now() - interval '1 hour') >= 20 THEN
    RETURN false;
  END IF;

  INSERT INTO hunt_otp_requests (email_hash, ip_hash) VALUES (v_email, v_ip);
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION hunt_otp_allow(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION hunt_otp_allow(text, text) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION hunt_otp_allow(text, text) TO service_role;
