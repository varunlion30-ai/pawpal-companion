import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, Heart, MapPin, PawPrint, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PawIcon } from "@/components/icons/PawIcon";
import { toast } from "sonner";
import { Database } from "@/integrations/supabase/types";

type Species = Database["public"]["Enums"]["pet_species"];
type Gender = Database["public"]["Enums"]["pet_gender"];

const speciesOptions: { value: Species; label: string; emoji: string }[] = [
  { value: "dog", label: "Dog", emoji: "🐕" },
  { value: "cat", label: "Cat", emoji: "🐈" },
  { value: "bird", label: "Bird", emoji: "🐦" },
  { value: "rabbit", label: "Rabbit", emoji: "🐰" },
  { value: "hamster", label: "Hamster", emoji: "🐹" },
  { value: "fish", label: "Fish", emoji: "🐠" },
  { value: "other", label: "Other", emoji: "🐾" },
];

export default function Onboarding() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [location, setLocation] = useState("");
  const [petName, setPetName] = useState("");
  const [species, setSpecies] = useState<Species>("dog");
  const [breed, setBreed] = useState("");
  const [ageYears, setAgeYears] = useState("");
  const [gender, setGender] = useState<Gender>("unknown");

  useEffect(() => {
    if (!loading && !user) navigate("/auth", { replace: true });
    if (user) setOwnerName((current) => current || user.user_metadata?.full_name || "");
  }, [loading, navigate, user]);

  const saveOwner = async () => {
    if (!user || !ownerName.trim()) {
      toast.error("Please tell us your name first.");
      return false;
    }
    const { error } = await supabase.from("profiles").upsert(
      { user_id: user.id, full_name: ownerName.trim(), location: location.trim() || null },
      { onConflict: "user_id" },
    );
    if (error) {
      toast.error("We couldn't save your profile. Please try again.");
      return false;
    }
    await supabase.auth.updateUser({ data: { full_name: ownerName.trim() } });
    return true;
  };

  const handleContinue = async () => {
    if (step === 1 && await saveOwner()) setStep(2);
  };

  const finish = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || !petName.trim()) {
      toast.error("Add your pet's name to finish setup.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from("pets").insert({
        user_id: user.id,
        name: petName.trim(),
        species,
        breed: breed.trim() || null,
        age_years: ageYears ? Number(ageYears) : null,
        gender,
      });
      if (error) throw error;
      await supabase.auth.updateUser({ data: { onboarding_completed: true } });
      toast.success(`Welcome to PawPal, ${ownerName.trim()}! 🐾`);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      console.error("Onboarding error:", error);
      toast.error("We couldn't add your pet. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) {
    return <div className="min-h-screen grid place-items-center"><PawIcon className="text-primary animate-paw-bounce" size={48} /></div>;
  }

  return (
    <main className="min-h-screen px-4 py-8 sm:py-14 gradient-hero/5">
      <div className="mx-auto max-w-xl">
        <div className="mb-8 flex items-center justify-center gap-2 font-quicksand text-xl font-bold">
          <PawIcon className="text-primary" size={30} /> Paw<span className="text-primary">Pal</span>
        </div>
        <div className="mb-8 flex items-center justify-center gap-2" aria-label={`Step ${step} of 2`}>
          {[1, 2].map((number) => <span key={number} className={`h-2 w-16 rounded-full ${number <= step ? "bg-primary" : "bg-muted"}`} />)}
        </div>
        <Card className="border-border/60 shadow-card">
          {step === 1 ? (
            <>
              <CardHeader className="text-center">
                <div className="mx-auto mb-2 grid size-12 place-items-center rounded-2xl bg-primary/10"><Heart className="text-primary" /></div>
                <CardTitle className="font-quicksand text-2xl">Welcome to your pet-care home</CardTitle>
                <CardDescription>Start with a few details so PawPal can personalize your companion dashboard.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2"><Label htmlFor="owner-name">Your name</Label><Input id="owner-name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="How should we call you?" autoComplete="name" /></div>
                <div className="space-y-2"><Label htmlFor="owner-location"><MapPin className="mr-1 inline" size={14} />City (optional)</Label><Input id="owner-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Bengaluru, India" autoComplete="address-level2" /></div>
                <Button className="w-full" variant="hero" onClick={handleContinue}>Continue <ChevronRight size={18} /></Button>
              </CardContent>
            </>
          ) : (
            <form onSubmit={finish}>
              <CardHeader className="text-center">
                <div className="mx-auto mb-2 grid size-12 place-items-center rounded-2xl bg-mint-light"><PawPrint className="text-mint" /></div>
                <CardTitle className="font-quicksand text-2xl">Meet your first companion</CardTitle>
                <CardDescription>You can add as many pets as you like later.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2"><Label htmlFor="pet-name">Pet name</Label><Input id="pet-name" value={petName} onChange={(e) => setPetName(e.target.value)} placeholder="e.g. Luna" autoFocus /></div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2"><Label>Species</Label><Select value={species} onValueChange={(value) => setSpecies(value as Species)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{speciesOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.emoji} {option.label}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-2"><Label>Gender</Label><Select value={gender} onValueChange={(value) => setGender(value as Gender)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="unknown">Unknown</SelectItem><SelectItem value="female">Female</SelectItem><SelectItem value="male">Male</SelectItem></SelectContent></Select></div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="breed">Breed (optional)</Label><Input id="breed" value={breed} onChange={(e) => setBreed(e.target.value)} placeholder={species === "other" ? "Tell us their type" : "e.g. Golden Retriever"} /></div><div className="space-y-2"><Label htmlFor="age">Age in years (optional)</Label><Input id="age" type="number" min="0" max="99" value={ageYears} onChange={(e) => setAgeYears(e.target.value)} /></div></div>
                <div className="flex gap-3"><Button type="button" variant="outline" onClick={() => setStep(1)}><ChevronLeft size={18} />Back</Button><Button type="submit" variant="hero" className="flex-1" disabled={saving}>{saving ? "Creating your PawPal..." : <><Sparkles size={18} />Create my dashboard</>}</Button></div>
              </CardContent>
            </form>
          )}
        </Card>
        <p className="mt-5 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground"><Check size={15} className="text-mint" /> Your information stays private and editable in Profile Settings.</p>
      </div>
    </main>
  );
}
