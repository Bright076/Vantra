'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BottomNav } from '@/components/bottom-nav'
import { 
  Wallet, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Banknote,
  TrendingUp,
  Info,
  Calendar,
  Copy,
  Check
} from 'lucide-react'
import { config, formatNaira } from '@/lib/config'
import { requestWithdrawal } from '@/lib/actions/withdrawal-actions'
import { getWithdrawalDate } from '@/lib/actions/withdrawal-date-actions'
import { 
  getWithdrawalFeeSettings, 
  submitFeePayment 
} from '@/lib/actions/withdrawal-fee-actions'

interface Profile {
  balance: number
  bank_name: string | null
  account_number: string | null
  account_name: string | null
}

interface Withdrawal {
  id: string
  amount: number
  status: 'pending' | 'pending_fee_confirmation' | 'paid' | 'rejected'
  bank_name: string
  account_number: string
  account_name: string
  created_at: string
  processed_at: string | null
  rejection_reason: string | null
}

interface FeeSettings {
  is_enabled: boolean
  fee_amount: number
  payment_account_number: string
  payment_account_name: string
  payment_bank_name: string
}

interface FeePayment {
  id: string
  status: 'pending' | 'confirmed' | 'rejected'
  fee_amount: number
  paid_at: string
  rejection_reason: string | null
}

