-- Parameters: Worker rollout and query time, both UTC Unix milliseconds.
-- Only daily results finished since tracking began can be in either group.
WITH bounds AS (
  SELECT ? AS launch_ms, ? AS now_ms
), window AS (
  SELECT max(CAST(launch_ms AS INTEGER), now_ms-604800000) AS lo,
         CAST(now_ms AS INTEGER) AS hi
  FROM bounds
), cohort AS (
  SELECT player, share_code, finished_at
  FROM runs, window
  WHERE finished_at >= lo AND finished_at < hi
), converted AS (
  SELECT DISTINCT sender.player
  FROM share_attribution a
  JOIN cohort sender ON sender.share_code=a.share_code
  JOIN runs recipient ON recipient.player=a.recipient_player
                     AND recipient.day=a.recipient_day
                     AND recipient.finished_at=a.converted_at
  CROSS JOIN window
  WHERE recipient.player<>sender.player
    AND recipient.score > 0
    AND sender.finished_at<=a.opened_at
    AND a.converted_at >= lo AND a.converted_at < hi
    AND a.converted_at >= a.opened_at AND a.converted_at < a.opened_at+86400000
)
SELECT (SELECT count(*) FROM converted) AS converted,
       (SELECT count(DISTINCT player) FROM cohort) AS finishers;
