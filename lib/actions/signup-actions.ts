'use server'

import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { config } from '@/lib/config'

interface SignupResult {
  success: boolean
  message: string
  userId?: string
}

/**
 * Handle new user signup with welcome bonus
 * - Creates user account
 * - Credits ₦5,000 welcome bonus
 * - Creates referral record if referred
 * - Writes to transaction ledger
 */
export async function handleSignup(
  email: string,
  password: string,
  username: string,
  referralCode: string | null,
  newReferralCode: string
): Promise<SignupResult> {
  try {
    const supabase = await createClient()

    // Check if username is already taken
    const { data: existingUsername } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username)
      .maybeSingle()

    if (existingUsername) {
      return { 
        success: false, 
        message: 'Username is already taken. Please choose a different username.' 
      }
    }

    // Look up referrer if referral code is provided
    let referrerId: string | null = null
    if (referralCode && referralCode.trim()) {
      const { data: referrerProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('referral_code', referralCode.toUpperCase().trim())
        .maybeSingle()

      if (referrerProfile) {
        referrerId = referrerProfile.id
      }
    }

    // 1. Sign up the user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username,
          referral_code: newReferralCode,
          referred_by: referrerId,
        },
      },
    })

    if (authError) {
      return { success: false, message: authError.message }
    }

    if (!authData.user) {
      return { success: false, message: 'Failed to create user account' }
    }

    const userId = authData.user.id

    // 2. Check if profile was auto-created by trigger
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, balance')
      .eq('id', userId)
      .maybeSingle()

    if (!existingProfile) {
      // 3. Create profile manually with welcome bonus
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          email: authData.user.email!,
          username: username,
          role: 'user',
          balance: config.WELCOME_BONUS, // ₦5,000
          total_earned: config.WELCOME_BONUS,
          referral_code: newReferralCode,
          referred_by: referrerId,
        })

      if (profileError) {
        console.error('Profile creation error:', profileError)
        
        // Check if it's a duplicate username error
        if (profileError.code === '23505' && profileError.message.includes('username')) {
          return { 
            success: false, 
            message: 'Username is already taken. Please choose a different username.' 
          }
        }
        
        return { success: false, message: 'Failed to create profile: ' + profileError.message }
      }

      // 4. Create transaction ledger entry for welcome bonus
      try {
        await supabase.from('transactions').insert({
          user_id: userId,
          type: 'welcome_bonus',
          amount: config.WELCOME_BONUS,
          balance_after: config.WELCOME_BONUS,
          description: 'Welcome bonus',
        })
      } catch (txError) {
        console.error('Failed to create welcome bonus transaction:', txError)
        // Don't fail signup if transaction ledger fails
      }
    } else {
      // Profile was auto-created by trigger, update it
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          username: username,
          balance: config.WELCOME_BONUS, // ₦5,000
          total_earned: config.WELCOME_BONUS,
          referral_code: newReferralCode,
          referred_by: referrerId,
        })
        .eq('id', userId)

      if (updateError) {
        console.error('Profile update error:', updateError)
      }

      // Create transaction ledger entry for welcome bonus
      try {
        await supabase.from('transactions').insert({
          user_id: userId,
          type: 'welcome_bonus',
          amount: config.WELCOME_BONUS,
          balance_after: config.WELCOME_BONUS,
          description: 'Welcome bonus',
        })
      } catch (txError) {
        console.error('Failed to create welcome bonus transaction:', txError)
      }
    }

    // 5. If referred by someone, create a pending referral record
    if (referrerId) {
      try {
        await supabase.from('referrals').insert({
          referrer_id: referrerId,
          referred_id: userId,
          reward_amount: config.REFERRAL_REWARD, // ₦1,000
          status: 'pending', // Will be paid when new user completes first task
        })
      } catch (referralError) {
        console.error('Failed to create referral record:', referralError)
        // Don't fail signup if referral creation fails
      }
    }

    return {
      success: true,
      message: `Account created successfully! Welcome bonus of ₦${config.WELCOME_BONUS.toLocaleString()} credited.`,
      userId: userId,
    }
  } catch (error: any) {
    console.error('Signup error:', error)
    return {
      success: false,
      message: error.message || 'An unexpected error occurred during signup',
    }
  }
}
