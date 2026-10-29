import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { firebaseService } from "@/integrations/firebase/client";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PawIcon } from "@/components/icons/PawIcon";
import { useTranslation } from "react-i18next";
import {
  Heart,
  Calendar,
  Activity,
  Plus,
  Clock,
  Smile,
  Frown,
  Meh,
  AlertCircle,
  Zap,
  Moon,
  ChevronRight,
} from "lucide-react";
import { format } from "date-fns";

interface Pet {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  photo_url: string | null;
}

interface Reminder {
  id: string;
  title: string;
  reminder_type: string;
  reminder_time: string;
  pets: { name: string } | null;
}

interface MoodLog {
  id: string;
  mood: string;
  log_date: string;
  pets: { name: string } | null;
}

interface HealthRecord {
  id: string;
  title: string;
  next_due_date: string | null;
  pets: { name: string } | null;
}

const moodIcons = {
  happy: { icon: Smile, color: "text-mint", bg: "bg-mint-light" },
  lazy: { icon: Moon, color: "text-lavender", bg: "bg-lavender-light" },
  anxious: { icon: AlertCircle, color: "text-sky", bg: "bg-sky-light" },
  sick: { icon: Frown, color: "text-destructive", bg: "bg-destructive/10" },
  energetic: { icon: Zap, color: "text-primary", bg: "bg-coral-light" },
  calm: { icon: Meh, color: "text-secondary-foreground", bg: "bg-secondary" },
};

