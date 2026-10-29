import { useState, useEffect } from "react";
import { firebaseService } from "@/integrations/firebase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  History,
  Monitor,
  Smartphone,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";

interface LoginActivity {
  id: string;
  ip_address: string | null;
  user_agent: string | null;
  location: string | null;
  login_status: string;
  created_at: string;
}

export function LoginActivityLog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activities, setActivities] = useState<LoginActivity[]>([]);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const { data, error } = await firebaseService
        .from("login_activity")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error("Error fetching login activity:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchActivities();
    }
  }, [open]);

  const getDeviceIcon = (userAgent: string | null) => {
    if (!userAgent) return <Monitor size={16} />;
    const isMobile = /mobile|android|iphone|ipad/i.test(userAgent);
    return isMobile ? <Smartphone size={16} /> : <Monitor size={16} />;
  };

  const getDeviceName = (userAgent: string | null) => {
    if (!userAgent) return "Unknown Device";
    
    if (/iPhone/i.test(userAgent)) return "iPhone";
    if (/iPad/i.test(userAgent)) return "iPad";
    if (/Android/i.test(userAgent)) return "Android Device";
    if (/Windows/i.test(userAgent)) return "Windows PC";
    if (/Macintosh/i.test(userAgent)) return "Mac";
    if (/Linux/i.test(userAgent)) return "Linux";
    
    return "Unknown Device";
  };

  const getBrowserName = (userAgent: string | null) => {
    if (!userAgent) return "";
    
    if (/Chrome/i.test(userAgent) && !/Edge/i.test(userAgent)) return "Chrome";
    if (/Safari/i.test(userAgent) && !/Chrome/i.test(userAgent)) return "Safari";
    if (/Firefox/i.test(userAgent)) return "Firefox";
    if (/Edge/i.test(userAgent)) return "Edge";
    
    return "";
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <History size={16} />
          View Log
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="text-primary" size={20} />
            Login Activity
          </DialogTitle>
          <DialogDescription>
            Recent sign-in attempts to your account
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="animate-spin text-muted-foreground" size={24} />
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <History className="mx-auto mb-2 opacity-50" size={32} />
            <p>No login activity recorded yet</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[400px] pr-4">
            <div className="space-y-3">
              {activities.map((activity) => (
                <div
                  key={activity.id}
                  className="p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="p-2 rounded-lg bg-muted">
                        {getDeviceIcon(activity.user_agent)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">
                            {getDeviceName(activity.user_agent)}
                          </span>
                          {getBrowserName(activity.user_agent) && (
                            <span className="text-xs text-muted-foreground">
                              • {getBrowserName(activity.user_agent)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                          {activity.ip_address && (
                            <span className="font-mono">
                              IP: {activity.ip_address}
                            </span>
                          )}
                          {activity.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={10} />
                              {activity.location}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                          <Clock size={10} />
                          {format(new Date(activity.created_at), "MMM d, yyyy 'at' h:mm a")}
                        </div>
                      </div>
                    </div>
                    <Badge
                      variant={activity.login_status === "success" ? "default" : "destructive"}
                      className="shrink-0 flex items-center gap-1"
                    >
                      {activity.login_status === "success" ? (
                        <CheckCircle size={12} />
                      ) : (
                        <XCircle size={12} />
                      )}
                      {activity.login_status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
