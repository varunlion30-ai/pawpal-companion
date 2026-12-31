import { useEffect, useState, useCallback } from "react";
import { firebaseService } from "@/integrations/firebase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import { Scale, Plus, TrendingUp, TrendingDown, Minus, Trash2, Info, Lightbulb, Utensils, Dumbbell, Heart, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

interface Pet {
  id: string;
  name: string;
  species: string;
}

interface WeightLog {
  id: string;
  pet_id: string;
  weight_kg: number;
  height_cm: number | null;
  bmi: number | null;
  body_condition_score?: number | null;
  log_date: string;
  notes: string | null;
}

interface WeightTrackerProps {
  pets: Pet[];
}

// Species-specific BCS descriptions (1-9 scale)
const getBCSInfo = (score: number, species: string) => {
  const descriptions: Record<string, Record<number, { label: string; descKey: string; color: string }>> = {
    dog: {
      1: { label: "bcs.emaciated", descKey: "bcs.dogDesc1", color: "text-destructive" },
      2: { label: "bcs.veryThin", descKey: "bcs.dogDesc2", color: "text-destructive" },
      3: { label: "bcs.thin", descKey: "bcs.dogDesc3", color: "hsl(var(--warning))" },
      4: { label: "bcs.slightlyThin", descKey: "bcs.dogDesc4", color: "hsl(var(--warning))" },
      5: { label: "bcs.ideal", descKey: "bcs.dogDesc5", color: "text-green-500" },
      6: { label: "bcs.slightlyOverweight", descKey: "bcs.dogDesc6", color: "hsl(var(--warning))" },
      7: { label: "bcs.overweight", descKey: "bcs.dogDesc7", color: "text-orange-500" },
      8: { label: "bcs.obese", descKey: "bcs.dogDesc8", color: "text-destructive" },
      9: { label: "bcs.severelyObese", descKey: "bcs.dogDesc9", color: "text-destructive" },
    },
    cat: {
      1: { label: "bcs.emaciated", descKey: "bcs.catDesc1", color: "text-destructive" },
      2: { label: "bcs.veryThin", descKey: "bcs.catDesc2", color: "text-destructive" },
      3: { label: "bcs.thin", descKey: "bcs.catDesc3", color: "hsl(var(--warning))" },
      4: { label: "bcs.slightlyThin", descKey: "bcs.catDesc4", color: "hsl(var(--warning))" },
      5: { label: "bcs.ideal", descKey: "bcs.catDesc5", color: "text-green-500" },
      6: { label: "bcs.slightlyOverweight", descKey: "bcs.catDesc6", color: "hsl(var(--warning))" },
      7: { label: "bcs.overweight", descKey: "bcs.catDesc7", color: "text-orange-500" },
      8: { label: "bcs.obese", descKey: "bcs.catDesc8", color: "text-destructive" },
      9: { label: "bcs.severelyObese", descKey: "bcs.catDesc9", color: "text-destructive" },
    },
  };

  const speciesDescriptions = descriptions[species] || descriptions.dog;
  return speciesDescriptions[score] || speciesDescriptions[5];
};

const getBCSColor = (score: number): string => {
  if (score <= 2) return "text-destructive";
  if (score <= 3) return "text-amber-500";
  if (score === 4) return "text-yellow-500";
  if (score === 5) return "text-green-500";
  if (score === 6) return "text-yellow-500";
  if (score <= 7) return "text-orange-500";
  return "text-destructive";
};

const getBCSProgressColor = (score: number): string => {
  if (score <= 2) return "bg-destructive";
  if (score <= 3) return "bg-amber-500";
  if (score === 4 || score === 6) return "bg-yellow-500";
  if (score === 5) return "bg-green-500";
  if (score === 7) return "bg-orange-500";
  return "bg-destructive";
};

