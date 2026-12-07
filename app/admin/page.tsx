'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { LogoutButton } from '@/components/logout-button'
import Link from 'next/link'
import { ListTodo, Calendar, Users, DollarSign, Bell, Trophy, Clock } from 'lucide-react'
import { getWithdrawalDate, updateWithdrawalDate } from '@/lib/actions/withdrawal-date-actions'

export default function AdminPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [withdrawalDate, setWithdrawalDate] = useState('')
  const [newDate, setNewDate] = useState('')
  const [updating, setUpdating] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    checkAuth()
    fetchWithdrawalDate()
  }, [])

  const checkAuth = async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      router.push('/dashboard')
    }

    setLoading(false)
  }

  const fetchWithdrawalDate = async () => {
    const date = await getWithdrawalDate()
    if (date) {
      setWithdrawalDate(date)
      // Set default for input (format for datetime-local input)
      const dateObj = new Date(date)
      const formatted = dateObj.toISOString().slice(0, 16)
      setNewDate(formatted)
    }
  }

  const handleUpdateDate = async () => {
    if (!newDate) {
      setMessage({ type: 'error', text: 'Please select a date' })
      return
    }

    setUpdating(true)
    setMessage(null)

    const result = await updateWithdrawalDate(newDate)

    if (result.success) {
      setMessage({ type: 'success', text: result.message })
      setWithdrawalDate(newDate)
      setTimeout(() => setMessage(null), 3000)
    } else {
      setMessage({ type: 'error', text: result.message })
    }

    setUpdating(false)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-gray-600 dark:text-gray-400">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Manage tasks, withdrawals, and users
            </p>
          </div>
          <LogoutButton />
        </div>

        {/* Withdrawal Date Setting */}
        <Card className="mb-8 border-2 border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50 dark:border-indigo-800 dark:from-indigo-900/30 dark:to-purple-900/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              Set Next Withdrawal Date
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Set the date when the next withdrawal processing will happen. Users will see this as a countdown on their withdrawal page.
            </p>

            {withdrawalDate && (
              <div className="rounded-lg bg-white p-4 dark:bg-gray-800">
                <p className="text-sm text-gray-600 dark:text-gray-400">Current withdrawal date:</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">
                  {new Date(withdrawalDate).toLocaleString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                New Withdrawal Date
              </label>
              <div className="mt-2 flex gap-3">
                <input
                  type="datetime-local"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="block flex-1 rounded-lg border-0 px-4 py-3 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-indigo-600 dark:bg-gray-800 dark:text-white dark:ring-gray-700"
                />
                <Button
                  onClick={handleUpdateDate}
                  disabled={updating}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  {updating ? 'Updating...' : 'Update Date'}
                </Button>
              </div>
            </div>

            {message && (
              <div
                className={`rounded-lg p-4 ${
                  message.type === 'success'
                    ? 'bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-200'
                    : 'bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-200'
                }`}
              >
                {message.text}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Admin Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/admin/tasks">
            <Card className="cursor-pointer transition-all hover:scale-105 hover:shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-purple-100 p-3 dark:bg-purple-900">
                    <ListTodo className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <CardTitle>Task Management</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Create, edit, and delete tasks for users
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/withdrawals">
            <Card className="cursor-pointer transition-all hover:scale-105 hover:shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-green-100 p-3 dark:bg-green-900">
                    <DollarSign className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                  <CardTitle>Withdrawals</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Process withdrawal requests and manage payouts
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/users">
            <Card className="cursor-pointer transition-all hover:scale-105 hover:shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-blue-100 p-3 dark:bg-blue-900">
                    <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <CardTitle>User Management</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  View and manage user accounts
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/notifications">
            <Card className="cursor-pointer transition-all hover:scale-105 hover:shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-orange-100 p-3 dark:bg-orange-900">
                    <Bell className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <CardTitle>Notifications</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Send notifications to users
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/leaderboard">
            <Card className="cursor-pointer transition-all hover:scale-105 hover:shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-yellow-100 p-3 dark:bg-yellow-900">
                    <Trophy className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <CardTitle>Leaderboard</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  View top performers and rankings
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  )
}
