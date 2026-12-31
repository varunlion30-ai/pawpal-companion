import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { firebaseService } from "@/integrations/firebase/client";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PawIcon } from "@/components/icons/PawIcon";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Plus, Heart, Edit2, Trash2, ChevronRight, Smile, Frown, Meh, AlertCircle, Zap, Moon, Upload, ImageIcon, X, ArrowUp } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";

interface Pet {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  age_years: number | null;
  age_months: number | null;
  gender: string;
  photo_url: string | null;
  personality_traits: string[] | null;
  notes: string | null;
  created_at: string;
}

const speciesOptions = [
  { value: "dog", label: "🐕 Dog" },
  { value: "cat", label: "🐱 Cat" },
  { value: "bird", label: "🐦 Bird" },
  { value: "fish", label: "🐠 Fish" },
  { value: "rabbit", label: "🐰 Rabbit" },
  { value: "hamster", label: "🐹 Hamster" },
  { value: "other", label: "🐾 Other" },
];

// Breed options by species
const breedOptions: Record<string, string[]> = {
  dog: [
    "Labrador Retriever", "German Shepherd", "Golden Retriever", "Bulldog", "Poodle",
    "Beagle", "Rottweiler", "Yorkshire Terrier", "Boxer", "Dachshund", "Pomeranian",
    "Shih Tzu", "Husky", "Chihuahua", "Great Dane", "Border Collie", "Australian Shepherd",
    "Doberman", "Cavalier King Charles", "Maltese", "Cocker Spaniel", "Corgi", "Mixed Breed",
  ],
  cat: [
    "Persian", "Maine Coon", "Siamese", "Ragdoll", "Bengal", "British Shorthair",
    "Abyssinian", "Scottish Fold", "Sphynx", "Russian Blue", "Norwegian Forest",
    "Birman", "Oriental", "Devon Rex", "Himalayan", "Domestic Shorthair", "Mixed Breed",
  ],
  bird: [
    "Parakeet", "Cockatiel", "Canary", "Lovebird", "Finch", "Parrot",
    "Cockatoo", "Macaw", "African Grey", "Conure", "Budgie",
  ],
  fish: [
    "Goldfish", "Betta", "Guppy", "Tetra", "Angelfish", "Molly",
    "Koi", "Cichlid", "Discus", "Platy", "Clownfish",
  ],
  rabbit: [
    "Holland Lop", "Mini Rex", "Netherland Dwarf", "Lionhead", "Flemish Giant",
    "Mini Lop", "Dutch", "Rex", "English Lop", "Angora",
  ],
  hamster: [
    "Syrian", "Dwarf Campbell", "Winter White", "Roborovski", "Chinese",
  ],
  other: [],
};

const personalityTraits = [
  "Playful", "Calm", "Friendly", "Shy", "Energetic", "Lazy",
  "Curious", "Protective", "Anxious", "Affectionate", "Independent"
];

const moodOptions = [
  { value: "happy", labelKey: "Happy", icon: Smile, color: "text-mint", bg: "bg-mint-light" },
  { value: "energetic", labelKey: "Energetic", icon: Zap, color: "text-primary", bg: "bg-coral-light" },
  { value: "calm", labelKey: "Calm", icon: Meh, color: "text-secondary-foreground", bg: "bg-secondary" },
  { value: "lazy", labelKey: "Lazy", icon: Moon, color: "text-lavender", bg: "bg-lavender-light" },
  { value: "anxious", labelKey: "Anxious", icon: AlertCircle, color: "text-sky", bg: "bg-sky-light" },
  { value: "sick", labelKey: "Sick", icon: Frown, color: "text-destructive", bg: "bg-destructive/10" },
];

