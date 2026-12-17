# Withdrawal Fee Payment System - Implementation Complete

## Overview
A complete withdrawal fee payment system has been implemented where admins can toggle ON/OFF a fee requirement for withdrawals. When enabled, users must pay a fee before their withdrawal request is processed.

## System Flow

### User Flow
1. **User requests withdrawal** → Withdrawal is created with status `pending_fee_confirmation`
2. **User sees payment details** → Account: 8132437076, Name: Ogu chidubem bright, Bank: Momo bank
3. **User pays the fee** → Clicks "I Have Paid" button
4. **System records payment** → Fee payment created with status `pending`
5. **User waits** → Sees "Waiting for Admin Confirmation" message
6. **Admin confirms** → Withdrawal automatically becomes `pending` (ready for processing)
7. **Admin processes withdrawal** → Normal withdrawal flow continues

### Admin Flow
1. **Admin enables fee** → Toggle ON in Admin Dashboard
2. **Admin sets amount** → Configure fee amount (default ₦2,000)
3. **Admin views pending payments** → Fee Payments page shows all pending confirmations
4. **Admin confirms payment** → Verifies bank transaction and clicks "Confirm Payment"
5. **System auto-processes** → Withdrawal moves to pending status automatically

## Files Created/Modified

### Database Schema
- **File**: `vantra/supabase/migrations/WITHDRAWAL_FEE_SYSTEM.sql`
- **Tables Created**:
  - `withdrawal_fee_settings` - Stores fee configuration (enabled/disabled, amount, payment details)
  - `withdrawal_fee_payments` - Records user fee payments and admin confirmations
- **Status Added**: `pending_fee_confirmation` to withdrawals table
- **RLS Policies**: Proper security policies for users and admins

### Server Actions
- **File**: `vantra/lib/actions/withdrawal-fee-actions.ts`
- **Functions**:
  - `getWithdrawalFeeSettings()` - Get current fee settings
  - `updateWithdrawalFeeSettings(isEnabled, feeAmount)` - Admin updates settings
  - `submitFeePayment(withdrawalId, feeAmount)` - User submits "I have paid"
  - `confirmFeePayment(paymentId)` - Admin confirms payment
  - `getPendingFeePayments()` - Get all pending fee confirmations

### Frontend Pages

#### User Withdrawal Page
- **File**: `vantra/app/withdrawal/page.tsx`
- **Features Added**:
  - Fee payment card showing when withdrawal requires fee
  - Payment account details with copy-to-clipboard
  - "I Have Paid" button
  - Waiting status display when pending confirmation
  - Rejection status display if payment not confirmed
  - Fee amount shown in "How Withdrawals Work" section
  - `pending_fee_confirmation` status badge in history

#### Admin Dashboard
- **File**: `vantra/app/admin/page.tsx`
- **Features Added**:
  - Withdrawal Fee Settings card with:
    - Toggle switch (ON/OFF)
    - Fee amount input field
    - Save button
    - Current fee display
    - Instructions on how the system works
  - Link to Fee Payments page

#### Admin Fee Payments Page
- **File**: `vantra/app/admin/fee-payments/page.tsx` (NEW)
- **Features**:
  - List of all pending fee payments
  - User information (username, email)
  - Fee amount display
  - Withdrawal request details
  - Submission timestamp
  - "Confirm Payment" button
  - Instructions for admins
  - Success/error messages

### Modified Server Actions
- **File**: `vantra/lib/actions/withdrawal-actions.ts`
- **Change**: Updated to check fee settings and create withdrawals with `pending_fee_confirmation` status when fee is enabled

## Database Schema Details

### withdrawal_fee_settings
```sql
- id: INTEGER (always 1 - single row)
- is_enabled: BOOLEAN (default: false)
- fee_amount: DECIMAL (default: 2000.00)
- payment_account_number: TEXT (default: '8132437076')
- payment_account_name: TEXT (default: 'Ogu chidubem bright')
- payment_bank_name: TEXT (default: 'Momo bank')
- updated_at: TIMESTAMPTZ
- updated_by: UUID (references profiles)
```

### withdrawal_fee_payments
```sql
- id: UUID (primary key)
- user_id: UUID (references profiles)
- withdrawal_id: UUID (references withdrawals, unique)
- fee_amount: DECIMAL
- status: TEXT ('pending' | 'confirmed' | 'rejected')
- paid_at: TIMESTAMPTZ
- confirmed_at: TIMESTAMPTZ
- confirmed_by: UUID (references profiles)
- rejection_reason: TEXT
- created_at: TIMESTAMPTZ
```

## Payment Account Details
- **Account Number**: 8132437076
- **Account Name**: Ogu chidubem bright
- **Bank**: Momo bank

These are hardcoded in the database and displayed to users when they need to pay the fee.

## Next Steps - IMPORTANT!

### 1. Run the SQL Migration
You **MUST** run the SQL migration in Supabase dashboard:
1. Go to Supabase Dashboard → SQL Editor
2. Open file: `vantra/supabase/migrations/WITHDRAWAL_FEE_SYSTEM.sql`
3. Copy all content
4. Paste into SQL Editor
5. Click "Run" (choose "Run and enable RLS" if prompted)

### 2. Test the Flow
1. **Enable fee in admin dashboard**:
   - Go to Admin Dashboard
   - Toggle withdrawal fee ON
   - Set amount (e.g., ₦2,000)
   - Click Save

2. **Test as user**:
   - Request a withdrawal (balance must be ≥ minimum)
   - You should see the fee payment card
   - Payment details should be displayed
   - Click "I Have Paid"
   - Should see waiting confirmation message

3. **Confirm as admin**:
   - Go to Admin Dashboard → Fee Payments
   - Should see the pending payment
   - Click "Confirm Payment"
   - Withdrawal should move to pending status

4. **Process withdrawal normally**:
   - Go to Admin Dashboard → Withdrawals
   - Should see the confirmed withdrawal in pending list
   - Process as normal (approve/reject)

### 3. Verify Features
- [ ] Fee toggle works in admin dashboard
- [ ] Fee amount can be changed
- [ ] User sees payment details when fee enabled
- [ ] "I Have Paid" creates fee payment record
- [ ] Admin sees pending payments
- [ ] Confirm button moves withdrawal to pending
- [ ] Withdrawal status badges show correctly
- [ ] Fee amount displays in info section

## Security Features
- Uses service role client to bypass RLS for balance updates
- Proper RLS policies ensure users can only see their own payments
- Admins can view/update all fee payments
- Status transitions are controlled server-side
- Amount validations prevent negative fees

## Status Flow Diagram
```
[User Requests Withdrawal]
         ↓
[pending_fee_confirmation] ← If fee enabled
         ↓
[User clicks "I Have Paid"]
         ↓
[Fee payment: pending]
         ↓
[Admin confirms payment]
         ↓
[Withdrawal: pending] ← Ready for admin processing
         ↓
[Admin approves/rejects]
         ↓
[paid OR rejected]
```

## Notes
- Fee is required for EVERY withdrawal (not one-time)
- Amount is deducted from balance immediately on request
- If fee payment is not confirmed, withdrawal stays in `pending_fee_confirmation` status
- Admin can configure any fee amount
- Payment account details are stored in database (can be changed via SQL if needed)
- System automatically moves withdrawal to pending after fee confirmation
- Uses service role key for all database updates that need to bypass RLS

## Configuration
All configuration is done through the Admin Dashboard. No code changes needed to:
- Enable/disable fee
- Change fee amount
- View pending payments
- Confirm payments

Payment account details are in the database and can be updated via SQL if needed in the future.
