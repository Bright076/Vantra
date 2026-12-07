'use client'

import { useState, useEffect } from 'react'
import { Task, TaskCompletion } from '@/lib/types/database'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { Toast } from './ui/toast'
import { DollarSign, Trophy, Clock, CheckCircle2, AlertCircle } from 'lucide-react'
import { TaskConfirmationModal } from './task-confirmation-modal'
import { startTask } from '@/lib/actions/task-actions'
import { useRouter } from 'next/navigation'
import { formatNaira } from '@/lib/config'

interface TaskCardProps {
  task: Task
  completion?: TaskCompletion
}

export function TaskCard({ task, completion }: TaskCardProps) {
  const router = useRouter()
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showToast, setShowToast] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null)

  // Calculate time remaining for pending social tasks (2 minutes)
  useEffect(() => {
    if (completion?.status === 'pending' && task.type === 'social') {
      const startTime = new Date(completion.started_at).getTime()
      const endTime = startTime + 2 * 60 * 1000 // 2 minutes

      const updateTimer = () => {
        const now = Date.now()
        const remaining = Math.max(0, endTime - now)
        setTimeRemaining(remaining)

        // If time is up, refresh page to show reward credited and task removed
        if (remaining === 0) {
          setTimeout(() => {
            router.refresh()
          }, 1000)
        }
      }

      updateTimer()
      const interval = setInterval(updateTimer, 1000)

      return () => clearInterval(interval)
    }
  }, [completion?.id, completion?.status, completion?.started_at, task.type, router])

  const handlePerformTask = async () => {
    if (loading) return
    
    setLoading(true)
    try {
      // Inject ad script for ad-type tasks
      if (task.type === 'ad' && task.ad_network_slot) {
        const scriptContainer = document.createElement('div')
        scriptContainer.innerHTML = task.ad_network_slot
        
        const scripts = scriptContainer.getElementsByTagName('script')
        for (let i = 0; i < scripts.length; i++) {
          const oldScript = scripts[i]
          const newScript = document.createElement('script')
          
          Array.from(oldScript.attributes).forEach(attr => {
            newScript.setAttribute(attr.name, attr.value)
          })
          
          if (oldScript.src) {
            newScript.src = oldScript.src
          } else {
            newScript.textContent = oldScript.textContent
          }
          
          document.body.appendChild(newScript)
          
          setTimeout(() => {
            if (newScript.parentNode) {
              newScript.parentNode.removeChild(newScript)
            }
          }, 5000)
        }
      }
      
      // Start the task
      const result = await startTask(task.id)
      
      if (result.success) {
        // Show success toast for ad tasks (instant completion)
        if (task.type === 'ad') {
          setShowToast(true)
        }
        
        // Open task link in new tab (if link exists)
        if (task.link) {
          window.open(task.link, '_blank', 'noopener,noreferrer')
        }
        
        // Refresh to show updated state
        setTimeout(() => {
          router.refresh()
        }, task.type === 'ad' ? 1500 : 500)
      } else {
        alert(result.message || 'Failed to start task')
      }
    } catch (error) {
      console.error('Error starting task:', error)
      alert('An error occurred. Please try again.')
    } finally {
      setLoading(false)
      setShowModal(false)
    }
  }

  const getStatusBadge = () => {
    if (!completion) return null

    // Completed tasks
    if (completion.status === 'completed') {
      return (
        <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
          <CheckCircle2 className="mr-1 h-3 w-3" />
          Completed
        </Badge>
      )
    }

    // Pending social tasks (2 minutes waiting period)
    if (completion.status === 'pending' && task.type === 'social') {
      return (
        <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
          <Clock className="mr-1 h-3 w-3" />
          Pending
        </Badge>
      )
    }

    return null
  }

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const isCompleted = completion?.status === 'completed'
  const isPending = completion?.status === 'pending' && task.type === 'social'

  return (
    <>
      <Card className="flex flex-col">
        <CardHeader>
          <div className="flex items-start justify-between">
            <CardTitle className="text-lg">{task.title}</CardTitle>
            {getStatusBadge()}
          </div>
          {task.description && (
            <CardDescription className="line-clamp-2">{task.description}</CardDescription>
          )}
        </CardHeader>

        <CardContent className="flex-1 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-full bg-green-100 p-1.5 dark:bg-green-900">
                <DollarSign className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Reward</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {formatNaira(task.reward_amount)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="rounded-full bg-yellow-100 p-1.5 dark:bg-yellow-900">
                <Trophy className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Type</p>
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  {task.type === 'ad' ? 'Ad Task' : 'Social Task'}
                </p>
              </div>
            </div>
          </div>

          {/* Pending period with 2-minute countdown */}
          {isPending && timeRemaining !== null && (
            <div className="rounded-lg bg-yellow-50 p-3 dark:bg-yellow-900/20">
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                <div className="flex-1">
                  <p className="font-medium text-yellow-900 dark:text-yellow-100">
                    Waiting for verification
                  </p>
                  <p className="text-xs text-yellow-700 dark:text-yellow-300">
                    {timeRemaining > 0 
                      ? `Reward in ${formatTime(timeRemaining)}` 
                      : 'Processing reward...'}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-xs text-yellow-700 dark:text-yellow-300">
                You can redo the task if you forgot to complete it.
              </p>
            </div>
          )}
        </CardContent>

        <CardFooter>
          <Button
            onClick={() => setShowModal(true)}
            disabled={isCompleted || loading}
            className="w-full"
            variant={isCompleted ? 'outline' : isPending ? 'secondary' : 'default'}
          >
            {loading ? (
              'Loading...'
            ) : isCompleted ? (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Completed
              </>
            ) : isPending ? (
              'Redo Task'
            ) : (
              'Perform Task'
            )}
          </Button>
        </CardFooter>
      </Card>

      <TaskConfirmationModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onConfirm={handlePerformTask}
        taskType={task.type}
      />

      {/* Toast for ad tasks when completed */}
      {showToast && (
        <Toast
          title="Task Completed!"
          description="Your reward has been added to your balance."
          variant="success"
          onClose={() => setShowToast(false)}
        />
      )}
    </>
  )
}
