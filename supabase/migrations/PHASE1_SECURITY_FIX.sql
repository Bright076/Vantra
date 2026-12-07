-- ============================================
-- FIX: Infinite Recursion in Profiles Policy
-- ============================================

-- Drop the problematic policy
DROP POLICY IF EXISTS "profiles_update_safe_columns" ON profiles;

-- Create a simpler policy that just restricts which columns can be updated
-- by using a CHECK constraint-like approach via trigger

-- First, create a function to validate profile updates
CREATE OR REPLACE FUNCTION validate_profile_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Only allow updates if user is updating their own profile
  IF auth.uid() != NEW.id THEN
    RAISE EXCEPTION 'Cannot update other users profiles';
  END IF;

  -- Prevent changes to critical fields (force them to OLD values)
  NEW.balance := OLD.balance;
  NEW.total_earned := OLD.total_earned;
  NEW.usdt_balance := OLD.usdt_balance;
  NEW.points := OLD.points;
  NEW.role := OLD.role;
  NEW.id := OLD.id;
  NEW.email := OLD.email;
  NEW.referral_code := OLD.referral_code;
  NEW.referred_by := OLD.referred_by;
  NEW.created_at := OLD.created_at;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to enforce validation (only for authenticated users, not service role)
DROP TRIGGER IF EXISTS validate_profile_update_trigger ON profiles;
CREATE TRIGGER validate_profile_update_trigger
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  WHEN (current_setting('request.jwt.claims', true)::json->>'role' = 'authenticated')
  EXECUTE FUNCTION validate_profile_update();

-- Create simple update policy (no recursion)
CREATE POLICY "profiles_update_safe_columns"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

COMMENT ON POLICY "profiles_update_safe_columns" ON profiles IS 
  'Users can update their own profile. Critical fields are protected by trigger.';
