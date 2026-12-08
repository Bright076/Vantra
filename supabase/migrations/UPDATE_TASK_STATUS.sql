-- Update old task completion statuses to new system
-- Change 'verifying' status to 'pending' to match new system

UPDATE task_completions
SET status = 'pending'
WHERE status = 'verifying';

-- Note: Run this in Supabase SQL Editor to update existing task completions
