import { useEffect, useState, useCallback } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { PawIcon } from "@/components/icons/PawIcon";
import { toast } from "sonner";
import {
  Shield,
  Users,
  Heart,
  Activity,
  Plus,
  Edit2,
  Trash2,
  Search,
  TrendingUp,
  Calendar,
  MapPin,
  Phone,
} from "lucide-react";

interface AdoptionPet {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  age_years: number | null;
  gender: string | null;
  description: string | null;
  location: string | null;
  contact_info: string | null;
  is_available: boolean;
  photo_url: string | null;
  created_at: string;
}

interface UserProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  location: string | null;
  created_at: string;
}

interface Stats {
  totalUsers: number;
  totalPets: number;
  adoptionPets: number;
  healthRecords: number;
}

const speciesOptions = [
  { value: "dog", label: "Dog" },
  { value: "cat", label: "Cat" },
  { value: "bird", label: "Bird" },
  { value: "fish", label: "Fish" },
  { value: "rabbit", label: "Rabbit" },
  { value: "hamster", label: "Hamster" },
  { value: "other", label: "Other" },
];

export default function Admin() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [adoptionPets, setAdoptionPets] = useState<AdoptionPet[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [stats, setStats] = useState<Stats>({ totalUsers: 0, totalPets: 0, adoptionPets: 0, healthRecords: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedPet, setSelectedPet] = useState<AdoptionPet | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [species, setSpecies] = useState("dog");
  const [breed, setBreed] = useState("");
  const [ageYears, setAgeYears] = useState("");
  const [gender, setGender] = useState("unknown");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  const fetchAllData = useCallback(async () => {
    try {
      // Fetch adoption pets
      const { data: petsData } = await firebaseService
        .from("adoption_pets")
        .select("*")
        .order("created_at", { ascending: false });
      if (petsData) setAdoptionPets(petsData.map((p: AdoptionPet) => ({ ...p, is_available: p.is_available ?? true })));

      // Fetch user profiles
      const { data: usersData } = await firebaseService
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });
      if (usersData) setUsers(usersData);

      // Fetch stats
      const { count: usersCount } = await firebaseService.from("profiles").select("*", { count: "exact", head: true });
      const { count: petsCount } = await firebaseService.from("pets").select("*", { count: "exact", head: true });
      const { count: adoptionCount } = await firebaseService.from("adoption_pets").select("*", { count: "exact", head: true });
      const { count: healthCount } = await firebaseService.from("health_records").select("*", { count: "exact", head: true });

      setStats({
        totalUsers: usersCount || 0,
        totalPets: petsCount || 0,
        adoptionPets: adoptionCount || 0,
        healthRecords: healthCount || 0,
      });
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  }, []);

  const checkAdminStatus = useCallback(async () => {
    try {
      const { data, error } = await firebaseService
        .from("user_roles")
        .select("role")
        .eq("user_id", user?.id ?? "")
        .eq("role", "admin")
        .maybeSingle();

      if (error) throw error;
      setIsAdmin(!!data);

      if (data) {
        fetchAllData();
      }
    } catch (error) {
      console.error("Error checking admin status:", error);
    } finally {
      setCheckingAdmin(false);
    }
  }, [user, fetchAllData]);

  useEffect(() => {
    if (user) {
      checkAdminStatus();
    }
  }, [user, checkAdminStatus]);

  const resetForm = () => {
    setName("");
    setSpecies("dog");
    setBreed("");
    setAgeYears("");
    setGender("unknown");
    setDescription("");
    setLocation("");
    setContactInfo("");
    setPhotoUrl("");
    setIsAvailable(true);
    setSelectedPet(null);
  };

  const openEditDialog = (pet: AdoptionPet) => {
    setSelectedPet(pet);
    setName(pet.name);
    setSpecies(pet.species);
    setBreed(pet.breed || "");
    setAgeYears(pet.age_years?.toString() || "");
    setGender(pet.gender || "unknown");
    setDescription(pet.description || "");
    setLocation(pet.location || "");
    setContactInfo(pet.contact_info || "");
    setPhotoUrl(pet.photo_url || "");
    setIsAvailable(pet.is_available);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a name");
      return;
    }

    setSaving(true);
    try {
      const petData = {
        name: name.trim(),
        species: species as any,
        breed: breed.trim() || null,
        age_years: ageYears ? parseInt(ageYears) : null,
        gender: gender as any,
        description: description.trim() || null,
        location: location.trim() || null,
        contact_info: contactInfo.trim() || null,
        photo_url: photoUrl.trim() || null,
        is_available: isAvailable,
      };

      if (selectedPet) {
        const { error } = await firebaseService
          .from("adoption_pets")
          .update(petData)
          .eq("id", selectedPet.id);
        if (error) throw error;
        toast.success("Pet updated successfully");
      } else {
        const { error } = await firebaseService
          .from("adoption_pets")
          .insert([petData]);
        if (error) throw error;
        toast.success("Pet added for adoption");
      }

      setDialogOpen(false);
      resetForm();
      fetchAllData();
    } catch (error: any) {
      console.error("Error saving pet:", error);
      toast.error(error.message || "Failed to save pet");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pet: AdoptionPet) => {
    if (!confirm(`Remove ${pet.name} from adoption listings?`)) return;

    try {
      const { error } = await firebaseService
        .from("adoption_pets")
        .delete()
        .eq("id", pet.id);
      if (error) throw error;
      toast.success("Pet removed");
      fetchAllData();
    } catch (error: any) {
      toast.error(error.message || "Failed to remove pet");
    }
  };

  const filteredPets = adoptionPets.filter(pet =>
    pet.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pet.species.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUsers = users.filter(u =>
    u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading || checkingAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <PawIcon className="text-primary animate-paw-bounce mx-auto mb-4" size={48} />
          <p className="text-muted-foreground">Checking permissions...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container py-16 text-center">
          <Shield className="mx-auto mb-6 text-muted-foreground" size={64} />
          <h1 className="text-2xl font-bold font-quicksand mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-6">
            You don't have admin privileges to access this page.
          </p>
          <Button variant="hero" onClick={() => navigate("/dashboard")}>
            Go to Dashboard
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold font-quicksand flex items-center gap-3">
              <Shield className="text-primary" size={32} />
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground">
              Manage adoption listings, users, and monitor activity
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-lavender-light flex items-center justify-center">
                <Users className="text-lavender" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
                <p className="text-sm text-muted-foreground">Users</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-coral-light flex items-center justify-center">
                <Heart className="text-primary" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalPets}</p>
                <p className="text-sm text-muted-foreground">Pets</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-mint-light flex items-center justify-center">
                <TrendingUp className="text-mint" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.adoptionPets}</p>
                <p className="text-sm text-muted-foreground">For Adoption</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-sky-light flex items-center justify-center">
                <Activity className="text-sky" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.healthRecords}</p>
                <p className="text-sm text-muted-foreground">Health Records</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input
            placeholder="Search pets, users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Tabs */}
        <Tabs defaultValue="adoption" className="space-y-6">
          <TabsList>
            <TabsTrigger value="adoption" className="gap-2">
              <Heart size={16} />
              Adoption Pets
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-2">
              <Users size={16} />
              Users
            </TabsTrigger>
          </TabsList>

          {/* Adoption Pets Tab */}
          <TabsContent value="adoption">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Adoption Listings</CardTitle>
                  <CardDescription>Manage pets available for adoption</CardDescription>
                </div>
                <Dialog open={dialogOpen} onOpenChange={(open) => {
                  setDialogOpen(open);
                  if (!open) resetForm();
                }}>
                  <DialogTrigger asChild>
                    <Button variant="hero">
                      <Plus size={18} />
                      Add Pet
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>
                        {selectedPet ? `Edit ${selectedPet.name}` : "Add Pet for Adoption"}
                      </DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <Label>Name *</Label>
                          <Input value={name} onChange={(e) => setName(e.target.value)} />
                        </div>

                        <div>
                          <Label>Species *</Label>
                          <Select value={species} onValueChange={setSpecies}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {speciesOptions.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label>Gender</Label>
                          <Select value={gender} onValueChange={setGender}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="female">Female</SelectItem>
                              <SelectItem value="unknown">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label>Breed</Label>
                          <Input value={breed} onChange={(e) => setBreed(e.target.value)} />
                        </div>

                        <div>
                          <Label>Age (Years)</Label>
                          <Input type="number" value={ageYears} onChange={(e) => setAgeYears(e.target.value)} />
                        </div>

                        <div className="col-span-2">
                          <Label>Description</Label>
                          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
                        </div>

                        <div>
                          <Label>Location</Label>
                          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, State" />
                        </div>

                        <div>
                          <Label>Contact Info</Label>
                          <Input value={contactInfo} onChange={(e) => setContactInfo(e.target.value)} />
                        </div>

                        <div className="col-span-2">
                          <Label>Photo URL</Label>
                          <Input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} />
                        </div>

                        <div className="col-span-2 flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="available"
                            checked={isAvailable}
                            onChange={(e) => setIsAvailable(e.target.checked)}
                            className="rounded"
                          />
                          <Label htmlFor="available">Available for adoption</Label>
                        </div>
                      </div>

                      <div className="flex gap-3 pt-4">
                        <Button type="button" variant="outline" className="flex-1" onClick={() => setDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" variant="hero" className="flex-1" disabled={saving}>
                          {saving ? "Saving..." : selectedPet ? "Update" : "Add Pet"}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {filteredPets.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    No adoption pets found
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredPets.map((pet) => (
                      <div key={pet.id} className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                        <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-coral-light to-mint-light flex items-center justify-center overflow-hidden">
                          {pet.photo_url ? (
                            <img src={pet.photo_url} alt={pet.name} className="w-full h-full object-cover" />
                          ) : (
                            <PawIcon className="text-primary" size={24} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold">{pet.name}</p>
                            <Badge variant={pet.is_available ? "default" : "secondary"}>
                              {pet.is_available ? "Available" : "Adopted"}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground capitalize">
                            {pet.breed || pet.species} {pet.age_years && `• ${pet.age_years} years`}
                          </p>
                          {pet.location && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <MapPin size={12} /> {pet.location}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="icon" onClick={() => openEditDialog(pet)}>
                            <Edit2 size={16} />
                          </Button>
                          <Button variant="outline" size="icon" className="text-destructive" onClick={() => handleDelete(pet)}>
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>Registered Users</CardTitle>
                <CardDescription>View all registered users on the platform</CardDescription>
              </CardHeader>
              <CardContent>
                {filteredUsers.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    No users found
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredUsers.map((u) => (
                      <div key={u.id} className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <Users className="text-primary" size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold">{u.full_name || "Unnamed User"}</p>
                          {u.location && (
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <MapPin size={12} /> {u.location}
                            </p>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar size={12} />
                          Joined {new Date(u.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
