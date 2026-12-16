'use server'

import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { revalidatePath } from 'next/cache'
import { config } from '@/lib/config'

interface WithdrawalResult {
  success: boolean
  message: string
  withdrawalId?: string
}

/**
 * Request a withdrawal - deducts balance and creates pending withdrawal
 * Minimum balance required: MIN_WITHDRAWAL (₦50,000)
 * Amount deducted immediately, refunded if rejected
 */
export async function requestWithdrawal(amount: number): Promise<WithdrawalResult> {
  const supabase = await createClient()

  try {
    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return { success: false, message: 'Not authenticated' }
    }

    // Get user profile with bank details
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('balance, bank_name, account_number, account_name')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return { success: false, message: 'Failed to fetch profile' }
    }

    // Validate bank details are set
    if (!profile.bank_name || !profile.account_number || !profile.account_name) {
      return {
        success: false,
        message: 'Please add your bank details in Settings before requesting withdrawal',
      }
    }

    // Check if withdrawal fee is enabled
    const { data: feeSettings } = await supabase
      .from('withdrawal_fee_settings')
      .select('is_enabled')
      .single()

    const feeEnabled = feeSettings?.is_enabled || false

    // Validate minimum withdrawal amount
    if (amount < config.MIN_WITHDRAWAL) {
      return {
        success: false,
        message: `Minimum withdrawal amount is ₦${config.MIN_WITHDRAWAL.toLocaleString()}`,
      }
    }

    // Check if user has sufficient balance
    if (profile.balance < amount) {
      return {
        success: false,
        message: `Insufficient balance. You have ₦${profile.balance.toLocaleString()}`,
      }
    }

    // Check for existing pending withdrawal
    const { data: existingWithdrawal } = await supabase
      .from('withdrawals')
      .select('id')
      .eq('user_id', user.id)
      .eq('status', 'pending')
      .maybeSingle()

    if (existingWithdrawal) {
      return {
        success: false,
        message: 'You already have a pending withdrawal request',
      }
    }

    // Calculate new balance after withdrawal
    const newBalance = profile.balance - amount

    // Deduct amount from balance (atomic operation) - use service client to bypass RLS
    const serviceClient = getServiceClient()
    const { error: updateError } = await serviceClient
      .from('profiles')
      .update({ balance: newBalance })
      .eq('id', user.id)
      .eq('balance', profile.balance) // Conditional update prevents race condition

    if (updateError) {
      console.error('Failed to update balance:', updateError)
      return {
        success: false,
        message: 'Failed to process withdrawal. Please try again.',
      }
    }

    // Create withdrawal request
    // Status: 'pending_fee_confirmation' if fee enabled, otherwise 'pending'
    const { data: withdrawal, error: withdrawalError } = await supabase
      .from('withdrawals')
      .insert({
        user_id: user.id,
        amount: amount,
        status: feeEnabled ? 'pending_fee_confirmation' : 'pending',
        bank_name: profile.bank_name,
        account_number: profile.account_number,
        account_name: profile.account_name,
      })
      .select()
      .single()

    if (withdrawalError) {
      console.error('Failed to create withdrawal:', withdrawalError)
      // Refund the balance since withdrawal creation failed - use service client
      await serviceClient
        .from('profiles')
        .update({ balance: profile.balance })
        .eq('id', user.id)
      return {
        success: false,
        message: 'Failed to create withdrawal request',
      }
    }

    // Create transaction ledger entry (negative amount for withdrawal)
    try {
      await supabase.from('transactions').insert({
        user_id: user.id,
        type: 'withdrawal',
        amount: -amount, // Negative for debit
        balance_after: newBalance,
        reference_id: withdrawal.id,
        description: `Withdrawal request to ${profile.bank_name}`,
      })
    } catch (txError) {
      console.error('Failed to create transaction ledger:', txError)
      // Continue - balance already deducted
    }

    revalidatePath('/withdrawal')
    revalidatePath('/dashboard')

    return {
      success: true,
      message: `Withdrawal request of ₦${amount.toLocaleString()} submitted successfully`,
      withdrawalId: withdrawal.id,
    }
  } catch (error) {
    console.error('Error requesting withdrawal:', error)
    return {
      success: false,
      message: 'An error occurred while processing your request',
    }
  }
}

