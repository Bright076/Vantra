'use server'

import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { revalidatePath } from 'next/cache'
import { processReferralPayout } from './referral-payout'

interface TaskActionResult {
  success: boolean
  message?: string
  completionId?: string
}

/**
 * NEW TASK SYSTEM:
 * - Ad tasks: Reward immediately
 * - Social tasks: Mark as pending for 2 minutes (allow redo), then auto-credit reward and hide task
 */
export async function startTask(taskId: string): Promise<TaskActionResult> {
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

    // Check if user already has a completion for this task
    const { data: existingCompletion } = await supabase
      .from('task_completions')
      .select('id, status, started_at')
      .eq('task_id', taskId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (existingCompletion) {
      // If task is completed, don't allow redo
      if (existingCompletion.status === 'completed') {
        return { success: false, message: 'You have already completed this task' }
      }
      
      // If task is pending (social task within 2 minutes), allow redo by deleting it
      if (existingCompletion.status === 'pending') {
        const { error: deleteError } = await supabase
          .from('task_completions')
          .delete()
          .eq('id', existingCompletion.id)
          .eq('user_id', user.id)
        
        if (deleteError) {
          console.error('Error deleting pending task:', deleteError)
          return { success: false, message: 'Failed to reset task. Please try again.' }
        }
      }
    }

    // Get task details
    const { data: task, error: taskError } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', taskId)
      .eq('is_active', true)
      .single()

    if (taskError || !task) {
      return { success: false, message: 'Task not found' }
    }

    // AD TASKS: Create as completed immediately and credit reward
    if (task.type === 'ad') {
      // Get user's current balance
      const { data: profile } = await supabase
        .from('profiles')
        .select('balance, total_earned')
        .eq('id', user.id)
        .single()

      if (!profile) {
        return { success: false, message: 'Profile not found' }
      }

      const rewardAmount = task.reward_amount
      const newBalance = profile.balance + rewardAmount
      const newTotalEarned = profile.total_earned + rewardAmount

      // Create task completion as completed immediately
      const { data: completion, error: completionError } = await supabase
        .from('task_completions')
        .insert({
          task_id: taskId,
          user_id: user.id,
          status: 'completed',
          started_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
          reward_credited: true,
        })
        .select()
        .single()

      if (completionError) {
        console.error('Error creating task completion:', completionError)
        return { success: false, message: 'Failed to complete task' }
      }

      // Update profile with new balance (use service client to bypass RLS)
      const serviceClient = getServiceClient()
      await serviceClient
        .from('profiles')
        .update({
          balance: newBalance,
          total_earned: newTotalEarned,
        })
        .eq('id', user.id)

      // Create transaction ledger entry
      try {
        await supabase.from('transactions').insert({
          user_id: user.id,
          type: 'task_reward',
          amount: rewardAmount,
          balance_after: newBalance,
          reference_id: completion.id,
          description: `Reward for ad task: ${task.title}`,
        })
      } catch (txError) {
        console.error('Failed to create transaction ledger:', txError)
      }

      // Check and process referral payout
      await checkAndProcessReferral(user.id)

      revalidatePath('/tasks')
      revalidatePath('/dashboard')

      return {
        success: true,
        message: 'Task completed! Reward credited immediately.',
        completionId: completion.id,
      }
    }

    // SOCIAL TASKS: Mark as completed immediately (no waiting)
    // Get user's current balance
    const { data: profile } = await supabase
      .from('profiles')
      .select('balance, total_earned')
      .eq('id', user.id)
      .single()

    if (!profile) {
      return { success: false, message: 'Profile not found' }
    }

    const rewardAmount = task.reward_amount
    const newBalance = profile.balance + rewardAmount
    const newTotalEarned = profile.total_earned + rewardAmount

    // Create task completion as completed immediately
    const { data: completion, error: completionError } = await supabase
      .from('task_completions')
      .insert({
        task_id: taskId,
        user_id: user.id,
        status: 'completed',
        started_at: new Date().toISOString(),
        completed_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (completionError) {
      console.error('Error creating task completion:', completionError)
      return { success: false, message: 'Failed to complete task' }
    }

    // Update profile with new balance (use service client)
    const serviceClient = getServiceClient()
    await serviceClient
      .from('profiles')
      .update({
        balance: newBalance,
        total_earned: newTotalEarned,
      })
      .eq('id', user.id)

    // Create transaction ledger entry
    try {
      await supabase.from('transactions').insert({
        user_id: user.id,
        type: 'task_reward',
        amount: rewardAmount,
        balance_after: newBalance,
        reference_id: completion.id,
        description: `Reward for social task: ${task.title}`,
      })
    } catch (txError) {
      console.error('Failed to create transaction ledger:', txError)
    }

    // Check and process referral payout
    await checkAndProcessReferral(user.id)

    revalidatePath('/tasks')

    return {
      success: true,
      message: 'Task completed! Reward credited.',
      completionId: completion.id,
    }
  } catch (error) {
    console.error('Error starting task:', error)
    return { success: false, message: 'An error occurred' }
  }
}

/**
 * Complete a social task after 2-minute pending period
 * Called by the API route
 */
export async function completePendingTask(completionId: string): Promise<TaskActionResult> {
  const supabase = await createClient()

  try {
    // Get completion details
    const { data: completion, error: completionError } = await supabase
      .from('task_completions')
      .select('*, tasks(*)')
      .eq('id', completionId)
      .single()

    if (completionError || !completion) {
      return { success: false, message: 'Completion not found' }
    }

    // Check if already completed
    if (completion.status === 'completed' || completion.reward_credited === true) {
      return { success: true, message: 'Task already completed' }
    }

    // Check if 2 minutes have passed
    const startTime = new Date(completion.started_at).getTime()
    const now = Date.now()
    const elapsedMinutes = (now - startTime) / (1000 * 60)

    if (elapsedMinutes < 2) {
      return { success: false, message: '2-minute pending period not complete' }
    }

    // Mark as completed FIRST (atomic update to prevent race conditions)
    const { error: updateError } = await supabase
      .from('task_completions')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        reward_credited: true,
      })
      .eq('id', completionId)
      .eq('status', 'pending') // Only update if still pending

    if (updateError) {
      console.error('Task already completed or update failed:', updateError)
      return { success: true, message: 'Task already completed' }
    }

    // Get user's current balance
    const { data: profile } = await supabase
      .from('profiles')
      .select('balance, total_earned')
      .eq('id', completion.user_id)
      .single()

    if (!profile) {
      return { success: false, message: 'Profile not found' }
    }

    const rewardAmount = completion.tasks.reward_amount
    const newBalance = profile.balance + rewardAmount
    const newTotalEarned = profile.total_earned + rewardAmount

    // Update profile with new balance (use service client to bypass RLS)
    const serviceClient = getServiceClient()
    await serviceClient
      .from('profiles')
      .update({
        balance: newBalance,
        total_earned: newTotalEarned,
      })
      .eq('id', completion.user_id)

    // Create transaction ledger entry
    try {
      await supabase.from('transactions').insert({
        user_id: completion.user_id,
        type: 'task_reward',
        amount: rewardAmount,
        balance_after: newBalance,
        reference_id: completion.id,
        description: `Reward for social task: ${completion.tasks.title}`,
      })
    } catch (txError) {
      console.error('Failed to create transaction ledger:', txError)
    }

    // Check and process referral payout
    await checkAndProcessReferral(completion.user_id)

    revalidatePath('/tasks')
    revalidatePath('/dashboard')

    return { success: true, message: 'Task completed and reward credited' }
  } catch (error) {
    console.error('Error completing pending task:', error)
    return { success: false, message: 'An error occurred' }
  }
}

/**
 * Check if this is the user's first completed task and process referral payout if applicable
 */
async function checkAndProcessReferral(userId: string) {
  try {
    // Process referral payout (function checks if requirements are met)
    await processReferralPayout(userId)
  } catch (error) {
    console.error('Error in checkAndProcessReferral:', error)
  }
}
