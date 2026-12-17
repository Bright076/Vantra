-- Check if withdrawal date is set
SELECT * FROM withdrawal_settings;

-- If empty, insert a test date (5 minutes from now)
-- Uncomment and run this if the table is empty:
-- INSERT INTO withdrawal_settings (id, next_withdrawal_date)
-- VALUES (1, NOW() + INTERVAL '5 minutes')
-- ON CONFLICT (id) DO UPDATE SET next_withdrawal_date = NOW() + INTERVAL '5 minutes';
