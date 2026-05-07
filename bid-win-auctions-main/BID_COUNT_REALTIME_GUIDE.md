# Bid Count Real-Time Update - Complete Setup Guide

## What's Been Fixed

1. **Database Function** - Created `update_auction_bid()` function that updates both `current_bid` AND `bid_count` via RPC
2. **Real-time Subscription** - Enhanced `useLiveAuctions` to properly refetch when auctions are updated
3. **Bid Count Display** - AuctionCard already displays bids count: `Bids: {auction.bidCount}`

## How It Works Now

```
User places bid
    ↓
Bid inserted into bids table
    ↓
RPC function updates auction (current_bid + bid_count)
    ↓
Real-time subscription detects UPDATE
    ↓
useLiveAuctions refetches all live auctions
    ↓
Bid count in auction cards updates automatically
```

## Step 1: Verify Database Function Exists

In your Supabase Dashboard, run:

```sql
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public' AND routine_name = 'update_auction_bid';
```

You should see: `update_auction_bid | FUNCTION`

If not, run this SQL first:

```sql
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

GRANT EXECUTE ON FUNCTION public.update_auction_bid(UUID, DECIMAL, INTEGER) TO authenticated;
```

## Step 2: Test in Your App

1. **Hard refresh browser**: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
2. **Clear browser cache**: Ctrl+Shift+Delete
3. **Go to auctions list** page (Index page)
4. **Open browser console**: F12 → Console tab
5. **Place a bid** on any auction:
   - Click on an auction
   - Join the auction if needed
   - Place a bid
6. **Check console for logs**:
   - You should see: `✅ Bid placed successfully - Auction updated via RPC`
   - You should see: `Live auction update received`
   - You should see: `Auction was updated, refetching live auctions...`
7. **Return to auctions list** or refresh page
8. **Verify bid count increased** on the auction card

## What You'll See

Before placing bid:
```
Current Bid
$100
Bids: 5
```

After placing bid of $222:
```
Current Bid
$222
Bids: 6  ← This increases!
```

## Troubleshooting

### Bid count not increasing
1. Check browser console (F12) for errors starting with ❌
2. Make sure you ran the SQL to create the database function
3. Hard refresh browser (Ctrl+Shift+R)
4. Check Network tab (F12 → Network) when placing bid:
   - Look for request to `update_auction_bid`
   - Should show 200 status
   - If 403, the RPC function isn't accessible

### Real-time updates not triggering
1. Check console logs for: `Live auction update received:`
2. If not appearing:
   - Try refreshing page
   - Check if auctions table has real-time enabled in Supabase Dashboard
   - Verify websocket is connected (should show in Network tab under WS)

### Bid count shows but doesn't update
1. The auction data might be cached
2. Hard refresh: Ctrl+Shift+R
3. Clear cache: Ctrl+Shift+Delete
4. Try placing another bid

## Console Logs You Should See

When placing a bid:
```
Placing secure bid with LKH protection: {...}
✅ Bid placed successfully - Auction updated via RPC: {
  auctionId: "...",
  newCurrentBid: 222,
  newBidCount: 6
}
Deriving new forward-secure key...
```

On the auctions list page:
```
Live auction update received: {
  eventType: 'UPDATE',
  new: { id: '...', current_bid: '222', bid_count: 6, ... }
}
Auction was updated, refetching live auctions...
```

In the auction detail page:
```
Auction update received: {
  eventType: 'UPDATE',
  ...
}
Refetching auction and bids after bid...
```

## If Still Not Working

Check these in order:

1. **Database function exists**: Run SELECT query above
2. **Function can be called**: In SQL Editor, run:
   ```sql
   SELECT public.update_auction_bid(
     '00000000-0000-0000-0000-000000000000'::uuid,
     100,
     1
   );
   ```
   Should show no error (it will try to update non-existent auction, which is fine)

3. **Real-time enabled**: In Supabase Dashboard → Database → Replication → auctions table should show realtime is ON

4. **Console logs**: Place a bid and check what errors appear in F12 → Console

5. **Network requests**: 
   - F12 → Network → place bid
   - Look for POST request to `/functions/v1/update_auction_bid` or similar
   - Check if it returns 200 or error

## Summary

Everything is now set up to:
1. ✅ Accept bids from users
2. ✅ Update current_bid and bid_count in database
3. ✅ Trigger real-time updates to all connected clients
4. ✅ Show updated bid count in auction cards

The bid count will automatically update in real-time as users place bids!
