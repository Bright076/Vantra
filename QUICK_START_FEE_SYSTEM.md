# Quick Start - Withdrawal Fee System

## 🚀 Setup Steps (Do These First!)

### Step 1: Run SQL Migration
1. Open Supabase Dashboard: https://supabase.com/dashboard
2. Select your project
3. Go to **SQL Editor** (left sidebar)
4. Click **New Query**
5. Copy ALL content from: `vantra/supabase/migrations/WITHDRAWAL_FEE_SYSTEM.sql`
6. Paste into the query editor
7. Click **RUN** button
8. If prompted about RLS, choose **"Run and enable RLS"**
9. ✅ You should see "Success. No rows returned"

### Step 2: Redeploy to Vercel
Since we updated several frontend files, you need to redeploy:
```bash
git add .
git commit -m "Add withdrawal fee payment system"
git push
```
Vercel will auto-deploy, or manually trigger deployment from Vercel dashboard.

---

## 📋 How to Use

### For Admin (You)

#### Enable Withdrawal Fee:
1. Go to: `https://your-domain.com/admin`
2. Find **"Withdrawal Fee Settings"** card (orange card)
3. Toggle the switch to **ON** (turns green)
4. Set fee amount (default is ₦2,000)
5. Click **"Save Settings"**
6. ✅ Fee is now active!

#### Confirm User Payments:
1. Go to: `https://your-domain.com/admin`
2. Click **"Fee Payments"** card
3. You'll see list of pending payments with:
   - Username and email
   - Fee amount paid
   - Withdrawal details
   - Submission time
4. Verify payment in your bank (Momo bank - 8132437076)
5. Click **"Confirm Payment"** button
6. ✅ Withdrawal automatically moves to pending for processing

#### Disable Fee (Optional):
1. Go to Admin Dashboard
2. Toggle switch to **OFF**
3. Click **"Save Settings"**
4. ✅ Users can now withdraw without fee

---

### For Users

#### When Fee is Enabled:
1. User goes to Withdrawal page
2. Enters withdrawal amount
3. Clicks "Request Withdrawal"
4. **Fee payment card appears** with:
   - Fee amount: ₦2,000 (or whatever you set)
   - Payment details:
     - Account: 8132437076
     - Name: Ogu chidubem bright
     - Bank: Momo bank
   - Copy buttons for easy copying
5. User sends payment to that account
6. User clicks **"I Have Paid"**
7. Status changes to **"Waiting for Admin Confirmation"**
8. After admin confirms → withdrawal processes normally

---

## 🧪 Testing Guide

### Test 1: Enable Fee
- [ ] Go to admin dashboard
- [ ] Toggle fee ON
- [ ] Change amount to ₦1,500
- [ ] Click Save
- [ ] Should see success message

### Test 2: User Requests Withdrawal
- [ ] Login as regular user (not admin)
- [ ] Go to Withdrawal page
- [ ] Request a withdrawal (amount ≥ ₦10,000)
- [ ] Should see orange fee payment card
- [ ] Should see payment account details
- [ ] Click copy buttons (should copy to clipboard)

### Test 3: User Submits Payment
- [ ] Click "I Have Paid" button
- [ ] Should see yellow "Waiting for Admin Confirmation" card
- [ ] Orange fee card should disappear
- [ ] Cannot request another withdrawal yet

### Test 4: Admin Confirms
- [ ] Login as admin
- [ ] Go to Admin → Fee Payments
- [ ] Should see the pending payment
- [ ] Should show user info and fee amount
- [ ] Click "Confirm Payment"
- [ ] Should see success message
- [ ] Payment should disappear from list

### Test 5: Admin Processes Withdrawal
- [ ] Go to Admin → Withdrawals
- [ ] Should see the withdrawal in pending list
- [ ] Can now approve/reject normally
- [ ] User gets paid as usual

### Test 6: Disable Fee
- [ ] Go to admin dashboard
- [ ] Toggle fee OFF
- [ ] Click Save
- [ ] Request withdrawal as user
- [ ] Should NOT see fee card
- [ ] Withdrawal goes directly to pending

---

## 🔍 Where Everything Is

### Admin Pages:
- **Admin Dashboard**: `/admin` - Toggle fee ON/OFF, set amount
- **Fee Payments**: `/admin/fee-payments` - Confirm user payments
- **Withdrawals**: `/admin/withdrawals` - Process approved withdrawals

### User Pages:
- **Withdrawal Page**: `/withdrawal` - Request withdrawal, pay fee

### Database Tables:
- **withdrawal_fee_settings** - Fee configuration (1 row only)
- **withdrawal_fee_payments** - User payment records

### New Withdrawal Status:
- `pending_fee_confirmation` - User needs to pay fee
- `pending` - Ready for admin to process (normal)
- `paid` - Completed
- `rejected` - Rejected by admin

---

## 💰 Payment Account Details

**These are shown to users who need to pay:**
- Account Number: **8132437076**
- Account Name: **Ogu chidubem bright**
- Bank: **Momo bank**

To change these in the future, run SQL:
```sql
UPDATE withdrawal_fee_settings
SET 
  payment_account_number = 'NEW_NUMBER',
  payment_account_name = 'NEW_NAME',
  payment_bank_name = 'NEW_BANK'
WHERE id = 1;
```

---

## ⚠️ Important Notes

1. **Fee is per withdrawal** - Users must pay EVERY time they withdraw
2. **Balance is deducted immediately** - When user requests withdrawal
3. **Fee doesn't come from balance** - User pays fee separately to your account
4. **Auto-confirmation** - After you confirm fee, withdrawal moves to pending automatically
5. **Can change fee anytime** - Just update in admin dashboard
6. **Can disable anytime** - Toggle OFF and new withdrawals won't require fee

---

## 🐛 Troubleshooting

### "Withdrawal settings not found" error:
- Run the SQL migration again
- Check that `withdrawal_fee_settings` table exists

### Fee card not showing:
- Make sure fee is enabled in admin dashboard
- Check user balance is ≥ minimum withdrawal
- Refresh the page

### "Confirm Payment" not working:
- Check you're logged in as admin
- Check SUPABASE_SERVICE_ROLE_KEY is set in Vercel
- Check browser console for errors

### Payment account details wrong:
- Update via SQL (see Payment Account Details section above)

---

## 📊 Status Flow

```
User requests withdrawal (fee enabled)
         ↓
Status: pending_fee_confirmation
         ↓
User clicks "I Have Paid"
         ↓
Fee payment created (status: pending)
         ↓
Admin confirms payment
         ↓
Status: pending (ready for processing)
         ↓
Admin approves withdrawal
         ↓
Status: paid
```

---

## ✅ Checklist

Before going live:
- [ ] SQL migration ran successfully
- [ ] Redeployed to Vercel
- [ ] Tested enabling fee
- [ ] Tested user payment flow
- [ ] Tested admin confirmation
- [ ] Verified bank account details are correct
- [ ] Tested disabling fee
- [ ] Tested withdrawal status badges display correctly

You're all set! 🎉
