# Vantra Redesign - Phase 0: Audit Report

**Date:** December 7, 2026  
**Status:** ✅ Completed  
**Next Phase:** Phase 1 (Security Hardening & Database Foundation) - Awaiting Approval

---

## 1. Routes & Pages Inventory

### Public Routes
- `/` - Currently redirects to login (no public landing page exists yet)
- `/login` - Login page with "Sarah M." testimonial
- `/signup` - Sign up page with $2 welcome bonus messaging

### User Routes (Protected)
- `/dashboard` - Main user dashboard showing balance, points, referrals, check-in
- `/tasks` - Browse available tasks (ad & social types)
- `/tasks/completed` - View completed tasks
- `/leaderboard` - Top 10 users by points
- `/referrals` - Referral system and stats
- `/profile` - User profile information
- `/settings` - Account settings and wallet address
- `/withdrawal` - Withdrawal rounds and top-5 winner system

### Admin Routes (Protected)
- `/admin` - Admin dashboard
- `/admin/tasks` - Manage tasks (create, edit, deactivate)
- `/admin/users` - View and manage users
- `/admin/notifications` - Send notifications to users
- `/admin/rounds` - Manage withdrawal rounds
- `/admin/withdrawals` - View withdrawal winners

### API Routes
- `/api/auth/signout` - Sign out endpoint
- `/api/tasks/complete` - Mark task as completed (rewards credited)
- `/api/tasks/check-expired` - Check and complete expired verifying tasks

---

## 2. Server Actions

Located in `lib/actions/`:

1. **`daily-checkin.ts`**
   - `processDailyCheckin()` - Credits $0.50 + 5 points (24-hour cooldown)
   - `getNextCheckinTime()` - Returns time until next check-in
   - **Balance changes:** Client-side initiated, server-side executed ✅

2. **`referral-payout.ts`**
   - `processReferralPayout(userId)` - Credits $1 + 10 points when referred user completes first task
   - **Balance changes:** Server-side only ✅

3. **`task-actions.ts`**
   - `startTask(taskId)` - Creates task completion record
   - `completeVerifiedTask(completionId)` - Credits rewards after verification
   - **Balance changes:** Server-side only ✅

---

## 3. Database Schema

### Current Tables

#### **profiles**
Columns:
- `id` (UUID, PK) - References auth.users
- `email` (text)
- `username` (text, nullable)
- `role` (user_role: 'user' | 'admin')
- **`usdt_balance` (numeric)** ⚠️ → Will rename to `balance`
- **`points` (integer)** ⚠️ → Will be deprecated
- `referral_code` (text, unique)
- `referred_by` (UUID, nullable)
- `last_checkin_at` (timestamptz, nullable)
- **`wallet_address` (text, nullable)** ⚠️ → Will be replaced with bank details
- `created_at` (timestamptz)

**Missing columns to add:**
- `total_earned` (numeric) - All-time earnings for leaderboard
- `bank_name` (text, nullable)
- `account_number` (text, nullable)
- `account_name` (text, nullable)

#### **referrals**
Columns:
- `id` (UUID, PK)
- `referrer_id` (UUID, FK → profiles.id)
- `referred_id` (UUID, FK → profiles.id)
- `reward_amount` (numeric) - Currently $1
- `status` ('pending' | 'paid')
- `created_at` (timestamptz)
- `paid_at` (timestamptz, nullable)

#### **tasks**
Columns:
- `id` (UUID, PK)
- `title` (text)
- `description` (text, nullable)
- `type` ('ad' | 'social')
- `reward_amount` (numeric) - Admin sets per task
- `link` (text)
- `ad_network_slot` (text, nullable) - For ad tasks
- `is_active` (boolean)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

**Missing column to add:**
- `instructions` (text, nullable) - Detailed task instructions

#### **task_completions**
Columns:
- `id` (UUID, PK)
- `task_id` (UUID, FK → tasks.id)
- `user_id` (UUID, FK → profiles.id)
- `status` ('pending' | 'verifying' | 'completed' | 'failed')
- `started_at` (timestamptz)
- `completed_at` (timestamptz, nullable)
- `reward_credited` (boolean)
- `created_at` (timestamptz)

#### **notifications**
Columns:
- `id` (UUID, PK)
- `user_id` (UUID, FK → profiles.id)
- `title` (text)
- `message` (text)
- `is_read` (boolean)
- `created_at` (timestamptz)

#### **withdrawal_rounds** ⚠️ Legacy (Top-5 system)
Columns:
- `id` (UUID, PK)
- `withdrawal_date` (timestamptz)
- `is_active` (boolean)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