/**
 * Admin: Mark withdrawal as paid
 */
export async function markWithdrawalPaid(withdrawalId: string): Promise<WithdrawalResult> {
  const supabase = await createClient()

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, message: 'Not authenticated' }
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      return { success: false, message: 'Unauthorized' }
    }

    // Update withdrawal status
    const { error: updateError } = await supabase
      .from('withdrawals')
      .update({
        status: 'paid',
        processed_at: new Date().toISOString(),
        processed_by: user.id,
      })
      .eq('id', withdrawalId)
      .eq('status', 'pending')

    if (updateError) {
      console.error('Failed to mark withdrawal as paid:', updateError)
      return { success: false, message: 'Failed to update withdrawal status' }
    }

    // Create notification for user
    const { data: withdrawal } = await supabase
      .from('withdrawals')
      .select('user_id, amount')
      .eq('id', withdrawalId)
      .single()

    if (withdrawal) {
      await supabase.from('notifications').insert({
        user_id: withdrawal.user_id,
        title: 'Withdrawal Paid',
        message: `Your withdrawal of ₦${withdrawal.amount.toLocaleString()} has been processed successfully.`,
        is_read: false,
      })
    }

    revalidatePath('/admin/withdrawals')

    return {
      success: true,
      message: 'Withdrawal marked as paid',
    }
  } catch (error) {
    console.error('Error marking withdrawal as paid:', error)
    return { success: false, message: 'An error occurred' }
  }
}

/**
 * Admin: Reject withdrawal and refund amount
 */
export async function rejectWithdrawal(
  withdrawalId: string,
  reason: string
): Promise<WithdrawalResult> {
  const supabase = await createClient()

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, message: 'Not authenticated' }
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      return { success: false, message: 'Unauthorized' }
    }

    // Get withdrawal details
    const { data: withdrawal, error: withdrawalError } = await supabase
      .from('withdrawals')
      .select('user_id, amount')
      .eq('id', withdrawalId)
      .eq('status', 'pending')
      .single()

    if (withdrawalError || !withdrawal) {
      return { success: false, message: 'Withdrawal not found' }
    }

    // Refund the amount to user's balance
    const { data: userProfile } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', withdrawal.user_id)
      .single()

    if (userProfile) {
      const newBalance = userProfile.balance + withdrawal.amount

      // Refund balance - use service client
      const serviceClient = getServiceClient()
      await serviceClient
        .from('profiles')
        .update({ balance: newBalance })
        .eq('id', withdrawal.user_id)

      // Create refund transaction ledger entry
      try {
        await supabase.from('transactions').insert({
          user_id: withdrawal.user_id,
          type: 'withdrawal_refund',
          amount: withdrawal.amount, // Positive for credit
          balance_after: newBalance,
          reference_id: withdrawalId,
          description: `Withdrawal rejected: ${reason}`,
        })
      } catch (txError) {
        console.error('Failed to create refund transaction:', txError)
      }
    }

    // Update withdrawal status
    const { error: updateError } = await supabase
      .from('withdrawals')
      .update({
        status: 'rejected',
        rejection_reason: reason,
        processed_at: new Date().toISOString(),
        processed_by: user.id,
      })
      .eq('id', withdrawalId)

    if (updateError) {
      console.error('Failed to reject withdrawal:', updateError)
      return { success: false, message: 'Failed to update withdrawal status' }
    }

    // Create notification for user
    await supabase.from('notifications').insert({
      user_id: withdrawal.user_id,
      title: 'Withdrawal Rejected',
      message: `Your withdrawal request of ₦${withdrawal.amount.toLocaleString()} was rejected. Reason: ${reason}. Amount refunded to your balance.`,
      is_read: false,
    })

    revalidatePath('/admin/withdrawals')

    return {
      success: true,
      message: 'Withdrawal rejected and amount refunded',
    }
  } catch (error) {
    console.error('Error rejecting withdrawal:', error)
    return { success: false, message: 'An error occurred' }
  }
}
