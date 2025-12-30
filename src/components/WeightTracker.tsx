import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Scale, Plus, TrendingUp, TrendingDown, Minus, Trash2 } from "lucide-react";
import { format, subMonths } from "date-fns";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { toast } from "sonner";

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
  log_date: string;
  notes: string | null;
}

interface WeightTrackerProps {
  pets: Pet[];
}

// BMI reference ranges for pets (simplified)
const getBMIStatus = (bmi: number, species: string) => {
  if (species === "cat") {
    if (bmi < 18) return { status: "Underweight", color: "text-amber-500" };
    if (bmi <= 25) return { status: "Ideal", color: "text-green-500" };
    if (bmi <= 30) return { status: "Overweight", color: "text-orange-500" };
    return { status: "Obese", color: "text-red-500" };
  }
  // Dogs and others
  if (bmi < 15) return { status: "Underweight", color: "text-amber-500" };
  if (bmi <= 24) return { status: "Ideal", color: "text-green-500" };
  if (bmi <= 30) return { status: "Overweight", color: "text-orange-500" };
  return { status: "Obese", color: "text-red-500" };
};

export function WeightTracker({ pets }: WeightTrackerProps) {
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [selectedPet, setSelectedPet] = useState<string>(pets[0]?.id || "");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form state
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [logDate, setLogDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (selectedPet) {
      fetchWeightLogs();
    }
  }, [selectedPet]);

  const fetchWeightLogs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("weight_logs")
        .select("*")
        .eq("pet_id", selectedPet)
        .order("log_date", { ascending: true });

      if (error) throw error;
      setWeightLogs(data || []);
    } catch (error) {
      console.error("Error fetching weight logs:", error);
      toast.error("Failed to load weight data");
    } finally {
      setLoading(false);
    }
  };

  const calculateBMI = (weightKg: number, heightCm: number): number => {
    // Simplified pet BMI: weight(kg) / (height(cm)/100)^2
    const heightM = heightCm / 100;
    return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  };

  const handleSubmit = async () => {
    if (!weight || !selectedPet) {
      toast.error("Please enter weight and select a pet");
      return;
    }

    const weightKg = parseFloat(weight);
    const heightCm = height ? parseFloat(height) : null;
    const bmi = heightCm ? calculateBMI(weightKg, heightCm) : null;

    try {
      const { error } = await supabase.from("weight_logs").insert({
        pet_id: selectedPet,
        weight_kg: weightKg,
        height_cm: heightCm,
        bmi,
        log_date: logDate,
        notes: notes || null,
      });

      if (error) throw error;
      toast.success("Weight logged!");
      setDialogOpen(false);
      setWeight("");
      setHeight("");
      setNotes("");
      fetchWeightLogs();
    } catch (error) {
      console.error("Error saving weight:", error);
      toast.error("Failed to save weight");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this weight entry?")) return;
    
    try {
      const { error } = await supabase.from("weight_logs").delete().eq("id", id);
      if (error) throw error;
      toast.success("Entry deleted");
      fetchWeightLogs();
    } catch (error) {
      toast.error("Failed to delete");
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
  }));

  // Get average weight for reference line
  const avgWeight = weightLogs.length > 0 
    ? Math.round((weightLogs.reduce((sum, log) => sum + log.weight_kg, 0) / weightLogs.length) * 10) / 10
    : 0;

  if (pets.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-quicksand flex items-center gap-2">
          <Scale className="text-primary" size={20} />
          Weight Tracker
        </CardTitle>
        <div className="flex gap-2">
          <Select value={selectedPet} onValueChange={setSelectedPet}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Select pet" />
            </SelectTrigger>
            <SelectContent>
              {pets.map(pet => (
                <SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="hero">
                <Plus size={16} />
                Log Weight
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Log Weight</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Pet</Label>
                  <Select value={selectedPet} onValueChange={setSelectedPet}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {pets.map(pet => (
                        <SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Weight (kg) *</Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="10.5"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Height (cm)</Label>
                    <Input
                      type="number"
                      placeholder="45"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Notes</Label>
                  <Input
                    placeholder="Any observations..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <Button onClick={handleSubmit} className="w-full">
                  Save Weight
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <p className="text-2xl font-bold text-foreground">
              {latestLog ? `${latestLog.weight_kg} kg` : "—"}
            </p>
            <p className="text-xs text-muted-foreground">Current Weight</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-center gap-1">
              {weightChange !== null && (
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
              )}
              {weightChange === null && <span className="text-lg font-bold text-muted-foreground">—</span>}
            </div>
            <p className="text-xs text-muted-foreground">Change</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            {latestLog?.bmi && currentPet ? (
              <>
                <p className={`text-lg font-bold ${getBMIStatus(latestLog.bmi, currentPet.species).color}`}>
                  {latestLog.bmi}
                </p>
                <p className="text-xs text-muted-foreground">
                  {getBMIStatus(latestLog.bmi, currentPet.species).status}
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold text-muted-foreground">—</p>
                <p className="text-xs text-muted-foreground">BMI (needs height)</p>
              </>
            )}
          </div>
        </div>

        {/* Weight Chart */}
        {chartData.length > 1 ? (
          <div className="h-48 mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }} 
                  className="text-muted-foreground"
                />
                <YAxis 
                  tick={{ fontSize: 12 }} 
                  domain={['dataMin - 1', 'dataMax + 1']}
                  className="text-muted-foreground"
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <ReferenceLine y={avgWeight} stroke="hsl(var(--primary))" strokeDasharray="5 5" label={{ value: 'Avg', fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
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
        ) : (
          <div className="h-32 flex items-center justify-center text-muted-foreground text-sm bg-muted/30 rounded-lg mb-4">
            {weightLogs.length === 0 
              ? "No weight data yet. Log your pet's first weight!"
              : "Log more entries to see the trend chart"
            }
          </div>
        )}

        {/* Recent Logs */}
        {weightLogs.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Recent Entries</p>
            {weightLogs.slice(-5).reverse().map(log => (
              <div key={log.id} className="flex items-center justify-between text-sm p-2 bg-muted/30 rounded">
                <div>
                  <span className="font-medium">{log.weight_kg} kg</span>
                  {log.bmi && <span className="text-muted-foreground ml-2">BMI: {log.bmi}</span>}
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