export default function WithdrawalPage() {
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([])
  const [withdrawalAmount, setWithdrawalAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [nextWithdrawalDate, setNextWithdrawalDate] = useState<string | null>(null)
  const [timeRemaining, setTimeRemaining] = useState<string>('')
  const [feeSettings, setFeeSettings] = useState<FeeSettings | null>(null)
  const [showFeePayment, setShowFeePayment] = useState(false)
  const [pendingWithdrawal, setPendingWithdrawal] = useState<Withdrawal | null>(null)
  const [feePayment, setFeePayment] = useState<FeePayment | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetchData()
    fetchWithdrawalDate()
    fetchFeeSettings()
  }, [])

  // Update countdown timer every second
  useEffect(() => {
    if (!nextWithdrawalDate) return

    const updateTimer = () => {
      const now = new Date().getTime()
      const target = new Date(nextWithdrawalDate).getTime()
      const difference = target - now

      if (difference <= 0) {
        setTimeRemaining('Withdrawals are now open!')
        return
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24))
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60))
      const seconds = Math.floor((difference % (1000 * 60)) / 1000)

      setTimeRemaining(`${days}d ${hours}h ${minutes}m ${seconds}s`)
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)

    return () => clearInterval(interval)
  }, [nextWithdrawalDate])

  const fetchWithdrawalDate = async () => {
    try {
      console.log('🔍 Fetching withdrawal date...')
      const date = await getWithdrawalDate()
      console.log('📅 Withdrawal date received:', date)
      setNextWithdrawalDate(date)
    } catch (err) {
      console.error('❌ Error fetching withdrawal date:', err)
    }
  }

  const fetchFeeSettings = async () => {
    try {
      const settings = await getWithdrawalFeeSettings()
      setFeeSettings(settings)
    } catch (err) {
      console.error('Error fetching fee settings:', err)
    }
  }

  const fetchData = async () => {
    try {
      const supabase = createClient()

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Get profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('balance, bank_name, account_number, account_name')
        .eq('id', user.id)
        .single()

      if (profileError) {
        console.error('Error fetching profile:', profileError)
      } else {
        setProfile(profileData)
      }

      // Get withdrawal history
      const { data: withdrawalData, error: withdrawalError } = await supabase
        .from('withdrawals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10)

      if (withdrawalError) {
        console.error('Error fetching withdrawals:', withdrawalError)
      } else {
        setWithdrawals(withdrawalData || [])
        
        // Check for pending fee confirmation withdrawal
        const pendingFeeWithdrawal = withdrawalData?.find(w => w.status === 'pending_fee_confirmation')
        if (pendingFeeWithdrawal) {
          setPendingWithdrawal(pendingFeeWithdrawal)
          
          // Get fee payment status
          const { data: feeData } = await supabase
            .from('withdrawal_fee_payments')
            .select('*')
            .eq('withdrawal_id', pendingFeeWithdrawal.id)
            .single()
          
          if (feeData) {
            setFeePayment(feeData)
          }
        }
      }
    } catch (err) {
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleWithdrawalRequest = async () => {
    setError(null)
    setSuccess(null)

    const amount = parseFloat(withdrawalAmount)

    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid amount')
      return
    }

    setSubmitting(true)

    try {
      const result = await requestWithdrawal(amount)

      if (result.success) {
        // Check if fee is required
        if (feeSettings?.is_enabled && result.withdrawalId) {
          // Show fee payment modal
          setSuccess(result.message)
          setWithdrawalAmount('')
          fetchData() // Refresh to get the new withdrawal
          setShowFeePayment(true)
        } else {
          // No fee required, normal flow
          setSuccess(result.message)
          setWithdrawalAmount('')
          setTimeout(() => {
            fetchData()
            setSuccess(null)
          }, 2000)
        }
      } else {
        setError(result.message)
      }
    } catch (err) {
      console.error('Error requesting withdrawal:', err)
      setError('An error occurred. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleFeePaymentSubmit = async () => {
    if (!pendingWithdrawal) return

    setSubmitting(true)
    setError(null)

    try {
      const result = await submitFeePayment(
        pendingWithdrawal.id,
        feeSettings?.fee_amount || 0
      )

      if (result.success) {
        setSuccess(result.message)
        fetchData()
      } else {
        setError(result.message)
      }
    } catch (err) {
      console.error('Error:', err)
      setError('An error occurred. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const hasBankDetails = profile?.bank_name && profile?.account_number && profile?.account_name
  const canWithdraw = hasBankDetails && (profile?.balance || 0) >= config.MIN_WITHDRAWAL
  const hasPendingWithdrawal = withdrawals.some(w => w.status === 'pending')
  
  // Check if withdrawal date has passed (if no date set, block withdrawals)
  const isWithdrawalOpen = nextWithdrawalDate ? new Date(nextWithdrawalDate) <= new Date() : false
  const canRequestWithdrawal = canWithdraw && isWithdrawalOpen && !hasPendingWithdrawal

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-gray-600 dark:text-gray-400">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950 pb-20">
      <div className="mx-auto max-w-4xl px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Withdrawals</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Request bank transfer withdrawals
          </p>
        </div>

        <div className="space-y-6">
          {/* Withdrawal Date Countdown Card - ALWAYS SHOW */}
          {nextWithdrawalDate ? (
            !isWithdrawalOpen ? (
              <Card className="border-2 border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
                <CardContent className="p-6">
                  <div className="flex items-start gap-3">
                    <Calendar className="h-6 w-6 flex-shrink-0 text-red-600 dark:text-red-400" />
                    <div className="flex-1">
                      <h3 className="font-semibold text-red-900 dark:text-red-100">
                        Withdrawals Currently Closed
                      </h3>
                      <p className="mt-1 text-sm text-red-800 dark:text-red-200">
                        Next withdrawal date: {new Date(nextWithdrawalDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      <div className="mt-3 rounded-lg bg-red-100 p-3 dark:bg-red-950">
                        <p className="text-center text-lg font-bold text-red-900 dark:text-red-100">
                          {timeRemaining}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-2 border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20">
                <CardContent className="p-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-6 w-6 flex-shrink-0 text-green-600 dark:text-green-400" />
                    <div>
                      <h3 className="font-semibold text-green-900 dark:text-green-100">
                        Withdrawals Are Open!
                      </h3>
                      <p className="mt-1 text-sm text-green-800 dark:text-green-200">
                        You can now request withdrawals. Submit your request below.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          ) : (
            <Card className="border-2 border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/20">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-6 w-6 flex-shrink-0 text-yellow-600 dark:text-yellow-400" />
                  <div>
                    <h3 className="font-semibold text-yellow-900 dark:text-yellow-100">
                      Withdrawal Date Not Set
                    </h3>
                    <p className="mt-1 text-sm text-yellow-800 dark:text-yellow-200">
                      The admin has not yet set the next withdrawal date. Please check back later.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Balance Card */}
          <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 dark:border-indigo-800 dark:from-indigo-950 dark:to-purple-950">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                Available Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-indigo-900 dark:text-indigo-100">
                {formatNaira(profile?.balance || 0)}
              </p>
              <p className="mt-2 text-sm text-indigo-700 dark:text-indigo-300">
                Minimum withdrawal: {formatNaira(config.MIN_WITHDRAWAL)}
              </p>
            </CardContent>
          </Card>

          {/* Bank Details Warning */}
          {!hasBankDetails && (
            <Card className="border-2 border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-6 w-6 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <h3 className="font-semibold text-amber-900 dark:text-amber-100">
                      Add Bank Details Required
                    </h3>
                    <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">
                      Please add your Nigerian bank details in Settings before requesting a withdrawal.
                    </p>
                    <a
                      href="/settings"
                      className="mt-3 inline-block rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                    >
                      Go to Settings
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Fee Payment Card */}
          {feeSettings?.is_enabled && pendingWithdrawal && !feePayment && (
            <Card className="border-2 border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-900/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-900 dark:text-orange-100">
                  <Banknote className="h-5 w-5" />
                  Pay Withdrawal Fee
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg bg-white p-4 dark:bg-gray-800">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    You need to pay a withdrawal fee of:
                  </p>
                  <p className="text-3xl font-bold text-orange-900 dark:text-orange-100">
                    {formatNaira(feeSettings.fee_amount)}
                  </p>
                </div>

                <div className="rounded-lg border-2 border-orange-300 bg-white p-4 dark:border-orange-700 dark:bg-gray-800">
                  <p className="mb-3 font-semibold text-gray-900 dark:text-white">
                    Send payment to this account:
                  </p>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between rounded bg-gray-50 p-2 dark:bg-gray-700">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Account Number</p>
                        <p className="font-mono text-lg font-semibold text-gray-900 dark:text-white">
                          {feeSettings.payment_account_number}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(feeSettings.payment_account_number)}
                      >
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>

                    <div className="rounded bg-gray-50 p-2 dark:bg-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Account Name</p>
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {feeSettings.payment_account_name}
                      </p>
                    </div>

                    <div className="rounded bg-gray-50 p-2 dark:bg-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Bank</p>
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {feeSettings.payment_bank_name}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleFeePaymentSubmit}
                  disabled={submitting}
                  className="w-full bg-orange-600 hover:bg-orange-700"
                >
                  {submitting ? 'Processing...' : 'I Have Paid'}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Fee Payment Waiting Status */}
          {feePayment && feePayment.status === 'pending' && (
            <Card className="border-2 border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/20">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <Clock className="h-6 w-6 flex-shrink-0 text-yellow-600 dark:text-yellow-400" />
                  <div>
                    <h3 className="font-semibold text-yellow-900 dark:text-yellow-100">
                      Waiting for Admin Confirmation
                    </h3>
                    <p className="mt-1 text-sm text-yellow-800 dark:text-yellow-200">
                      Your payment confirmation has been submitted. Please wait while the admin verifies your payment.
                      Once confirmed, your withdrawal request will be processed.
                    </p>
                    <p className="mt-2 text-xs text-yellow-700 dark:text-yellow-300">
                      Submitted: {formatDate(feePayment.paid_at)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Fee Payment Rejected */}
          {feePayment && feePayment.status === 'rejected' && (
            <Card className="border-2 border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <XCircle className="h-6 w-6 flex-shrink-0 text-red-600 dark:text-red-400" />
                  <div>
                    <h3 className="font-semibold text-red-900 dark:text-red-100">
                      Payment Not Confirmed
                    </h3>
                    <p className="mt-1 text-sm text-red-800 dark:text-red-200">
                      Your payment could not be verified. {feePayment.rejection_reason || 'Please contact support.'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Withdrawal Request Form */}
          {hasBankDetails && !pendingWithdrawal && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Banknote className="h-5 w-5" />
                  Request Withdrawal
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Bank Details Display */}
                <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                  <p className="text-sm text-gray-600 dark:text-gray-400">Payment will be sent to:</p>
                  <div className="mt-2 space-y-1">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {profile?.account_name}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {profile?.bank_name} • {profile?.account_number}
                    </p>
                  </div>
                  <a
                    href="/settings"
                    className="mt-2 inline-block text-sm text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                  >
                    Change bank details →
                  </a>
                </div>

                {/* Amount Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Withdrawal Amount
                  </label>
                  <div className="relative mt-1">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500">
                      ₦
                    </span>
                    <input
                      type="number"
                      min={config.MIN_WITHDRAWAL}
                      max={profile?.balance || 0}
                      step="1000"
                      value={withdrawalAmount}
                      onChange={(e) => setWithdrawalAmount(e.target.value)}
                      placeholder={config.MIN_WITHDRAWAL.toLocaleString()}
                      disabled={!canRequestWithdrawal}
                      className="block w-full rounded-lg border-0 py-3 pl-8 pr-3 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-600 disabled:cursor-not-allowed disabled:bg-gray-100 dark:bg-gray-800 dark:text-white dark:ring-gray-700 dark:disabled:bg-gray-900 sm:text-sm sm:leading-6"
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Available: {formatNaira(profile?.balance || 0)}
                  </p>
                </div>

                {/* Error/Success Messages */}
                {error && (
                  <div className="rounded-lg bg-red-50 p-4 dark:bg-red-900/20">
                    <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
                  </div>
                )}

                {success && (
                  <div className="rounded-lg bg-green-50 p-4 dark:bg-green-900/20">
                    <p className="text-sm text-green-800 dark:text-green-200">{success}</p>
                  </div>
                )}

                {/* Submit Button */}
                <Button
                  onClick={handleWithdrawalRequest}
                  disabled={!canRequestWithdrawal || submitting}
                  className="w-full"
                >
                  {submitting ? 'Processing...' : 'Request Withdrawal'}
                </Button>

                {!nextWithdrawalDate && (
                  <p className="text-center text-sm text-red-600 dark:text-red-400">
                    Withdrawal date has not been set by admin yet.
                  </p>
                )}

                {nextWithdrawalDate && !isWithdrawalOpen && (
                  <p className="text-center text-sm text-red-600 dark:text-red-400">
                    Withdrawals are closed. Wait for the countdown to end.
                  </p>
                )}

                {hasPendingWithdrawal && (
                  <p className="text-center text-sm text-amber-600 dark:text-amber-400">
                    You already have a pending withdrawal request
                  </p>
                )}

                {isWithdrawalOpen && !canWithdraw && !hasPendingWithdrawal && (
                  <p className="text-center text-sm text-gray-600 dark:text-gray-400">
                    Balance must be at least {formatNaira(config.MIN_WITHDRAWAL)} to withdraw
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Info Card */}
          <Card className="border-2 border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <Info className="h-6 w-6 flex-shrink-0 text-blue-600 dark:text-blue-400" />
                <div>
                  <h3 className="font-semibold text-blue-900 dark:text-blue-100">
                    How Withdrawals Work
                  </h3>
                  <div className="mt-2 space-y-2 text-sm text-blue-800 dark:text-blue-200">
                    <p>• Minimum withdrawal: {formatNaira(config.MIN_WITHDRAWAL)}</p>
                    {feeSettings?.is_enabled && (
                      <p>• Withdrawal fee: {formatNaira(feeSettings.fee_amount)} (required for each withdrawal)</p>
                    )}
                    <p>• Payment sent to your registered Nigerian bank account</p>
                    <p>• Withdrawal amount deducted immediately from your balance</p>
                    <p>• Admin reviews and processes requests manually</p>
                    <p>• Processing time: 1-3 business days</p>
                    <p>• You'll receive a notification when processed</p>
                    <p>• If rejected, amount is refunded to your balance</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Withdrawal History */}
          <Card>
            <CardHeader>
              <CardTitle>Withdrawal History</CardTitle>
            </CardHeader>
            <CardContent>
              {withdrawals.length === 0 ? (
                <div className="py-12 text-center">
                  <TrendingUp className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
                    No withdrawals yet
                  </h3>
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    Your withdrawal history will appear here
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {withdrawals.map((withdrawal) => (
                    <div
                      key={withdrawal.id}
                      className="flex items-center justify-between rounded-lg border border-gray-200 p-4 dark:border-gray-700"
                    >
                      <div className="flex items-center gap-3">
                        <div className="rounded-full bg-gray-100 p-2 dark:bg-gray-800">
                          <Banknote className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {formatNaira(withdrawal.amount)}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {withdrawal.bank_name} • {withdrawal.account_number}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {formatDate(withdrawal.created_at)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        {withdrawal.status === 'pending_fee_confirmation' && (
                          <Badge variant="outline" className="border-orange-500 text-orange-600 dark:text-orange-400">
                            <Clock className="mr-1 h-3 w-3" />
                            Awaiting Fee
                          </Badge>
                        )}
                        {withdrawal.status === 'pending' && (
                          <Badge variant="outline" className="border-yellow-500 text-yellow-600 dark:text-yellow-400">
                            <Clock className="mr-1 h-3 w-3" />
                            Pending
                          </Badge>
                        )}
                        {withdrawal.status === 'paid' && (
                          <>
                            <Badge className="bg-green-600">
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                              Paid
                            </Badge>
                            {withdrawal.processed_at && (
                              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                {formatDate(withdrawal.processed_at)}
                              </p>
                            )}
                          </>
                        )}
                        {withdrawal.status === 'rejected' && (
                          <>
                            <Badge variant="outline" className="border-red-500 text-red-600 dark:text-red-400">
                              <XCircle className="mr-1 h-3 w-3" />
                              Rejected
                            </Badge>
                            {withdrawal.rejection_reason && (
                              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                {withdrawal.rejection_reason}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
