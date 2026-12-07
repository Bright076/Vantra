import { ProtectedRoute } from '@/lib/auth/protected-route'
import { getUser } from '@/lib/auth/get-user'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ReferralStatsCard } from '@/components/referral-stats-card'
import { DailyCheckinButton } from '@/components/daily-checkin-button'
import { BottomNav } from '@/components/bottom-nav'
import { NotificationBell } from '@/components/notification-bell'
import { WithdrawalNotifications } from '@/components/withdrawal-notifications'
import { 
  DollarSign, 
  Trophy, 
  Gift, 
  TrendingUp, 
  AlertCircle, 
  Wallet,
  Target,
  Calendar,
  Users,
  CheckCircle,
  ArrowUpRight,
  Zap,
  Clock,
  Award
} from 'lucide-react'
import Link from 'next/link'
import { formatNaira, config } from '@/lib/config'

export default async function DashboardPage() {
  const userData = await getUser()

  if (!userData) {
    redirect('/login')
  }

  const { user, profile } = userData

  // Redirect admins to admin dashboard
  if (profile.role === 'admin') {
    redirect('/admin')
  }

  const supabase = await createClient()

  // Get referral count
  const { data: referrals } = await supabase
    .from('referrals')
    .select('id, status')
    .eq('referrer_id', user.id)

  const referralCount = referrals?.length || 0
  const paidReferrals = referrals?.filter(r => r.status === 'paid').length || 0

  // Get completed tasks count
  const { data: completedTasks } = await supabase
    .from('task_completions')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'completed')

  const completedTasksCount = completedTasks?.length || 0

  // Get pending tasks (verifying)
  const { data: pendingTasks } = await supabase
    .from('task_completions')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'verifying')

  const pendingTasksCount = pendingTasks?.length || 0

  // Calculate progress to minimum withdrawal
  const withdrawalProgress = Math.min((profile.balance / config.MIN_WITHDRAWAL) * 100, 100)
  const needsMore = config.MIN_WITHDRAWAL - profile.balance

  return (
    <ProtectedRoute requiredRole="user">
      {/* Withdrawal Notifications */}
      <WithdrawalNotifications />
      
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-indigo-950 dark:to-purple-950 pb-20">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Header with Welcome Message */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
                Welcome back, {profile.username || 'User'}! 👋
              </h1>
              <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
                Here's your earning summary for today
              </p>
            </div>
            <NotificationBell />
          </div>

          {/* Bank Details Warning Banner */}
          {(!profile.bank_name || !profile.account_number) && (
            <Card className="mb-6 border-2 border-amber-400 bg-gradient-to-r from-amber-50 to-yellow-50 dark:border-amber-700 dark:from-amber-900/30 dark:to-yellow-900/30">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-amber-500 p-3 dark:bg-amber-600">
                    <AlertCircle className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-amber-900 dark:text-amber-100">
                      Complete Your Profile
                    </h3>
                    <p className="mt-2 text-amber-800 dark:text-amber-200">
                      Add your Nigerian bank account details to withdraw your earnings. It only takes 2 minutes!
                    </p>
                    <Link
                      href="/settings"
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-amber-700"
                    >
                      Add Bank Details Now
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left Column - Main Stats */}
            <div className="space-y-6 lg:col-span-2">
              {/* Balance - Large and Prominent */}
              <Card className="border-2 border-indigo-300 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 shadow-2xl">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-indigo-100">
                      Your Available Balance
                    </CardDescription>
                    <div className="rounded-full bg-white/20 p-3 backdrop-blur-sm">
                      <Wallet className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <CardTitle className="mt-4 text-6xl font-black text-white drop-shadow-lg">
                    {formatNaira(profile.balance || 0)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2 text-white/90">
                    <CheckCircle className="h-5 w-5" />
                    <span className="text-lg font-semibold">Ready for withdrawal</span>
                  </div>
                  
                  {/* Withdrawal Progress */}
                  <div className="space-y-2 rounded-lg bg-white/10 p-4 backdrop-blur-sm">
                    <div className="flex items-center justify-between text-sm text-white">
                      <span>Progress to minimum withdrawal</span>
                      <span className="font-semibold">{withdrawalProgress.toFixed(0)}%</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
                      <div 
                        className="h-full rounded-full bg-gradient-to-r from-green-400 to-emerald-400 transition-all duration-500"
                        style={{ width: `${withdrawalProgress}%` }}
                      />
                    </div>
                    {profile.balance < config.MIN_WITHDRAWAL ? (
                      <p className="text-xs text-white/80">
                        Earn {formatNaira(needsMore)} more to withdraw
                      </p>
                    ) : (
                      <p className="text-xs font-semibold text-green-200">
                        ✓ You can withdraw now!
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <Link href="/withdrawal">
                      <button className="w-full rounded-lg bg-white px-4 py-3 font-bold text-purple-600 shadow-lg hover:bg-gray-100">
                        Withdraw
                      </button>
                    </Link>
                    <Link href="/tasks">
                      <button className="w-full rounded-lg border-2 border-white/30 bg-white/10 px-4 py-3 font-bold text-white backdrop-blur-sm hover:bg-white/20">
                        Earn More
                      </button>
                    </Link>
                  </div>
                </CardContent>
              </Card>

              {/* Stats Grid */}
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Total Earned */}
                <Card className="border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:border-green-800 dark:from-green-950 dark:to-emerald-950">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-green-600 dark:text-green-400">
                          Total Earned
                        </p>
                        <p className="mt-2 text-3xl font-bold text-green-900 dark:text-green-100">
                          {formatNaira(profile.total_earned || 0)}
                        </p>
                        <p className="mt-1 text-xs text-green-700 dark:text-green-300">
                          Lifetime earnings
                        </p>
                      </div>
                      <div className="rounded-full bg-green-500 p-3 dark:bg-green-600">
                        <TrendingUp className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Tasks Completed */}
                <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50 dark:border-blue-800 dark:from-blue-950 dark:to-cyan-950">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                          Tasks Completed
                        </p>
                        <p className="mt-2 text-3xl font-bold text-blue-900 dark:text-blue-100">
                          {completedTasksCount}
                        </p>
                        <p className="mt-1 text-xs text-blue-700 dark:text-blue-300">
                          {pendingTasksCount} pending approval
                        </p>
                      </div>
                      <div className="rounded-full bg-blue-500 p-3 dark:bg-blue-600">
                        <Target className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Referrals */}
                <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 dark:border-purple-800 dark:from-purple-950 dark:to-pink-950">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-purple-600 dark:text-purple-400">
                          Referrals
                        </p>
                        <p className="mt-2 text-3xl font-bold text-purple-900 dark:text-purple-100">
                          {referralCount}
                        </p>
                        <p className="mt-1 text-xs text-purple-700 dark:text-purple-300">
                          {paidReferrals} paid • ₦{(paidReferrals * config.REFERRAL_REWARD).toLocaleString()} earned
                        </p>
                      </div>
                      <div className="rounded-full bg-purple-500 p-3 dark:bg-purple-600">
                        <Users className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Account Status */}
                <Card className="border-2 border-yellow-200 bg-gradient-to-br from-yellow-50 to-amber-50 dark:border-yellow-800 dark:from-yellow-950 dark:to-amber-950">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">
                          Account Status
                        </p>
                        <p className="mt-2 text-2xl font-bold text-yellow-900 dark:text-yellow-100">
                          Verified
                        </p>
                        <p className="mt-1 text-xs text-yellow-700 dark:text-yellow-300">
                          {profile.bank_name ? 'Bank linked' : 'Add bank details'}
                        </p>
                      </div>
                      <div className="rounded-full bg-yellow-500 p-3 dark:bg-yellow-600">
                        <Award className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Daily Check-in Card */}
              <Card className="border-2 border-green-300 bg-gradient-to-r from-green-50 to-emerald-50 dark:border-green-700 dark:from-green-900/30 dark:to-emerald-900/30">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-green-500 p-3 dark:bg-green-600">
                      <Gift className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl">Daily Check-in Bonus</CardTitle>
                      <CardDescription className="text-base">
                        Check in every 24 hours to earn {formatNaira(config.DAILY_CHECKIN_REWARD)}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <DailyCheckinButton lastCheckinAt={profile.last_checkin_at || null} />
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-yellow-500" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Link href="/tasks">
                      <button className="flex w-full items-center gap-3 rounded-lg border-2 border-blue-200 bg-blue-50 p-4 text-left hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-900/20 dark:hover:bg-blue-900/40">
                        <Target className="h-8 w-8 text-blue-600" />
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">Browse Tasks</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">Watch ads & earn</p>
                        </div>
                      </button>
                    </Link>

                    <Link href="/referrals">
                      <button className="flex w-full items-center gap-3 rounded-lg border-2 border-purple-200 bg-purple-50 p-4 text-left hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-900/20 dark:hover:bg-purple-900/40">
                        <Users className="h-8 w-8 text-purple-600" />
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">Invite Friends</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">Earn ₦1,000 each</p>
                        </div>
                      </button>
                    </Link>

                    <Link href="/leaderboard">
                      <button className="flex w-full items-center gap-3 rounded-lg border-2 border-yellow-200 bg-yellow-50 p-4 text-left hover:bg-yellow-100 dark:border-yellow-800 dark:bg-yellow-900/20 dark:hover:bg-yellow-900/40">
                        <Trophy className="h-8 w-8 text-yellow-600" />
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">Leaderboard</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">Check your rank</p>
                        </div>
                      </button>
                    </Link>

                    <Link href="/withdrawal">
                      <button className="flex w-full items-center gap-3 rounded-lg border-2 border-green-200 bg-green-50 p-4 text-left hover:bg-green-100 dark:border-green-800 dark:bg-green-900/20 dark:hover:bg-green-900/40">
                        <Wallet className="h-8 w-8 text-green-600" />
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">Withdraw</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">Min. ₦50,000</p>
                        </div>
                      </button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Referral Stats */}
              <ReferralStatsCard referralCode={profile.referral_code} referralCount={referralCount} />

              {/* Earning Opportunities */}
              <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 dark:border-indigo-800 dark:from-indigo-900/30 dark:to-purple-900/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-indigo-600" />
                    Ways to Earn
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3 rounded-lg bg-white p-3 dark:bg-gray-800">
                    <div className="rounded-full bg-indigo-100 p-2 dark:bg-indigo-900">
                      <Target className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 dark:text-white">Watch Ads</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Instant rewards
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg bg-white p-3 dark:bg-gray-800">
                    <div className="rounded-full bg-blue-100 p-2 dark:bg-blue-900">
                      <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 dark:text-white">Social Tasks</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        WhatsApp, Twitter posts
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg bg-white p-3 dark:bg-gray-800">
                    <div className="rounded-full bg-green-100 p-2 dark:bg-green-900">
                      <Gift className="h-4 w-4 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 dark:text-white">Daily Check-in</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {formatNaira(config.DAILY_CHECKIN_REWARD)} every 24h
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg bg-white p-3 dark:bg-gray-800">
                    <div className="rounded-full bg-purple-100 p-2 dark:bg-purple-900">
                      <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 dark:text-white">Referrals</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {formatNaira(config.REFERRAL_REWARD)} per friend
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Activity</CardTitle>
                    <Clock className="h-5 w-5 text-gray-400" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {completedTasksCount} tasks completed
                      </p>
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-purple-600" />
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {referralCount} friends referred
                      </p>
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {formatNaira(profile.total_earned || 0)} earned
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
      <BottomNav />
    </ProtectedRoute>
  )
}
