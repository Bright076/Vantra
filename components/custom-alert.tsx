'use client'

import { X } from 'lucide-react'
import { useEffect } from 'react'

interface CustomAlertProps {
  title: string
  message: string
  icon?: React.ReactNode
  onClose: () => void
  autoClose?: boolean
  duration?: number
}

export function CustomAlert({ 
  title, 
  message, 
  icon, 
  onClose, 
  autoClose = true, 
  duration = 8000 
}: CustomAlertProps) {
  useEffect(() => {
    if (autoClose) {
      const timer = setTimeout(() => {
        onClose()
      }, duration)
      return () => clearTimeout(timer)
    }
  }, [autoClose, duration, onClose])

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md animate-slide-up rounded-2xl border-2 border-green-300 bg-white p-6 shadow-2xl dark:border-green-700 dark:bg-gray-800">
        <div className="flex items-start gap-4">
          {icon && (
            <div className="flex-shrink-0">
              {icon}
            </div>
          )}
          
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              {title}
            </h3>
            <p className="mt-2 whitespace-pre-line text-gray-600 dark:text-gray-300">
              {message}
            </p>
          </div>

          <button
            onClick={onClose}
            className="flex-shrink-0 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 px-6 py-3 font-bold text-white shadow-lg hover:from-green-600 hover:to-emerald-600"
        >
          Got it!
        </button>
      </div>
    </div>
  )
}
