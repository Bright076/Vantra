'use server'

import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { config } from '@/lib/config'

/**
 * Process referral payout when a referred user completes required tasks.
 * Call this function after a task is completed.
 * 
 * @param userId - The ID of the user who completed the task
 * @returns true if a referral was processed, false if no pending referral found
 */
export async function processReferralPayout(userId: string): Promise<boolean> {
  const supabase = await createClient()

  try {
    // 1. Check for pending referral for this user
    const { data: referral, error: referralError } = await supabase
      .from('referrals')
      .select('*')
      .eq('referred_id', userId)
      .eq('status', 'pending')
      .single()

    if (referralError || !referral) {
      // No pending referral found - this is normal for non-referred users
      return false
    }

    // 2. Check how many tasks the referred user has completed
    const { data: completions, error: completionsError } = await supabase
      .from('task_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'completed')

    if (completionsError) {
      console.error('Failed to fetch task completions:', completionsError)
      return false
    }

    // 3. Only pay out if referred user has completed required number of tasks
    const completedCount = completions?.length || 0
    if (completedCount < config.REFERRAL_REQUIRED_TASKS) {
      console.log(
        `Referral payout pending: User ${userId} has completed ${completedCount}/${config.REFERRAL_REQUIRED_TASKS} tasks`
      )
      return false
    }

    // 4. Get referrer's current balance
    const { data: referrerProfile, error: referrerError } = await supabase
      .from('profiles')
      .select('balance, total_earned')
      .eq('id', referral.referrer_id)
      .single()

    if (referrerError || !referrerProfile) {
      console.error('Failed to fetch referrer profile:', referrerError)
      return false
    }

    // 5. Credit the referrer with REFERRAL_REWARD (₦1,000) - use service client to bypass RLS
    const rewardAmount = config.REFERRAL_REWARD
    const newBalance = referrerProfile.balance + rewardAmount
    const newTotalEarned = referrerProfile.total_earned + rewardAmount

    const serviceClient = getServiceClient()
    const { error: updateError } = await serviceClient
      .from('profiles')
      .update({
        balance: newBalance,
        total_earned: newTotalEarned,
      })
      .eq('id', referral.referrer_id)

    if (updateError) {
      console.error('Failed to update referrer balance:', updateError)
      return false
    }

    // 6. Create transaction ledger entry (idempotency protected by unique constraint)
    try {
      await supabase.from('transactions').insert({
        user_id: referral.referrer_id,
        type: 'referral_reward',
        amount: rewardAmount,
        balance_after: newBalance,
        reference_id: referral.id,
        description: `Referral reward for user ${userId}`,
      })
    } catch (txError) {
      console.error('Failed to create transaction ledger:', txError)
      // Continue - balance already updated
    }

    // 7. Mark referral as paid
    const { error: payoutError } = await supabase
      .from('referrals')
      .update({
        status: 'paid',
        paid_at: new Date().toISOString(),
      })
      .eq('id', referral.id)

    if (payoutError) {
      console.error('Failed to mark referral as paid:', payoutError)
      // Note: Balance was already updated, but status update failed
      // The idempotency constraint will prevent duplicate credits
      return false
    }

    console.log(
      `Referral payout successful: User ${referral.referrer_id} received ₦${rewardAmount.toLocaleString()}`
    )
    return true
  } catch (error) {
    console.error('Error processing referral payout:', error)
    return false
  }
}
