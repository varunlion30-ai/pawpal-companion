-- Create enums for pet-related data
CREATE TYPE public.pet_species AS ENUM ('dog', 'cat', 'bird', 'fish', 'rabbit', 'hamster', 'other');
CREATE TYPE public.pet_gender AS ENUM ('male', 'female', 'unknown');
CREATE TYPE public.mood_type AS ENUM ('happy', 'lazy', 'anxious', 'sick', 'energetic', 'calm');
CREATE TYPE public.reminder_type AS ENUM ('feeding', 'walk', 'medication', 'grooming', 'vet_visit', 'other');
CREATE TYPE public.health_record_type AS ENUM ('vaccination', 'deworming', 'medication', 'vet_visit', 'weight', 'other');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  location TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create pets table
CREATE TABLE public.pets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  species pet_species NOT NULL DEFAULT 'dog',
  breed TEXT,
  age_years INTEGER,
  age_months INTEGER,
  gender pet_gender DEFAULT 'unknown',
  photo_url TEXT,
  personality_traits TEXT[],
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create health_records table
CREATE TABLE public.health_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  record_type health_record_type NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  record_date DATE NOT NULL DEFAULT CURRENT_DATE,
  next_due_date DATE,
  weight_kg DECIMAL(5,2),
  vet_name TEXT,
  vet_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create reminders table
CREATE TABLE public.reminders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reminder_type reminder_type NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  reminder_time TIME NOT NULL,
  days_of_week INTEGER[], -- 0=Sunday, 1=Monday, etc.
  is_active BOOLEAN DEFAULT true,
  last_triggered_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create mood_logs table
CREATE TABLE public.mood_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  mood mood_type NOT NULL,
  activity_notes TEXT,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create adoption_pets table (for community feature)
CREATE TABLE public.adoption_pets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  species pet_species NOT NULL,
  breed TEXT,
  age_years INTEGER,
  gender pet_gender,
  photo_url TEXT,
  description TEXT,
  location TEXT,
  contact_info TEXT,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create emergency_contacts table
CREATE TABLE public.emergency_contacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  contact_type TEXT NOT NULL, -- 'vet', 'emergency_vet', 'pet_poison_control', 'pet_store', 'other'
  address TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mood_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Pets policies
CREATE POLICY "Users can view their own pets" ON public.pets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own pets" ON public.pets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pets" ON public.pets
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own pets" ON public.pets
  FOR DELETE USING (auth.uid() = user_id);

-- Health records policies (access through pet ownership)
CREATE POLICY "Users can view health records for their pets" ON public.health_records
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.pets WHERE pets.id = health_records.pet_id AND pets.user_id = auth.uid())
  );

CREATE POLICY "Users can create health records for their pets" ON public.health_records
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.pets WHERE pets.id = health_records.pet_id AND pets.user_id = auth.uid())
  );

CREATE POLICY "Users can update health records for their pets" ON public.health_records
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.pets WHERE pets.id = health_records.pet_id AND pets.user_id = auth.uid())
  );

CREATE POLICY "Users can delete health records for their pets" ON public.health_records
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.pets WHERE pets.id = health_records.pet_id AND pets.user_id = auth.uid())
  );

-- Reminders policies
CREATE POLICY "Users can view their own reminders" ON public.reminders
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own reminders" ON public.reminders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reminders" ON public.reminders
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reminders" ON public.reminders
  FOR DELETE USING (auth.uid() = user_id);

-- Mood logs policies (access through pet ownership)
CREATE POLICY "Users can view mood logs for their pets" ON public.mood_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.pets WHERE pets.id = mood_logs.pet_id AND pets.user_id = auth.uid())
  );

CREATE POLICY "Users can create mood logs for their pets" ON public.mood_logs
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.pets WHERE pets.id = mood_logs.pet_id AND pets.user_id = auth.uid())
  );

CREATE POLICY "Users can delete mood logs for their pets" ON public.mood_logs
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.pets WHERE pets.id = mood_logs.pet_id AND pets.user_id = auth.uid())
  );

-- Adoption pets are viewable by everyone
CREATE POLICY "Anyone can view adoption pets" ON public.adoption_pets
  FOR SELECT USING (true);

-- Emergency contacts policies
CREATE POLICY "Users can view their own emergency contacts" ON public.emergency_contacts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own emergency contacts" ON public.emergency_contacts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own emergency contacts" ON public.emergency_contacts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own emergency contacts" ON public.emergency_contacts
  FOR DELETE USING (auth.uid() = user_id);

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name');
  RETURN NEW;
END;
$$;

-- Trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pets_updated_at
  BEFORE UPDATE ON public.pets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_reminders_updated_at
  BEFORE UPDATE ON public.reminders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_pets_user_id ON public.pets(user_id);
CREATE INDEX idx_health_records_pet_id ON public.health_records(pet_id);
CREATE INDEX idx_reminders_pet_id ON public.reminders(pet_id);
CREATE INDEX idx_reminders_user_id ON public.reminders(user_id);
CREATE INDEX idx_mood_logs_pet_id ON public.mood_logs(pet_id);
CREATE INDEX idx_mood_logs_log_date ON public.mood_logs(log_date);
CREATE INDEX idx_emergency_contacts_user_id ON public.emergency_contacts(user_id);