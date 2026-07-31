CREATE TABLE public.nearby_places (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  external_id TEXT,
  source TEXT NOT NULL DEFAULT 'mapbox',
  name TEXT NOT NULL,
  category TEXT,
  address TEXT,
  phone TEXT,
  rating NUMERIC,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  distance_m DOUBLE PRECISION,
  is_emergency BOOLEAN NOT NULL DEFAULT false,
  raw JSONB,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, source, external_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.nearby_places TO authenticated;
GRANT ALL ON public.nearby_places TO service_role;

ALTER TABLE public.nearby_places ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own nearby places"
ON public.nearby_places FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_nearby_places_user ON public.nearby_places (user_id, fetched_at DESC);