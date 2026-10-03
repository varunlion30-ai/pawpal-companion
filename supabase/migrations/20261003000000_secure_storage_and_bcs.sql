-- Keep uploaded images private to their owner at the storage policy boundary.
DROP POLICY IF EXISTS "Authenticated users can upload pet photos" ON storage.objects;

CREATE POLICY "Users can upload their own pet photos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'pet-photos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Body condition score is a validated 1–9 veterinary scoring scale.
ALTER TABLE public.weight_logs
  DROP CONSTRAINT IF EXISTS weight_logs_body_condition_score_check;

ALTER TABLE public.weight_logs
  ADD CONSTRAINT weight_logs_body_condition_score_check
  CHECK (body_condition_score IS NULL OR body_condition_score BETWEEN 1 AND 9);
