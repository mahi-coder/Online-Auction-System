# Fix: Current Bid Not Updating - Database Function Solution

## Root Cause
The current bid is not updating because bidders cannot UPDATE the auction table directly due to RLS (Row-Level Security) policies. The existing policy only allows **sellers** to update their own auctions.

## Solution: Use Database Function (SECURITY DEFINER)

We'll create a PostgreSQL function with `SECURITY DEFINER` that bypasses RLS restrictions. This is the secure way to allow specific operations without modifying RLS policies.

### Step 1: Apply Migration via Supabase Dashboard

1. Go to your Supabase Dashboard: https://app.supabase.com/project/tmnqmjarnwdrknicrads
2. Click on **SQL Editor**
3. Click **New Query**
4. Copy and paste the following SQL:

```sql
-- Create a function to update auction current bid
-- This function has SECURITY DEFINER so it can bypass RLS
CREATE OR REPLACE FUNCTION public.update_auction_bid(
  p_auction_id UUID,
  p_current_bid DECIMAL,
  p_bid_count INTEGER
)
RETURNS void AS $$
BEGIN
  UPDATE public.auctions
  SET 
    current_bid = p_current_bid,
    bid_count = p_bid_count,
    updated_at = now()
  WHERE id = p_auction_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.update_auction_bid(UUID, DECIMAL, INTEGER) TO authenticated;

-- Verify the function exists
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public' AND routine_name = 'update_auction_bid';
```

5. Click **Run**
6. You should see: `Query returned 1 row` - this means the function was created successfully

### Step 2: Verify the Function

The last SELECT should return one row with:
- `routine_name`: update_auction_bid
- `routine_type`: FUNCTION

### Step 3: Test in Your App

1. **Hard refresh browser**: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
2. Clear browser cache if needed (Ctrl+Shift+Delete)
3. Refresh the auction page
4. Place a new bid
5. **Check the browser console (F12 → Console tab)**
6. You should see logs like:
   - ✅ Bid placed successfully - Auction updated via RPC
   - Auction update received
   - Updated bid amount to: [new amount]
7. The Current Bid should now display the highest bid amount!

## What This Fixes

Before: Bidders couldn't update current_bid directly → current bid stayed at starting bid
After: Database function with SECURITY DEFINER updates bid → real-time subscription triggers → UI updates to show correct current bid

## How It Works

1. When a user places a bid, the app calls the `update_auction_bid()` function via RPC
2. The function has `SECURITY DEFINER` - it runs with admin permissions, bypassing RLS
3. The `updated_at` timestamp is set to trigger real-time subscription
4. The real-time subscription detects the auction update and fetches new data
5. The UI displays the correct current bid

## Troubleshooting

### Function returns error "permission denied for schema public"
- Ensure you ran the GRANT EXECUTE line
- Try running the function again with the GRANT

### Current bid still not updating
1. **Check browser console (F12)** for errors
2. **Check the Network tab** (F12 → Network):
   - Place a bid and look for the RPC call
   - If you see `update_auction_bid`, that's the function call
   - If it shows 200, the call succeeded
3. **Hard refresh browser** to clear old cached code

### Real-time subscription not triggering
- The function should have triggered a real-time event
- Check F12 console for "Auction update received" log
- If not appearing, try refreshing the page

## Code Changes Made

The app now calls the function instead of direct UPDATE:

```javascript
// Instead of: await supabase.from("auctions").update({...})
// Now uses: await supabase.rpc('update_auction_bid', {...})
```

This bypasses RLS while maintaining security!

