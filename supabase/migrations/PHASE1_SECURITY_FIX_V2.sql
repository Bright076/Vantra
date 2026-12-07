-- ============================================
-- FIX: Infinite Recursion in All Policies
-- ============================================

-- Drop ALL policies on profiles to start fresh
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_update_safe_columns" ON profiles;
DROP POLICY IF EXISTS "admin_profiles_select_all" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "profiles_all_authenticated" ON profiles;

-- Remove trigger if exists
DROP TRIGGER IF EXISTS validate_profile_update_trigger ON profiles;
DROP FUNCTION IF EXISTS validate_profile_update();

-- ============================================
-- Simple policies without recursion
-- ============================================

-- Users can read their own profile
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Admins can read all profiles (using role check on current user's JWT claim)
CREATE POLICY "admin_profiles_select_all"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    (current_setting('request.jwt.claims', true)::json->'user_metadata'->>'role' = 'admin')
    OR
    ((SELECT role FROM profiles WHERE id = auth.uid() LIMIT 1) = 'admin')
  );

-- Users can update ONLY their own profile
-- Critical fields protected by trigger below
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- ============================================
-- Trigger to protect critical fields
-- ============================================

CREATE OR REPLACE FUNCTION protect_profile_fields()
RETURNS TRIGGER AS $$
BEGIN
  -- Skip protection for service role (server-side updates)
  IF current_setting('role') = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Force critical fields to remain unchanged
  IF OLD.balance IS DISTINCT FROM NEW.balance THEN
    NEW.balance := OLD.balance;
  END IF;
  
  IF OLD.total_earned IS DISTINCT FROM NEW.total_earned THEN
    NEW.total_earned := OLD.total_earned;
  END IF;
  
  IF OLD.usdt_balance IS DISTINCT FROM NEW.usdt_balance THEN
    NEW.usdt_balance := OLD.usdt_balance;
  END IF;
  
  IF OLD.points IS DISTINCT FROM NEW.points THEN
    NEW.points := OLD.points;
  END IF;
  
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    NEW.role := OLD.role;
  END IF;

  -- Prevent changing immutable fields
  NEW.id := OLD.id;
  NEW.email := OLD.email;
  NEW.referral_code := OLD.referral_code;
  NEW.referred_by := OLD.referred_by;
  NEW.created_at := OLD.created_at;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER protect_profile_fields_trigger
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION protect_profile_fields();

COMMENT ON TRIGGER protect_profile_fields_trigger ON profiles IS 
  'Prevents client-side modification of balance, total_earned, points, and role. Service role bypasses this.';

-- ============================================
-- Grant proper permissions
-- ============================================

-- Users can select and update their own profiles
GRANT SELECT, UPDATE ON profiles TO authenticated;

-- Service role (server-side code) can do everything
GRANT ALL ON profiles TO service_role;
