-- Fix RLS policies to handle authenticated users properly

-- Drop existing policies
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated users can create auctions" ON public.auctions;
DROP POLICY IF EXISTS "Authenticated users can place bids" ON public.bids;
DROP POLICY IF EXISTS "Users can add to their watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can add to notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can create their own payments" ON public.payments;

-- Profiles policies - allow users to insert their own profile
CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT 
  WITH CHECK (
    auth.uid() = user_id AND
    auth.uid() IS NOT NULL
  );

-- Auctions policies - allow authenticated users to create auctions
CREATE POLICY "Authenticated users can create auctions" ON public.auctions
  FOR INSERT 
  WITH CHECK (
    auth.uid() = seller_id AND 
    auth.uid() IS NOT NULL
  );

-- Bids policies - allow authenticated users to place bids
CREATE POLICY "Authenticated users can place bids" ON public.bids
  FOR INSERT 
  WITH CHECK (
    auth.uid() = bidder_id AND 
    auth.uid() IS NOT NULL
  );

-- Watchlist policies
CREATE POLICY "Users can add to their watchlist" ON public.watchlist
  FOR INSERT 
  WITH CHECK (
    auth.uid() = user_id AND 
    auth.uid() IS NOT NULL
  );

-- Notifications policies
CREATE POLICY "System can insert notifications" ON public.notifications
  FOR INSERT 
  WITH CHECK (true);

-- Payments policies
CREATE POLICY "Users can create their own payments" ON public.payments
  FOR INSERT 
  WITH CHECK (
    auth.uid() = user_id AND 
    auth.uid() IS NOT NULL
  );
