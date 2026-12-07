'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

interface WithdrawalDateResult {
  success: boolean
  message: string
  date?: string
}

/**
 * Get the next withdrawal date
 */
export async function getWithdrawalDate(): Promise<string | null> {
  const supabase = await createClient()

  try {
    const { data, error } = await supabase
      .from('withdrawal_settings')
      .select('next_withdrawal_date')
      .single()

    if (error || !data) {
      console.error('Error fetching withdrawal date:', error)
      return null
    }

    return data.next_withdrawal_date
  } catch (error) {
    console.error('Error getting withdrawal date:', error)
    return null
  }
}

/**
 * Update the next withdrawal date (admin only)
 */
export async function updateWithdrawalDate(newDate: string): Promise<WithdrawalDateResult> {
  const supabase = await createClient()

  try {
    // Get current user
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
      return { success: false, message: 'Unauthorized: Admin access required' }
    }

    // Validate date is in the future
    const dateObj = new Date(newDate)
    if (dateObj <= new Date()) {
      return { success: false, message: 'Date must be in the future' }
    }

    // Update the withdrawal date (there's only one row)
    const { error } = await supabase
      .from('withdrawal_settings')
      .update({
        next_withdrawal_date: newDate,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('id', (await supabase.from('withdrawal_settings').select('id').single()).data?.id)

    if (error) {
      console.error('Error updating withdrawal date:', error)
      return { success: false, message: 'Failed to update withdrawal date' }
    }

    revalidatePath('/admin')
    revalidatePath('/withdrawal')

    return {
      success: true,
      message: 'Withdrawal date updated successfully',
      date: newDate,
    }
  } catch (error: any) {
    console.error('Error updating withdrawal date:', error)
    return { success: false, message: error.message || 'An error occurred' }
  }
}
