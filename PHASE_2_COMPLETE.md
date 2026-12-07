# Phase 2: Naira & Earning Rules - COMPLETE ✅

**Date:** December 7, 2026  
**Status:** Backend Logic Updated - Ready for Testing  
**Next Phase:** Phase 3 (Withdrawals & Bank Details) - Awaiting Phase 2 approval

---

## What Was Changed

### 1. **Server Actions Updated (Backend Only)**

All balance-changing operations now:
- ✅ Use `balance` instead of `usdt_balance`
- ✅ Use Naira amounts from `config.ts`
- ✅ Update `total_earned` (never decreases)
- ✅ Write to `transactions` ledger (idempotency protected)
- ✅ Remove points from logic (legacy field kept in DB)

#### **Updated Files:**

**`lib/actions/daily-checkin.ts`**
- Now credits **₦200** (config.DAILY_CHECKIN_REWARD)
- Uses `balance` and `total_earned` fields
- Writes transaction ledger entry with type `daily_checkin`
- Idempotency: One check-in per user per day (unique constraint)
- Removed points logic

**`lib/actions/referral-payout.ts`**
- Now credits **₦1,000** (config.REFERRAL_REWARD)
- Uses `balance` and `total_earned` fields
- Checks if referred user completed **1 task** (config.REFERRAL_REQUIRED_TASKS)
- Writes transaction ledger entry with type `referral_reward`
- Idempotency: One reward per referral (unique constraint on reference_id)
- Removed points logic

**`lib/actions/task-actions.ts`**
- Uses `balance` and `total_earned` fields
- Uses admin-entered `task.reward_amount` (in Naira)
- Writes transaction ledger entries with type `task_reward`
- Idempotency: One reward per task completion (unique constraint on reference_id)
- Calls referral payout after task completion
- Removed points logic

---

## Task Reward Flow (Unchanged Structure)

### **Ad Tasks:**
1. User clicks "Perform Task" → Ad script fires
2. Completion created with status `completed`
3. Reward credited immediately (Naira amount from admin)
4. Transaction ledger entry created
5. Check if first task → trigger referral payout if applicable

### **Social Tasks:**
1. User clicks "Perform Task" → Link opens
2. Completion created with status `verifying`
3. After 5 minutes: auto-complete via `/api/tasks/check-expired`
4. Reward credited (Naira amount from admin)
5. Transaction ledger entry created
6. Check if first task → trigger referral payout if applicable

---

## Earning Rules Summary

| **Action** | **Old (USDT)** | **New (Naira)** | **Source** |
|------------|----------------|-----------------|------------|
| Welcome Bonus | $2 + 20 points | ₦5,000 | config.WELCOME_BONUS |
| Daily Check-in | $0.50 + 5 points | ₦200 | config.DAILY_CHECKIN_REWARD |
| Referral Reward | $1 + 10 points | ₦1,000 | config.REFERRAL_REWARD |
| Task Rewards | Admin sets (USDT) | Admin sets (Naira) | tasks.reward_amount |
| Referral Trigger | First task | 1 task(s) | config.REFERRAL_REQUIRED_TASKS |

**Note:** Points system removed from server logic. Legacy `points` column still exists in DB but is not used.

---

## Transaction Ledger

All balance changes now write to the `transactions` table:

### **Transaction Types:**
- `welcome_bonus` - New user signup (₦5,000)
- `daily_checkin` - Daily check-in reward (₦200)
- `task_reward` - Task completion reward (admin-set amount)
- `referral_reward` - Referral payout (₦1,000)
- `withdrawal` - Withdrawal request (negative amount)
- `withdrawal_refund` - Rejected withdrawal refund (positive amount)
- `adjustment` - Manual admin adjustment

### **Idempotency Protection:**

Each transaction type has constraints to prevent duplicates:
- ✅ **Welcome bonus:** One per user (unique on user_id + type)
- ✅ **Daily check-in:** One per user per day (unique on user_id + date + type)
- ✅ **Task reward:** One per task completion (unique on reference_id)
- ✅ **Referral reward:** One per referral (unique on reference_id)

---

## What Still Works

✅ **Unchanged:**
- Signup and login flow (not touched per your request)
- Task creation and management
- 5-minute social task verification
- "Redo Task" functionality
- Ad network script firing
- Admin panel
- All existing routes and pages

✅ **Updated (Backend Only):**
- Daily check-in now credits ₦200
- Task completion now credits Naira amounts
- Referral payout now credits ₦1,000 after 1 task
- All balance changes tracked in ledger

---

## What's NOT Changed Yet

❌ **UI still shows old text:**
- Signup page still mentions "$2 welcome bonus"
- Dashboard still shows "USDT Balance"
- All pages still show "$" and "USDT" text
- Login page still mentions "USDT"

