/**
 * Vantra Platform Configuration
 * Single source of truth for all platform constants
 */

export const config = {
  /**
   * Welcome bonus credited on signup (in Naira)
   */
  WELCOME_BONUS: 5000,

  /**
   * Daily check-in reward (in Naira)
   */
  DAILY_CHECKIN_REWARD: 200,

  /**
   * Referral reward paid to referrer (in Naira)
   */
  REFERRAL_REWARD: 1000,

  /**
   * Number of tasks a referred user must complete before referrer is paid
   */
  REFERRAL_REQUIRED_TASKS: 1,

  /**
   * Minimum balance required to request withdrawal (in Naira)
   */
  MIN_WITHDRAWAL: 50000,

  /**
   * Number of users shown on leaderboard
   */
  LEADERBOARD_SIZE: 10,

  /**
   * Social task verification delay (in minutes)
   */
  SOCIAL_VERIFY_DELAY_MINUTES: 5,
} as const

/**
 * Format amount in Naira with proper formatting
 * @param amount - Amount in Naira
 * @returns Formatted string with ₦ symbol and thousands separators
 */
export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format amount in Naira without symbol (for compact displays)
 * @param amount - Amount in Naira
 * @returns Formatted string with thousands separators
 */
export function formatNairaCompact(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}
