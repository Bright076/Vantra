-- ============================================
-- RESET SCRIPT - MANUAL EXECUTION ONLY
-- Vantra Redesign: Reset all user data for testing
-- ============================================

-- ⚠️ WARNING: DO NOT RUN THIS AUTOMATICALLY
-- ⚠️ This script resets all user data but keeps admin accounts
-- ⚠️ This is for testing the new Naira system from scratch
-- ⚠️ Run this ONLY when explicitly instructed

-- ============================================
-- WHAT THIS SCRIPT DOES:
-- ============================================
-- ✅ Keeps all users in auth.users (no authentication data deleted)
-- ✅ Keeps admin accounts and their role
-- ✅ Resets balance and total_earned to 0 for ALL users (including admin)
-- ✅ Deletes all task completions
-- ✅ Deletes all referrals
-- ✅ Deletes all transactions
-- ✅ Deletes all withdrawals (old and new)
-- ✅ Deletes all notifications
-- ✅ Keeps all tasks (admin-created)
-- ✅ Keeps withdrawal_rounds and withdrawal_winners (legacy, for reference)

-- ============================================
-- STEP 1: Delete all user activity data
-- ============================================

-- Delete all task completions
DELETE FROM task_completions;

-- Delete all referrals
DELETE FROM referrals;

-- Delete all transactions
DELETE FROM transactions;

-- Delete all withdrawals (new system)
DELETE FROM withdrawals;

-- Delete all withdrawal winners (old system)
DELETE FROM withdrawal_winners;

-- Delete all notifications
DELETE FROM notifications;

-- ============================================
-- STEP 2: Reset all user balances and earnings
-- ============================================

-- Reset balance, total_earned, and points for ALL users
UPDATE profiles
SET 
  balance = 0,
  total_earned = 0,
  points = 0,
  usdt_balance = 0,  -- Also reset legacy field
  last_checkin_at = NULL;

-- ============================================
-- STEP 3: Verification queries
-- ============================================

-- Run these to verify the reset:

-- Check user count (should be unchanged)
SELECT COUNT(*) as total_users FROM profiles;

-- Check admin count (should be unchanged)
SELECT COUNT(*) as admin_count FROM profiles WHERE role = 'admin';

-- Check all balances are 0
SELECT COUNT(*) as users_with_zero_balance FROM profiles WHERE balance = 0;

-- Check all activity is deleted
SELECT 
  (SELECT COUNT(*) FROM task_completions) as task_completions,
  (SELECT COUNT(*) FROM referrals) as referrals,
  (SELECT COUNT(*) FROM transactions) as transactions,
  (SELECT COUNT(*) FROM withdrawals) as withdrawals,
  (SELECT COUNT(*) FROM notifications) as notifications;

-- Check tasks are preserved
SELECT COUNT(*) as tasks_count FROM tasks;

-- ============================================
-- OPTIONAL: Create a fresh admin test user
-- ============================================

-- Uncomment and modify if you want a clean admin test account:

/*
-- Insert a new admin profile (you must create auth user first via Supabase dashboard)
INSERT INTO profiles (id, email, username, role, referral_code, balance, total_earned, points, usdt_balance)
VALUES (
  'YOUR-AUTH-USER-ID-HERE',  -- Replace with actual auth.users id
  'admin@vantra.com',
  'admin',
  'admin',
  'ADMIN001',
  0,
  0,
  0,
  0
);
*/

-- ============================================
-- RESET COMPLETE
-- ============================================

-- Next steps after reset:
-- 1. Test new user signup (should get ₦5,000 welcome bonus)
-- 2. Test daily check-in (should get ₦200)
-- 3. Test referral system (should get ₦1,000 after referred user completes 1 task)
-- 4. Test task rewards (admin-entered amounts in Naira)
-- 5. Test withdrawal system (minimum ₦50,000)
-- 6. Verify all transactions appear in ledger
-- 7. Verify no duplicate credits possible
