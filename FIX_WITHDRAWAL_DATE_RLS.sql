-- ============================================
-- FIX WITHDRAWAL DATE RLS POLICY
-- Allow all authenticated users to read withdrawal date
-- ============================================

-- Enable RLS if not already enabled
ALTER TABLE withdrawal_settings ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "withdrawal_settings_select_all" ON withdrawal_settings;

-- Create policy to allow all authenticated users to read withdrawal date
CREATE POLICY "withdrawal_settings_select_all"
  ON withdrawal_settings FOR SELECT
  TO authenticated
  USING (true);

-- Verify the policy was created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'withdrawal_settings';
