import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { completePendingTask } from '@/lib/actions/task-actions'

/**
 * API route to check and complete expired pending tasks
 * Social tasks have a 2-minute pending period before reward is credited
 * This runs on page loads to ensure tasks complete even if user closes page
 */
export async function GET() {
  try {
    const supabase = await createClient()

    // Get all pending tasks (social tasks waiting for 2-minute period)
    const { data: pendingTasks, error } = await supabase
      .from('task_completions')
      .select('id, started_at, user_id')
      .eq('status', 'pending')

    if (error) {
      console.error('Error fetching pending tasks:', error)
      return NextResponse.json({ success: false, error: error.message })
    }

    const now = Date.now()
    const completedTasks: string[] = []
    const failedTasks: string[] = []

    // Check each pending task
    for (const task of pendingTasks || []) {
      const startTime = new Date(task.started_at).getTime()
      const elapsedMinutes = (now - startTime) / (1000 * 60)

      // If 2 minutes have passed, complete it and credit reward
      if (elapsedMinutes >= 2) {
        const result = await completePendingTask(task.id)
        if (result.success) {
          completedTasks.push(task.id)
        } else {
          failedTasks.push(task.id)
        }
      }
    }

    return NextResponse.json({
      success: true,
      completed: completedTasks.length,
      failed: failedTasks.length,
      completedTasks,
      failedTasks,
    })
  } catch (error) {
    console.error('Error in check-expired:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
