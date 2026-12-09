-- Create withdrawal_settings table for admin to set next withdrawal date
CREATE TABLE IF NOT EXISTS withdrawal_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  next_withdrawal_date TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES profiles(id)
);

-- Insert default row (we'll only ever have one row)
INSERT INTO withdrawal_settings (next_withdrawal_date)
VALUES (NOW() + INTERVAL '7 days')
ON CONFLICT DO NOTHING;

-- Enable RLS
ALTER TABLE withdrawal_settings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "withdrawal_settings_select_all" ON withdrawal_settings;
DROP POLICY IF EXISTS "withdrawal_settings_update_admin" ON withdrawal_settings;

-- Policy: Everyone can read the withdrawal date
CREATE POLICY "withdrawal_settings_select_all"
ON withdrawal_settings
FOR SELECT
TO authenticated
USING (true);

-- Policy: Only admins can update
CREATE POLICY "withdrawal_settings_update_admin"
ON withdrawal_settings
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'  
  )
);  

-- Add comment
COMMENT ON TABLE withdrawal_settings IS 'Stores the next withdrawal date that users will see as countdown';