export default function Pets() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [pets, setPets] = useState<Pet[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [moodDialogOpen, setMoodDialogOpen] = useState(false);
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [species, setSpecies] = useState("dog");
  const [breed, setBreed] = useState("");
  const [customBreed, setCustomBreed] = useState("");
  const [ageYears, setAgeYears] = useState("");
  const [ageMonths, setAgeMonths] = useState("");
  const [gender, setGender] = useState("unknown");
  const [photoUrl, setPhotoUrl] = useState("");
  const [traits, setTraits] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  // Mood form
  const [selectedMood, setSelectedMood] = useState("");
  const [activityNotes, setActivityNotes] = useState("");
  
  // Photo upload
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  const fetchPets = useCallback(async () => {
    try {
      const { data, error } = await firebaseService
        .from("pets")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (data) setPets(data.map((p: Pet) => ({ ...p, gender: p.gender ?? "unknown" })));
    } catch (error) {
      console.error("Error fetching pets:", error);
      toast.error(t('common.error'));
    } finally {
      setDataLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (user) {
      fetchPets();
    }
  }, [user, fetchPets]);

  const resetForm = () => {
    setName("");
    setSpecies("dog");
    setBreed("");
    setCustomBreed("");
    setAgeYears("");
    setAgeMonths("");
    setGender("unknown");
    setPhotoUrl("");
    setTraits([]);
    setNotes("");
    setSelectedPet(null);
  };

  const openEditDialog = (pet: Pet) => {
    setSelectedPet(pet);
    setName(pet.name);
    setSpecies(pet.species);
    const speciesBreeds = breedOptions[pet.species] || [];
    if (pet.breed && speciesBreeds.includes(pet.breed)) {
      setBreed(pet.breed);
      setCustomBreed("");
    } else if (pet.breed) {
      setBreed("other");
      setCustomBreed(pet.breed);
    } else {
      setBreed("");
      setCustomBreed("");
    }
    setAgeYears(pet.age_years?.toString() || "");
    setAgeMonths(pet.age_months?.toString() || "");
    setGender(pet.gender);
    setPhotoUrl(pet.photo_url || "");
    setTraits(pet.personality_traits || []);
    setNotes(pet.notes || "");
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t('common.error'));
      return;
    }

    setSaving(true);
    try {
      const finalBreed = breed === "other" ? customBreed.trim() : breed.trim();
      const petData = {
        user_id: user!.id,
        name: name.trim(),
        species: species as "dog" | "cat" | "bird" | "fish" | "rabbit" | "hamster" | "other",
        breed: finalBreed || null,
        age_years: ageYears ? parseInt(ageYears) : null,
        age_months: ageMonths ? parseInt(ageMonths) : null,
        gender: gender as "male" | "female" | "unknown",
        photo_url: photoUrl.trim() || null,
        personality_traits: traits.length > 0 ? traits : null,
        notes: notes.trim() || null,
      };

      if (selectedPet) {
        const { error } = await firebaseService
          .from("pets")
          .update(petData)
          .eq("id", selectedPet.id);

        if (error) throw error;
        toast.success(`${name} ${t('common.success')}!`);
      } else {
        const { error } = await firebaseService
          .from("pets")
          .insert([petData]);

        if (error) throw error;
        toast.success(`${t('common.success')}! 🐾`);
      }

      setDialogOpen(false);
      resetForm();
      fetchPets();
    } catch (error) {
      console.error("Error saving pet:", error);
      toast.error(t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pet: Pet) => {
    if (!confirm(`${t('common.confirm')} - ${t('common.delete')} ${pet.name}?`)) {
      return;
    }

    try {
      const { error } = await firebaseService
        .from("pets")
        .delete()
        .eq("id", pet.id);

      if (error) throw error;
      toast.success(`${pet.name} ${t('common.delete')}`);
      fetchPets();
    } catch (error) {
      console.error("Error deleting pet:", error);
      toast.error(t('common.error'));
    }
  };

  const openMoodDialog = (pet: Pet) => {
    setSelectedPet(pet);
    setSelectedMood("");
    setActivityNotes("");
    setMoodDialogOpen(true);
  };

  const handleLogMood = async () => {
    if (!selectedMood || !selectedPet) {
      toast.error(t('pets.selectMood'));
      return;
    }

    setSaving(true);
    try {
      const { error } = await firebaseService
        .from("mood_logs")
        .insert([{
          pet_id: selectedPet.id,
          mood: selectedMood as "happy" | "lazy" | "anxious" | "sick" | "energetic" | "calm",
          activity_notes: activityNotes.trim() || null,
          log_date: format(new Date(), "yyyy-MM-dd"),
        }]);

      if (error) throw error;
      toast.success(`${t('common.logMood')} ${selectedPet.name}!`);
      setMoodDialogOpen(false);
      setSelectedPet(null);
    } catch (error) {
      console.error("Error logging mood:", error);
      toast.error(t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const toggleTrait = (trait: string) => {
    setTraits(prev => 
      prev.includes(trait) 
        ? prev.filter(t => t !== trait)
        : [...prev, trait]
    );
  };

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleWindowScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleWindowScroll);
    return () => window.removeEventListener('scroll', handleWindowScroll);
  }, []);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <PawIcon className="text-primary animate-paw-bounce mx-auto mb-4" size={48} />
          <p className="text-muted-foreground">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      <Navbar />

      <main className="container py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold font-quicksand mb-2">{t('pets.title')}</h1>
            <p className="text-muted-foreground">
              {t('pets.managePets')}
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button variant="hero">
                <Plus size={18} />
                {t('pets.addPet')}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-quicksand">
                  {selectedPet ? `${t('common.edit')} ${selectedPet.name}` : t('pets.addPet')}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <Label htmlFor="name">{t('pets.petName')} *</Label>
                    <Input
                      id="name"
                      placeholder="Buddy"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="species">{t('pets.species')} *</Label>
                    <Select value={species} onValueChange={setSpecies}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {speciesOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="gender">{t('pets.gender')}</Label>
                    <Select value={gender} onValueChange={setGender}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">{t('pets.male')}</SelectItem>
                        <SelectItem value="female">{t('pets.female')}</SelectItem>
                        <SelectItem value="unknown">{t('pets.unknown')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="col-span-2">
                    <Label htmlFor="breed">{t('pets.breed')}</Label>
                    {breedOptions[species]?.length > 0 ? (
                      <div className="space-y-2">
                        <Select 
                          value={breed} 
                          onValueChange={(val) => {
                            setBreed(val);
                            if (val !== "other") setCustomBreed("");
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t('pets.breed')} />
                          </SelectTrigger>
                          <SelectContent className="max-h-56">
                            {breedOptions[species].map((b) => (
                              <SelectItem key={b} value={b}>{b}</SelectItem>
                            ))}
                            <SelectItem value="other">{t('health.other')}</SelectItem>
                          </SelectContent>
                        </Select>
                        {breed === "other" && (
                          <Input
                            placeholder={t('pets.breed')}
                            value={customBreed}
                            onChange={(e) => setCustomBreed(e.target.value)}
                          />
                        )}
                      </div>
                    ) : (
                      <Input
                        id="breed"
                        placeholder={t('pets.breed')}
                        value={breed}
                        onChange={(e) => setBreed(e.target.value)}
                      />
                    )}
                  </div>

                  <div>
                    <Label htmlFor="ageYears">{t('pets.ageYears')}</Label>
                    <Input
                      id="ageYears"
                      type="number"
                      min="0"
                      placeholder="2"
                      value={ageYears}
                      onChange={(e) => setAgeYears(e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="ageMonths">{t('pets.ageMonths')}</Label>
                    <Input
                      id="ageMonths"
                      type="number"
                      min="0"
                      max="11"
                      placeholder="6"
                      value={ageMonths}
                      onChange={(e) => setAgeMonths(e.target.value)}
                    />
                  </div>

                  <div className="col-span-2">
                    <Label>{t('pets.petPhoto')}</Label>
                    <div className="mt-2 space-y-3">
                      {photoUrl && (
                        <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-muted">
                          <img src={photoUrl} alt="Pet preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setPhotoUrl("")}
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      )}
                      
                      <div className="flex gap-2">
                        <input
                          type="file"
                          ref={fileInputRef}
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file || !user) return;
                            
                            setUploading(true);
                            try {
                              const fileExt = file.name.split('.').pop();
                              const fileName = `${user.id}/${Date.now()}.${fileExt}`;
                              
                              const { error: uploadError } = await firebaseService.storage
                                .from('pet-photos')
                                .upload(fileName, file);
                              
                              if (uploadError) throw uploadError;
                              
                              const { data: { publicUrl }, error: urlError } = await firebaseService.storage
                                .from('pet-photos')
                                .getPublicUrl(fileName);
                              if (urlError || !publicUrl) throw urlError || new Error("Could not retrieve uploaded photo URL.");
                              setPhotoUrl(publicUrl);
                              toast.success(t('common.success'));
                            } catch (error: any) {
                              console.error("Upload error:", error);
                              toast.error(t('common.error'));
                            } finally {
                              setUploading(false);
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading}
                        >
                          {uploading ? (
                            <>{t('common.loading')}</>
                          ) : (
                            <>
                              <Upload size={16} />
                              {t('pets.uploadPhoto')}
                            </>
                          )}
                        </Button>
                        <span className="text-xs text-muted-foreground self-center">or</span>
                        <Input
                          placeholder="Enter image URL"
                          value={photoUrl}
                          onChange={(e) => setPhotoUrl(e.target.value)}
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="col-span-2">
                    <Label>{t('pets.personality')}</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {personalityTraits.map((trait) => (
                        <button
                          key={trait}
                          type="button"
                          onClick={() => toggleTrait(trait)}
                          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                            traits.includes(trait)
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          {trait}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="col-span-2">
                    <Label htmlFor="notes">{t('pets.notes')}</Label>
                    <Textarea
                      id="notes"
                      placeholder={t('pets.notes')}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setDialogOpen(false)}>
                    {t('common.cancel')}
                  </Button>
                  <Button type="submit" variant="hero" className="flex-1" disabled={saving}>
                    {saving ? t('common.loading') : selectedPet ? t('common.save') : t('pets.addPet')}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {dataLoading ? (
          <div className="flex items-center justify-center py-24">
            <PawIcon className="text-primary animate-paw-bounce" size={48} />
          </div>
        ) : pets.length === 0 ? (
          <Card className="max-w-md mx-auto text-center py-12">
            <CardContent>
              <PawIcon className="text-muted-foreground/50 mx-auto mb-4" size={64} />
              <h3 className="text-xl font-bold font-quicksand mb-2">{t('pets.noPets')}</h3>
              <p className="text-muted-foreground mb-6">
                {t('pets.addFirstPet')}
              </p>
              <Button variant="hero" onClick={() => setDialogOpen(true)}>
                <Plus size={18} />
                {t('pets.addPet')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {pets.map((pet) => (
              <Card key={pet.id} className="group hover:shadow-glow transition-all duration-300">
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-4">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-coral-light to-mint-light flex items-center justify-center overflow-hidden flex-shrink-0">
                      {pet.photo_url ? (
                        <img
                          src={pet.photo_url}
                          alt={pet.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <PawIcon className="text-primary" size={32} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-xl">{pet.name}</CardTitle>
                      <CardDescription className="capitalize">
                        {pet.breed || pet.species}
                        {pet.age_years && ` • ${pet.age_years}y${pet.age_months ? ` ${pet.age_months}m` : ""}`}
                      </CardDescription>
                      {pet.personality_traits && pet.personality_traits.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {pet.personality_traits.slice(0, 3).map((trait) => (
                            <span
                              key={trait}
                              className="px-2 py-0.5 rounded-full bg-muted text-xs text-muted-foreground"
                            >
                              {trait}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex gap-2 mb-4">
                    <Button
                      variant="soft"
                      size="sm"
                      className="flex-1"
                      onClick={() => openMoodDialog(pet)}
                    >
                      <Smile size={16} />
                      {t('pets.logMood')}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/health?pet=${pet.id}`)}
                    >
                      <Heart size={16} />
                      {t('nav.health')}
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1"
                      onClick={() => openEditDialog(pet)}
                    >
                      <Edit2 size={16} />
                      {t('common.edit')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDelete(pet)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Mood Dialog */}
        <Dialog open={moodDialogOpen} onOpenChange={setMoodDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-quicksand">
                {selectedPet?.name} - {t('pets.logMood')}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {moodOptions.map((mood) => {
                  const MoodIcon = mood.icon;
                  return (
                    <button
                      key={mood.value}
                      type="button"
                      onClick={() => setSelectedMood(mood.value)}
                      className={`p-4 rounded-xl flex flex-col items-center gap-2 transition-all ${
                        selectedMood === mood.value
                          ? `${mood.bg} ring-2 ring-primary`
                          : "bg-muted hover:bg-muted/80"
                      }`}
                    >
                      <MoodIcon className={mood.color} size={24} />
                      <span className="text-sm font-medium">{mood.labelKey}</span>
                    </button>
                  );
                })}
              </div>
              <div>
                <Label htmlFor="activityNotes">{t('pets.activityNotes')}</Label>
                <Textarea
                  id="activityNotes"
                  placeholder={t('pets.activityNotes')}
                  value={activityNotes}
                  onChange={(e) => setActivityNotes(e.target.value)}
                  rows={2}
                />
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setMoodDialogOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button variant="hero" className="flex-1" onClick={handleLogMood} disabled={saving}>
                  {saving ? t('common.loading') : t('common.logMood')}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>

      <AnimatePresence>
        {showScrollTop && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed bottom-6 right-6 z-50"
          >
            <Button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              size="icon"
              className="rounded-full h-10 w-10 shadow-lg opacity-90 hover:opacity-100"
            >
              <ArrowUp size={18} />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
