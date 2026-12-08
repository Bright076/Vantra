'use server'

import { createClient } from '@/lib/supabase/server'
import { completePendingTask } from './task-actions'

/**
 * Server action to check and complete expired pending tasks
 * Can be called from client components
 */
export async function checkExpiredTasks() {
  try {
    const supabase = await createClient()

    // Get all pending tasks
    const { data: pendingTasks, error } = await supabase
      .from('task_completions')
      .select('id, started_at, user_id')
      .eq('status', 'pending')

    if (error) {
      console.error('Error fetching pending tasks:', error)
      return { success: false, error: error.message }
    }

    const now = Date.now()
    const completedTasks: string[] = []
    const failedTasks: string[] = []

    // Check each pending task
    for (const task of pendingTasks || []) {
      const startTime = new Date(task.started_at).getTime()
      const elapsedMinutes = (now - startTime) / (1000 * 60)

      // If 2 minutes have passed, complete it
      if (elapsedMinutes >= 2) {
        const result = await completePendingTask(task.id)
        if (result.success) {
          completedTasks.push(task.id)
        } else {
          failedTasks.push(task.id)
        }
      }
    }

    return {
      success: true,
      completed: completedTasks.length,
      failed: failedTasks.length,
      completedTasks,
      failedTasks,
    }
  } catch (error) {
    console.error('Error in checkExpiredTasks:', error)
    return { success: false, error: 'Internal server error' }
  }
}
