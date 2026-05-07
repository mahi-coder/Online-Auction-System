-- COMPREHENSIVE RLS POLICY FIX
-- This fixes the "violates row-level security policy" error

-- ============================================
-- DISABLE RLS TEMPORARILY FOR DEBUGGING
-- ============================================
-- If you want to test without RLS to verify it's the issue:

-- ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.auctions DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.bids DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.watchlist DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.payments DISABLE ROW LEVEL SECURITY;

-- ============================================
-- OR FIX THE POLICIES (RECOMMENDED)
-- ============================================

-- Drop all existing policies
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

DROP POLICY IF EXISTS "Categories are viewable by everyone" ON public.categories;

DROP POLICY IF EXISTS "Auctions are viewable by everyone" ON public.auctions;
DROP POLICY IF EXISTS "Authenticated users can create auctions" ON public.auctions;
DROP POLICY IF EXISTS "Sellers can update their own auctions" ON public.auctions;

DROP POLICY IF EXISTS "Bids are viewable by everyone" ON public.bids;
DROP POLICY IF EXISTS "Authenticated users can place bids" ON public.bids;

DROP POLICY IF EXISTS "Users can view their own watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can add to their watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can remove from their watchlist" ON public.watchlist;

DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;

DROP POLICY IF EXISTS "Users can view their own payments" ON public.payments;
DROP POLICY IF EXISTS "Users can create their own payments" ON public.payments;

-- ============================================
-- RECREATE PROFILES POLICIES
-- ============================================
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- ============================================
-- RECREATE CATEGORIES POLICIES
-- ============================================
CREATE POLICY "Categories are viewable by everyone" ON public.categories
  FOR SELECT USING (true);

-- ============================================
-- RECREATE AUCTIONS POLICIES
-- ============================================
CREATE POLICY "Auctions are viewable by everyone" ON public.auctions
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create auctions" ON public.auctions
  FOR INSERT WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can update their own auctions" ON public.auctions
  FOR UPDATE USING (auth.uid() = seller_id);

-- ============================================
-- RECREATE BIDS POLICIES
-- ============================================
CREATE POLICY "Bids are viewable by everyone" ON public.bids
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can place bids" ON public.bids
  FOR INSERT WITH CHECK (auth.uid() = bidder_id);

-- ============================================
-- RECREATE WATCHLIST POLICIES
-- ============================================
CREATE POLICY "Users can view their own watchlist" ON public.watchlist
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add to their watchlist" ON public.watchlist
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove from their watchlist" ON public.watchlist
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- RECREATE NOTIFICATIONS POLICIES
-- ============================================
CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications" ON public.notifications
  FOR INSERT USING (true) WITH CHECK (true);

-- ============================================
-- RECREATE PAYMENTS POLICIES
-- ============================================
CREATE POLICY "Users can view their own payments" ON public.payments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own payments" ON public.payments
  FOR INSERT WITH CHECK (auth.uid() = user_id);