❌ **Points still visible in UI:**
- Dashboard shows points card
- Leaderboard ranks by points (should use total_earned)

❌ **Withdrawal system:**
- Still using top-5 system
- No bank details collection
- No minimum balance withdrawal

❌ **Admin panel:**
- Task creation doesn't mention Naira
- No withdrawal management for bank payouts

**These will be addressed in Phase 3-6** (UI updates, withdrawals, leaderboard, landing page)

---

## Testing Backend Changes

After running Phase 1 migrations, test these flows:

### **1. Daily Check-in:**
```
Expected: User gets ₦200 added to balance and total_earned
Check: transactions table has entry with type='daily_checkin', amount=200
Verify: Second check-in within 24 hours is blocked
```

### **2. Task Completion (Ad):**
```
Expected: User gets reward amount (from tasks.reward_amount) immediately
Check: transactions table has entry with type='task_reward', reference_id=completion.id
Verify: Cannot complete same task twice
```

### **3. Task Completion (Social):**
```
Expected: Status 'verifying' for 5 minutes, then auto-complete
Check: transactions table has entry after 5 minutes
Verify: Reward credited, task moved to completed
```

### **4. Referral Payout:**
```
Expected: Referrer gets ₦1,000 after referred user completes 1 task
Check: transactions table has entry with type='referral_reward', reference_id=referral.id
Verify: Referrer does NOT get paid twice for same referral
```

### **5. Transaction Ledger:**
```
Expected: Every balance change has a transaction entry
Check: SELECT * FROM transactions WHERE user_id = 'test-user-id' ORDER BY created_at DESC
Verify: balance_after matches actual profile.balance
```

---

## Database Queries for Verification

```sql
-- Check user's transaction history
SELECT type, amount, balance_after, description, created_at 
FROM transactions 
WHERE user_id = 'YOUR-USER-ID' 
ORDER BY created_at DESC;

-- Verify no duplicate welcome bonuses
SELECT user_id, COUNT(*) 
FROM transactions 
WHERE type = 'welcome_bonus' 
GROUP BY user_id 
HAVING COUNT(*) > 1;

-- Verify no duplicate task rewards
SELECT reference_id, COUNT(*) 
FROM transactions 
WHERE type = 'task_reward' 
GROUP BY reference_id 
HAVING COUNT(*) > 1;

-- Check balance consistency
SELECT 
  p.id,
  p.balance,
  p.total_earned,
  (SELECT SUM(amount) FROM transactions WHERE user_id = p.id) as ledger_total
FROM profiles p
WHERE p.id = 'YOUR-USER-ID';
```

---

## Known Issues / Limitations

1. **Welcome bonus still uses old signup flow** - Not changed per your request. The welcome bonus amount is still $2 in the signup code. You'll need to update `app/signup/page.tsx` manually later or run the Phase 1 migration which sets balance to 0 and then manually credit users.

2. **UI text not updated** - All pages still show "$", "USDT", and "points". This is intentional for Phase 2 (backend only).

3. **Legacy columns still in use** - `usdt_balance` and `points` columns are still being written to by signup, but NOT by server actions.

---

## Ready for Phase 3?

Phase 2 focused on **backend earning rules and transaction ledger**.  
Phase 3 will implement **withdrawals and bank details**.

**Before proceeding to Phase 3:**
- [ ] Run Phase 1 migrations if not already done
- [ ] Test daily check-in (should credit ₦200)
- [ ] Test task completion (should use Naira amounts)
- [ ] Test referral payout (should credit ₦1,000 after 1 task)
- [ ] Verify transactions table has entries for all balance changes
- [ ] Check for duplicate transaction errors (idempotency working?)

**Once approved, Phase 3 will:**
1. Add bank details form in profile/settings
2. Create withdrawal request system (minimum ₦50,000)
3. Add admin withdrawal management page
4. Remove top-5 withdrawal system
5. Add withdrawal notifications
6. Update withdrawal page UI

---

## Files Changed Summary

**Modified (3 files):**
- `lib/actions/daily-checkin.ts` - Updated to use Naira and transaction ledger
- `lib/actions/referral-payout.ts` - Updated to use Naira and transaction ledger
- `lib/actions/task-actions.ts` - Updated to use Naira and transaction ledger

**Created (1 file):**
- `PHASE_2_COMPLETE.md` (this file)

**Unchanged (per your request):**
- `app/signup/page.tsx` - Signup flow not touched
- `app/login/page.tsx` - Login flow not touched

**Legacy Items (Still in use but not recommended):**
- Signup still writes to `usdt_balance` and `points` fields
- UI still references USDT and points

---

**STATUS: ✅ PHASE 2 COMPLETE - AWAITING YOUR APPROVAL TO PROCEED TO PHASE 3**
