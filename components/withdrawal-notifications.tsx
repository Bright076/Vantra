'use client'

import { useEffect, useState } from 'react'
import { formatNaira } from '@/lib/config'

interface WithdrawalNotification {
  id: string
  username: string
  amount: number
  timestamp: Date
}

// Nigerian names for realistic notifications
const nigerianNames = [
  'Adewale O.', 'Chioma N.', 'Ibrahim M.', 'Blessing E.', 'Chukwudi A.',
  'Fatima S.', 'Oluwaseun T.', 'Ngozi P.', 'Mohammed K.', 'Grace O.',
  'Emeka J.', 'Aisha B.', 'Tunde R.', 'Chiamaka U.', 'Yusuf A.',
  'Funmilayo D.', 'Obinna C.', 'Zainab H.', 'Babatunde L.', 'Amara I.',
  'Musa F.', 'Nneka W.', 'Abdullahi G.', 'Ifunanya M.', 'Suleiman Y.',
  'Chinenye V.', 'Usman D.', 'Ezinne K.', 'Abubakar S.', 'Nkechi F.'
]

// Generate random withdrawal amounts (₦50,000 - ₦200,000)
function generateRandomWithdrawal(): WithdrawalNotification {
  const baseAmounts = [50000, 55000, 60000, 65000, 70000, 75000, 80000, 85000, 90000, 95000, 100000, 120000, 150000, 180000, 200000]
  return {
    id: Math.random().toString(36).substring(7),
    username: nigerianNames[Math.floor(Math.random() * nigerianNames.length)],
    amount: baseAmounts[Math.floor(Math.random() * baseAmounts.length)],
    timestamp: new Date()
  }
}

export function WithdrawalNotifications() {
  useEffect(() => {
    // Show first notification after 5 seconds
    const initialTimeout = setTimeout(() => {
      showNotification()
    }, 5000)

    // Then show notification every 60 seconds (1 minute)
    const interval = setInterval(() => {
      showNotification()
    }, 60000)

    return () => {
      clearTimeout(initialTimeout)
      clearInterval(interval)
    }
  }, [])

  const showNotification = () => {
    const withdrawal = generateRandomWithdrawal()
    // Show as browser alert
    alert(`🎉 Withdrawal Successful!\n\n${withdrawal.username} just withdrew ${formatNaira(withdrawal.amount)}\n\nJoin thousands earning daily!`)
  }

  return null // No UI component, just alerts
}
