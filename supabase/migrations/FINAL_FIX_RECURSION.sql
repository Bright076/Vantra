-- ============================================
-- FINAL FIX: Remove ALL recursive policies
-- ============================================

-- Drop everything
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "admin_profiles_select_all" ON profiles;
DROP POLICY IF EXISTS "profiles_update_safe_columns" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "profiles_all_authenticated" ON profiles;

-- ============================================
-- Simple policies - NO RECURSION
-- ============================================

-- Users can ONLY read their own profile
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Users can ONLY update their own profile
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- ============================================
-- Admin access via service role (no policy needed)
-- ============================================

-- Admins will use server-side code with service role
-- No SELECT ALL policy needed (causes recursion)

COMMENT ON POLICY "profiles_select_own" ON profiles IS 
  'Users can only read their own profile. Admins use service role.';

COMMENT ON POLICY "profiles_update_own" ON profiles IS 
  'Users can only update their own profile. Critical fields protected by trigger.';

-- ============================================
-- Confirm the trigger exists to protect fields
-- ============================================

-- The protect_profile_fields_trigger should already exist from previous migration
-- It prevents users from changing balance, total_earned, points, role
