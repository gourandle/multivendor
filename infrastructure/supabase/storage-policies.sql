-- Run these in Supabase SQL editor after creating the 'product-images' bucket

-- Make product-images bucket public for reading
UPDATE storage.buckets
SET public = true
WHERE id = 'product-images';

-- Allow authenticated uploads (service role)
CREATE POLICY "Allow service role uploads"
ON storage.objects
FOR INSERT
TO service_role
WITH CHECK (bucket_id = 'product-images');

-- Allow public reads
CREATE POLICY "Allow public reads"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'product-images');

-- Allow service role to delete
CREATE POLICY "Allow service role deletes"
ON storage.objects
FOR DELETE
TO service_role
USING (bucket_id = 'product-images');

-- Allow vendor uploads via anon key with vendor path structure
CREATE POLICY "Allow vendor uploads to own folder"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = 'vendors'
);

-- Uploads folder for CSV files (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('vendor-uploads', 'vendor-uploads', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Service role can manage vendor uploads"
ON storage.objects
FOR ALL
TO service_role
USING (bucket_id = 'vendor-uploads');
