-- ============================================
-- WITHDRAWAL FEE SYSTEM
-- ============================================

-- Add new status to withdrawals table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'withdrawals_status_check'
  ) THEN
    ALTER TABLE withdrawals 
    DROP CONSTRAINT IF EXISTS withdrawals_status_check;
    
    ALTER TABLE withdrawals
    ADD CONSTRAINT withdrawals_status_check 
    CHECK (status IN ('pending', 'pending_fee_confirmation', 'paid', 'rejected'));
  END IF;
END$$;

-- Create withdrawal_fee_settings table
CREATE TABLE IF NOT EXISTS withdrawal_fee_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  fee_amount DECIMAL(10, 2) NOT NULL DEFAULT 2000.00,
  payment_account_number TEXT NOT NULL DEFAULT '8132437076',
  payment_account_name TEXT NOT NULL DEFAULT 'Ogu chidubem bright',
  payment_bank_name TEXT NOT NULL DEFAULT 'Momo bank',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES profiles(id),
  
  CONSTRAINT single_row CHECK (id = 1)
);

-- Create withdrawal_fee_payments table
CREATE TABLE IF NOT EXISTS withdrawal_fee_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  withdrawal_id UUID NOT NULL REFERENCES withdrawals(id) ON DELETE CASCADE,
  fee_amount DECIMAL(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected')),
  paid_at TIMESTAMPTZ DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ,
  confirmed_by UUID REFERENCES profiles(id),
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT unique_withdrawal_fee UNIQUE (withdrawal_id)
);

-- Insert default settings
INSERT INTO withdrawal_fee_settings (id, is_enabled, fee_amount)
VALUES (1, false, 2000.00)
ON CONFLICT (id) DO NOTHING;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_withdrawal_fee_payments_user 
  ON withdrawal_fee_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawal_fee_payments_status 
  ON withdrawal_fee_payments(status);
CREATE INDEX IF NOT EXISTS idx_withdrawal_fee_payments_withdrawal 
  ON withdrawal_fee_payments(withdrawal_id);

-- RLS Policies
ALTER TABLE withdrawal_fee_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawal_fee_payments ENABLE ROW LEVEL SECURITY;

-- Users can read fee settings
CREATE POLICY "withdrawal_fee_settings_select_all"
  ON withdrawal_fee_settings FOR SELECT
  TO authenticated
  USING (true);

-- Users can read their own fee payments
CREATE POLICY "withdrawal_fee_payments_select_own"
  ON withdrawal_fee_payments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can create their own fee payments
CREATE POLICY "withdrawal_fee_payments_insert_own"
  ON withdrawal_fee_payments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- Admin can read all fee payments
CREATE POLICY "admin_withdrawal_fee_payments_select_all"
  ON withdrawal_fee_payments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin can update fee settings
CREATE POLICY "admin_withdrawal_fee_settings_update"
  ON withdrawal_fee_settings FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin can update fee payments
CREATE POLICY "admin_withdrawal_fee_payments_update"
  ON withdrawal_fee_payments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

COMMENT ON TABLE withdrawal_fee_settings IS 'Settings for withdrawal fee system (admin configurable)';
COMMENT ON TABLE withdrawal_fee_payments IS 'Records of withdrawal fee payments by users';
