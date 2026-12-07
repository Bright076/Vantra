'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowLeft, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Copy,
  Check,
  Filter
} from 'lucide-react'
import Link from 'next/link'
import { formatNaira } from '@/lib/config'
import { markWithdrawalPaid, rejectWithdrawal } from '@/lib/actions/withdrawal-actions'

interface Withdrawal {
  id: string
  user_id: string
  amount: number
  status: 'pending' | 'paid' | 'rejected'
  bank_name: string
  account_number: string
  account_name: string
  rejection_reason: string | null
  created_at: string
  processed_at: string | null
  user: {
    email: string
    username: string | null
  }
}

type FilterType = 'all' | 'pending' | 'paid' | 'rejected'

export default function AdminWithdrawalsPage() {
  const router = useRouter()
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [filter, setFilter] = useState<FilterType>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [rejectModalId, setRejectModalId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  useEffect(() => {
    checkAuth()
    fetchWithdrawals()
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
  }

  const fetchWithdrawals = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('withdrawals')
        .select(`
          *,
          user:user_id (
            email,
            username
          )
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      setWithdrawals(data as unknown as Withdrawal[])
    } catch (err) {
      console.error('Error fetching withdrawals:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsPaid = async (withdrawalId: string, userEmail: string) => {
    if (!confirm(`Mark withdrawal as PAID for ${userEmail}?\n\nThis confirms you have transferred the money to their bank account.`)) {
      return
    }

    setProcessing(true)
    try {
      const result = await markWithdrawalPaid(withdrawalId)
      
      if (result.success) {
        alert('✓ Withdrawal marked as paid. User has been notified.')
        await fetchWithdrawals()
      } else {
        alert('Error: ' + result.message)
      }
    } catch (err: any) {
      alert('Error: ' + err.message)
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!rejectModalId || !rejectReason.trim()) {
      alert('Please enter a rejection reason')
      return
    }

    setProcessing(true)
    try {
      const result = await rejectWithdrawal(rejectModalId, rejectReason.trim())
      
      if (result.success) {
        alert('✓ Withdrawal rejected and amount refunded. User has been notified.')
        setRejectModalId(null)
        setRejectReason('')
        await fetchWithdrawals()
      } else {
        alert('Error: ' + result.message)
      }
    } catch (err: any) {
      alert('Error: ' + err.message)
    } finally {
      setProcessing(false)
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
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

  const filteredWithdrawals = withdrawals.filter(w => {
    if (filter === 'all') return true
    return w.status === filter
  })

  const stats = {
    pending: withdrawals.filter(w => w.status === 'pending').length,
    paid: withdrawals.filter(w => w.status === 'paid').length,
    rejected: withdrawals.filter(w => w.status === 'rejected').length,
    totalPending: withdrawals
      .filter(w => w.status === 'pending')
      .reduce((sum, w) => sum + w.amount, 0),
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
          <div className="flex items-center gap-4">
            <Link href="/admin">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Withdrawal Management
              </h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Process bank transfer withdrawal requests
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Pending</div>
              <div className="mt-1 text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                {stats.pending}
              </div>
              <div className="mt-1 text-xs text-gray-500">
                {formatNaira(stats.totalPending)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Paid</div>
              <div className="mt-1 text-2xl font-bold text-green-600 dark:text-green-400">
                {stats.paid}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Rejected</div>
              <div className="mt-1 text-2xl font-bold text-red-600 dark:text-red-400">
                {stats.rejected}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Total</div>
              <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {withdrawals.length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Tabs */}
        <div className="mb-6 flex gap-2">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
            size="sm"
          >
            All ({withdrawals.length})
          </Button>
          <Button
            variant={filter === 'pending' ? 'default' : 'outline'}
            onClick={() => setFilter('pending')}
            size="sm"
          >
            <Clock className="mr-2 h-4 w-4" />
            Pending ({stats.pending})
          </Button>
          <Button
            variant={filter === 'paid' ? 'default' : 'outline'}
            onClick={() => setFilter('paid')}
            size="sm"
          >
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Paid ({stats.paid})
          </Button>
          <Button
            variant={filter === 'rejected' ? 'default' : 'outline'}
            onClick={() => setFilter('rejected')}
            size="sm"
          >
            <XCircle className="mr-2 h-4 w-4" />
            Rejected ({stats.rejected})
          </Button>
        </div>

        {/* Withdrawals List */}
        <Card>
          <CardHeader>
            <CardTitle>
              Withdrawal Requests ({filteredWithdrawals.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredWithdrawals.map((withdrawal) => (
                <div
                  key={withdrawal.id}
                  className="rounded-lg border-2 border-gray-200 p-6 dark:border-gray-700"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {/* User Info */}
                      <div className="flex items-center gap-3">
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">
                            {withdrawal.user.username || withdrawal.user.email}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {withdrawal.user.email}
                          </p>
                        </div>
                        
                        {/* Status Badge */}
                        <div>
                          {withdrawal.status === 'pending' && (
                            <Badge variant="outline" className="border-yellow-500 text-yellow-600 dark:text-yellow-400">
                              <Clock className="mr-1 h-3 w-3" />
                              Pending
                            </Badge>
                          )}
                          {withdrawal.status === 'paid' && (
                            <Badge className="bg-green-600">
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                              Paid
                            </Badge>
                          )}
                          {withdrawal.status === 'rejected' && (
                            <Badge variant="outline" className="border-red-500 text-red-600 dark:text-red-400">
                              <XCircle className="mr-1 h-3 w-3" />
                              Rejected
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Amount */}
                      <div className="mt-4 rounded-lg bg-green-50 px-4 py-3 dark:bg-green-900/20">
                        <div className="text-sm text-gray-600 dark:text-gray-400">Amount</div>
                        <div className="text-2xl font-bold text-green-900 dark:text-green-100">
                          {formatNaira(withdrawal.amount)}
                        </div>
                      </div>

                      {/* Bank Details */}
                      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                        <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Bank Details
                        </div>
                        <div className="mt-2 space-y-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">Account Name</div>
                              <div className="font-semibold text-gray-900 dark:text-white">
                                {withdrawal.account_name}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(withdrawal.account_name, withdrawal.id + '_name')}
                            >
                              {copiedId === withdrawal.id + '_name' ? (
                                <Check className="h-4 w-4 text-green-600" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">Bank</div>
                              <div className="font-semibold text-gray-900 dark:text-white">
                                {withdrawal.bank_name}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(withdrawal.bank_name, withdrawal.id + '_bank')}
                            >
                              {copiedId === withdrawal.id + '_bank' ? (
                                <Check className="h-4 w-4 text-green-600" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">Account Number</div>
                              <div className="font-mono text-lg font-bold text-gray-900 dark:text-white">
                                {withdrawal.account_number}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(withdrawal.account_number, withdrawal.id + '_acc')}
                            >
                              {copiedId === withdrawal.id + '_acc' ? (
                                <Check className="h-4 w-4 text-green-600" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>

                      {/* Dates */}
                      <div className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                        <div><strong>Requested:</strong> {formatDate(withdrawal.created_at)}</div>
                        {withdrawal.processed_at && (
                          <div><strong>Processed:</strong> {formatDate(withdrawal.processed_at)}</div>
                        )}
                      </div>

                      {/* Rejection Reason */}
                      {withdrawal.rejection_reason && (
                        <div className="mt-3 rounded-lg bg-red-50 p-3 dark:bg-red-900/20">
                          <p className="text-sm text-red-800 dark:text-red-200">
                            <strong>Rejection Reason:</strong> {withdrawal.rejection_reason}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {withdrawal.status === 'pending' && (
                      <div className="flex flex-col gap-2">
                        <Button
                          onClick={() => handleMarkAsPaid(withdrawal.id, withdrawal.user.email)}
                          disabled={processing}
                          className="bg-green-600 hover:bg-green-700"
                          size="sm"
                        >
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          Mark Paid
                        </Button>
                        <Button
                          onClick={() => setRejectModalId(withdrawal.id)}
                          disabled={processing}
                          variant="outline"
                          className="border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                          size="sm"
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {filteredWithdrawals.length === 0 && (
                <div className="py-12 text-center text-gray-600 dark:text-gray-400">
                  No {filter !== 'all' && filter} withdrawal requests found.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reject Modal */}
      {rejectModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 dark:bg-gray-800">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Reject Withdrawal
            </h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Please provide a reason for rejecting this withdrawal. The amount will be refunded to the user's balance.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Invalid bank details, Suspicious activity, etc."
              className="mt-4 w-full rounded-lg border border-gray-300 p-3 dark:border-gray-700 dark:bg-gray-900"
              rows={4}
            />
            <div className="mt-4 flex gap-2">
              <Button
                onClick={handleReject}
                disabled={processing || !rejectReason.trim()}
                className="flex-1 bg-red-600 hover:bg-red-700"
              >
                {processing ? 'Processing...' : 'Reject & Refund'}
              </Button>
              <Button
                onClick={() => {
                  setRejectModalId(null)
                  setRejectReason('')
                }}
                disabled={processing}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
