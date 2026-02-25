import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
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
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import {
  Utensils, Cookie, Pill, Plus, Trash2, Apple, Gamepad2, Timer, Flame, TrendingUp,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface Pet { id: string; name: string; }
interface NutritionLog { id: string; pet_id: string; log_type: string; item_name: string; quantity: string | null; calories: number | null; log_date: string; log_time: string | null; notes: string | null; pets?: { name: string }; }
interface ActivityLog { id: string; pet_id: string; activity_type: string; toy_name: string | null; duration_minutes: number | null; intensity: string | null; log_date: string; notes: string | null; pets?: { name: string }; }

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
  const { t } = useTranslation();
  const [pets, setPets] = useState<Pet[]>([]);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [nutritionDialogOpen, setNutritionDialogOpen] = useState(false);
  const [selectedPetId, setSelectedPetId] = useState("");
  const [logType, setLogType] = useState("food");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [calories, setCalories] = useState("");
  const [nutritionNotes, setNutritionNotes] = useState("");
  const [activityDialogOpen, setActivityDialogOpen] = useState(false);
  const [activityType, setActivityType] = useState("play");
  const [toyName, setToyName] = useState("");
  const [duration, setDuration] = useState("");
  const [intensity, setIntensity] = useState("medium");
  const [activityNotes, setActivityNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (!loading && !user) navigate("/auth"); }, [user, loading, navigate]);
  useEffect(() => { if (user) fetchData(); }, [user]);

  const fetchData = async () => {
    try {
      const { data: petsData } = await supabase.from("pets").select("id, name").order("name");
      if (petsData) { setPets(petsData); if (petsData.length > 0 && !selectedPetId) setSelectedPetId(petsData[0].id); }
      const { data: nutritionData } = await supabase.from("nutrition_logs").select("*, pets(name)").order("log_date", { ascending: false }).order("created_at", { ascending: false }).limit(50);
      if (nutritionData) setNutritionLogs(nutritionData as NutritionLog[]);
      const { data: activityData } = await supabase.from("activity_logs").select("*, pets(name)").order("log_date", { ascending: false }).order("created_at", { ascending: false }).limit(50);
      if (activityData) setActivityLogs(activityData as ActivityLog[]);
    } catch (error) { console.error("Error fetching data:", error); }
    finally { setDataLoading(false); }
  };

  const handleAddNutrition = async () => {
    if (!selectedPetId || !itemName.trim()) { toast.error(t('nutrition.selectPetAndItem')); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from("nutrition_logs").insert([{ pet_id: selectedPetId, log_type: logType, item_name: itemName.trim(), quantity: quantity.trim() || null, calories: calories ? parseInt(calories) : null, notes: nutritionNotes.trim() || null, log_date: format(new Date(), "yyyy-MM-dd"), log_time: format(new Date(), "HH:mm:ss") }]);
      if (error) throw error;
      toast.success(t('nutrition.logAdded'));
      setNutritionDialogOpen(false); resetNutritionForm(); fetchData();
    } catch (error: any) { console.error("Error:", error); toast.error(t('nutrition.failedAdd')); }
    finally { setSaving(false); }
  };

  const handleAddActivity = async () => {
    if (!selectedPetId) { toast.error(t('nutrition.selectPetFirst')); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from("activity_logs").insert([{ pet_id: selectedPetId, activity_type: activityType, toy_name: toyName.trim() || null, duration_minutes: duration ? parseInt(duration) : null, intensity, notes: activityNotes.trim() || null, log_date: format(new Date(), "yyyy-MM-dd") }]);
      if (error) throw error;
      toast.success(t('nutrition.activityLogged'));
      setActivityDialogOpen(false); resetActivityForm(); fetchData();
    } catch (error: any) { console.error("Error:", error); toast.error(t('nutrition.failedAdd')); }
    finally { setSaving(false); }
  };

  const handleDeleteNutrition = async (id: string) => {
    try { const { error } = await supabase.from("nutrition_logs").delete().eq("id", id); if (error) throw error; toast.success(t('nutrition.logDeleted')); fetchData(); }
    catch (error) { toast.error(t('nutrition.failedDelete')); }
  };

  const handleDeleteActivity = async (id: string) => {
    try { const { error } = await supabase.from("activity_logs").delete().eq("id", id); if (error) throw error; toast.success(t('nutrition.logDeleted')); fetchData(); }
    catch (error) { toast.error(t('nutrition.failedDelete')); }
  };

  const resetNutritionForm = () => { setItemName(""); setQuantity(""); setCalories(""); setNutritionNotes(""); setLogType("food"); };
  const resetActivityForm = () => { setToyName(""); setDuration(""); setActivityNotes(""); setActivityType("play"); setIntensity("medium"); };

  const todayNutrition = nutritionLogs.filter(l => l.log_date === format(new Date(), "yyyy-MM-dd"));
  const totalCalories = todayNutrition.reduce((sum, l) => sum + (l.calories || 0), 0);
  const todayActivity = activityLogs.filter(l => l.log_date === format(new Date(), "yyyy-MM-dd"));
  const totalPlaytime = todayActivity.reduce((sum, l) => sum + (l.duration_minutes || 0), 0);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - i));
    const dateStr = format(date, "yyyy-MM-dd");
    return {
      date: format(date, "EEE"),
      calories: nutritionLogs.filter(l => l.log_date === dateStr).reduce((sum, l) => sum + (l.calories || 0), 0),
      playtime: activityLogs.filter(l => l.log_date === dateStr).reduce((sum, l) => sum + (l.duration_minutes || 0), 0),
    };
  });

  if (loading || !user) {
    return (<div className="min-h-screen flex items-center justify-center bg-background"><div className="text-center"><PawIcon className="text-primary animate-paw-bounce mx-auto mb-4" size={48} /><p className="text-muted-foreground">{t('common.loading')}</p></div></div>);
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold font-quicksand flex items-center gap-3">
              <Apple className="text-mint" size={32} />{t('nutrition.title')}
            </h1>
            <p className="text-muted-foreground">{t('nutrition.subtitle')}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card><CardContent className="p-4 flex items-center gap-3"><div className="w-12 h-12 rounded-xl bg-mint-light flex items-center justify-center"><Flame className="text-mint" size={24} /></div><div><p className="text-2xl font-bold">{totalCalories}</p><p className="text-sm text-muted-foreground">{t('nutrition.caloriesToday')}</p></div></CardContent></Card>
          <Card><CardContent className="p-4 flex items-center gap-3"><div className="w-12 h-12 rounded-xl bg-coral-light flex items-center justify-center"><Gamepad2 className="text-primary" size={24} /></div><div><p className="text-2xl font-bold">{totalPlaytime}m</p><p className="text-sm text-muted-foreground">{t('nutrition.playtimeToday')}</p></div></CardContent></Card>
          <Card><CardContent className="p-4 flex items-center gap-3"><div className="w-12 h-12 rounded-xl bg-lavender-light flex items-center justify-center"><Utensils className="text-lavender" size={24} /></div><div><p className="text-2xl font-bold">{todayNutrition.length}</p><p className="text-sm text-muted-foreground">{t('nutrition.mealsToday')}</p></div></CardContent></Card>
          <Card><CardContent className="p-4 flex items-center gap-3"><div className="w-12 h-12 rounded-xl bg-sky-light flex items-center justify-center"><TrendingUp className="text-sky" size={24} /></div><div><p className="text-2xl font-bold">{todayActivity.length}</p><p className="text-sm text-muted-foreground">{t('nutrition.activities')}</p></div></CardContent></Card>
        </div>

        <Card className="mb-8">
          <CardHeader><CardTitle>{t('nutrition.weeklyOverview')}</CardTitle><CardDescription>{t('nutrition.weeklyDesc')}</CardDescription></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={last7Days}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" className="text-xs" />
                  <YAxis yAxisId="left" className="text-xs" />
                  <YAxis yAxisId="right" orientation="right" className="text-xs" />
                  <Tooltip />
                  <Line yAxisId="left" type="monotone" dataKey="calories" stroke="hsl(var(--mint))" strokeWidth={2} name={t('nutrition.calories')} />
                  <Line yAxisId="right" type="monotone" dataKey="playtime" stroke="hsl(var(--primary))" strokeWidth={2} name={t('nutrition.playtimeToday')} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="nutrition" className="space-y-6">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="nutrition" className="gap-2"><Utensils size={16} />{t('nutrition.nutritionTab')}</TabsTrigger>
              <TabsTrigger value="activity" className="gap-2"><Gamepad2 size={16} />{t('nutrition.activityTab')}</TabsTrigger>
            </TabsList>
            <div className="flex gap-2">
              <Dialog open={nutritionDialogOpen} onOpenChange={setNutritionDialogOpen}>
                <DialogTrigger asChild><Button variant="soft" size="sm"><Plus size={16} />{t('nutrition.logFood')}</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>{t('nutrition.logNutrition')}</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div><Label>{t('health.pet')}</Label><Select value={selectedPetId} onValueChange={setSelectedPetId}><SelectTrigger><SelectValue placeholder={t('nutrition.selectPet')} /></SelectTrigger><SelectContent>{pets.map(pet => (<SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>))}</SelectContent></Select></div>
                    <div><Label>{t('common.type')}</Label><Select value={logType} onValueChange={setLogType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="food">{t('nutrition.food')}</SelectItem><SelectItem value="treat">{t('nutrition.treat')}</SelectItem><SelectItem value="supplement">{t('nutrition.supplement')}</SelectItem></SelectContent></Select></div>
                    <div><Label>{t('nutrition.itemName')} *</Label><Input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g., Dry kibble, Chicken treat" /></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><Label>{t('nutrition.quantity')}</Label><Input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g., 1 cup" /></div>
                      <div><Label>{t('nutrition.calories')}</Label><Input type="number" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder={t('common.optional')} /></div>
                    </div>
                    <div><Label>{t('common.notes')}</Label><Textarea value={nutritionNotes} onChange={(e) => setNutritionNotes(e.target.value)} rows={2} /></div>
                    <div className="flex gap-3">
                      <Button variant="outline" className="flex-1" onClick={() => setNutritionDialogOpen(false)}>{t('common.cancel')}</Button>
                      <Button variant="hero" className="flex-1" onClick={handleAddNutrition} disabled={saving}>{saving ? t('common.saving') : t('nutrition.addLog')}</Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={activityDialogOpen} onOpenChange={setActivityDialogOpen}>
                <DialogTrigger asChild><Button variant="hero" size="sm"><Plus size={16} />{t('nutrition.logActivity')}</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>{t('nutrition.logActivityTitle')}</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div><Label>{t('health.pet')}</Label><Select value={selectedPetId} onValueChange={setSelectedPetId}><SelectTrigger><SelectValue placeholder={t('nutrition.selectPet')} /></SelectTrigger><SelectContent>{pets.map(pet => (<SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>))}</SelectContent></Select></div>
                    <div><Label>{t('nutrition.activityType')}</Label><Select value={activityType} onValueChange={setActivityType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="play">{t('nutrition.play')}</SelectItem><SelectItem value="walk">{t('nutrition.walk')}</SelectItem><SelectItem value="training">{t('nutrition.training')}</SelectItem><SelectItem value="grooming">{t('nutrition.grooming')}</SelectItem><SelectItem value="other">{t('nutrition.other')}</SelectItem></SelectContent></Select></div>
                    <div><Label>{t('nutrition.toyEquipment')}</Label><Input value={toyName} onChange={(e) => setToyName(e.target.value)} placeholder="e.g., Ball, Frisbee, Rope toy" /></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><Label>{t('nutrition.duration')}</Label><Input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} /></div>
                      <div><Label>{t('nutrition.intensity')}</Label><Select value={intensity} onValueChange={setIntensity}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="low">{t('nutrition.low')}</SelectItem><SelectItem value="medium">{t('nutrition.medium')}</SelectItem><SelectItem value="high">{t('nutrition.high')}</SelectItem></SelectContent></Select></div>
                    </div>
                    <div><Label>{t('common.notes')}</Label><Textarea value={activityNotes} onChange={(e) => setActivityNotes(e.target.value)} rows={2} /></div>
                    <div className="flex gap-3">
                      <Button variant="outline" className="flex-1" onClick={() => setActivityDialogOpen(false)}>{t('common.cancel')}</Button>
                      <Button variant="hero" className="flex-1" onClick={handleAddActivity} disabled={saving}>{saving ? t('common.saving') : t('nutrition.addLog')}</Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <TabsContent value="nutrition">
            <Card>
              <CardHeader><CardTitle>{t('nutrition.nutritionLogs')}</CardTitle><CardDescription>{t('nutrition.nutritionLogsDesc')}</CardDescription></CardHeader>
              <CardContent>
                {nutritionLogs.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground"><Utensils className="mx-auto mb-3 opacity-50" size={40} /><p>{t('nutrition.noNutritionLogs')}</p></div>
                ) : (
                  <div className="space-y-3">
                    {nutritionLogs.slice(0, 20).map((log) => {
                      const config = logTypeIcons[log.log_type as keyof typeof logTypeIcons] || logTypeIcons.food;
                      const Icon = config.icon;
                      return (
                        <div key={log.id} className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                          <div className={`w-12 h-12 rounded-xl ${config.bg} flex items-center justify-center`}><Icon className={config.color} size={22} /></div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2"><p className="font-semibold">{log.item_name}</p><Badge variant="secondary" className="capitalize">{log.log_type}</Badge></div>
                            <p className="text-sm text-muted-foreground">{log.pets?.name} • {log.quantity || "—"} {log.calories && `• ${log.calories} cal`}</p>
                            <p className="text-xs text-muted-foreground">{format(new Date(log.log_date), "MMM d")} {log.log_time && `at ${log.log_time.slice(0, 5)}`}</p>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteNutrition(log.id)}><Trash2 size={16} className="text-muted-foreground" /></Button>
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
              <CardHeader><CardTitle>{t('nutrition.activityLogs')}</CardTitle><CardDescription>{t('nutrition.activityLogsDesc')}</CardDescription></CardHeader>
              <CardContent>
                {activityLogs.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground"><Gamepad2 className="mx-auto mb-3 opacity-50" size={40} /><p>{t('nutrition.noActivityLogs')}</p></div>
                ) : (
                  <div className="space-y-3">
                    {activityLogs.slice(0, 20).map((log) => {
                      const config = activityTypeIcons[log.activity_type as keyof typeof activityTypeIcons] || activityTypeIcons.other;
                      const Icon = config.icon;
                      return (
                        <div key={log.id} className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                          <div className={`w-12 h-12 rounded-xl ${config.bg} flex items-center justify-center`}><Icon className={config.color} size={22} /></div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2"><p className="font-semibold capitalize">{log.activity_type}</p>{log.intensity && (<Badge variant="outline" className="capitalize">{log.intensity}</Badge>)}</div>
                            <p className="text-sm text-muted-foreground">{log.pets?.name} {log.toy_name && `• ${log.toy_name}`} {log.duration_minutes && `• ${log.duration_minutes} min`}</p>
                            <p className="text-xs text-muted-foreground">{format(new Date(log.log_date), "MMM d, yyyy")}</p>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteActivity(log.id)}><Trash2 size={16} className="text-muted-foreground" /></Button>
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