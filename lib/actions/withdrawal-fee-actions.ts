'use server'

import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { revalidatePath } from 'next/cache'

interface FeeSettings {
  is_enabled: boolean
  fee_amount: number
  payment_account_number: string
  payment_account_name: string
  payment_bank_name: string
}

interface FeePayment {
  id: string
  user_id: string
  withdrawal_id: string
  fee_amount: number
  status: 'pending' | 'confirmed' | 'rejected'
  paid_at: string
  confirmed_at: string | null
  rejection_reason: string | null
}

/**
 * Get withdrawal fee settings
 */
export async function getWithdrawalFeeSettings(): Promise<FeeSettings | null> {
  const supabase = await createClient()

  try {
    const { data, error } = await supabase
      .from('withdrawal_fee_settings')
      .select('*')
      .single()

    if (error) {
      console.error('Error fetching fee settings:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Error:', error)
    return null
  }
}

/**
 * Update withdrawal fee settings (admin only)
 */
export async function updateWithdrawalFeeSettings(
  isEnabled: boolean,
  feeAmount: number
): Promise<{ success: boolean; message: string }> {
  const supabase = await createClient()

  try {
    // Check if user is admin
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, message: 'Not authenticated' }
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      return { success: false, message: 'Unauthorized' }
    }

    // Update settings using service client
    const serviceClient = getServiceClient()
    const { error } = await serviceClient
      .from('withdrawal_fee_settings')
      .update({
        is_enabled: isEnabled,
        fee_amount: feeAmount,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('id', 1)

    if (error) {
      console.error('Error updating fee settings:', error)
      return { success: false, message: 'Failed to update settings' }
    }

    revalidatePath('/admin')
    revalidatePath('/withdrawal')

    return { success: true, message: 'Fee settings updated successfully' }
  } catch (error: any) {
    console.error('Error:', error)
    return { success: false, message: error.message || 'An error occurred' }
  }
}

/**
 * Submit fee payment (user clicks "I have paid")
 */
export async function submitFeePayment(
  withdrawalId: string,
  feeAmount: number
): Promise<{ success: boolean; message: string }> {
  const supabase = await createClient()

  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, message: 'Not authenticated' }
    }

    // Create fee payment record
    const { error } = await supabase
      .from('withdrawal_fee_payments')
      .insert({
        user_id: user.id,
        withdrawal_id: withdrawalId,
        fee_amount: feeAmount,
        status: 'pending',
      })

    if (error) {
      console.error('Error creating fee payment:', error)
      return { success: false, message: 'Failed to submit payment confirmation' }
    }

    revalidatePath('/withdrawal')

    return { 
      success: true, 
      message: 'Payment confirmation submitted. Waiting for admin approval.' 
    }
  } catch (error: any) {
    console.error('Error:', error)
    return { success: false, message: error.message || 'An error occurred' }
  }
}

/**
 * Confirm fee payment (admin)
 */
export async function confirmFeePayment(
  paymentId: string
): Promise<{ success: boolean; message: string }> {
  const supabase = await createClient()

  try {
    // Check if user is admin
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, message: 'Not authenticated' }
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      return { success: false, message: 'Unauthorized' }
    }

    // Get payment details
    const { data: payment } = await supabase
      .from('withdrawal_fee_payments')
      .select('*, withdrawals(*)')
      .eq('id', paymentId)
      .single()

    if (!payment) {
      return { success: false, message: 'Payment not found' }
    }

    // Update payment status using service client
    const serviceClient = getServiceClient()
    const { error: paymentError } = await serviceClient
      .from('withdrawal_fee_payments')
      .update({
        status: 'confirmed',
        confirmed_at: new Date().toISOString(),
        confirmed_by: user.id,
      })
      .eq('id', paymentId)

    if (paymentError) {
      console.error('Error confirming payment:', paymentError)
      return { success: false, message: 'Failed to confirm payment' }
    }

    // Update withdrawal status to pending (ready for admin processing)
    const { error: withdrawalError } = await serviceClient
      .from('withdrawals')
      .update({
        status: 'pending',
      })
      .eq('id', payment.withdrawal_id)

    if (withdrawalError) {
      console.error('Error updating withdrawal:', withdrawalError)
    }

    revalidatePath('/admin')
    revalidatePath('/admin/withdrawals')

    return { success: true, message: 'Fee payment confirmed successfully' }
  } catch (error: any) {
    console.error('Error:', error)
    return { success: false, message: error.message || 'An error occurred' }
  }
}

/**
 * Get pending fee payments (admin)
 */
export async function getPendingFeePayments(): Promise<any[]> {
  const supabase = await createClient()

  try {
    const { data, error } = await supabase
      .from('withdrawal_fee_payments')
      .select(`
        *,
        profiles!withdrawal_fee_payments_user_id_fkey(username, email),
        withdrawals(amount, bank_name, account_number)
      `)
      .eq('status', 'pending')
      .order('paid_at', { ascending: false })

    if (error) {
      console.error('Error fetching pending payments:', error)
      return []
    }

    return data || []
  } catch (error) {
    console.error('Error:', error)
    return []
  }
}
