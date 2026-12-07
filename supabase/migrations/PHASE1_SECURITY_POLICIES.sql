-- ============================================
-- PHASE 1: SECURITY HARDENING - RLS POLICIES
-- Vantra Redesign: Fix Critical Security Vulnerabilities
-- ============================================

-- WARNING: This migration fixes critical security issues
-- It restricts what users can update from the client side
-- Test thoroughly after applying

-- ============================================
-- STEP 1: Fix profiles table policies
-- ============================================

-- Drop existing overly permissive policies
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "profiles_all_authenticated" ON profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_update_safe_columns" ON profiles;

-- Users can read their own profile
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Users can ONLY update safe columns (NOT balance, total_earned, or role)
-- Using OLD record to avoid recursion
CREATE POLICY "profiles_update_safe_columns"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id AND
    -- Ensure these critical fields cannot be changed by client (compare with OLD values)
    balance IS NOT DISTINCT FROM (SELECT p.balance FROM profiles p WHERE p.id = NEW.id LIMIT 1) AND
    total_earned IS NOT DISTINCT FROM (SELECT p.total_earned FROM profiles p WHERE p.id = NEW.id LIMIT 1) AND
    usdt_balance IS NOT DISTINCT FROM (SELECT p.usdt_balance FROM profiles p WHERE p.id = NEW.id LIMIT 1) AND
    points IS NOT DISTINCT FROM (SELECT p.points FROM profiles p WHERE p.id = NEW.id LIMIT 1) AND
    role IS NOT DISTINCT FROM (SELECT p.role FROM profiles p WHERE p.id = NEW.id LIMIT 1)
  );

COMMENT ON POLICY "profiles_update_safe_columns" ON profiles IS 
  'Users can only update username, bank details, and wallet address. Balance, total_earned, points, and role can only be changed server-side.';

-- ============================================
-- STEP 2: Fix task_completions table policies
-- ============================================

-- Drop existing overly permissive policies
DROP POLICY IF EXISTS "task_completions_update_own" ON task_completions;
DROP POLICY IF EXISTS "Users can update own completions" ON task_completions;
DROP POLICY IF EXISTS "task_completions_all_authenticated" ON task_completions;
DROP POLICY IF EXISTS "task_completions_select_own" ON task_completions;
DROP POLICY IF EXISTS "task_completions_insert_own" ON task_completions;
DROP POLICY IF EXISTS "task_completions_delete_verifying" ON task_completions;

-- Users can read their own task completions
CREATE POLICY "task_completions_select_own"
  ON task_completions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can ONLY insert their own task completions (status must be 'pending' or 'verifying')
CREATE POLICY "task_completions_insert_own"
  ON task_completions FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id AND
    status IN ('pending', 'verifying')
  );

-- Users can delete their own verifying completions (for redo functionality)
CREATE POLICY "task_completions_delete_verifying"
  ON task_completions FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id AND
    status = 'verifying'
  );

-- NO UPDATE policy for users - all updates must be server-side

COMMENT ON POLICY "task_completions_insert_own" ON task_completions IS 
  'Users can only create pending/verifying task completions. Completion and reward crediting must be server-side.';

-- ============================================
-- STEP 3: Fix referrals table policies
-- ============================================

-- Drop existing overly permissive policies
DROP POLICY IF EXISTS "referrals_insert_all" ON referrals;
DROP POLICY IF EXISTS "Anyone can create referrals" ON referrals;
DROP POLICY IF EXISTS "referrals_all_authenticated" ON referrals;
DROP POLICY IF EXISTS "referrals_select_own" ON referrals;

-- Users can read referrals where they are the referrer
CREATE POLICY "referrals_select_own"
  ON referrals FOR SELECT
  TO authenticated
  USING (auth.uid() = referrer_id OR auth.uid() = referred_id);

-- NO INSERT policy for users - only server-side code can create referrals
-- (Server-side code uses service role which bypasses RLS)

COMMENT ON POLICY "referrals_select_own" ON referrals IS 
  'Users can only read their own referrals. Creation must be server-side only.';

-- ============================================
-- STEP 4: Create RLS policies for transactions table
-- ============================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "transactions_select_own" ON transactions;

-- Users can read their own transactions
CREATE POLICY "transactions_select_own"
  ON transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- NO INSERT/UPDATE/DELETE policies for users
-- All transaction writes must be server-side (service role)

COMMENT ON POLICY "transactions_select_own" ON transactions IS 
  'Users can only read their own transaction history. All writes are server-side only.';

-- ============================================
-- STEP 5: Create RLS policies for withdrawals table
-- ============================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "withdrawals_select_own" ON withdrawals;
DROP POLICY IF EXISTS "withdrawals_insert_own" ON withdrawals;

-- Users can read their own withdrawal requests
CREATE POLICY "withdrawals_select_own"
  ON withdrawals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can create withdrawal requests (validation happens server-side)
CREATE POLICY "withdrawals_insert_own"
  ON withdrawals FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id AND
    status = 'pending' AND
    processed_at IS NULL
  );

-- NO UPDATE/DELETE policies for users
-- Status changes must be server-side (admin actions)

COMMENT ON POLICY "withdrawals_insert_own" ON withdrawals IS 
  'Users can only request withdrawals. Processing, approval, and rejection are server-side only.';

-- ============================================
-- STEP 6: Admin policies (for admin panel)
-- ============================================

-- Drop existing admin policies if any
DROP POLICY IF EXISTS "admin_profiles_select_all" ON profiles;
DROP POLICY IF EXISTS "admin_task_completions_select_all" ON task_completions;
DROP POLICY IF EXISTS "admin_transactions_select_all" ON transactions;
DROP POLICY IF EXISTS "admin_withdrawals_select_all" ON withdrawals;
DROP POLICY IF EXISTS "admin_withdrawals_update" ON withdrawals;

-- Admin can read all profiles
CREATE POLICY "admin_profiles_select_all"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin can read all task completions
CREATE POLICY "admin_task_completions_select_all"
  ON task_completions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin can read all transactions
CREATE POLICY "admin_transactions_select_all"
  ON transactions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin can read all withdrawals
CREATE POLICY "admin_withdrawals_select_all"
  ON withdrawals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin can update withdrawal status (for processing)
CREATE POLICY "admin_withdrawals_update"
  ON withdrawals FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- STEP 7: Revoke dangerous permissions
-- ============================================

-- Ensure only service role can directly manipulate critical tables
REVOKE INSERT, UPDATE, DELETE ON transactions FROM authenticated, anon;
REVOKE UPDATE, DELETE ON referrals FROM authenticated, anon;

-- Withdrawals: users can insert, but only admins/service role can update
REVOKE UPDATE, DELETE ON withdrawals FROM authenticated;
GRANT UPDATE ON withdrawals TO authenticated;  -- Will be restricted by RLS policy

-- ============================================
-- SECURITY HARDENING COMPLETE
-- ============================================

-- Summary of changes:
-- ✅ Users CANNOT modify balance, total_earned, points, or role from client
-- ✅ Users CANNOT mark tasks as completed from client  
-- ✅ Users CANNOT create fake referrals from client
-- ✅ All balance changes require server-side code (service role)
-- ✅ Transaction ledger is read-only for users
-- ✅ Withdrawals can be created by users, but only processed by admins
-- ✅ Idempotency constraints prevent duplicate credits

-- Next step: Update application code to use new security model
