'use client'

import { Gift } from 'lucide-react'
import { CustomAlert } from './custom-alert'
import { formatNaira, config } from '@/lib/config'

interface WelcomeBonusAlertProps {
  show: boolean
  onClose: () => void
}

export function WelcomeBonusAlert({ show, onClose }: WelcomeBonusAlertProps) {
  if (!show) return null

  return (
    <CustomAlert
      title="🎉 Congratulations!"
      message={`Your account has been created successfully!

${formatNaira(config.WELCOME_BONUS)} welcome bonus has been credited to your account.

You can start earning immediately by completing tasks!`}
      icon={
        <div className="rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 p-3 shadow-lg">
          <Gift className="h-8 w-8 text-white" />
        </div>
      }
      onClose={onClose}
      autoClose={false}
    />
  )
}
