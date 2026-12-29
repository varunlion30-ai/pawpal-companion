import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { firebaseService } from "@/integrations/firebase/client";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { PawIcon } from "@/components/icons/PawIcon";
import { NotificationBanner, NotificationStatus } from "@/components/NotificationBanner";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import {
  Calendar,
  Plus,
  Clock,
  Utensils,
  Footprints,
  Pill,
  Scissors,
  Stethoscope,
  MoreHorizontal,
  Trash2,
  Edit,
  Check,
  Bell,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ReminderType = "feeding" | "medication" | "vet_visit" | "grooming" | "exercise" | "walk" | "other";

interface Pet {
  id: string;
  name: string;
}

interface Reminder {
  id: string;
  title: string;
  description: string | null;
  reminder_type: ReminderType;
  reminder_time: string;
  days_of_week: number[] | null;
  is_active: boolean | null;
  pet_id: string;
  last_triggered_at: string | null;
  pets: { name: string } | null;
}

const reminderTypeConfig: Record<ReminderType, { icon: typeof Clock; labelKey: string; color: string; bg: string }> = {
  feeding: { icon: Utensils, labelKey: "reminders.feeding", color: "text-primary", bg: "bg-coral-light" },
  exercise: { icon: Footprints, labelKey: "reminders.walk", color: "text-mint", bg: "bg-mint-light" },
  walk: { icon: Footprints, labelKey: "reminders.walk", color: "text-mint", bg: "bg-mint-light" },
  medication: { icon: Pill, labelKey: "reminders.medication", color: "text-lavender", bg: "bg-lavender-light" },
  grooming: { icon: Scissors, labelKey: "reminders.grooming", color: "text-sky", bg: "bg-sky-light" },
  vet_visit: { icon: Stethoscope, labelKey: "reminders.vetAppointment", color: "text-secondary-foreground", bg: "bg-secondary" },
  other: { icon: Clock, labelKey: "health.other", color: "text-muted-foreground", bg: "bg-muted" },
};

export default function Reminders() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { checkAndNotify, permission } = usePushNotifications();
  const [pets, setPets] = useState<Pet[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const daysOfWeek = [
    { value: 0, label: t('reminders.sun', 'Sun') },
    { value: 1, label: t('reminders.mon', 'Mon') },
    { value: 2, label: t('reminders.tue', 'Tue') },
    { value: 3, label: t('reminders.wed', 'Wed') },
    { value: 4, label: t('reminders.thu', 'Thu') },
    { value: 5, label: t('reminders.fri', 'Fri') },
    { value: 6, label: t('reminders.sat', 'Sat') },
  ];

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    reminder_type: "feeding" as ReminderType,
    reminder_time: "08:00",
    pet_id: "",
    days_of_week: [0, 1, 2, 3, 4, 5, 6] as number[],
    is_active: true,
  });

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

  useEffect(() => {
    if (permission === 'granted' && reminders.length > 0) {
      intervalRef.current = setInterval(() => {
        checkAndNotify(reminders);
      }, 60000);
      checkAndNotify(reminders);
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [permission, reminders, checkAndNotify]);

  const fetchData = async () => {
    try {
      const [petsRes, remindersRes] = await Promise.all([
        firebaseService.from("pets").select("id, name").order("name"),
        firebaseService.from("reminders").select("*, pets(name)").order("reminder_time"),
      ]);
      if (petsRes.data) setPets(petsRes.data);
      if (remindersRes.data) setReminders(remindersRes.data as Reminder[]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setDataLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      reminder_type: "feeding",
      reminder_time: "08:00",
      pet_id: pets[0]?.id || "",
      days_of_week: [0, 1, 2, 3, 4, 5, 6],
      is_active: true,
    });
    setEditingReminder(null);
  };

  const openEditDialog = (reminder: Reminder) => {
    setEditingReminder(reminder);
    setFormData({
      title: reminder.title,
      description: reminder.description || "",
      reminder_type: reminder.reminder_type,
      reminder_time: reminder.reminder_time,
      pet_id: reminder.pet_id,
      days_of_week: reminder.days_of_week || [0, 1, 2, 3, 4, 5, 6],
      is_active: reminder.is_active ?? true,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.pet_id) {
      toast({ title: t('common.error'), variant: "destructive" });
      return;
    }

    try {
      if (editingReminder) {
        const { error } = await firebaseService
          .from("reminders")
          .update({
            title: formData.title,
            description: formData.description || null,
            reminder_type: formData.reminder_type,
            reminder_time: formData.reminder_time,
            pet_id: formData.pet_id,
            days_of_week: formData.days_of_week,
            is_active: formData.is_active,
          })
          .eq("id", editingReminder.id);

        if (error) throw error;
        toast({ title: `${t('reminders.editReminder')} 🐾` });
      } else {
        const { error } = await firebaseService.from("reminders").insert({
          title: formData.title,
          description: formData.description || null,
          reminder_type: formData.reminder_type,
          reminder_time: formData.reminder_time,
          pet_id: formData.pet_id,
          days_of_week: formData.days_of_week,
          is_active: formData.is_active,
          user_id: user!.id,
        });

        if (error) throw error;
        toast({ title: `${t('reminders.createReminder')} 🐾` });
      }

      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error("Error saving reminder:", error);
      toast({ title: t('common.error'), variant: "destructive" });
    }
  };

  const toggleActive = async (reminder: Reminder) => {
    try {
      const { error } = await firebaseService
        .from("reminders")
        .update({ is_active: !reminder.is_active })
        .eq("id", reminder.id);
      if (error) throw error;
      fetchData();
    } catch (error) {
      console.error("Error toggling reminder:", error);
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      const { error } = await firebaseService.from("reminders").delete().eq("id", id);
      if (error) throw error;
      toast({ title: t('common.delete') });
      fetchData();
    } catch (error) {
      console.error("Error deleting reminder:", error);
      toast({ title: t('common.error'), variant: "destructive" });
    }
  };

  const toggleDay = (day: number) => {
    setFormData((prev) => ({
      ...prev,
      days_of_week: prev.days_of_week.includes(day)
        ? prev.days_of_week.filter((d) => d !== day)
        : [...prev.days_of_week, day].sort(),
    }));
  };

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
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container py-8">
        <NotificationBanner />

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold font-quicksand flex items-center gap-2">
              <Calendar className="text-mint" size={28} />
              {t('reminders.title')}
            </h1>
            <p className="text-muted-foreground text-sm">
              {t('reminders.subtitle')}
            </p>
            <div className="mt-2">
              <NotificationStatus />
            </div>
          </div>

          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button variant="hero" disabled={pets.length === 0}>
                <Plus size={18} />
                {t('reminders.addReminder')}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingReminder ? t('reminders.editReminder') : t('reminders.createReminder')}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="pet">{t('health.pet')} *</Label>
                  <Select
                    value={formData.pet_id}
                    onValueChange={(v) => setFormData((p) => ({ ...p, pet_id: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('reminders.selectPet')} />
                    </SelectTrigger>
                    <SelectContent>
                      {pets.map((pet) => (
                        <SelectItem key={pet.id} value={pet.id}>
                          {pet.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="type">{t('reminders.type')} *</Label>
                  <Select
                    value={formData.reminder_type}
                    onValueChange={(v) => setFormData((p) => ({ ...p, reminder_type: v as ReminderType }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(reminderTypeConfig).map(([key, config]) => (
                        <SelectItem key={key} value={key}>
                          <div className="flex items-center gap-2">
                            <config.icon size={16} />
                            {t(config.labelKey)}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="title">{t('pets.petName')} *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g., Morning breakfast"
                  />
                </div>

                <div>
                  <Label htmlFor="time">{t('reminders.time')} *</Label>
                  <Input
                    id="time"
                    type="time"
                    value={formData.reminder_time}
                    onChange={(e) => setFormData((p) => ({ ...p, reminder_time: e.target.value }))}
                  />
                </div>

                <div>
                  <Label>{t('reminders.repeatOn')}</Label>
                  <div className="flex gap-1 mt-2">
                    {daysOfWeek.map((day) => (
                      <Button
                        key={day.value}
                        type="button"
                        variant={formData.days_of_week.includes(day.value) ? "default" : "outline"}
                        size="sm"
                        className="w-10 h-10 p-0"
                        onClick={() => toggleDay(day.value)}
                      >
                        {day.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">{t('pets.notes')}</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="active">{t('reminders.active')}</Label>
                  <Switch
                    id="active"
                    checked={formData.is_active}
                    onCheckedChange={(v) => setFormData((p) => ({ ...p, is_active: v }))}
                  />
                </div>

                <Button onClick={handleSubmit} className="w-full">
                  {editingReminder ? t('reminders.editReminder') : t('reminders.createReminder')}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {pets.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <PawIcon className="text-muted-foreground/50 mx-auto mb-4" size={48} />
              <p className="text-muted-foreground mb-4">{t('reminders.addPetFirst')}</p>
              <Button variant="hero" onClick={() => navigate("/pets")}>
                <Plus size={16} />
                {t('pets.addPet')}
              </Button>
            </CardContent>
          </Card>
        ) : dataLoading ? (
          <div className="flex items-center justify-center py-12">
            <PawIcon className="text-primary animate-paw-bounce" size={32} />
          </div>
        ) : reminders.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Calendar className="text-muted-foreground/50 mx-auto mb-4" size={48} />
              <p className="text-muted-foreground mb-4">{t('reminders.noRemindersYet')}</p>
              <Button variant="hero" onClick={() => setDialogOpen(true)}>
                <Plus size={16} />
                {t('reminders.createFirst')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reminders.map((reminder) => {
              const config = reminderTypeConfig[reminder.reminder_type];
              const Icon = config.icon;
              return (
                <Card
                  key={reminder.id}
                  className={`transition-all ${!reminder.is_active ? "opacity-50" : ""}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`w-12 h-12 rounded-xl ${config.bg} flex items-center justify-center shrink-0`}>
                        <Icon className={config.color} size={24} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold truncate">{reminder.title}</h3>
                            <p className="text-sm text-muted-foreground">
                              {reminder.pets?.name} • {reminder.reminder_time}
                            </p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal size={16} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEditDialog(reminder)}>
                                <Edit size={14} className="mr-2" />
                                {t('common.edit')}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => toggleActive(reminder)}>
                                <Check size={14} className="mr-2" />
                                {reminder.is_active ? t('reminders.disable') : t('reminders.enable')}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => deleteReminder(reminder.id)}
                                className="text-destructive"
                              >
                                <Trash2 size={14} className="mr-2" />
                                {t('common.delete')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        {reminder.description && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            {reminder.description}
                          </p>
                        )}
                        {reminder.days_of_week && (
                          <div className="flex gap-1 mt-2">
                            {daysOfWeek.map((day) => (
                              <span
                                key={day.value}
                                className={`text-xs w-6 h-6 flex items-center justify-center rounded-full ${
                                  reminder.days_of_week?.includes(day.value)
                                    ? "bg-primary/20 text-primary font-medium"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {day.label[0]}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