// Species-specific emoji
const getSpeciesEmoji = (species: string): string => {
  const emojis: Record<string, string> = {
    dog: "🐕",
    cat: "🐱",
    bird: "🐦",
    fish: "🐠",
    rabbit: "🐰",
    hamster: "🐹",
  };
  return emojis[species] || "🐾";
};

// BMI reference ranges for pets
const getBMIStatus = (bmi: number, species: string) => {
  if (species === "cat") {
    if (bmi < 18) return { statusKey: "bcs.underweight", color: "text-amber-500" };
    if (bmi <= 25) return { statusKey: "bcs.idealBMI", color: "text-green-500" };
    if (bmi <= 30) return { statusKey: "bcs.overweightBMI", color: "text-orange-500" };
    return { statusKey: "bcs.obeseBMI", color: "text-destructive" };
  }
  if (bmi < 15) return { statusKey: "bcs.underweight", color: "text-amber-500" };
  if (bmi <= 24) return { statusKey: "bcs.idealBMI", color: "text-green-500" };
  if (bmi <= 30) return { statusKey: "bcs.overweightBMI", color: "text-orange-500" };
  return { statusKey: "bcs.obeseBMI", color: "text-destructive" };
};

// Species-specific care tips based on BCS
const getCareTips = (score: number, species: string): { dietKey: string; activityKey: string; careKey: string } => {
  if (score <= 3) {
    return {
      dietKey: `bcsTips.${species}.underweight.diet`,
      activityKey: `bcsTips.${species}.underweight.activity`,
      careKey: `bcsTips.${species}.underweight.care`,
    };
  }
  if (score <= 6) {
    return {
      dietKey: `bcsTips.${species}.ideal.diet`,
      activityKey: `bcsTips.${species}.ideal.activity`,
      careKey: `bcsTips.${species}.ideal.care`,
    };
  }
  return {
    dietKey: `bcsTips.${species}.overweight.diet`,
    activityKey: `bcsTips.${species}.overweight.activity`,
    careKey: `bcsTips.${species}.overweight.care`,
  };
};

