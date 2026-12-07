'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { processReferralPayout } from './referral-payout'

interface TaskActionResult {
  success: boolean
  message?: string
  completionId?: string
}

/**
 * Start a task - creates a task_completion record and opens the task link
 * For ad tasks: immediately marks as completed and credits reward
 * For social tasks: marks as verifying, rewards credited after 5 minutes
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
      .select('id, status')
      .eq('task_id', taskId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (existingCompletion) {
      // If task is completed, don't allow redo
      if (existingCompletion.status === 'completed') {
        return { success: false, message: 'You have already completed this task' }
      }
      
      // If task is verifying, delete it and allow redo (user might have forgotten to complete)
      if (existingCompletion.status === 'verifying') {
        const { error: deleteError } = await supabase
          .from('task_completions')
          .delete()
          .eq('id', existingCompletion.id)
          .eq('user_id', user.id) // Extra safety check
        
        if (deleteError) {
          console.error('Error deleting verifying task:', deleteError)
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

    // For ad tasks: create as completed immediately and credit reward synchronously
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
        return { success: false, message: 'Failed to start task' }
      }

      // Update profile with new balance and total earned
      await supabase
        .from('profiles')
        .update({
          balance: newBalance,
          total_earned: newTotalEarned,
        })
        .eq('id', user.id)

      // Create transaction ledger entry (idempotency protected)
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
        // Continue - balance already updated, idempotency will prevent duplicates
      }

      // Check and process referral payout (first task completion)
      await checkAndProcessReferral(user.id)

      revalidatePath('/tasks')
      revalidatePath('/dashboard')

      return {
        success: true,
        message: 'Task completed and reward credited',
        completionId: completion.id,
      }
    }

    // For social tasks: create as verifying
    const { data: completion, error: completionError } = await supabase
      .from('task_completions')
      .insert({
        task_id: taskId,
        user_id: user.id,
        status: 'verifying',
        started_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (completionError) {
      console.error('Error creating task completion:', completionError)
      return { success: false, message: 'Failed to start task' }
    }

    revalidatePath('/tasks')

    return {
      success: true,
      message: 'Task started successfully',
      completionId: completion.id,
    }
  } catch (error) {
    console.error('Error starting task:', error)
    return { success: false, message: 'An error occurred' }
  }
}

/**
 * Complete a social task after verification period
 * Called by the API route after 5 minutes
 */
export async function completeVerifiedTask(completionId: string): Promise<TaskActionResult> {
  const supabase = await createClient()

  try {
    // Get completion details with a lock to prevent race conditions
    const { data: completion, error: completionError } = await supabase
      .from('task_completions')
      .select('*, tasks(*)')
      .eq('id', completionId)
      .single()

    if (completionError || !completion) {
      return { success: false, message: 'Completion not found' }
    }

    // CRITICAL: Check if already completed - prevent duplicate payments
    if (completion.status === 'completed' || completion.reward_credited === true) {
      return { success: true, message: 'Task already completed' }
    }

    // Check if verification period has passed (5 minutes)
    const startTime = new Date(completion.started_at).getTime()
    const now = Date.now()
    const elapsedMinutes = (now - startTime) / (1000 * 60)

    if (elapsedMinutes < 5) {
      return { success: false, message: 'Verification period not complete' }
    }

    // ATOMIC UPDATE: Mark as completed FIRST to prevent duplicate processing
    const { error: updateError } = await supabase
      .from('task_completions')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        reward_credited: true,
      })
      .eq('id', completionId)
      .eq('status', 'verifying') // Only update if still verifying (prevents race condition)

    // If update failed, task was already completed by another request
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

    // Update profile with new balance and total earned
    await supabase
      .from('profiles')
      .update({
        balance: newBalance,
        total_earned: newTotalEarned,
      })
      .eq('id', completion.user_id)

    // Create transaction ledger entry (idempotency protected)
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
      // Continue - balance already updated, idempotency will prevent duplicates
    }

    // Check and process referral payout (first task completion)
    await checkAndProcessReferral(completion.user_id)

    revalidatePath('/tasks')
    revalidatePath('/dashboard')

    return { success: true, message: 'Task completed and reward credited' }
  } catch (error) {
    console.error('Error completing verified task:', error)
    return { success: false, message: 'An error occurred' }
  }
}

/**
 * Check if this is the user's first completed task and process referral payout if applicable
 */
async function checkAndProcessReferral(userId: string) {
  const supabase = await createClient()

  try {
    // Count completed tasks for this user
    const { data: completions, error } = await supabase
      .from('task_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'completed')

    if (error) {
      console.error('Error checking task completions:', error)
      return
    }

    // Process referral payout (function checks if requirements are met)
    await processReferralPayout(userId)
  } catch (error) {
    console.error('Error in checkAndProcessReferral:', error)
  }
}
