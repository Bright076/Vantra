-- ============================================
-- PHASE 1: DATABASE FOUNDATION (ADDITIVE ONLY)
-- Vantra Redesign: USDT → Naira Conversion
-- ============================================

-- This migration is ADDITIVE and SAFE to run on production
-- It does NOT drop tables or columns
-- It does NOT modify existing data

-- ============================================
-- STEP 1: Add new columns to profiles table
-- ============================================

-- Add total_earned column (all-time earnings for leaderboard)
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS total_earned NUMERIC(14,2) DEFAULT 0 NOT NULL 
CHECK (total_earned >= 0);

COMMENT ON COLUMN profiles.total_earned IS 'All-time earnings (never decreases, used for leaderboard ranking)';

-- Add bank payout details columns
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS bank_name TEXT,
ADD COLUMN IF NOT EXISTS account_number TEXT CHECK (account_number IS NULL OR LENGTH(account_number) = 10),
ADD COLUMN IF NOT EXISTS account_name TEXT;

COMMENT ON COLUMN profiles.bank_name IS 'Nigerian bank name for payouts';
COMMENT ON COLUMN profiles.account_number IS 'Nigerian bank account number (10 digits)';
COMMENT ON COLUMN profiles.account_name IS 'Account holder name (must match bank records)';

-- Add balance column (will replace usdt_balance)
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS balance NUMERIC(14,2) DEFAULT 0 NOT NULL 
CHECK (balance >= 0);

COMMENT ON COLUMN profiles.balance IS 'Current available balance in Naira';

-- ============================================
-- STEP 2: Copy existing usdt_balance to balance
-- ============================================

-- Only copy if balance is still 0 (hasn't been migrated yet)
UPDATE profiles 
SET balance = usdt_balance * 1000  -- Convert USDT to Naira (approximate)
WHERE balance = 0 AND usdt_balance > 0;

-- Copy to total_earned as well (initial migration)
UPDATE profiles 
SET total_earned = usdt_balance * 1000
WHERE total_earned = 0 AND usdt_balance > 0;

-- ============================================
-- STEP 3: Add instructions column to tasks table
-- ============================================

ALTER TABLE tasks 
ADD COLUMN IF NOT EXISTS instructions TEXT;

COMMENT ON COLUMN tasks.instructions IS 'Detailed instructions for completing the task';

-- ============================================
-- STEP 4: Create transactions ledger table
-- ============================================

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN (
    'welcome_bonus', 
    'daily_checkin', 
    'task_reward', 
    'referral_reward', 
    'withdrawal', 
    'withdrawal_refund', 
    'adjustment'
  )),
  amount NUMERIC(14,2) NOT NULL,
  balance_after NUMERIC(14,2) NOT NULL,
  reference_id UUID,  -- References task_completion, referral, or withdrawal
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_reference_id ON transactions(reference_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);

COMMENT ON TABLE transactions IS 'Audit trail for all balance changes';
COMMENT ON COLUMN transactions.type IS 'Type of transaction';
COMMENT ON COLUMN transactions.amount IS 'Amount added (positive) or deducted (negative)';
COMMENT ON COLUMN transactions.balance_after IS 'User balance after this transaction';
COMMENT ON COLUMN transactions.reference_id IS 'Reference to related record (task_completion, referral, withdrawal)';

-- ============================================
-- STEP 5: Create withdrawals table (new system)
-- ============================================

CREATE TABLE IF NOT EXISTS withdrawals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'rejected')),
  
  -- Bank details (copied from profile at request time)
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_name TEXT NOT NULL,
  
  -- Admin actions
  rejection_reason TEXT,
  processed_by UUID REFERENCES profiles(id),  -- Admin who processed
  
  -- Timestamps
  requested_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  processed_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_withdrawals_user_id ON withdrawals(user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_status ON withdrawals(status);
CREATE INDEX IF NOT EXISTS idx_withdrawals_requested_at ON withdrawals(requested_at DESC);

COMMENT ON TABLE withdrawals IS 'Withdrawal requests (minimum balance system)';
COMMENT ON COLUMN withdrawals.amount IS 'Requested withdrawal amount in Naira';
COMMENT ON COLUMN withdrawals.status IS 'Request status: pending, paid, or rejected';

-- ============================================
-- STEP 6: Create idempotency constraints
-- ============================================

-- One welcome bonus per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_welcome_bonus_unique 
ON transactions(user_id) 
WHERE type = 'welcome_bonus';

-- Daily check-in idempotency is handled by last_checkin_at in profiles table
-- (Application-level check - no DB constraint needed)

-- One task reward per task completion
CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_task_reward_unique 
ON transactions(reference_id) 
WHERE type = 'task_reward' AND reference_id IS NOT NULL;

-- One referral reward per referral
CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_referral_reward_unique 
ON transactions(reference_id) 
WHERE type = 'referral_reward' AND reference_id IS NOT NULL;

-- One pending withdrawal per user at a time
CREATE UNIQUE INDEX IF NOT EXISTS idx_withdrawals_one_pending_per_user 
ON withdrawals(user_id) 
WHERE status = 'pending';

COMMENT ON INDEX idx_transactions_welcome_bonus_unique IS 'Ensures only one welcome bonus per user';
COMMENT ON INDEX idx_transactions_task_reward_unique IS 'Prevents duplicate task rewards';
COMMENT ON INDEX idx_transactions_referral_reward_unique IS 'Prevents duplicate referral rewards';

-- ============================================
-- STEP 7: Enable RLS on new tables
-- ============================================

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawals ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 8: Add updated_at trigger for withdrawals
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_withdrawals_updated_at ON withdrawals;
CREATE TRIGGER update_withdrawals_updated_at
  BEFORE UPDATE ON withdrawals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- STEP 9: Grant basic permissions (will be refined in RLS policies)
-- ============================================

GRANT SELECT ON transactions TO authenticated;
GRANT SELECT ON withdrawals TO authenticated;

-- ============================================
-- MIGRATION COMPLETE
-- ============================================

-- Next step: Run PHASE1_SECURITY_POLICIES.sql to fix RLS policies
