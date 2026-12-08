import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * Admin API to manually fix user balances
 * Use this when SQL updates are blocked by RLS
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, addAmount } = body

    if (!userId || !addAmount) {
      return NextResponse.json(
        { success: false, message: 'Missing userId or addAmount' },
        { status: 400 }
      )
    }

    // Use service role to bypass RLS
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Get current balance
    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('balance, total_earned')
      .eq('id', userId)
      .single()

    if (fetchError || !profile) {
      return NextResponse.json(
        { success: false, message: 'Profile not found', error: fetchError },
        { status: 404 }
      )
    }

    const newBalance = Number(profile.balance) + Number(addAmount)
    const newTotalEarned = Number(profile.total_earned) + Number(addAmount)

    // Update with service role (bypasses RLS)
    const { data: updated, error: updateError } = await supabase
      .from('profiles')
      .update({
        balance: newBalance,
        total_earned: newTotalEarned
      })
      .eq('id', userId)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json(
        { success: false, message: 'Update failed', error: updateError },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Balance updated',
      oldBalance: profile.balance,
      newBalance: updated.balance,
      addedAmount: addAmount
    })
  } catch (error: any) {
    console.error('Error fixing balance:', error)
    return NextResponse.json(
      { success: false, message: 'Internal error', error: error.message },
      { status: 500 }
    )
  }
}
