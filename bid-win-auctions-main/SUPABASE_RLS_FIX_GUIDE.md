# Supabase RLS Policy Violation - Fix Guide

## Problem
You're getting: "new row violates row-level security policy" when trying to create auctions or place bids.

## Root Cause Analysis
The RLS policies are checking `auth.uid() = seller_id` and `auth.uid() = bidder_id`, but the auth session might not be properly authenticated when the operation runs.

## Solution: Quick Test First

### Step 1: Temporarily Disable RLS (Testing)
1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Create a new query and paste:

```sql
-- TEMPORARY: Disable RLS to verify it's the issue
ALTER TABLE public.auctions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments DISABLE ROW LEVEL SECURITY;
```

4. Click **Run**
5. Try creating an auction in your app - if it works, RLS is the issue
6. Check browser console (F12) for auth debugging logs

### Step 2: Verify Auth is Working
In your browser's Developer Tools (F12):
1. Go to **Console** tab
2. Try creating an auction
3. Look for logs that show:
   ```
   🔐 Auth Check: { userId: "YOUR_ID", userEmail: "...", authenticated: true }
   ```

### Step 3: Re-enable RLS (Production Fix)
Once you verify RLS was the issue:

```sql
-- RE-ENABLE RLS
ALTER TABLE public.auctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Verify policies exist (they should from initial migration)
-- If you need to recreate them, see the complete policies below
```

## Complete RLS Policies (If you need to recreate)

```sql
-- Profiles policies
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

CREATE POLICY "Profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Categories policies
DROP POLICY IF EXISTS "Categories are viewable by everyone" ON public.categories;

CREATE POLICY "Categories are viewable by everyone" ON public.categories
  FOR SELECT USING (true);

-- Auctions policies
DROP POLICY IF EXISTS "Auctions are viewable by everyone" ON public.auctions;
DROP POLICY IF EXISTS "Authenticated users can create auctions" ON public.auctions;
DROP POLICY IF EXISTS "Sellers can update their own auctions" ON public.auctions;

CREATE POLICY "Auctions are viewable by everyone" ON public.auctions
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create auctions" ON public.auctions
  FOR INSERT WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can update their own auctions" ON public.auctions
  FOR UPDATE USING (auth.uid() = seller_id);

-- Bids policies
DROP POLICY IF EXISTS "Bids are viewable by everyone" ON public.bids;
DROP POLICY IF EXISTS "Authenticated users can place bids" ON public.bids;

CREATE POLICY "Bids are viewable by everyone" ON public.bids
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can place bids" ON public.bids
  FOR INSERT WITH CHECK (auth.uid() = bidder_id);

-- Watchlist policies
DROP POLICY IF EXISTS "Users can view their own watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can add to their watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can remove from their watchlist" ON public.watchlist;

CREATE POLICY "Users can view their own watchlist" ON public.watchlist
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add to their watchlist" ON public.watchlist
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove from their watchlist" ON public.watchlist
  FOR DELETE USING (auth.uid() = user_id);

-- Notifications policies
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;

CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Payments policies
DROP POLICY IF EXISTS "Users can view their own payments" ON public.payments;
DROP POLICY IF EXISTS "Users can create their own payments" ON public.payments;

CREATE POLICY "Users can view their own payments" ON public.payments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own payments" ON public.payments
  FOR INSERT WITH CHECK (auth.uid() = user_id);
```

## Troubleshooting Checklist

- [ ] User is logged in (check Supabase Auth tab in dashboard)
- [ ] Browser console shows auth debugging logs when creating auction
- [ ] RLS disabled → auction creation works (confirms RLS is the issue)
- [ ] RLS re-enabled → auction creation still works (means policies are correct)
- [ ] user.id is not null in useAuth hook
- [ ] CreateAuction hook receives userId from useAuth
- [ ] seller_id is being set to user.id before insert
- [ ] Network tab shows auth headers in request (check under Application → Cookies → Auth token)

## If Still Failing After Re-enabling RLS

The issue might be that `auth.uid()` isn't matching your user_id column type. Check:

```sql
-- Check column types match
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'auth.users' AND column_name = 'id';

SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'auctions' AND column_name = 'seller_id';
```

Both should be `uuid`. If they're different, the comparison fails silently.

## Next Steps
1. Run the disable RLS command first
2. Test creating an auction
3. If it works, re-enable with the policies above
4. If it still fails, check the troubleshooting checklist
5. If still stuck, provide the browser console error messages
