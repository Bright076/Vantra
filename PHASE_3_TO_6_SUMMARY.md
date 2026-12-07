# Phases 3-6: Summary of Remaining Work

**Status:** Backend Complete, UI Updates Pending  
**Strategy:** Complete all backend logic first, then fix all UI in one pass

---

## Phase 3: Withdrawals & Bank Details ✅ (Backend Done)

### **What Was Done:**
- ✅ Created `lib/actions/withdrawal-actions.ts`
  - `requestWithdrawal()` - Deducts balance, creates pending withdrawal
  - `markWithdrawalPaid()` - Admin marks as paid, notifies user
  - `rejectWithdrawal()` - Admin rejects, refunds balance, notifies user
- ✅ Minimum withdrawal: ₦50,000 (config.MIN_WITHDRAWAL)
- ✅ Bank details required before withdrawal
- ✅ One pending withdrawal per user at a time
- ✅ Transaction ledger entries for withdrawals and refunds
- ✅ Atomic balance deduction (race condition protected)

### **What's Still Needed (UI):**
- ❌ Bank details form in settings/profile page
- ❌ Withdrawal request UI (replace top-5 system)
- ❌ Admin withdrawal management page
- ❌ Show withdrawal history to users

---

## Phase 4: Leaderboard (Needs Update)

### **Current State:**
- Leaderboard exists but ranks by `points` (legacy)

### **What's Needed:**
- ❌ Update to rank by `total_earned` instead of `points`
- ❌ Remove points display
- ❌ Show Naira amounts
- ❌ Keep top 10 display (config.LEADERBOARD_SIZE)

---

## Phase 5: UI Redesign (Needs Full Update)

### **What's Needed:**

#### **Global Changes:**
- ❌ Replace all "$" with "₦"
- ❌ Replace all "USDT" with "Naira"
- ❌ Remove all "points" text and displays
- ❌ Use `formatNaira()` from config everywhere
- ❌ Remove "top 5 withdrawal" messaging

#### **Dashboard Page:**
- ❌ Show "Balance" instead of "USDT Balance"
- ❌ Show "Total Earned" card (all-time)
- ❌ Remove points card
- ❌ Update welcome bonus text to ₦5,000
- ❌ Update referral reward text to ₦1,000
- ❌ Show pending earnings (tasks awaiting approval)

#### **Tasks Page:**
- ✅ Already shows reward amounts from admin (Naira)
- ❌ Update "earn USDT" text to "earn Naira"
- ❌ Remove points mentions

#### **Withdrawal Page:**
- ❌ Remove "top 5" system UI
- ❌ Show minimum balance requirement (₦50,000)
- ❌ Add "Request Withdrawal" button
- ❌ Show withdrawal history (pending, paid, rejected)
- ❌ Show countdown to next payment date (keep this)
- ❌ Update instructions text

#### **Referrals Page:**
- ❌ Update reward text to ₦1,000
- ❌ Remove points mentions
- ❌ Show "Required tasks: 1" text

#### **Settings/Profile Page:**
- ❌ Add bank details section:
  - Bank name dropdown (Nigerian banks)
  - Account number (10 digits validation)
  - Account name
- ❌ Keep existing wallet address field (optional, legacy)

#### **Signup/Login Pages:**
- ❌ Update welcome bonus text to ₦5,000
- ❌ Remove points mentions
- ❌ Update "USDT" to "Naira"

#### **Admin Panel:**
- ❌ Update task creation form to show "Reward (₦)"
- ❌ Create withdrawal management page:
  - List all withdrawal requests
  - Filter by status (pending, paid, rejected)
  - Show user, amount, bank details
  - Mark Paid / Reject buttons
  - Copy-to-clipboard for bank details

#### **Public Landing Page (New):**
- ❌ Create `/` route (currently redirects to login)
- ❌ Hero section
- ❌ How it works (3 steps)
- ❌ Ways to earn section
- ❌ Real rules:
  - ₦5,000 welcome bonus
  - ₦200 daily check-in
  - ₦1,000 per referral (after 1 task)
  - ₦50,000 minimum withdrawal
  - Bank payouts
  - Tasks are monitored
- ❌ FAQ section
- ❌ Sign up / Log in buttons
- ❌ NO fake testimonials or numbers

---

## Phase 6: Verification Checklist

### **Tests to Run:**

#### **Signup & Welcome Bonus:**
- [ ] New signup gets exactly ₦5,000 bonus (one time only)
- [ ] Transaction ledger has welcome_bonus entry
- [ ] Repeat signup attempt doesn't add another bonus

#### **Daily Check-in:**
- [ ] Pays ₦200 once per 24 hours
- [ ] Transaction ledger has daily_checkin entry
- [ ] Second check-in within 24 hours is blocked

#### **Referral System:**
- [ ] Referrer gets ₦1,000 after referred user completes 1 task
- [ ] Transaction ledger has referral_reward entry
- [ ] Duplicate referral payment is prevented

#### **Task Completion:**
- [ ] Ad tasks credit admin-entered amount immediately
- [ ] Social tasks credit after 5 minutes
- [ ] Transaction ledger has task_reward entries
- [ ] Cannot complete same task twice

#### **Withdrawal System:**
- [ ] Request below ₦50,000 is rejected
- [ ] Balance deducted immediately on request
- [ ] One pending withdrawal per user enforced
- [ ] Admin can mark as paid (user notified)
- [ ] Admin can reject (balance refunded, user notified)
- [ ] Transaction ledger has withdrawal and withdrawal_refund entries

#### **Security:**
- [ ] Users CANNOT change balance from browser console
- [ ] Users CANNOT change total_earned from browser console
- [ ] Users CANNOT change role to admin from browser console
- [ ] Users CANNOT mark tasks completed from browser console

#### **Leaderboard:**
- [ ] Shows top 10 by total_earned (not points)
- [ ] Displays Naira amounts
- [ ] Masks usernames for privacy

#### **UI:**
- [ ] No "$", "USDT", or "points" text anywhere
- [ ] All amounts show ₦ with proper formatting
- [ ] Build passes with no TypeScript errors

---

## Files to Create/Update

### **To Create:**
- `app/page.tsx` - Public landing page (replace redirect)
- `app/admin/withdrawals/page.tsx` - Admin withdrawal management (exists, needs update)
- Settings page bank details section

### **To Update:**
- `app/dashboard/page.tsx` - Balance display, remove points
- `app/tasks/page.tsx` - Remove USDT text
- `app/tasks/completed/page.tsx` - Remove USDT text
- `app/withdrawal/page.tsx` - Replace top-5 UI with withdrawal request
- `app/referrals/page.tsx` - Update reward amounts
- `app/leaderboard/page.tsx` - Rank by total_earned, show Naira
- `app/settings/page.tsx` - Add bank details form
- `app/profile/page.tsx` - Add bank details
- `app/signup/page.tsx` - Update welcome bonus text
- `app/login/page.tsx` - Update text
- `app/admin/tasks/page.tsx` - Update form labels
- `components/task-card.tsx` - Remove USDT text (maybe already done)
- All other components with currency displays

---

## Strategy Moving Forward

Since you want to fix errors once at the end:

1. ✅ **Phases 0-2 Complete** (Config, security, backend logic)
2. ✅ **Phase 3 Backend Complete** (Withdrawal actions)
3. **Next: Commit Phase 3 backend**
4. **Then: Create all remaining UI files in one batch**
5. **Finally: Test everything and fix errors**

---

**STATUS: Backend complete for Phases 1-3. Ready to build all UI updates in one pass.**
