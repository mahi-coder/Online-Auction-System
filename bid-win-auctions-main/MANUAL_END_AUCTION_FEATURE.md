# Manual End Auction Feature

## Overview
Added functionality for auction sellers to manually end their auctions before the scheduled end time. When an auction is manually ended, the current highest bidder (if any) becomes the winner.

## Files Created/Modified

### New Hook: [src/hooks/useEndAuction.tsx](src/hooks/useEndAuction.tsx)
- **Purpose**: Handle auction ending logic with validation
- **Key Features**:
  - Verifies user is the auction seller
  - Prevents ending already-ended auctions
  - Automatically sets winner_id to highest bidder (if bids exist)
  - Updates `is_ended`, `is_live`, and `end_time` fields
  - Includes error handling and loading state

**Key Function:**
```typescript
const endAuction = async (auctionId: string): Promise<boolean>
```

### Updated Page: [src/pages/AuctionDetail.tsx](src/pages/AuctionDetail.tsx)
- **Changes**:
  1. Added `Power` icon import from lucide-react
  2. Added `useEndAuction` hook import
  3. Integrated `useEndAuction` hook with state management
  4. Added `handleEndAuction` function with confirmation dialog
  5. Added "End Auction Now" button in actions section

**Button Features:**
- Red/destructive variant for visual emphasis
- Only visible to auction seller
- Only visible when auction is live and not ended
- Shows loading state while ending
- Confirmation dialog before action
- Auto-refreshes page after successful end

## How It Works

### When Seller Clicks "End Auction Now"
1. Confirmation dialog appears
2. If confirmed:
   - Hook verifies seller ownership
   - Fetches highest bid (if any)
   - Updates auction record:
     - `is_ended: true`
     - `is_live: false`
     - `end_time: current timestamp`
     - `winner_id: bidder_id of highest bid` (or null if no bids)
   - Shows success toast
   - Refreshes page after 1.5 seconds

### Validation
- Only seller can end auction (server-side RLS policy enforces this)
- Cannot end already-ended auctions
- Cannot end closed auctions (past end_time)
- All changes recorded with proper timestamps

## User Experience

### Seller View (Auction Detail Page)
```
[Watchlist Button] [Share Button]
[End Auction Now] ← Red button (full width)
```

### Visibility Rules
- Button appears only if:
  - ✅ User owns the auction (seller_id matches user.id)
  - ✅ Auction is live (is_live = true)
  - ✅ Auction hasn't ended (is_ended = false AND current_time < end_time)

- Button appears regardless of:
  - Number of bids placed
  - Current bid amount
  - Time remaining

## Winner Determination

When auction is manually ended:
- **If bids exist**: Highest bidder becomes winner
- **If no bids**: No winner is assigned (auction ends with no winner)

This uses a simple `ORDER BY amount DESC LIMIT 1` query on the bids table to find the highest bid.

## Integration Points

The feature integrates with existing systems:
- **Authentication**: Uses `useAuth()` to verify seller
- **Database**: Uses Supabase `auctions` and `bids` tables
- **UI Feedback**: Uses `useToast()` for notifications
- **Page Navigation**: Auto-refresh via `window.location.reload()`
- **Real-time Updates**: Supabase subscriptions will trigger page updates

## Error Handling

Possible error messages:
- "User not authenticated" - User session lost
- "Auction not found" - Invalid auction ID
- "Only the auction seller can end this auction" - User is not seller
- "This auction has already ended" - Duplicate end attempt
- "[Database error]" - Supabase connection or permissions issue

All errors are displayed via toast notifications with destructive styling.

## Testing Checklist

- [ ] Create auction as seller
- [ ] Verify "End Auction Now" button appears on seller's auction detail
- [ ] Verify button is hidden on other users' auction detail pages
- [ ] Click "End Auction Now" on live auction with bids
- [ ] Confirm dialog appears
- [ ] Cancel dialog - auction should remain live
- [ ] Click "End Auction Now" again and confirm
- [ ] Verify success toast appears
- [ ] Verify page refreshes and shows "Auction Closed"
- [ ] Check Supabase dashboard to verify:
  - `is_ended: true`
  - `is_live: false`
  - `winner_id: set to highest bidder`
  - `end_time: current timestamp`
- [ ] Test ending auction with no bids (winner_id should be null)
- [ ] Try to end already-ended auction (should show error)
- [ ] Verify non-seller cannot end auction (button not visible)
