'use server'

import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { revalidatePath } from 'next/cache'
import { unstable_noStore as noStore } from 'next/cache'

interface WithdrawalDateResult {
  success: boolean
  message: string
  date?: string
}

/**
 * Get the next withdrawal date
 * Uses noStore to prevent caching issues
 */
export async function getWithdrawalDate(): Promise<string | null> {
  // Disable caching for this function
  noStore()
  
  // Use service client to avoid auth-related caching
  const serviceClient = getServiceClient()

  try {
    console.log('🔍 Server: Fetching withdrawal date from database...')
    
    const { data, error } = await serviceClient
      .from('withdrawal_settings')
      .select('next_withdrawal_date')
      .single()

    if (error) {
      console.error('❌ Server: Error fetching withdrawal date:', error)
      return null
    }

    if (!data) {
      console.log('⚠️ Server: No withdrawal settings found in database')
      return null
    }

    console.log('✅ Server: Withdrawal date fetched successfully:', data.next_withdrawal_date)
    return data.next_withdrawal_date
  } catch (error) {
    console.error('❌ Server: Exception getting withdrawal date:', error)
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

    // Get the settings row ID, or create if doesn't exist
    const serviceClient = getServiceClient()
    let { data: settings } = await supabase
      .from('withdrawal_settings')
      .select('id')
      .single()

    if (!settings) {
      // Create the settings row if it doesn't exist
      const { data: newSettings, error: createError } = await serviceClient
        .from('withdrawal_settings')
        .insert({
          next_withdrawal_date: newDate,
          updated_at: new Date().toISOString(),
          updated_by: user.id,
        })
        .select('id')
        .single()

      if (createError || !newSettings) {
        console.error('Error creating withdrawal settings:', createError)
        return { success: false, message: 'Failed to create withdrawal settings' }
      }

      revalidatePath('/admin')
      revalidatePath('/withdrawal')

      return {
        success: true,
        message: 'Withdrawal date set successfully',
        date: newDate,
      }
    }

    // Update existing settings using service client to bypass RLS
    const { error } = await serviceClient
      .from('withdrawal_settings')
      .update({
        next_withdrawal_date: newDate,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('id', settings.id)

    if (error) {
      console.error('Error updating withdrawal date:', error)
      return { success: false, message: 'Failed to update withdrawal date' }
    }

    // Revalidate all relevant paths to clear cache
    revalidatePath('/admin')
    revalidatePath('/withdrawal')
    revalidatePath('/', 'layout')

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
