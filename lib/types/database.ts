export type UserRole = 'user' | 'admin'
export type ReferralStatus = 'pending' | 'paid'
export type TaskType = 'ad' | 'social'
export type TaskCompletionStatus = 'pending' | 'verifying' | 'completed' | 'failed'
export type TransactionType = 
  | 'welcome_bonus' 
  | 'daily_checkin' 
  | 'task_reward' 
  | 'referral_reward' 
  | 'withdrawal' 
  | 'withdrawal_refund' 
  | 'adjustment'
export type WithdrawalStatus = 'pending' | 'paid' | 'rejected'

export interface Profile {
  id: string
  email: string
  username?: string | null
  role: UserRole
  usdt_balance: number  // Legacy - will be deprecated
  balance: number  // Current balance in Naira
  total_earned: number  // All-time earnings in Naira (for leaderboard)
  points: number  // Legacy - will be deprecated
  referral_code: string
  referred_by?: string | null
  last_checkin_at?: string | null
  wallet_address?: string | null  // Legacy - replaced by bank details
  bank_name?: string | null
  account_number?: string | null
  account_name?: string | null
  created_at: string
}

export interface Referral {
  id: string
  referrer_id: string
  referred_id: string
  reward_amount: number
  status: ReferralStatus
  created_at: string
  paid_at?: string | null
}

export interface Task {
  id: string
  title: string
  description?: string | null
  instructions?: string | null  // Detailed task instructions
  type: TaskType
  reward_amount: number
  link: string
  ad_network_slot?: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TaskCompletion {
  id: string
  task_id: string
  user_id: string
  status: TaskCompletionStatus
  started_at: string
  completed_at?: string | null
  reward_credited: boolean
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  type: TransactionType
  amount: number  // Positive for credits, negative for debits
  balance_after: number  // Balance after this transaction
  reference_id?: string | null  // Links to task_completion, referral, or withdrawal
  description?: string | null
  created_at: string
}

export interface Withdrawal {
  id: string
  user_id: string
  amount: number
  status: WithdrawalStatus
  bank_name: string
  account_number: string
  account_name: string
  rejection_reason?: string | null
  processed_by?: string | null  // Admin user ID
  requested_at: string
  processed_at?: string | null
  created_at: string
  updated_at: string
}
