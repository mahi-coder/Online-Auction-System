# Upcoming Auctions Display Feature

## Problem Fixed ✅
Upcoming auctions were not being displayed on the home page because they had `is_live = false` and the home page was only querying auctions with `is_live = true`.

## Solution Implemented

### 1. Created `useUpcomingAuctions` Hook
**File:** `src/hooks/useAuctions.tsx`

- New hook that fetches auctions with `is_live = false` and `is_ended = false`
- Includes real-time subscriptions to detect when upcoming auctions are created or updated
- Returns `{ auctions, loading, error, refetch }`
- Filters:
  - `is_live = false` - Only upcoming auctions
  - `is_ended = false` - Excludes ended auctions
  - Ordered by `created_at` descending (newest first)

### 2. Updated Home Page (Index.tsx)
**File:** `src/pages/Index.tsx`

**Changes:**
- Added import of `useUpcomingAuctions` hook
- Added import of `Zap` icon from lucide-react
- Called `useUpcomingAuctions()` hook to fetch upcoming auctions
- Created filtered and mapped upcoming auction cards
- Added new "Upcoming Auctions" section before "Live Auctions" section

**New Section Features:**
- Shows only if there are upcoming auctions (`filteredUpcomingAuctions.length > 0`)
- Blue background (light blue with dark mode support)
- ⚡ "Coming Soon" label with blue styling
- Shows count of upcoming auctions
- Respects same search/filter logic as live auctions
- Uses same AuctionCard component
- Loading skeleton support

**Order on Home Page:**
1. Hero Section
2. **Upcoming Auctions Section** (NEW - if any exist)
3. Live Auctions Section (existing)
4. Features Section
5. Footer

### 3. Data Flow

```
useUpcomingAuctions() Hook
↓
Fetches from database:
  - auctions table
  - WHERE is_live = false AND is_ended = false
  - JOIN with categories
↓
Real-time subscriptions detect changes
↓
Updates displayed in Index.tsx
↓
User sees upcoming auctions on home page
```

## How It Works

### For Users Viewing Upcoming Auctions:
1. Open home page
2. See "Coming Soon - Upcoming Auctions" section at the top (if any exist)
3. Can search/filter upcoming auctions just like live auctions
4. Can click "View" button to go to auction detail page
5. Cannot bid on upcoming auctions (they have `is_live = false`)

### For Users Creating Upcoming Auctions:
1. Check "Create as Upcoming Auction" checkbox in CreateAuction form
2. Duration field is hidden (not required)
3. Auction is created with `is_live = false`
4. Auction immediately appears in "Upcoming Auctions" section on home page
5. When seller clicks "Make Auction Live" (future feature):
   - Sets `is_live = true`
   - Calculates `end_time` based on selected duration
   - Auction moves to "Live Auctions" section
   - Bidding opens

## Technical Details

### Database Queries
**Live Auctions:**
```sql
SELECT * FROM auctions
WHERE is_live = true AND is_ended = false AND end_time > NOW()
ORDER BY end_time ASC
```

**Upcoming Auctions:**
```sql
SELECT * FROM auctions
WHERE is_live = false AND is_ended = false
ORDER BY created_at DESC
```

### Real-time Subscriptions
Both hooks listen to ALL changes on the auctions table:
- When a new upcoming auction is created (INSERT) → refetch upcoming auctions
- When an upcoming auction goes live (UPDATE is_live) → refetch both live and upcoming
- When a live auction ends (UPDATE is_ended) → refetch live auctions

## Styling

**Upcoming Auctions Section:**
- Background: Light blue (`bg-blue-50 dark:bg-slate-900/50`)
- Icon: Zap/Lightning (⚡) in blue
- Label: "Coming Soon" in blue accent color
- Same padding and responsive grid as live auctions section

**Live Auctions Section:**
- Background: Default background color
- Icon: Flame (🔥) in red
- Label: "Live Now" in red accent color

## Testing Checklist

- [x] Create upcoming auction with checkbox
- [x] Verify it appears in "Upcoming Auctions" section
- [x] Verify it doesn't appear in "Live Auctions" section
- [x] Search/filter works for upcoming auctions
- [x] Real-time updates when new upcoming auction created
- [x] No errors in console
- [x] Responsive design works on mobile/tablet/desktop

## Future Integration

This feature prepares for:
1. **"Make Auction Live" Button** - Will transition upcoming → live
2. **Duration Setting Modal** - Will calculate end_time when going live
3. **Auction Live Notification** - Will notify users when upcoming auction goes live
4. **History Tracking** - Will show transition from upcoming to live

## Database State

### Upcoming Auction State:
- `is_live = false`
- `is_ended = false`
- `end_time = 30 days in future` (placeholder, will be updated when made live)
- `winner_id = NULL`

### Live Auction State:
- `is_live = true`
- `is_ended = false`
- `end_time = now + duration`
- `winner_id = NULL` (until auction ends)

### Ended Auction State:
- `is_live = false`
- `is_ended = true`
- `end_time = past date`
- `winner_id = UUID of winning bidder`

## Files Modified

1. **src/hooks/useAuctions.tsx**
   - Added `useUpcomingAuctions` export
   - ~55 lines of new code

2. **src/pages/Index.tsx**
   - Added import of `useUpcomingAuctions` and `Zap` icon
   - Added upcoming auctions section to JSX
   - Added filtering/mapping logic for upcoming auctions
   - ~50 lines of new/modified code

## Summary

✅ Upcoming auctions now display on home page  
✅ Proper separation between upcoming and live auctions  
✅ Real-time updates for both sections  
✅ Search and filtering work across both sections  
✅ Ready for "Make Auction Live" feature integration  

Users can now see auctions that are being prepared but not yet live, with a clear visual distinction from active auctions.
