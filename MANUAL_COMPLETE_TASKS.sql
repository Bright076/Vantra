-- MANUAL SCRIPT TO COMPLETE PENDING TASKS AND CREDIT REWARDS
-- Run this in Supabase SQL Editor if tasks aren't auto-completing

-- Step 1: Check pending tasks that are older than 2 minutes
SELECT 
    tc.id,
    tc.user_id,
    tc.task_id,
    tc.started_at,
    EXTRACT(EPOCH FROM (NOW() - tc.started_at))/60 as minutes_elapsed,
    t.title,
    t.reward_amount,
    p.balance as current_balance
FROM task_completions tc
JOIN tasks t ON tc.task_id = t.id
JOIN profiles p ON tc.user_id = p.id
WHERE tc.status = 'pending'
AND tc.started_at < NOW() - INTERVAL '2 minutes';

-- Step 2: Complete these tasks and credit rewards (DO THIS AFTER REVIEWING STEP 1)
-- WARNING: This will credit rewards! Make sure Step 1 looks correct first.

WITH pending_tasks AS (
    SELECT 
        tc.id as completion_id,
        tc.user_id,
        tc.task_id,
        t.reward_amount,
        t.title,
        p.balance as current_balance
    FROM task_completions tc
    JOIN tasks t ON tc.task_id = t.id
    JOIN profiles p ON tc.user_id = p.id
    WHERE tc.status = 'pending'
    AND tc.started_at < NOW() - INTERVAL '2 minutes'
),
update_completions AS (
    UPDATE task_completions
    SET 
        status = 'completed',
        completed_at = NOW(),
        reward_credited = true
    WHERE id IN (SELECT completion_id FROM pending_tasks)
    RETURNING id, user_id, task_id
),
update_profiles AS (
    UPDATE profiles
    SET 
        balance = profiles.balance + pt.reward_amount,
        total_earned = profiles.total_earned + pt.reward_amount
    FROM pending_tasks pt
    WHERE profiles.id = pt.user_id
    RETURNING profiles.id, profiles.balance
)
INSERT INTO transactions (user_id, type, amount, balance_after, reference_id, description)
SELECT 
    pt.user_id,
    'task_reward',
    pt.reward_amount,
    pt.current_balance + pt.reward_amount,
    pt.completion_id,
    'Reward for social task: ' || pt.title
FROM pending_tasks pt;

-- Step 3: Verify the results
SELECT 
    p.username,
    p.balance,
    COUNT(tc.id) as completed_tasks
FROM profiles p
LEFT JOIN task_completions tc ON p.id = tc.user_id AND tc.status = 'completed'
GROUP BY p.id, p.username, p.balance
ORDER BY p.username;
