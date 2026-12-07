import Link from 'next/link'
import { 
  Wallet, 
  Target, 
  Users, 
  Gift, 
  TrendingUp, 
  Shield, 
  Zap,
  CheckCircle,
  ArrowRight,
  DollarSign,
  Clock,
  Award,
  Smartphone,
  Share2
} from 'lucide-react'
import { config, formatNaira } from '@/lib/config'
import { LiveStats } from '@/components/live-stats'
import { WithdrawalNotifications } from '@/components/withdrawal-notifications'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      {/* Withdrawal Notifications */}
      <WithdrawalNotifications />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600">
        <div className="absolute inset-0 bg-grid-white/10" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <div className="text-center">
            {/* Badge */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm">
              <Zap className="h-4 w-4 text-yellow-300" />
              100% Legitimate • Real Payouts
            </div>

            {/* Main Headline */}
            <h1 className="mb-6 text-5xl font-black leading-tight text-white sm:text-6xl lg:text-7xl">
              Earn Real Naira
              <br />
              <span className="bg-gradient-to-r from-yellow-200 to-yellow-400 bg-clip-text text-transparent">
                By Completing Tasks
              </span>
            </h1>

            <p className="mx-auto mb-10 max-w-2xl text-xl text-indigo-100">
              Watch ads, post on WhatsApp, complete social media tasks and earn money daily. 
              Withdraw directly to your Nigerian bank account.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/signup">
                <button className="group flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-lg font-bold text-purple-600 shadow-2xl transition-all hover:scale-105 hover:bg-gray-100">
                  Start Earning Now
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </button>
              </Link>
              <Link href="/login">
                <button className="rounded-xl border-2 border-white/30 bg-white/10 px-8 py-4 text-lg font-bold text-white backdrop-blur-sm transition-all hover:bg-white/20">
                  Sign In
                </button>
              </Link>
            </div>

            {/* Trust Indicators */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-8 text-white/80">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-300" />
                <span>Free to Join</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-300" />
                <span>No Investment</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-300" />
                <span>Instant Payments</span>
              </div>
            </div>
          </div>
        </div>

        {/* Wave Divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg className="w-full" viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 0L60 10C120 20 240 40 360 46.7C480 53 600 47 720 43.3C840 40 960 40 1080 46.7C1200 53 1320 67 1380 73.3L1440 80V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0V0Z" fill="currentColor" className="text-white dark:text-gray-900"/>
          </svg>
        </div>
      </section>

      {/* Welcome Bonus Highlight */}
      <section className="bg-gradient-to-r from-green-50 to-emerald-50 py-12 dark:from-green-950 dark:to-emerald-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-6 rounded-2xl border-2 border-green-300 bg-white p-8 shadow-xl dark:border-green-700 dark:bg-gray-800 md:flex-row">
            <div className="flex items-center gap-4">
              <div className="rounded-full bg-green-500 p-4">
                <Gift className="h-10 w-10 text-white" />
              </div>
              <div>
                <h3 className="text-3xl font-black text-gray-900 dark:text-white">
                  {formatNaira(config.WELCOME_BONUS)} Welcome Bonus!
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Sign up today and start with real money in your account
                </p>
              </div>
            </div>
            <Link href="/signup">
              <button className="whitespace-nowrap rounded-xl bg-green-600 px-8 py-4 font-bold text-white hover:bg-green-700">
                Claim Your Bonus →
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Live Stats Section */}
      <LiveStats />

      {/* How It Works */}
      <section className="bg-white py-20 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-black text-gray-900 dark:text-white">
              How It Works
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-400">
              Start earning in 3 simple steps
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {/* Step 1 */}
            <div className="relative rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 p-8 text-center dark:border-indigo-800 dark:from-indigo-900/30 dark:to-purple-900/30">
              <div className="absolute -top-6 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-indigo-600 text-xl font-black text-white">
                1
              </div>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600">
                <Users className="h-8 w-8 text-white" />
              </div>
              <h3 className="mb-3 text-xl font-bold text-gray-900 dark:text-white">
                Create Free Account
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Sign up with your email and get instant {formatNaira(config.WELCOME_BONUS)} bonus
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50 p-8 text-center dark:border-blue-800 dark:from-blue-900/30 dark:to-cyan-900/30">
              <div className="absolute -top-6 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-blue-600 text-xl font-black text-white">
                2
              </div>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-600">
                <Target className="h-8 w-8 text-white" />
              </div>
              <h3 className="mb-3 text-xl font-bold text-gray-900 dark:text-white">
                Complete Tasks
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Watch ads, post on WhatsApp, like posts, share content and earn Naira instantly
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative rounded-2xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 p-8 text-center dark:border-green-800 dark:from-green-900/30 dark:to-emerald-900/30">
              <div className="absolute -top-6 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-green-600 text-xl font-black text-white">
                3
              </div>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-600">
                <Wallet className="h-8 w-8 text-white" />
              </div>
              <h3 className="mb-3 text-xl font-bold text-gray-900 dark:text-white">
                Withdraw to Bank
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Transfer earnings directly to your Nigerian bank account (Min. {formatNaira(config.MIN_WITHDRAWAL)})
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Ways to Earn */}
      <section className="bg-gradient-to-br from-gray-50 to-indigo-50 py-20 dark:from-gray-800 dark:to-indigo-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-black text-gray-900 dark:text-white">
              Multiple Ways to Earn
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-400">
              Choose from various earning opportunities
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {/* Daily Check-in */}
            <div className="rounded-2xl border-2 border-green-200 bg-white p-6 shadow-lg dark:border-green-800 dark:bg-gray-800">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-500">
                <Gift className="h-7 w-7 text-white" />
              </div>
              <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">
                Daily Check-in
              </h3>
              <p className="mb-3 text-3xl font-black text-green-600">
                {formatNaira(config.DAILY_CHECKIN_REWARD)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Check in every 24 hours to earn bonus
              </p>
            </div>

            {/* Watch Ads */}
            <div className="rounded-2xl border-2 border-blue-200 bg-white p-6 shadow-lg dark:border-blue-800 dark:bg-gray-800">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-500">
                <Target className="h-7 w-7 text-white" />
              </div>
              <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">
                Watch Ads
              </h3>
              <p className="mb-3 text-3xl font-black text-blue-600">
                Instant
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Watch video ads and get paid immediately
              </p>
            </div>

            {/* Social Tasks */}
            <div className="rounded-2xl border-2 border-purple-200 bg-white p-6 shadow-lg dark:border-purple-800 dark:bg-gray-800">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-purple-500">
                <Share2 className="h-7 w-7 text-white" />
              </div>
              <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">
                Social Tasks
              </h3>
              <p className="mb-3 text-3xl font-black text-purple-600">
                Various
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Post on WhatsApp, Twitter, like & share content
              </p>
            </div>

            {/* Referrals */}
            <div className="rounded-2xl border-2 border-yellow-200 bg-white p-6 shadow-lg dark:border-yellow-800 dark:bg-gray-800">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-yellow-500">
                <Users className="h-7 w-7 text-white" />
              </div>
              <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">
                Referrals
              </h3>
              <p className="mb-3 text-3xl font-black text-yellow-600">
                {formatNaira(config.REFERRAL_REWARD)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Invite friends and earn when they complete their first task
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features/Why Choose Us */}
      <section className="bg-white py-20 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-black text-gray-900 dark:text-white">
              Why Choose Vantra?
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-400">
              Safe, secure, and reliable earning platform
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {/* Feature 1 */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-6 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900">
                <Shield className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                100% Secure
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Your data and earnings are protected with bank-level security
              </p>
            </div>

            {/* Feature 2 */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-6 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                <Zap className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                Instant Payouts
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Withdraw directly to your Nigerian bank account in 1-3 business days
              </p>
            </div>

            {/* Feature 3 */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-6 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
                <Smartphone className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                Mobile Friendly
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Earn anywhere, anytime from your phone or computer
              </p>
            </div>

            {/* Feature 4 */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-6 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900">
                <DollarSign className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                No Investment
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Completely free to join. No hidden fees or charges
              </p>
            </div>

            {/* Feature 5 */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-6 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900">
                <TrendingUp className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                Daily Tasks
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                New tasks added regularly so you can always find work
              </p>
            </div>

            {/* Feature 6 */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-6 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900">
                <Award className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                Leaderboard Rewards
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Compete with others and climb the leaderboard for bonuses
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="mb-6 text-4xl font-black text-white sm:text-5xl">
            Ready to Start Earning?
          </h2>
          <p className="mb-10 text-xl text-indigo-100">
            Join thousands of Nigerians already earning real money daily
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/signup">
              <button className="group flex items-center gap-2 rounded-xl bg-white px-10 py-5 text-xl font-bold text-purple-600 shadow-2xl transition-all hover:scale-105 hover:bg-gray-100">
                Get Started Free
                <ArrowRight className="h-6 w-6 transition-transform group-hover:translate-x-1" />
              </button>
            </Link>
          </div>
          <p className="mt-8 text-sm text-indigo-200">
            No credit card required • Start earning in minutes
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <h3 className="mb-4 text-2xl font-bold">Vantra</h3>
              <p className="text-gray-400">
                Earn real Naira by completing simple tasks online
              </p>
            </div>
            <div>
              <h4 className="mb-4 font-semibold">Quick Links</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/signup" className="hover:text-white">Sign Up</Link></li>
                <li><Link href="/login" className="hover:text-white">Login</Link></li>
                <li><Link href="/tasks" className="hover:text-white">Browse Tasks</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><a href="#" className="hover:text-white">Contact Us</a></li>
                <li><a href="#" className="hover:text-white">FAQs</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold">Legal</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Terms of Service</a></li>
                <li><a href="#" className="hover:text-white">Privacy Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Vantra. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
