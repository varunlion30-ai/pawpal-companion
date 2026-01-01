import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PawIcon } from "@/components/icons/PawIcon";
import { BreedInfoCard } from "@/components/BreedInfoCard";
import {
  Users,
  Search,
  MapPin,
  Heart,
  Mail,
  Phone,
  Filter,
  X,
} from "lucide-react";
import { Database } from "@/integrations/supabase/types";

type PetSpecies = Database["public"]["Enums"]["pet_species"];
type PetGender = Database["public"]["Enums"]["pet_gender"];

interface AdoptionPet {
  id: string;
  name: string;
  species: PetSpecies;
  breed: string | null;
  age_years: number | null;
  gender: PetGender | null;
  description: string | null;
  photo_url: string | null;
  location: string | null;
  contact_info: string | null;
  is_available: boolean | null;
}

const speciesEmojis: Record<PetSpecies, string> = {
  dog: "🐕",
  cat: "🐱",
  bird: "🐦",
  fish: "🐟",
  rabbit: "🐰",
  hamster: "🐹",
  other: "🐾",
};

export default function Adoption() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [pets, setPets] = useState<AdoptionPet[]>([]);
  const [filteredPets, setFilteredPets] = useState<AdoptionPet[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [selectedPet, setSelectedPet] = useState<AdoptionPet | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [speciesFilter, setSpeciesFilter] = useState<string>("all");
  const [genderFilter, setGenderFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    fetchPets();
  }, []);

  useEffect(() => {
    filterPets();
  }, [pets, searchQuery, speciesFilter, genderFilter]);

  const fetchPets = async () => {
    try {
      const { data, error } = await supabase
        .from("adoption_pets")
        .select("*")
        .eq("is_available", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (data) setPets(data);
    } catch (error) {
      console.error("Error fetching adoption pets:", error);
    } finally {
      setDataLoading(false);
    }
  };

  const filterPets = () => {
    let filtered = [...pets];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (pet) =>
          pet.name.toLowerCase().includes(query) ||
          pet.breed?.toLowerCase().includes(query) ||
          pet.location?.toLowerCase().includes(query)
      );
    }

    if (speciesFilter !== "all") {
      filtered = filtered.filter((pet) => pet.species === speciesFilter);
    }

    if (genderFilter !== "all") {
      filtered = filtered.filter((pet) => pet.gender === genderFilter);
    }

    setFilteredPets(filtered);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSpeciesFilter("all");
    setGenderFilter("all");
  };

  const hasActiveFilters = searchQuery || speciesFilter !== "all" || genderFilter !== "all";

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <PawIcon className="text-primary animate-paw-bounce mx-auto mb-4" size={48} />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold font-quicksand flex items-center gap-2">
            <Users className="text-primary" size={28} />
            Pets for Adoption
          </h1>
          <p className="text-muted-foreground text-sm">
            Find your perfect furry companion. Give a pet a loving home.
          </p>
        </div>

        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder="Search by name, breed, or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter size={18} />
              Filters
            </Button>
          </div>

          {showFilters && (
            <Card className="p-4">
              <div className="flex flex-wrap gap-4">
                <div className="w-40">
                  <label className="text-xs text-muted-foreground mb-1 block">Species</label>
                  <Select value={speciesFilter} onValueChange={setSpeciesFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All species" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All species</SelectItem>
                      <SelectItem value="dog">🐕 Dogs</SelectItem>
                      <SelectItem value="cat">🐱 Cats</SelectItem>
                      <SelectItem value="bird">🐦 Birds</SelectItem>
                      <SelectItem value="rabbit">🐰 Rabbits</SelectItem>
                      <SelectItem value="hamster">🐹 Hamsters</SelectItem>
                      <SelectItem value="fish">🐟 Fish</SelectItem>
                      <SelectItem value="other">🐾 Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="w-40">
                  <label className="text-xs text-muted-foreground mb-1 block">Gender</label>
                  <Select value={genderFilter} onValueChange={setGenderFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All genders" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All genders</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="unknown">Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="self-end">
                    <X size={14} />
                    Clear filters
                  </Button>
                )}
              </div>
            </Card>
          )}

          {hasActiveFilters && (
            <p className="text-sm text-muted-foreground">
              Showing {filteredPets.length} of {pets.length} pets
            </p>
          )}
        </div>

        {/* Pet Grid */}
        {dataLoading ? (
          <div className="flex items-center justify-center py-12">
            <PawIcon className="text-primary animate-paw-bounce" size={32} />
          </div>
        ) : filteredPets.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Heart className="text-muted-foreground/50 mx-auto mb-4" size={48} />
              <p className="text-muted-foreground mb-2">
                {pets.length === 0
                  ? "No pets available for adoption at the moment"
                  : "No pets match your search criteria"}
              </p>
              {hasActiveFilters && (
                <Button variant="soft" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPets.map((pet) => (
              <Card
                key={pet.id}
                className="card-pet cursor-pointer group"
                onClick={() => setSelectedPet(pet)}
              >
                <div className="aspect-square relative overflow-hidden">
                  {pet.photo_url ? (
                    <img
                      src={pet.photo_url}
                      alt={pet.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-coral-light to-mint-light flex items-center justify-center">
                      <span className="text-6xl">{speciesEmojis[pet.species]}</span>
                    </div>
                  )}
                  <Badge className="absolute top-3 right-3 bg-background/80 backdrop-blur-sm text-foreground">
                    {speciesEmojis[pet.species]} {pet.species}
                  </Badge>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-bold text-lg truncate">{pet.name}</h3>
                  <p className="text-sm text-muted-foreground truncate">
                    {pet.breed || "Mixed breed"} • {pet.age_years ? `${pet.age_years} years` : "Age unknown"}
                  </p>
                  {pet.location && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-2">
                      <MapPin size={12} />
                      {pet.location}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pet Detail Modal */}
        <Dialog open={!!selectedPet} onOpenChange={() => setSelectedPet(null)}>
          {selectedPet && (
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <span className="text-2xl">{speciesEmojis[selectedPet.species]}</span>
                  {selectedPet.name}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                {/* Photo */}
                <div className="aspect-video relative rounded-xl overflow-hidden">
                  {selectedPet.photo_url ? (
                    <img
                      src={selectedPet.photo_url}
                      alt={selectedPet.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-coral-light to-mint-light flex items-center justify-center">
                      <span className="text-8xl">{speciesEmojis[selectedPet.species]}</span>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{selectedPet.breed || "Mixed breed"}</Badge>
                  <Badge variant="outline">
                    {selectedPet.age_years ? `${selectedPet.age_years} years old` : "Age unknown"}
                  </Badge>
                  {selectedPet.gender && selectedPet.gender !== "unknown" && (
                    <Badge variant="outline" className="capitalize">{selectedPet.gender}</Badge>
                  )}
                </div>

                {/* Breed Info */}
                <BreedInfoCard species={selectedPet.species} breed={selectedPet.breed} />

                {selectedPet.description && (
                  <p className="text-sm text-muted-foreground">{selectedPet.description}</p>
                )}

                {selectedPet.location && (
                  <p className="text-sm flex items-center gap-2">
                    <MapPin size={16} className="text-muted-foreground" />
                    {selectedPet.location}
                  </p>
                )}

                {/* Contact */}
                <Card className="bg-muted/50">
                  <CardContent className="p-4">
                    <h4 className="font-semibold mb-2">Interested in adopting {selectedPet.name}?</h4>
                    {selectedPet.contact_info ? (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">{selectedPet.contact_info}</p>
                        <div className="flex gap-2">
                          <Button variant="hero" size="sm" className="flex-1">
                            <Phone size={16} />
                            Call
                          </Button>
                          <Button variant="outline" size="sm" className="flex-1">
                            <Mail size={16} />
                            Email
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Contact information not available. Please check with your local animal shelter.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </DialogContent>
          )}
        </Dialog>

        {/* Community Tips */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="text-primary" size={20} />
              Adoption Tips
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-coral-light/50">
                <h4 className="font-semibold mb-2">🏠 Prepare Your Home</h4>
                <p className="text-sm text-muted-foreground">
                  Pet-proof your space, set up a cozy bed, and have food & water bowls ready.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-mint-light/50">
                <h4 className="font-semibold mb-2">⏰ Be Patient</h4>
                <p className="text-sm text-muted-foreground">
                  Give your new pet time to adjust. It may take weeks for them to feel comfortable.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-lavender-light/50">
                <h4 className="font-semibold mb-2">🩺 Vet Check</h4>
                <p className="text-sm text-muted-foreground">
                  Schedule a vet visit within the first week to ensure your pet is healthy.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
