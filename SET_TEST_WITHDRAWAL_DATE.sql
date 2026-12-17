-- ============================================
-- SET TEST WITHDRAWAL DATE (5 MINUTES FROM NOW)
-- ============================================
-- Run this in Supabase SQL Editor to test the countdown

-- Option 1: Set date 5 minutes from now (for quick testing)
INSERT INTO withdrawal_settings (id, next_withdrawal_date)
VALUES (1, NOW() + INTERVAL '5 minutes')
ON CONFLICT (id) 
DO UPDATE SET next_withdrawal_date = NOW() + INTERVAL '5 minutes';

-- Option 2: Set date 1 hour from now (uncomment to use)
-- INSERT INTO withdrawal_settings (id, next_withdrawal_date)
-- VALUES (1, NOW() + INTERVAL '1 hour')
-- ON CONFLICT (id) 
-- DO UPDATE SET next_withdrawal_date = NOW() + INTERVAL '1 hour';

-- Option 3: Set date 24 hours from now (uncomment to use)
-- INSERT INTO withdrawal_settings (id, next_withdrawal_date)
-- VALUES (1, NOW() + INTERVAL '24 hours')
-- ON CONFLICT (id) 
-- DO UPDATE SET next_withdrawal_date = NOW() + INTERVAL '24 hours';

-- Check the result
SELECT 
  id,
  next_withdrawal_date,
  next_withdrawal_date AT TIME ZONE 'UTC' as utc_time,
  (next_withdrawal_date > NOW()) as is_future,
  EXTRACT(EPOCH FROM (next_withdrawal_date - NOW())) / 60 as minutes_until
FROM withdrawal_settings;
