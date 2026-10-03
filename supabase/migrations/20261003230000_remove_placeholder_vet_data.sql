-- Remove development-only placeholder vet locations.
-- Production provider data should be inserted only after verification.
DELETE FROM public.vet_locations
WHERE phone IN ('(555) 911-PETS','(555) 234-5678','(555) 345-6789','(555) 456-7890','(555) 999-HELP')
   OR name IN ('PawCare Emergency Vet','Happy Paws Veterinary','City Pet Hospital','Furry Friends Clinic','24/7 Pet Emergency Center');