#### **withdrawal_winners** ⚠️ Legacy (Top-5 system)
Columns:
- `id` (UUID, PK)
- `round_id` (UUID, FK → withdrawal_rounds.id)
- `user_id` (UUID, FK → profiles.id)
- `rank` (integer) - 1-5
- `balance_at_selection` (numeric)
- `status` ('pending' | 'paid' | 'ineligible')
- `ineligibility_reason` (text, nullable)
- `paid_at` (timestamptz, nullable)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

### **Missing Tables**

#### **transactions** (Ledger - MUST CREATE)
Purpose: Audit trail for all balance changes
Required columns:
- `id` (UUID, PK)
- `user_id` (UUID, FK → profiles.id)
- `type` (text) - welcome_bonus, daily_checkin, task_reward, referral_reward, withdrawal, withdrawal_refund, adjustment
- `amount` (numeric)
- `balance_after` (numeric)
- `reference_id` (UUID, nullable) - References task_completion, referral, withdrawal
- `created_at` (timestamptz)

**Idempotency constraints needed:**
- Unique constraint on (user_id, type='welcome_bonus') - Only one welcome bonus
- Unique constraint on (user_id, DATE(created_at), type='daily_checkin') - One check-in per day
- Unique constraint on (reference_id) where type='task_reward' - One reward per task completion
- Unique constraint on (reference_id) where type='referral_reward' - One reward per referral

#### **withdrawals** (New minimum balance system)
Purpose: Replace top-5 system with minimum balance withdrawals
Required columns:
- `id` (UUID, PK)
- `user_id` (UUID, FK → profiles.id)
- `amount` (numeric) - Requested amount
- `status` (text) - 'pending', 'paid', 'rejected'
- `bank_name` (text) - Copied from profile at request time
- `account_number` (text) - Copied from profile at request time
- `account_name` (text) - Copied from profile at request time
- `rejection_reason` (text, nullable)
- `requested_at` (timestamptz)
- `processed_at` (timestamptz, nullable)

---

## 4. RLS Policies - Security Issues ⚠️

### **Critical Security Vulnerabilities Found:**

1. **profiles table**
   - Current policy: Users can update ANY column in their own row
   - **VULNERABILITY:** Users can change `usdt_balance`, `points`, `role` from browser
   - **FIX NEEDED:** Restrict client updates to safe columns only (username, bank details)

2. **task_completions table**
   - Current policy: Users can update their own task completions
   - **VULNERABILITY:** Users could mark tasks completed without admin approval
   - **FIX NEEDED:** Only allow insert; completion must be server-side

3. **referrals table**
   - Current policy: Anyone can insert referral rows
   - **VULNERABILITY:** Users could create fake referrals
   - **FIX NEEDED:** Only server-side code can create referrals

### **Balance-Changing Operations Audit:**

✅ **Currently Server-Side:**
- Task completion rewards (`task-actions.ts`)
- Referral payouts (`referral-payout.ts`)
- Daily check-in (`daily-checkin.ts`)

❌ **Potential Client-Side Vulnerabilities:**
- Direct Supabase client updates to `profiles.usdt_balance`
- Direct Supabase client updates to `profiles.points`
- Direct Supabase client updates to `task_completions.status`

---

## 5. Currency & Points References

### **Files containing USDT/$  references:**

**UI Text:**
- `app/signup/page.tsx` - "$2 Welcome Bonus", "USDT", "$1 referral reward"
- `app/login/page.tsx` - "USDT balance", testimonial
- `app/dashboard/page.tsx` - "USDT Balance", "$" formatting
- `app/withdrawal/page.tsx` - "$100 minimum", "$" formatting, "USDT"
- `app/tasks/page.tsx` - "earn USDT and points"
- `app/leaderboard/page.tsx` - Shows points
- `components/task-card.tsx` - "$" formatting for rewards
- `lib/actions/daily-checkin.ts` - "$0.50" hardcoded
- `lib/actions/referral-payout.ts` - "$1 reward" hardcoded

### **Files containing points references:**

- `app/dashboard/page.tsx` - Points card, points display
- `app/leaderboard/page.tsx` - Leaderboard ranked by points
- `app/signup/page.tsx` - "20 points bonus"
- `lib/actions/daily-checkin.ts` - "5 points" reward
- `lib/actions/referral-payout.ts` - "10 points" reward
- `lib/types/database.ts` - `profiles.points`

### **Files containing top-5 withdrawal references:**

- `app/withdrawal/page.tsx` - "top 5 earners on the leaderboard", "$100 minimum", winner ranks
- `app/admin/withdrawals/page.tsx` - Admin view of winners
- `app/admin/rounds/page.tsx` - Manage withdrawal rounds

---

## 6. Current Reward Values

### **Hardcoded in Code:**

