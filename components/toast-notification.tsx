'use client'

import { X } from 'lucide-react'
import { useEffect, useState } from 'react'

interface ToastNotificationProps {
  message: string
  icon?: React.ReactNode
  show: boolean
  onClose: () => void
  duration?: number
}

export function ToastNotification({ 
  message, 
  icon, 
  show, 
  onClose, 
  duration = 5000 
}: ToastNotificationProps) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    if (show) {
      setIsVisible(true)
      const timer = setTimeout(() => {
        setIsVisible(false)
        setTimeout(onClose, 300) // Wait for slide-out animation
      }, duration)

      return () => clearTimeout(timer)
    }
  }, [show, duration, onClose])

  if (!show && !isVisible) return null

  return (
    <div className={`fixed left-1/2 top-4 z-[9999] w-auto max-w-md -translate-x-1/2 px-4 transition-all duration-300 ${
      isVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
    }`}>
      <div className="flex items-center gap-2 rounded-xl border-2 border-green-300 bg-white px-3 py-2 shadow-2xl dark:border-green-700 dark:bg-gray-800">
        {/* Icon */}
        {icon && (
          <div className="flex-shrink-0">
            {icon}
          </div>
        )}

        {/* Message */}
        <p className="flex-1 text-sm font-medium text-gray-900 dark:text-white whitespace-nowrap">
          {message}
        </p>

        {/* Close Button */}
        <button
          onClick={() => {
            setIsVisible(false)
            setTimeout(onClose, 300)
          }}
          className="flex-shrink-0 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
