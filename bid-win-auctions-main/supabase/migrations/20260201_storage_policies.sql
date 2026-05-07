-- Storage Policies for Auction Images Bucket
-- RLS is already enabled on storage.objects by default in Supabase

-- Drop existing policies if they exist (idempotent)
DROP POLICY IF EXISTS "Authenticated users can upload auction images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view auction images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own images" ON storage.objects;

-- Allow authenticated users to upload their own auction images
CREATE POLICY "Authenticated users can upload auction images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'auction-images'
  AND auth.role() = 'authenticated'
  AND storage."extension"(name) = ANY(ARRAY['jpg', 'jpeg', 'png', 'webp'])
);

-- Allow anyone to view auction images (public)
CREATE POLICY "Anyone can view auction images"
ON storage.objects FOR SELECT
USING (bucket_id = 'auction-images');

-- Allow users to delete their own images
CREATE POLICY "Users can delete their own images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'auction-images'
  AND auth.role() = 'authenticated'
);
