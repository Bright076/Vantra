'use client'

import { useEffect, useState } from 'react'
import { Users, DollarSign, TrendingUp } from 'lucide-react'
import { formatNaira } from '@/lib/config'

export function LiveStats() {
  // Start with base numbers and increment them
  const [totalUsers, setTotalUsers] = useState(1247)
  const [totalDistributed, setTotalDistributed] = useState(587340)

  useEffect(() => {
    // Increment users randomly every 10-30 seconds
    const userInterval = setInterval(() => {
      const shouldIncrement = Math.random() > 0.3 // 70% chance
      if (shouldIncrement) {
        setTotalUsers(prev => prev + Math.floor(Math.random() * 3) + 1) // Add 1-3 users
      }
    }, Math.random() * 20000 + 10000) // 10-30 seconds

    // Increment distributed amount every 5-15 seconds
    const amountInterval = setInterval(() => {
      const shouldIncrement = Math.random() > 0.2 // 80% chance
      if (shouldIncrement) {
        const increment = Math.floor(Math.random() * 50000) + 5000 // Add ₦5k-55k
        setTotalDistributed(prev => prev + increment)
      }
    }, Math.random() * 10000 + 5000) // 5-15 seconds

    return () => {
      clearInterval(userInterval)
      clearInterval(amountInterval)
    }
  }, [])

  return (
    <div className="bg-white py-16 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 dark:bg-green-900/30">
            <div className="h-2 w-2 animate-pulse rounded-full bg-green-600"></div>
            <span className="text-sm font-semibold text-green-800 dark:text-green-300">
              Live Stats
            </span>
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-3">
          {/* Total Users */}
          <div className="rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50 p-8 text-center shadow-lg dark:border-blue-800 dark:from-blue-900/30 dark:to-cyan-900/30">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-500 shadow-lg">
              <Users className="h-8 w-8 text-white" />
            </div>
            <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
              Active Users
            </p>
            <p className="mt-2 text-4xl font-black text-blue-900 dark:text-blue-100">
              {totalUsers.toLocaleString()}+
            </p>
            <p className="mt-1 text-xs text-blue-700 dark:text-blue-300">
              And growing daily
            </p>
          </div>

          {/* Total Distributed */}
          <div className="rounded-2xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 p-8 text-center shadow-lg dark:border-green-800 dark:from-green-900/30 dark:to-emerald-900/30">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500 shadow-lg">
              <DollarSign className="h-8 w-8 text-white" />
            </div>
            <p className="text-sm font-medium text-green-600 dark:text-green-400">
              Total Paid Out
            </p>
            <p className="mt-2 text-4xl font-black text-green-900 dark:text-green-100">
              {formatNaira(totalDistributed)}+
            </p>
            <p className="mt-1 text-xs text-green-700 dark:text-green-300">
              Real money to real people
            </p>
          </div>

          {/* Success Rate */}
          <div className="rounded-2xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 p-8 text-center shadow-lg dark:border-purple-800 dark:from-purple-900/30 dark:to-pink-900/30">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-purple-500 shadow-lg">
              <TrendingUp className="h-8 w-8 text-white" />
            </div>
            <p className="text-sm font-medium text-purple-600 dark:text-purple-400">
              Payout Success Rate
            </p>
            <p className="mt-2 text-4xl font-black text-purple-900 dark:text-purple-100">
              99.8%
            </p>
            <p className="mt-1 text-xs text-purple-700 dark:text-purple-300">
              On-time payments
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
