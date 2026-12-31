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
import { format } from "date-fns";
import {
  Utensils,
  Cookie,
  Pill,
  Plus,
  Trash2,
  Apple,
  Gamepad2,
  Timer,
  Flame,
  TrendingUp,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface Pet {
  id: string;
  name: string;
}

interface NutritionLog {
  id: string;
  pet_id: string;
  log_type: string;
  item_name: string;
  quantity: string | null;
  calories: number | null;
  log_date: string;
  log_time: string | null;
  notes: string | null;
  pets?: { name: string };
}

interface ActivityLog {
  id: string;
  pet_id: string;
  activity_type: string;
  toy_name: string | null;
  duration_minutes: number | null;
  intensity: string | null;
  log_date: string;
  notes: string | null;
  pets?: { name: string };
}

const logTypeIcons = {
  food: { icon: Utensils, color: "text-mint", bg: "bg-mint-light" },
  treat: { icon: Cookie, color: "text-primary", bg: "bg-coral-light" },
  supplement: { icon: Pill, color: "text-lavender", bg: "bg-lavender-light" },
};

const activityTypeIcons = {
  play: { icon: Gamepad2, color: "text-primary", bg: "bg-coral-light" },
  walk: { icon: TrendingUp, color: "text-mint", bg: "bg-mint-light" },
  training: { icon: Timer, color: "text-lavender", bg: "bg-lavender-light" },
  grooming: { icon: Cookie, color: "text-sky", bg: "bg-sky-light" },
  other: { icon: Flame, color: "text-muted-foreground", bg: "bg-muted" },
};

export default function Nutrition() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [pets, setPets] = useState<Pet[]>([]);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  
  // Nutrition dialog
  const [nutritionDialogOpen, setNutritionDialogOpen] = useState(false);
  const [selectedPetId, setSelectedPetId] = useState("");
  const [logType, setLogType] = useState("food");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [calories, setCalories] = useState("");
  const [nutritionNotes, setNutritionNotes] = useState("");
  
  // Activity dialog
  const [activityDialogOpen, setActivityDialogOpen] = useState(false);
  const [activityType, setActivityType] = useState("play");
  const [toyName, setToyName] = useState("");
  const [duration, setDuration] = useState("");
  const [intensity, setIntensity] = useState("medium");
  const [activityNotes, setActivityNotes] = useState("");
  
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  const fetchData = useCallback(async () => {
    try {
      const { data: petsData } = await firebaseService
        .from("pets")
        .select("id, name")
        .order("name");
      if (petsData) {
        setPets(petsData);
        if (petsData.length > 0) {
          setSelectedPetId((current) => current || petsData[0].id);
        }
      }

      const { data: nutritionData } = await firebaseService
        .from("nutrition_logs")
        .select("*, pets(name)")
        .order("log_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(50);
      if (nutritionData) setNutritionLogs(nutritionData as NutritionLog[]);

      const { data: activityData } = await firebaseService
        .from("activity_logs")
        .select("*, pets(name)")
        .order("log_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(50);
      if (activityData) setActivityLogs(activityData as ActivityLog[]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, fetchData]);

  const handleAddNutrition = async () => {
    if (!selectedPetId || !itemName.trim()) {
      toast.error("Please select a pet and enter an item name");
      return;
    }

    setSaving(true);
    try {
      const { error } = await firebaseService.from("nutrition_logs").insert([{
        pet_id: selectedPetId,
        log_type: logType,
        item_name: itemName.trim(),
        quantity: quantity.trim() || null,
        calories: calories ? parseInt(calories) : null,
        notes: nutritionNotes.trim() || null,
        log_date: format(new Date(), "yyyy-MM-dd"),
        log_time: format(new Date(), "HH:mm:ss"),
      }]);

      if (error) throw error;
      toast.success("Nutrition log added! 🍖");
      setNutritionDialogOpen(false);
      resetNutritionForm();
      fetchData();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Failed to add log");
    } finally {
      setSaving(false);
    }
  };

  const handleAddActivity = async () => {
    if (!selectedPetId) {
      toast.error("Please select a pet");
      return;
    }

    setSaving(true);
    try {
      const { error } = await firebaseService.from("activity_logs").insert([{
        pet_id: selectedPetId,
        activity_type: activityType,
        toy_name: toyName.trim() || null,
        duration_minutes: duration ? parseInt(duration) : null,
        intensity: intensity,
        notes: activityNotes.trim() || null,
        log_date: format(new Date(), "yyyy-MM-dd"),
      }]);

      if (error) throw error;
      toast.success("Activity logged! 🎾");
      setActivityDialogOpen(false);
      resetActivityForm();
      fetchData();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Failed to add log");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNutrition = async (id: string) => {
    try {
      const { error } = await firebaseService.from("nutrition_logs").delete().eq("id", id);
      if (error) throw error;
      toast.success("Log deleted");
      fetchData();
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const handleDeleteActivity = async (id: string) => {
    try {
      const { error } = await firebaseService.from("activity_logs").delete().eq("id", id);
      if (error) throw error;
      toast.success("Log deleted");
      fetchData();
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const resetNutritionForm = () => {
    setItemName("");
    setQuantity("");
    setCalories("");
    setNutritionNotes("");
    setLogType("food");
  };

  const resetActivityForm = () => {
    setToyName("");
    setDuration("");
    setActivityNotes("");
    setActivityType("play");
    setIntensity("medium");
  };

  // Calculate daily stats
  const todayNutrition = nutritionLogs.filter(l => l.log_date === format(new Date(), "yyyy-MM-dd"));
  const totalCalories = todayNutrition.reduce((sum, l) => sum + (l.calories || 0), 0);
  const todayActivity = activityLogs.filter(l => l.log_date === format(new Date(), "yyyy-MM-dd"));
  const totalPlaytime = todayActivity.reduce((sum, l) => sum + (l.duration_minutes || 0), 0);

  // Chart data for last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const dateStr = format(date, "yyyy-MM-dd");
    const dayLogs = nutritionLogs.filter(l => l.log_date === dateStr);
    const dayActivity = activityLogs.filter(l => l.log_date === dateStr);
    return {
      date: format(date, "EEE"),
      calories: dayLogs.reduce((sum, l) => sum + (l.calories || 0), 0),
      playtime: dayActivity.reduce((sum, l) => sum + (l.duration_minutes || 0), 0),
    };
  });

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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold font-quicksand flex items-center gap-3">
              <Apple className="text-mint" size={32} />
              Nutrition & Activity
            </h1>
            <p className="text-muted-foreground">
              Track food, treats, supplements, and playtime 🍖🎾
            </p>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-mint-light flex items-center justify-center">
                <Flame className="text-mint" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalCalories}</p>
                <p className="text-sm text-muted-foreground">Calories Today</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-coral-light flex items-center justify-center">
                <Gamepad2 className="text-primary" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalPlaytime}m</p>
                <p className="text-sm text-muted-foreground">Playtime Today</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-lavender-light flex items-center justify-center">
                <Utensils className="text-lavender" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{todayNutrition.length}</p>
                <p className="text-sm text-muted-foreground">Meals Today</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-sky-light flex items-center justify-center">
                <TrendingUp className="text-sky" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{todayActivity.length}</p>
                <p className="text-sm text-muted-foreground">Activities</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Weekly Chart */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Weekly Overview</CardTitle>
            <CardDescription>Calories and playtime over the last 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={last7Days}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" className="text-xs" />
                  <YAxis yAxisId="left" className="text-xs" />
                  <YAxis yAxisId="right" orientation="right" className="text-xs" />
                  <Tooltip />
                  <Line yAxisId="left" type="monotone" dataKey="calories" stroke="hsl(var(--mint))" strokeWidth={2} name="Calories" />
                  <Line yAxisId="right" type="monotone" dataKey="playtime" stroke="hsl(var(--primary))" strokeWidth={2} name="Playtime (min)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="nutrition" className="space-y-6">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="nutrition" className="gap-2">
                <Utensils size={16} />
                Nutrition
              </TabsTrigger>
              <TabsTrigger value="activity" className="gap-2">
                <Gamepad2 size={16} />
                Activity
              </TabsTrigger>
            </TabsList>

            <div className="flex gap-2">
              <Dialog open={nutritionDialogOpen} onOpenChange={setNutritionDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="soft" size="sm">
                    <Plus size={16} />
                    Log Food
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Log Nutrition 🍖</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Pet</Label>
                      <Select value={selectedPetId} onValueChange={setSelectedPetId}>
                        <SelectTrigger><SelectValue placeholder="Select pet" /></SelectTrigger>
                        <SelectContent>
                          {pets.map(pet => (
                            <SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Type</Label>
                      <Select value={logType} onValueChange={setLogType}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="food">🍖 Food</SelectItem>
                          <SelectItem value="treat">🍪 Treat</SelectItem>
                          <SelectItem value="supplement">💊 Supplement</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Item Name *</Label>
                      <Input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g., Dry kibble, Chicken treat" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Quantity</Label>
                        <Input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g., 1 cup" />
                      </div>
                      <div>
                        <Label>Calories</Label>
                        <Input type="number" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="Optional" />
                      </div>
                    </div>

                    <div>
                      <Label>Notes</Label>
                      <Textarea value={nutritionNotes} onChange={(e) => setNutritionNotes(e.target.value)} rows={2} />
                    </div>

                    <div className="flex gap-3">
                      <Button variant="outline" className="flex-1" onClick={() => setNutritionDialogOpen(false)}>Cancel</Button>
                      <Button variant="hero" className="flex-1" onClick={handleAddNutrition} disabled={saving}>
                        {saving ? "Saving..." : "Add Log"}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={activityDialogOpen} onOpenChange={setActivityDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="hero" size="sm">
                    <Plus size={16} />
                    Log Activity
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Log Activity 🎾</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Pet</Label>
                      <Select value={selectedPetId} onValueChange={setSelectedPetId}>
                        <SelectTrigger><SelectValue placeholder="Select pet" /></SelectTrigger>
                        <SelectContent>
                          {pets.map(pet => (
                            <SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Activity Type</Label>
                      <Select value={activityType} onValueChange={setActivityType}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="play">🎮 Play</SelectItem>
                          <SelectItem value="walk">🚶 Walk</SelectItem>
                          <SelectItem value="training">🎯 Training</SelectItem>
                          <SelectItem value="grooming">✨ Grooming</SelectItem>
                          <SelectItem value="other">📝 Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Toy/Equipment Used</Label>
                      <Input value={toyName} onChange={(e) => setToyName(e.target.value)} placeholder="e.g., Ball, Frisbee, Rope toy" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Duration (minutes)</Label>
                        <Input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} />
                      </div>
                      <div>
                        <Label>Intensity</Label>
                        <Select value={intensity} onValueChange={setIntensity}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">🐢 Low</SelectItem>
                            <SelectItem value="medium">🐕 Medium</SelectItem>
                            <SelectItem value="high">🔥 High</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label>Notes</Label>
                      <Textarea value={activityNotes} onChange={(e) => setActivityNotes(e.target.value)} rows={2} />
                    </div>

                    <div className="flex gap-3">
                      <Button variant="outline" className="flex-1" onClick={() => setActivityDialogOpen(false)}>Cancel</Button>
                      <Button variant="hero" className="flex-1" onClick={handleAddActivity} disabled={saving}>
                        {saving ? "Saving..." : "Add Log"}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <TabsContent value="nutrition">
            <Card>
              <CardHeader>
                <CardTitle>Nutrition Logs</CardTitle>
                <CardDescription>Food, treats, and supplements</CardDescription>
              </CardHeader>
              <CardContent>
                {nutritionLogs.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Utensils className="mx-auto mb-3 opacity-50" size={40} />
                    <p>No nutrition logs yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {nutritionLogs.slice(0, 20).map((log) => {
                      const config = logTypeIcons[log.log_type as keyof typeof logTypeIcons] || logTypeIcons.food;
                      const Icon = config.icon;
                      return (
                        <div key={log.id} className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                          <div className={`w-12 h-12 rounded-xl ${config.bg} flex items-center justify-center`}>
                            <Icon className={config.color} size={22} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold">{log.item_name}</p>
                              <Badge variant="secondary" className="capitalize">{log.log_type}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {log.pets?.name} • {log.quantity || "—"} {log.calories && `• ${log.calories} cal`}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(log.log_date), "MMM d")} {log.log_time && `at ${log.log_time.slice(0, 5)}`}
                            </p>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteNutrition(log.id)}>
                            <Trash2 size={16} className="text-muted-foreground" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity">
            <Card>
              <CardHeader>
                <CardTitle>Activity Logs</CardTitle>
                <CardDescription>Playtime, walks, training, and more</CardDescription>
              </CardHeader>
              <CardContent>
                {activityLogs.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Gamepad2 className="mx-auto mb-3 opacity-50" size={40} />
                    <p>No activity logs yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activityLogs.slice(0, 20).map((log) => {
                      const config = activityTypeIcons[log.activity_type as keyof typeof activityTypeIcons] || activityTypeIcons.other;
                      const Icon = config.icon;
                      return (
                        <div key={log.id} className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                          <div className={`w-12 h-12 rounded-xl ${config.bg} flex items-center justify-center`}>
                            <Icon className={config.color} size={22} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold capitalize">{log.activity_type}</p>
                              {log.intensity && (
                                <Badge variant="outline" className="capitalize">{log.intensity}</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {log.pets?.name} {log.toy_name && `• ${log.toy_name}`} {log.duration_minutes && `• ${log.duration_minutes} min`}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(log.log_date), "MMM d, yyyy")}
                            </p>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteActivity(log.id)}>
                            <Trash2 size={16} className="text-muted-foreground" />
                          </Button>
                        </div>
                      );
                    })}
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
