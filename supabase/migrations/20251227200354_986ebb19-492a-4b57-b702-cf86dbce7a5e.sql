-- Create weight_logs table for BMI/weight tracking
CREATE TABLE public.weight_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
    weight_kg NUMERIC(5,2) NOT NULL,
    height_cm NUMERIC(5,2),
    bmi NUMERIC(5,2),
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create nutrition_logs table for food, treats, supplements
CREATE TABLE public.nutrition_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
    log_type TEXT NOT NULL CHECK (log_type IN ('food', 'treat', 'supplement')),
    item_name TEXT NOT NULL,
    quantity TEXT,
    calories INTEGER,
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    log_time TIME,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create activity_logs table for toys/playtime
CREATE TABLE public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
    activity_type TEXT NOT NULL CHECK (activity_type IN ('play', 'walk', 'training', 'grooming', 'other')),
    toy_name TEXT,
    duration_minutes INTEGER,
    intensity TEXT CHECK (intensity IN ('low', 'medium', 'high')),
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create vet_locations table for nearby vets (placeholder data)
CREATE TABLE public.vet_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT,
    phone TEXT,
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),
    rating NUMERIC(2,1),
    is_emergency BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.weight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vet_locations ENABLE ROW LEVEL SECURITY;

-- RLS policies for weight_logs
CREATE POLICY "Users can manage weight logs for their pets"
ON public.weight_logs FOR ALL
USING (EXISTS (SELECT 1 FROM pets WHERE pets.id = weight_logs.pet_id AND pets.user_id = auth.uid()));

-- RLS policies for nutrition_logs
CREATE POLICY "Users can manage nutrition logs for their pets"
ON public.nutrition_logs FOR ALL
USING (EXISTS (SELECT 1 FROM pets WHERE pets.id = nutrition_logs.pet_id AND pets.user_id = auth.uid()));

-- RLS policies for activity_logs
CREATE POLICY "Users can manage activity logs for their pets"
ON public.activity_logs FOR ALL
USING (EXISTS (SELECT 1 FROM pets WHERE pets.id = activity_logs.pet_id AND pets.user_id = auth.uid()));

-- RLS policy for vet_locations (public read)
CREATE POLICY "Anyone can view vet locations"
ON public.vet_locations FOR SELECT USING (true);

-- Insert sample vet locations
INSERT INTO public.vet_locations (name, address, phone, latitude, longitude, rating, is_emergency) VALUES
('PawCare Emergency Vet', '123 Pet Street, Downtown', '(555) 911-PETS', 37.7749, -122.4194, 4.8, true),
('Happy Paws Veterinary', '456 Animal Ave, Midtown', '(555) 234-5678', 37.7849, -122.4094, 4.5, false),
('City Pet Hospital', '789 Vet Blvd, Uptown', '(555) 345-6789', 37.7649, -122.4294, 4.7, true),
('Furry Friends Clinic', '321 Care Lane, Suburbs', '(555) 456-7890', 37.7549, -122.4394, 4.3, false),
('24/7 Pet Emergency Center', '555 Emergency Dr', '(555) 999-HELP', 37.7949, -122.4494, 4.9, true);