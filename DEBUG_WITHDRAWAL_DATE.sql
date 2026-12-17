-- ============================================
-- DEBUG WITHDRAWAL DATE ISSUE
-- Run this to diagnose why users can't see the date
-- ============================================

-- Step 1: Check if table exists and has data
SELECT 'Table Data Check' as check_type, * FROM withdrawal_settings;

-- Step 2: Check RLS is enabled
SELECT 
  'RLS Status' as check_type,
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'withdrawal_settings';

-- Step 3: Check policies
SELECT 
  'RLS Policies' as check_type,
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd as command,
  qual as using_expression
FROM pg_policies 
WHERE tablename = 'withdrawal_settings';

-- Step 4: Try to select as if you were a regular user
-- This simulates what a user would see
SET LOCAL ROLE authenticated;
SELECT 'User View' as check_type, next_withdrawal_date FROM withdrawal_settings;
RESET ROLE;

-- Step 5: If no data, insert a test date
-- Uncomment and run this if the table is empty:
/*
INSERT INTO withdrawal_settings (id, next_withdrawal_date)
VALUES (1, NOW() + INTERVAL '1 hour')
ON CONFLICT (id) 
DO UPDATE SET next_withdrawal_date = NOW() + INTERVAL '1 hour';
*/
