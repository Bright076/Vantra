'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function FixBalancePage() {
  const [result, setResult] = useState<string>('')
  const [loading, setLoading] = useState(false)

  const fixBalance = async () => {
    setLoading(true)
    setResult('Processing...')

    try {
      const response = await fetch('/api/admin/fix-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: '3a2434a3-c5e5-4d9b-bd68-dc75ee4df14d',
          addAmount: 5000
        })
      })

      const data = await response.json()
      setResult(JSON.stringify(data, null, 2))
    } catch (error: any) {
      setResult('Error: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <Card className="mx-auto max-w-md p-6">
        <h1 className="mb-4 text-2xl font-bold">Fix Balance</h1>
        <p className="mb-4 text-sm text-gray-600">
          Click to add ₦5,000 to Star's balance
        </p>
        
        <Button 
          onClick={fixBalance} 
          disabled={loading}
          className="w-full"
        >
          {loading ? 'Processing...' : 'Fix Balance (+₦5,000)'}
        </Button>

        {result && (
          <pre className="mt-4 rounded bg-gray-100 p-4 text-xs overflow-auto">
            {result}
          </pre>
        )}
      </Card>
    </div>
  )
}
