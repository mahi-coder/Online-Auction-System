-- Fix RLS policy to allow bid updates to auction current_bid and bid_count
-- The issue: Bidders cannot update the auction's current_bid because the existing policy
-- only allows sellers to update their own auctions
-- Solution: Create a function with SECURITY DEFINER that bypasses RLS

-- Step 1: Create a function to update auction current bid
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

-- Step 2: Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.update_auction_bid(UUID, DECIMAL, INTEGER) TO authenticated;

-- Verify the function exists
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public' AND routine_name = 'update_auction_bid';
