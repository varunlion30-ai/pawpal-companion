import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/layout/Navbar";
import { WeightTracker } from "@/components/WeightTracker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PawIcon } from "@/components/icons/PawIcon";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Plus, Activity, Syringe, Pill, Stethoscope, Scale, FileText, Trash2, Calendar } from "lucide-react";
import { format } from "date-fns";

interface Pet {
  id: string;
  name: string;
  species: string;
}

interface HealthRecord {
  id: string;
  pet_id: string;
  record_type: string;
  title: string;
  description: string | null;
  record_date: string;
  next_due_date: string | null;
  weight_kg: number | null;
  vet_name: string | null;
  vet_notes: string | null;
  created_at: string;
  pets: { name: string } | null;
}

const recordTypes = [
  { value: "vaccination", labelKey: "health.vaccination", icon: Syringe, color: "text-mint", bg: "bg-mint-light" },
  { value: "deworming", labelKey: "health.deworming", icon: Pill, color: "text-lavender", bg: "bg-lavender-light" },
  { value: "medication", labelKey: "health.medication", icon: Pill, color: "text-sky", bg: "bg-sky-light" },
  { value: "vet_visit", labelKey: "health.vetVisit", icon: Stethoscope, color: "text-primary", bg: "bg-coral-light" },
  { value: "weight", labelKey: "health.weight", icon: Scale, color: "text-secondary-foreground", bg: "bg-secondary" },
  { value: "other", labelKey: "health.other", icon: FileText, color: "text-muted-foreground", bg: "bg-muted" },
];

