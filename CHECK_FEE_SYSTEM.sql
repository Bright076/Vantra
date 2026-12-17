-- ============================================
-- CHECK IF WITHDRAWAL FEE SYSTEM IS SET UP
-- ============================================
-- Run this in Supabase SQL Editor to verify everything is ready

-- Check if tables exist
SELECT 'Tables Check' as check_type, 
       EXISTS (SELECT FROM pg_tables WHERE tablename = 'withdrawal_fee_settings') as fee_settings_exists,
       EXISTS (SELECT FROM pg_tables WHERE tablename = 'withdrawal_fee_payments') as fee_payments_exists;

-- Check withdrawal_fee_settings table structure and data
SELECT 'Fee Settings Data' as check_type, * FROM withdrawal_fee_settings;

-- Check if new withdrawal status exists
SELECT 'Withdrawal Status Check' as check_type,
       conname as constraint_name,
       pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conname = 'withdrawals_status_check';

-- Count existing fee payments
SELECT 'Fee Payments Count' as check_type, 
       COUNT(*) as total_payments,
       COUNT(*) FILTER (WHERE status = 'pending') as pending_payments,
       COUNT(*) FILTER (WHERE status = 'confirmed') as confirmed_payments
FROM withdrawal_fee_payments;

-- Check RLS policies
SELECT 'RLS Policies' as check_type,
       schemaname,
       tablename,
       policyname
FROM pg_policies
WHERE tablename IN ('withdrawal_fee_settings', 'withdrawal_fee_payments')
ORDER BY tablename, policyname;