| **Action** | **Current Value** | **Config Constant** |
|------------|-------------------|---------------------|
| Welcome Bonus | $2 (2.0 USDT) + 20 points | WELCOME_BONUS = 5000 (Naira) |
| Daily Check-in | $0.50 (0.5 USDT) + 5 points | DAILY_CHECKIN_REWARD = 200 (Naira) |
| Referral Reward | $1 (1.0 USDT) + 10 points | REFERRAL_REWARD = 1000 (Naira) |
| Withdrawal Minimum | $100 (top-5 system) | MIN_WITHDRAWAL = 50000 (Naira) |

### **Task Rewards (Admin-entered):**

Tasks have dynamic rewards set by admin in `tasks.reward_amount`.
Current tasks in database are unknown (need to query live database).

**⚠️ IMPORTANT:** DO NOT auto-convert existing task rewards. Admin will re-enter them manually.

---

## 7. Testimonials & Marketing Claims

### **Login Page (`app/login/page.tsx`):**
```
"Best platform I've used for earning online. Simple, reliable, and pays on time!" - Sarah M.
```

### **Task Description (`app/login/page.tsx`):**
```
"Access hundreds of tasks and start earning instantly"
```

**Note:** Per requirements, these should NOT be changed. Just documented here.

---

## 8. Legacy Items to Deprecate

### **To Stop Using (but keep in database for now):**

1. **`profiles.points` column** - Remove from all UI and logic
2. **`withdrawal_rounds` table** - Replace with simple payment date config
3. **`withdrawal_winners` table** - Replace with new `withdrawals` table

**Decision needed:** Should we drop these tables/columns? Or keep for historical data?

---

## 9. Ad Network Integration

### **Current Setup:**

- Ad tasks have `ad_network_slot` field containing script HTML
- Script is injected when user clicks "Perform Task" button
- Scripts are removed after 5 seconds
- **This must remain unchanged** ✅

### **Ad Network Meta Tags (app/layout.tsx):**
- Monetag verification tag
- HilltopAds verification tag (c1d3661eb7fdfa46da7eaf074fb561b6116cd24)
- **These must NOT be removed** ✅

---

## 10. Task Types & Flows

### **Ad Tasks (type='ad'):**
1. User clicks "Perform Task"
2. Ad network script fires immediately
3. Task marked completed instantly
4. Reward credited immediately
5. Task moves to completed page

### **Social Tasks (type='social'):**
1. User clicks "Perform Task" → Opens link in new tab
2. Status set to "verifying"
3. 5-minute countdown starts
4. After 5 minutes: auto-complete, credit reward
5. User can click "Redo Task" if they forgot to complete it
6. Task stays on main page during verification
7. **"Tasks are monitored" popup warning must remain** ✅

### **"Other" Tasks (Future?):**
Per requirements, there's mention of "Other" tasks with:
- Perform Task opens link
- Separate "Submit Proof" step
- Admin approval required
- **Currently NOT implemented in codebase** ❓

---

## 11. Missing Features (To Be Built)

1. **Public Landing Page** - Currently `/` redirects to login
2. **Transactions Ledger Table** - No audit trail exists
3. **Bank Payout System** - Only wallet_address exists
4. **Minimum Balance Withdrawals** - Currently top-5 system
5. **Admin Withdrawals Manager** - Currently only shows winners
6. **Config File** - All values hardcoded

---

## 12. Files Changed Since Last Session

**Recent bug fixes (pushed today):**
- `app/tasks/page.tsx` - Fixed 5-minute task completion
- `components/task-card.tsx` - Removed duplicate completion logic

---

## 13. Summary & Recommendations

### **What's Working Well:**
✅ Authentication and user management  
✅ Task system with ad network integration  
✅ Referral system  
✅ Daily check-in  
✅ Admin panel  
✅ 5-minute social task verification  

### **Critical Security Issues:**
❌ Users can modify their own balance from browser  
❌ Users can modify their own points from browser  
❌ Users can change their role to admin from browser  
❌ Users can mark tasks completed without verification  

### **Major Architectural Changes Needed:**
1. Create transactions ledger table
2. Add idempotency constraints
3. Rename usdt_balance → balance
4. Add total_earned column
5. Add bank payout fields
6. Create new withdrawals table
7. Restrict RLS policies
8. Create config file
9. Replace all $ and USDT with ₦
10. Remove points system
11. Build public landing page
12. Add withdrawal management for admins

---

## 14. Ready for Phase 1?

**Phase 1 Scope:** Security Hardening & Database Foundation

Before proceeding, please confirm:
- [ ] You've reviewed this audit report
- [ ] You approve the security fixes
- [ ] You approve the database changes
- [ ] You're ready to test after Phase 1 (will require running SQL migration + reset script)

**Estimated Phase 1 Duration:** 1-2 hours  
**Files to Change:** ~15 files  
**SQL Migrations:** 2-3 files (additive + reset script)

---

**AWAITING YOUR APPROVAL TO PROCEED TO PHASE 1** 🚦