export default function Dashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [pets, setPets] = useState<Pet[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [upcomingHealth, setUpcomingHealth] = useState<HealthRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      // Fetch pets
      const { data: petsData } = await firebaseService
        .from("pets")
        .select("id, name, species, breed, photo_url")
        .order("created_at", { ascending: false });

      if (petsData) setPets(petsData);

      // Fetch reminders
      const { data: remindersData } = await firebaseService
        .from("reminders")
        .select("id, title, reminder_type, reminder_time, pets(name)")
        .eq("is_active", true)
        .limit(5);

      if (remindersData) setReminders(remindersData as Reminder[]);

      // Fetch recent mood logs
      const { data: moodData } = await firebaseService
        .from("mood_logs")
        .select("id, mood, log_date, pets(name)")
        .order("log_date", { ascending: false })
        .limit(5);

      if (moodData) setMoodLogs(moodData as MoodLog[]);

      // Fetch upcoming health records
      const { data: healthData } = await firebaseService
        .from("health_records")
        .select("id, title, next_due_date, pets(name)")
        .not("next_due_date", "is", null)
        .gte("next_due_date", format(new Date(), "yyyy-MM-dd"))
        .order("next_due_date", { ascending: true })
        .limit(5);

      if (healthData) setUpcomingHealth(healthData as HealthRecord[]);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setDataLoading(false);
    }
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
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-quicksand mb-2">
            {t('dashboard.welcome')}{user.user_metadata?.full_name ? `, ${user.user_metadata.full_name}` : ""}! 👋
          </h1>
          <p className="text-muted-foreground">
            {t('dashboard.howPetsAreDoing')}
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="hover:shadow-glow transition-shadow cursor-pointer" onClick={() => navigate("/pets")}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-coral-light flex items-center justify-center">
                <Heart className="text-primary" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{pets.length}</p>
                <p className="text-sm text-muted-foreground">{t('common.pets')}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-glow transition-shadow cursor-pointer" onClick={() => navigate("/reminders")}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-mint-light flex items-center justify-center">
                <Calendar className="text-mint" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{reminders.length}</p>
                <p className="text-sm text-muted-foreground">{t('common.reminders')}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-glow transition-shadow cursor-pointer" onClick={() => navigate("/health")}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-lavender-light flex items-center justify-center">
                <Activity className="text-lavender" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{upcomingHealth.length}</p>
                <p className="text-sm text-muted-foreground">{t('common.upcoming')}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-glow transition-shadow cursor-pointer" onClick={() => navigate("/pets")}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-sky-light flex items-center justify-center">
                <Smile className="text-sky" size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{moodLogs.length}</p>
                <p className="text-sm text-muted-foreground">{t('common.moodLogs')}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* My Pets */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Heart className="text-primary" size={20} />
                {t('dashboard.myPets')}
              </CardTitle>
              <Button variant="soft" size="sm" asChild>
                <Link to="/pets">
                  <Plus size={16} />
                  {t('dashboard.addPet')}
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {dataLoading ? (
                <div className="flex items-center justify-center py-12">
                  <PawIcon className="text-primary animate-paw-bounce" size={32} />
                </div>
              ) : pets.length === 0 ? (
                <div className="text-center py-12">
                  <PawIcon className="text-muted-foreground/50 mx-auto mb-4" size={48} />
                  <p className="text-muted-foreground mb-4">{t('dashboard.noPetsYet')}</p>
                  <Button variant="hero" asChild>
                    <Link to="/pets">
                      <Plus size={16} />
                      {t('common.addFirst')} {t('common.pets')}
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {pets.slice(0, 4).map((pet) => (
                    <Link
                      key={pet.id}
                      to={`/pets/${pet.id}`}
                      className="flex items-center gap-4 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors group"
                    >
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-coral-light to-mint-light flex items-center justify-center overflow-hidden">
                        {pet.photo_url ? (
                          <img
                            src={pet.photo_url}
                            alt={pet.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <PawIcon className="text-primary" size={28} />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-lg">{pet.name}</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {pet.breed || pet.species}
                        </p>
                      </div>
                      <ChevronRight className="text-muted-foreground group-hover:text-primary transition-colors" size={20} />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Today's Reminders */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="text-mint" size={20} />
                {t('common.reminders')}
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/reminders">{t('common.viewAll')}</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {reminders.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="text-muted-foreground/50 mx-auto mb-3" size={32} />
                  <p className="text-sm text-muted-foreground">{t('dashboard.noReminders')}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {reminders.map((reminder) => (
                    <div
                      key={reminder.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"
                    >
                      <div className="w-10 h-10 rounded-lg bg-mint-light flex items-center justify-center">
                        <Clock className="text-mint" size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{reminder.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {reminder.pets?.name} • {reminder.reminder_time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Mood Logs */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Smile className="text-sky" size={20} />
                {t('dashboard.recentMoods')}
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/pets">{t('common.logMood')}</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {moodLogs.length === 0 ? (
                <div className="text-center py-8">
                  <Smile className="text-muted-foreground/50 mx-auto mb-3" size={32} />
                  <p className="text-sm text-muted-foreground">{t('dashboard.noMoodLogs')}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {moodLogs.map((log) => {
                    const moodConfig = moodIcons[log.mood as keyof typeof moodIcons] || moodIcons.calm;
                    const MoodIcon = moodConfig.icon;
                    return (
                      <div
                        key={log.id}
                        className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"
                      >
                        <div className={`w-10 h-10 rounded-lg ${moodConfig.bg} flex items-center justify-center`}>
                          <MoodIcon className={moodConfig.color} size={18} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium capitalize">{log.mood}</p>
                          <p className="text-xs text-muted-foreground">
                            {log.pets?.name} • {format(new Date(log.log_date), "MMM d")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Health */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Activity className="text-lavender" size={20} />
                {t('dashboard.upcomingHealth')}
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/health">{t('common.viewAll')}</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {upcomingHealth.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="text-muted-foreground/50 mx-auto mb-3" size={32} />
                  <p className="text-sm text-muted-foreground">{t('dashboard.noUpcomingHealth')}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingHealth.map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"
                    >
                      <div className="w-10 h-10 rounded-lg bg-lavender-light flex items-center justify-center">
                        <Activity className="text-lavender" size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{record.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {record.pets?.name} • {t('dashboard.due')} {format(new Date(record.next_due_date!), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
