'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, CheckCircle2, XCircle, Clock, Banknote, User, Mail } from 'lucide-react'
import Link from 'next/link'
import { getPendingFeePayments, confirmFeePayment } from '@/lib/actions/withdrawal-fee-actions'
import { formatNaira } from '@/lib/config'

interface FeePayment {
  id: string
  user_id: string
  withdrawal_id: string
  fee_amount: number
  status: 'pending' | 'confirmed' | 'rejected'
  paid_at: string
  profiles: {
    username: string
    email: string
  }
  withdrawals: {
    amount: number
    bank_name: string
    account_number: string
  }
}

export default function FeePaymentsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [payments, setPayments] = useState<FeePayment[]>([])
  const [processing, setProcessing] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    checkAuth()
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
      return
    }

    fetchPayments()
  }

  const fetchPayments = async () => {
    setLoading(true)
    const data = await getPendingFeePayments()
    setPayments(data)
    setLoading(false)
  }

  const handleConfirmPayment = async (paymentId: string) => {
    setProcessing(paymentId)
    setError(null)
    setSuccess(null)

    const result = await confirmFeePayment(paymentId)

    if (result.success) {
      setSuccess(result.message)
      fetchPayments()
      setTimeout(() => setSuccess(null), 3000)
    } else {
      setError(result.message)
    }

    setProcessing(null)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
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
        <div className="mb-8">
          <Link
            href="/admin"
            className="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Admin
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Fee Payments</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Confirm withdrawal fee payments from users
          </p>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <Card className="mb-6 border-2 border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20">
            <CardContent className="p-4">
              <p className="text-sm text-green-800 dark:text-green-200">{success}</p>
            </CardContent>
          </Card>
        )}

        {error && (
          <Card className="mb-6 border-2 border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
            <CardContent className="p-4">
              <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Pending Payments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-600" />
              Pending Fee Payments ({payments.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <div className="py-12 text-center">
                <Banknote className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
                  No Pending Payments
                </h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  All fee payments have been processed
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="rounded-lg border-2 border-orange-200 bg-orange-50 p-6 dark:border-orange-800 dark:bg-orange-900/20"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      {/* User Info */}
                      <div className="flex-1 space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="rounded-full bg-orange-100 p-2 dark:bg-orange-900">
                            <User className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              @{payment.profiles.username}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {payment.profiles.email}
                            </p>
                          </div>
                        </div>

                        {/* Fee Amount */}
                        <div className="rounded-lg bg-white p-3 dark:bg-gray-800">
                          <p className="text-xs text-gray-500 dark:text-gray-400">Fee Amount</p>
                          <p className="text-2xl font-bold text-orange-900 dark:text-orange-100">
                            {formatNaira(payment.fee_amount)}
                          </p>
                        </div>

                        {/* Withdrawal Details */}
                        <div className="rounded-lg bg-white p-3 dark:bg-gray-800">
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Withdrawal Request
                          </p>
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {formatNaira(payment.withdrawals.amount)}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {payment.withdrawals.bank_name} • {payment.withdrawals.account_number}
                          </p>
                        </div>

                        {/* Submission Time */}
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <Clock className="h-4 w-4" />
                          Submitted: {formatDate(payment.paid_at)}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-3">
                        <Button
                          onClick={() => handleConfirmPayment(payment.id)}
                          disabled={processing === payment.id}
                          className="w-full bg-green-600 hover:bg-green-700 lg:w-auto"
                        >
                          {processing === payment.id ? (
                            'Processing...'
                          ) : (
                            <>
                              <CheckCircle2 className="mr-2 h-4 w-4" />
                              Confirm Payment
                            </>
                          )}
                        </Button>
                        <Badge variant="outline" className="border-orange-500 text-orange-600">
                          Awaiting Confirmation
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card className="mt-6 border-2 border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20">
          <CardContent className="p-6">
            <h3 className="font-semibold text-blue-900 dark:text-blue-100">
              How to Confirm Payments
            </h3>
            <div className="mt-2 space-y-2 text-sm text-blue-800 dark:text-blue-200">
              <p>1. Verify the payment in your bank account (Momo bank - 8132437076)</p>
              <p>2. Match the amount with the user's fee payment submission</p>
              <p>3. Click "Confirm Payment" to approve</p>
              <p>
                4. Once confirmed, the withdrawal request will automatically move to pending status
                for final processing
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