export default function Health() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [pets, setPets] = useState<Pet[]>([]);
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedPetFilter, setSelectedPetFilter] = useState<string>("all");

  // Form state
  const [petId, setPetId] = useState(searchParams.get("pet") || "");
  const [recordType, setRecordType] = useState("vaccination");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [recordDate, setRecordDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [nextDueDate, setNextDueDate] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [vetName, setVetName] = useState("");
  const [vetNotes, setVetNotes] = useState("");

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const { data: petsData } = await supabase
        .from("pets")
        .select("id, name, species")
        .order("name");

      if (petsData) setPets(petsData as Pet[]);

      const { data: recordsData } = await supabase
        .from("health_records")
        .select("*, pets(name)")
        .order("record_date", { ascending: false });

      if (recordsData) setRecords(recordsData as HealthRecord[]);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load health records");
    } finally {
      setDataLoading(false);
    }
  };

  const resetForm = () => {
    setPetId("");
    setRecordType("vaccination");
    setTitle("");
    setDescription("");
    setRecordDate(format(new Date(), "yyyy-MM-dd"));
    setNextDueDate("");
    setWeightKg("");
    setVetName("");
    setVetNotes("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petId || !title.trim()) {
      toast.error("Please select a pet and enter a title");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("health_records")
        .insert([{
          pet_id: petId,
          record_type: recordType as "vaccination" | "deworming" | "medication" | "vet_visit" | "weight" | "other",
          title: title.trim(),
          description: description.trim() || null,
          record_date: recordDate,
          next_due_date: nextDueDate || null,
          weight_kg: weightKg ? parseFloat(weightKg) : null,
          vet_name: vetName.trim() || null,
          vet_notes: vetNotes.trim() || null,
        }]);

      if (error) throw error;
      toast.success("Health record added!");
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error("Error saving record:", error);
      toast.error("Failed to save record");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record: HealthRecord) => {
    if (!confirm("Delete this health record?")) return;

    try {
      const { error } = await supabase
        .from("health_records")
        .delete()
        .eq("id", record.id);

      if (error) throw error;
      toast.success("Record deleted");
      fetchData();
    } catch (error) {
      console.error("Error deleting record:", error);
      toast.error("Failed to delete record");
    }
  };

  const filteredRecords = selectedPetFilter === "all"
    ? records
    : records.filter(r => r.pet_id === selectedPetFilter);

  const getRecordTypeConfig = (type: string) => {
    return recordTypes.find(rt => rt.value === type) || recordTypes[5];
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <PawIcon className="text-primary animate-paw-bounce" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold font-quicksand mb-2">{t('health.title')}</h1>
            <p className="text-muted-foreground">
              {t('health.subtitle')}
            </p>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <Select value={selectedPetFilter} onValueChange={setSelectedPetFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder={t('health.filterByPet')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('health.allPets')}</SelectItem>
                {pets.map((pet) => (
                  <SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Dialog open={dialogOpen} onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button variant="hero">
                  <Plus size={18} />
                  {t('health.addRecord')}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="font-quicksand">{t('health.addHealthRecord')}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <Label>{t('health.pet')} *</Label>
                      <Select value={petId} onValueChange={setPetId}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('reminders.selectPet')} />
                        </SelectTrigger>
                        <SelectContent>
                          {pets.map((pet) => (
                            <SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>{t('health.recordType')} *</Label>
                      <Select value={recordType} onValueChange={setRecordType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {recordTypes.map((rt) => (
                            <SelectItem key={rt.value} value={rt.value}>{t(rt.labelKey)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>{t('health.date')} *</Label>
                      <Input
                        type="date"
                        value={recordDate}
                        onChange={(e) => setRecordDate(e.target.value)}
                      />
                    </div>

                    <div className="col-span-2">
                      <Label>{t('pets.name')} *</Label>
                      <Input
                        placeholder="e.g., Rabies Vaccination"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>

                    <div className="col-span-2">
                      <Label>{t('health.description')}</Label>
                      <Textarea
                        placeholder="Additional details..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={2}
                      />
                    </div>

                    <div>
                      <Label>{t('health.nextDueDate')}</Label>
                      <Input
                        type="date"
                        value={nextDueDate}
                        onChange={(e) => setNextDueDate(e.target.value)}
                      />
                    </div>

                    {recordType === "weight" && (
                      <div>
                        <Label>{t('health.weightKg')}</Label>
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="10.5"
                          value={weightKg}
                          onChange={(e) => setWeightKg(e.target.value)}
                        />
                      </div>
                    )}

                    {(recordType === "vet_visit" || recordType === "vaccination") && (
                      <>
                        <div className="col-span-2">
                          <Label>{t('health.vetName')}</Label>
                          <Input
                            placeholder="Dr. Smith's Clinic"
                            value={vetName}
                            onChange={(e) => setVetName(e.target.value)}
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>{t('health.vetNotes')}</Label>
                          <Textarea
                            placeholder="Notes from the vet..."
                            value={vetNotes}
                            onChange={(e) => setVetNotes(e.target.value)}
                            rows={2}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setDialogOpen(false)}>
                      {t('common.cancel')}
                    </Button>
                    <Button type="submit" variant="hero" className="flex-1" disabled={saving}>
                      {saving ? t('common.loading') : t('health.addRecord')}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {pets.length === 0 ? (
          <Card className="max-w-md mx-auto text-center py-12">
            <CardContent>
              <Activity className="text-muted-foreground/50 mx-auto mb-4" size={64} />
              <h3 className="text-xl font-bold font-quicksand mb-2">{t('health.addPetFirst')}</h3>
              <p className="text-muted-foreground mb-6">
                {t('health.needPetFirst')}
              </p>
              <Button variant="hero" onClick={() => navigate("/pets")}>
                <Plus size={18} />
                {t('common.addFirst')} {t('common.pets')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Weight Tracker Section */}
            <div className="mb-8">
              <WeightTracker pets={pets} />
            </div>

            {dataLoading ? (
              <div className="flex items-center justify-center py-24">
                <PawIcon className="text-primary animate-paw-bounce" size={48} />
              </div>
            ) : filteredRecords.length === 0 ? (
          <Card className="max-w-md mx-auto text-center py-12">
            <CardContent>
              <Activity className="text-muted-foreground/50 mx-auto mb-4" size={64} />
              <h3 className="text-xl font-bold font-quicksand mb-2">{t('health.noRecords')}</h3>
              <p className="text-muted-foreground mb-6">
                {t('health.startTracking')}
              </p>
              <Button variant="hero" onClick={() => setDialogOpen(true)}>
                <Plus size={18} />
                {t('health.addFirstRecord')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredRecords.map((record) => {
              const config = getRecordTypeConfig(record.record_type);
              const RecordIcon = config.icon;
              return (
                <Card key={record.id} className="hover:shadow-glow transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl ${config.bg} flex items-center justify-center flex-shrink-0`}>
                        <RecordIcon className={config.color} size={24} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-lg">{record.title}</h3>
                            <p className="text-sm text-muted-foreground">
                              {record.pets?.name} • {format(new Date(record.record_date), "MMM d, yyyy")}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => handleDelete(record)}
                          >
                            <Trash2 size={18} />
                          </Button>
                        </div>
                        {record.description && (
                          <p className="text-sm text-muted-foreground mt-2">{record.description}</p>
                        )}
                        {record.next_due_date && (
                          <div className="flex items-center gap-2 mt-2 text-sm">
                            <Calendar className="text-primary" size={14} />
                            <span className="text-primary font-medium">
                              {t('health.nextDue')}: {format(new Date(record.next_due_date), "MMM d, yyyy")}
                            </span>
                          </div>
                        )}
                        {record.weight_kg && (
                          <p className="text-sm font-medium mt-1">{t('pets.weight')}: {record.weight_kg} kg</p>
                        )}
                        {record.vet_name && (
                          <p className="text-sm text-muted-foreground mt-1">Vet: {record.vet_name}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold font-quicksand mb-2">Health Tracker</h1>
            <p className="text-muted-foreground">
              Track vaccinations, vet visits, and more
            </p>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <Select value={selectedPetFilter} onValueChange={setSelectedPetFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by pet" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Pets</SelectItem>
                {pets.map((pet) => (
                  <SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Dialog open={dialogOpen} onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button variant="hero">
                  <Plus size={18} />
                  Add Record
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="font-quicksand">Add Health Record</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <Label>Pet *</Label>
                      <Select value={petId} onValueChange={setPetId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select pet" />
                        </SelectTrigger>
                        <SelectContent>
                          {pets.map((pet) => (
                            <SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Record Type *</Label>
                      <Select value={recordType} onValueChange={setRecordType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {recordTypes.map((rt) => (
                            <SelectItem key={rt.value} value={rt.value}>{rt.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Date *</Label>
                      <Input
                        type="date"
                        value={recordDate}
                        onChange={(e) => setRecordDate(e.target.value)}
                      />
                    </div>

                    <div className="col-span-2">
                      <Label>Title *</Label>
                      <Input
                        placeholder="e.g., Rabies Vaccination"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>

                    <div className="col-span-2">
                      <Label>Description</Label>
                      <Textarea
                        placeholder="Additional details..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={2}
                      />
                    </div>

                    <div>
                      <Label>Next Due Date</Label>
                      <Input
                        type="date"
                        value={nextDueDate}
                        onChange={(e) => setNextDueDate(e.target.value)}
                      />
                    </div>

                    {recordType === "weight" && (
                      <div>
                        <Label>Weight (kg)</Label>
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="10.5"
                          value={weightKg}
                          onChange={(e) => setWeightKg(e.target.value)}
                        />
                      </div>
                    )}

                    {(recordType === "vet_visit" || recordType === "vaccination") && (
                      <>
                        <div className="col-span-2">
                          <Label>Vet/Clinic Name</Label>
                          <Input
                            placeholder="Dr. Smith's Clinic"
                            value={vetName}
                            onChange={(e) => setVetName(e.target.value)}
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Vet Notes</Label>
                          <Textarea
                            placeholder="Notes from the vet..."
                            value={vetNotes}
                            onChange={(e) => setVetNotes(e.target.value)}
                            rows={2}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="hero" className="flex-1" disabled={saving}>
                      {saving ? "Saving..." : "Add Record"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {pets.length === 0 ? (
          <Card className="max-w-md mx-auto text-center py-12">
            <CardContent>
              <Activity className="text-muted-foreground/50 mx-auto mb-4" size={64} />
              <h3 className="text-xl font-bold font-quicksand mb-2">Add a pet first</h3>
              <p className="text-muted-foreground mb-6">
                You need to add a pet before tracking health records
              </p>
              <Button variant="hero" onClick={() => navigate("/pets")}>
                <Plus size={18} />
                Add Your First Pet
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Weight Tracker Section */}
            <div className="mb-8">
              <WeightTracker pets={pets} />
            </div>

            {dataLoading ? (
              <div className="flex items-center justify-center py-24">
                <PawIcon className="text-primary animate-paw-bounce" size={48} />
              </div>
            ) : filteredRecords.length === 0 ? (
          <Card className="max-w-md mx-auto text-center py-12">
            <CardContent>
              <Activity className="text-muted-foreground/50 mx-auto mb-4" size={64} />
              <h3 className="text-xl font-bold font-quicksand mb-2">No health records yet</h3>
              <p className="text-muted-foreground mb-6">
                Start tracking vaccinations, vet visits, and more
              </p>
              <Button variant="hero" onClick={() => setDialogOpen(true)}>
                <Plus size={18} />
                Add First Record
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredRecords.map((record) => {
              const config = getRecordTypeConfig(record.record_type);
              const RecordIcon = config.icon;
              return (
                <Card key={record.id} className="hover:shadow-glow transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl ${config.bg} flex items-center justify-center flex-shrink-0`}>
                        <RecordIcon className={config.color} size={24} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-lg">{record.title}</h3>
                            <p className="text-sm text-muted-foreground">
                              {record.pets?.name} • {format(new Date(record.record_date), "MMM d, yyyy")}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => handleDelete(record)}
                          >
                            <Trash2 size={18} />
                          </Button>
                        </div>
                        {record.description && (
                          <p className="text-sm text-muted-foreground mt-2">{record.description}</p>
                        )}
                        {record.next_due_date && (
                          <div className="flex items-center gap-2 mt-2 text-sm">
                            <Calendar className="text-primary" size={14} />
                            <span className="text-primary font-medium">
                              Next due: {format(new Date(record.next_due_date), "MMM d, yyyy")}
                            </span>
                          </div>
                        )}
                        {record.weight_kg && (
                          <p className="text-sm font-medium mt-1">Weight: {record.weight_kg} kg</p>
                        )}
                        {record.vet_name && (
                          <p className="text-sm text-muted-foreground mt-1">Vet: {record.vet_name}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