export function WeightTracker({ pets }: WeightTrackerProps) {
  const { t } = useTranslation();
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [selectedPet, setSelectedPet] = useState<string>(pets[0]?.id || "");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form state
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [bcs, setBcs] = useState<number>(5);
  const [logDate, setLogDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [notes, setNotes] = useState("");

  const fetchWeightLogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await firebaseService
        .from("weight_logs")
        .select("*")
        .eq("pet_id", selectedPet)
        .order("log_date", { ascending: true });

      if (error) throw error;
      setWeightLogs(data || []);
    } catch (error) {
      console.error("Error fetching weight logs:", error);
      toast.error(t("weightTracker.failedLoad"));
    } finally {
      setLoading(false);
    }
  }, [selectedPet, t]);

  useEffect(() => {
    if (selectedPet) {
      fetchWeightLogs();
    }
  }, [selectedPet, fetchWeightLogs]);

  const calculateBMI = (weightKg: number, heightCm: number): number => {
    const heightM = heightCm / 100;
    return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  };

  const handleSubmit = async () => {
    if (!weight || !selectedPet) {
      toast.error(t("weightTracker.enterWeightError"));
      return;
    }

    const weightKg = parseFloat(weight);
    const heightCm = height ? parseFloat(height) : null;
    const bmi = heightCm ? calculateBMI(weightKg, heightCm) : null;

    try {
      const { error } = await firebaseService.from("weight_logs").insert({
        pet_id: selectedPet,
        weight_kg: weightKg,
        height_cm: heightCm,
        bmi,
        body_condition_score: bcs,
        log_date: logDate,
        notes: notes || null,
      });

      if (error) throw error;
      toast.success(t("weightTracker.weightLogged"));
      setDialogOpen(false);
      setWeight("");
      setHeight("");
      setBcs(5);
      setNotes("");
      fetchWeightLogs();
    } catch (error) {
      console.error("Error saving weight:", error);
      toast.error(t("weightTracker.failedSave"));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("weightTracker.deleteConfirm"))) return;
    
    try {
      const { error } = await firebaseService.from("weight_logs").delete().eq("id", id);
      if (error) throw error;
      toast.success(t("weightTracker.entryDeleted"));
      fetchWeightLogs();
    } catch (error) {
      toast.error(t("weightTracker.failedDelete"));
    }
  };

  const currentPet = pets.find(p => p.id === selectedPet);
  const latestLog = weightLogs[weightLogs.length - 1];
  const previousLog = weightLogs[weightLogs.length - 2];
  const weightChange = latestLog && previousLog 
    ? Math.round((latestLog.weight_kg - previousLog.weight_kg) * 10) / 10 
    : null;

  const chartData = weightLogs.map(log => ({
    date: format(new Date(log.log_date), "MMM d"),
    weight: log.weight_kg,
    bmi: log.bmi,
    bcs: log.body_condition_score,
  }));

  const avgWeight = weightLogs.length > 0 
    ? Math.round((weightLogs.reduce((sum, log) => sum + log.weight_kg, 0) / weightLogs.length) * 10) / 10
    : 0;

  const speciesEmoji = currentPet ? getSpeciesEmoji(currentPet.species) : "🐾";

  if (pets.length === 0) return null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-quicksand flex items-center gap-2">
          <Scale className="text-primary" size={20} />
          {t("weightTracker.title")}
        </CardTitle>
        <div className="flex gap-2">
          <Select value={selectedPet} onValueChange={setSelectedPet}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder={t("weightTracker.selectPet")} />
            </SelectTrigger>
            <SelectContent>
              {pets.map(pet => (
                <SelectItem key={pet.id} value={pet.id}>
                  {getSpeciesEmoji(pet.species)} {pet.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="hero">
                <Plus size={16} />
                {t("weightTracker.logWeight")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>{t("weightTracker.logWeight")} {speciesEmoji}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>{t("weightTracker.pet")}</Label>
                  <Select value={selectedPet} onValueChange={setSelectedPet}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {pets.map(pet => (
                        <SelectItem key={pet.id} value={pet.id}>
                          {getSpeciesEmoji(pet.species)} {pet.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>{t("weightTracker.weightKg")} *</Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="10.5"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>{t("weightTracker.heightCm")}</Label>
                    <Input
                      type="number"
                      placeholder="45"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                    />
                  </div>
                </div>

                {/* Body Condition Score */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Label>{t("bcs.title")}</Label>
                    <span className={`text-sm font-bold ${getBCSColor(bcs)}`}>
                      {bcs}/9
                    </span>
                  </div>
                  <Slider
                    value={[bcs]}
                    onValueChange={(v) => setBcs(v[0])}
                    min={1}
                    max={9}
                    step={1}
                    className="w-full"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>{t("bcs.thin")}</span>
                    <span>{t("bcs.ideal")}</span>
                    <span>{t("bcs.obese")}</span>
                  </div>
                  {currentPet && (
                    <div className="flex items-start gap-2 p-2 bg-muted/50 rounded-lg">
                      <Info size={14} className="text-muted-foreground mt-0.5 shrink-0" />
                      <p className="text-xs text-muted-foreground">
                        {t(getBCSInfo(bcs, currentPet.species).descKey)}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <Label>{t("weightTracker.date")}</Label>
                  <Input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label>{t("weightTracker.notes")}</Label>
                  <Input
                    placeholder={t("weightTracker.notesPlaceholder")}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <Button onClick={handleSubmit} className="w-full">
                  {t("weightTracker.saveWeight")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="text-2xl font-bold text-foreground">
              {latestLog ? `${latestLog.weight_kg} kg` : "—"}
            </p>
            <p className="text-xs text-muted-foreground">{t("weightTracker.currentWeight")}</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-center gap-1">
              {weightChange !== null ? (
                <>
                  {weightChange > 0 ? (
                    <TrendingUp className="text-orange-500" size={18} />
                  ) : weightChange < 0 ? (
                    <TrendingDown className="text-green-500" size={18} />
                  ) : (
                    <Minus className="text-muted-foreground" size={18} />
                  )}
                  <span className={`text-lg font-bold ${
                    weightChange > 0 ? "text-orange-500" : weightChange < 0 ? "text-green-500" : "text-muted-foreground"
                  }`}>
                    {weightChange > 0 ? "+" : ""}{weightChange} kg
                  </span>
                </>
              ) : (
                <span className="text-lg font-bold text-muted-foreground">—</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{t("weightTracker.change")}</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            {latestLog?.bmi && currentPet ? (
              <>
                <p className={`text-lg font-bold ${getBMIStatus(latestLog.bmi, currentPet.species).color}`}>
                  {latestLog.bmi}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t(getBMIStatus(latestLog.bmi, currentPet.species).statusKey)}
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold text-muted-foreground">—</p>
                <p className="text-xs text-muted-foreground">{t("weightTracker.bmiNeedsHeight")}</p>
              </>
            )}
          </div>
          {/* BCS Card */}
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            {latestLog?.body_condition_score ? (
              <>
                <p className={`text-lg font-bold ${getBCSColor(latestLog.body_condition_score)}`}>
                  {latestLog.body_condition_score}/9
                </p>
                <p className="text-xs text-muted-foreground">
                  {t(getBCSInfo(latestLog.body_condition_score, currentPet?.species || "dog").label)}
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold text-muted-foreground">—</p>
                <p className="text-xs text-muted-foreground">{t("bcs.title")}</p>
              </>
            )}
          </div>
        </div>

        {/* Species-specific Care Tips */}
        {latestLog?.body_condition_score && currentPet && (
          <div className="mb-6 p-4 rounded-xl bg-muted/30 border border-border/50">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="text-primary" size={18} />
              <h4 className="font-semibold text-sm">{t("bcsTips.title")} {getSpeciesEmoji(currentPet.species)}</h4>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {(() => {
                const speciesKey = ["dog", "cat", "bird", "rabbit", "hamster"].includes(currentPet.species) ? currentPet.species : "dog";
                const tips = getCareTips(latestLog.body_condition_score, speciesKey);
                return (
                  <>
                    <div className="flex items-start gap-2 p-2.5 bg-background rounded-lg">
                      <Utensils className="text-primary mt-0.5 shrink-0" size={14} />
                      <div>
                        <p className="text-xs font-medium text-foreground mb-0.5">{t("bcsTips.diet")}</p>
                        <p className="text-xs text-muted-foreground">{t(tips.dietKey)}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 p-2.5 bg-background rounded-lg">
                      <Dumbbell className="text-primary mt-0.5 shrink-0" size={14} />
                      <div>
                        <p className="text-xs font-medium text-foreground mb-0.5">{t("bcsTips.activity")}</p>
                        <p className="text-xs text-muted-foreground">{t(tips.activityKey)}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 p-2.5 bg-background rounded-lg">
                      <Heart className="text-primary mt-0.5 shrink-0" size={14} />
                      <div>
                        <p className="text-xs font-medium text-foreground mb-0.5">{t("bcsTips.care")}</p>
                        <p className="text-xs text-muted-foreground">{t(tips.careKey)}</p>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Research Links */}
            <div className="mt-3 pt-3 border-t border-border/30">
              <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                <ExternalLink size={12} /> {t("bcsTips.researchTitle")}
              </p>
              <div className="flex flex-wrap gap-2">
                {(() => {
                  const speciesKey = currentPet ? (["dog", "cat", "bird", "rabbit", "hamster"].includes(currentPet.species) ? currentPet.species : "dog") : "dog";
                  const links: Record<string, { label: string; url: string }[]> = {
                    dog: [
                      { label: "PetMD", url: "https://www.petmd.com/dog" },
                      { label: "AKC Health", url: "https://www.akc.org/expert-advice/health/" },
                      { label: "AVMA", url: "https://www.avma.org/resources/pet-owners" },
                    ],
                    cat: [
                      { label: "PetMD", url: "https://www.petmd.com/cat" },
                      { label: "Cornell Feline Health", url: "https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center" },
                      { label: "ASPCA", url: "https://www.aspca.org/pet-care/cat-care" },
                    ],
                    bird: [
                      { label: "Association of Avian Vets", url: "https://www.aav.org/page/petowners" },
                      { label: "PetMD Birds", url: "https://www.petmd.com/bird" },
                      { label: "Lafeber Vet", url: "https://lafeber.com/vet/" },
                    ],
                    rabbit: [
                      { label: "House Rabbit Society", url: "https://rabbit.org" },
                      { label: "PetMD Rabbits", url: "https://www.petmd.com/rabbit" },
                      { label: "RWAF", url: "https://rabbitwelfare.co.uk" },
                    ],
                    hamster: [
                      { label: "PetMD Hamsters", url: "https://www.petmd.com/exotic/care-and-nutrition" },
                      { label: "Hamster Society", url: "https://hamster-society.com" },
                      { label: "RSPCA Small Pets", url: "https://www.rspca.org.uk/adviceandwelfare/pets" },
                    ],
                  };
                  return (links[speciesKey] || links.dog).map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                    >
                      {link.label} <ExternalLink size={10} />
                    </a>
                  ));
                })()}
              </div>
            </div>
          </div>
        )}

        {/* Weight Chart */}
        {chartData.length > 1 ? (
          <>
            <p className="text-sm font-medium text-muted-foreground mb-2">{t("weightTracker.weightTrend")}</p>
            <div className="h-48 mb-6">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 12 }} domain={['dataMin - 1', 'dataMax + 1']} className="text-muted-foreground" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <ReferenceLine y={avgWeight} stroke="hsl(var(--primary))" strokeDasharray="5 5" label={{ value: t("weightTracker.avg"), fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                  <Line 
                    type="monotone" 
                    dataKey="weight" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* BCS Trend Chart */}
            {chartData.some(d => d.bcs != null) && (
              <>
                <p className="text-sm font-medium text-muted-foreground mb-2">{t("bcs.trendTitle")}</p>
                <div className="h-48 mb-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData.filter(d => d.bcs != null)}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                      <YAxis tick={{ fontSize: 12 }} domain={[1, 9]} ticks={[1, 3, 5, 7, 9]} className="text-muted-foreground" />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number) => [`${value}/9`, t("bcs.title")]}
                      />
                      <ReferenceLine y={5} stroke="hsl(142, 71%, 45%)" strokeDasharray="5 5" label={{ value: t("bcs.ideal"), fill: 'hsl(142, 71%, 45%)', fontSize: 10 }} />
                      <Line 
                        type="monotone" 
                        dataKey="bcs" 
                        name={t("bcs.title")}
                        stroke="hsl(262, 83%, 58%)" 
                        strokeWidth={2}
                        dot={{ fill: 'hsl(262, 83%, 58%)', strokeWidth: 2 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </>
        ) : (
          <div className="h-32 flex items-center justify-center text-muted-foreground text-sm bg-muted/30 rounded-lg mb-4">
            {weightLogs.length === 0 
              ? t("weightTracker.noDataYet")
              : t("weightTracker.logMoreEntries")
            }
          </div>
        )}

        {/* Recent Logs */}
        {weightLogs.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{t("weightTracker.recentEntries")}</p>
            {weightLogs.slice(-5).reverse().map(log => (
              <div key={log.id} className="flex items-center justify-between text-sm p-2 bg-muted/30 rounded">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{log.weight_kg} kg</span>
                  {log.bmi && <span className="text-muted-foreground">BMI: {log.bmi}</span>}
                  {log.body_condition_score && (
                    <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${getBCSProgressColor(log.body_condition_score)} text-white`}>
                      BCS {log.body_condition_score}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">{format(new Date(log.log_date), "MMM d, yyyy")}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(log.id)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
