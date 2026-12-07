-- ============================================
-- CLEANUP: Remove all profile policies and triggers
-- Run this FIRST before running PHASE1_SECURITY_FIX_V2.sql
-- ============================================

-- Drop all policies
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_update_safe_columns" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "admin_profiles_select_all" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "profiles_all_authenticated" ON profiles;

-- Drop triggers
DROP TRIGGER IF EXISTS protect_profile_fields_trigger ON profiles;
DROP TRIGGER IF EXISTS validate_profile_update_trigger ON profiles;

-- Drop functions
DROP FUNCTION IF EXISTS protect_profile_fields();
DROP FUNCTION IF EXISTS validate_profile_update();

-- Confirm cleanup
SELECT 'Cleanup complete. Now run PHASE1_SECURITY_FIX_V2.sql' AS status;
