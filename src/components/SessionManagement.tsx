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
import { toast } from "sonner";
import { Smartphone, Monitor, Loader2, LogOut, MapPin, Clock } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Session {
  id: string;
  created_at: string;
  updated_at: string;
  user_agent: string;
  ip: string;
  isCurrent: boolean;
}

export function SessionManagement() {
  const [open, setOpen] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const { data: { session: currentSession } } = await firebaseService.auth.getSession();
      
      if (!currentSession) {
        setSessions([]);
        return;
      }

      // Get current session info
      const currentSessionData: Session = {
        id: "current",
        created_at: new Date().toISOString(),
        updated_at: currentSession.expires_at ? new Date(currentSession.expires_at * 1000).toISOString() : new Date().toISOString(),
        user_agent: navigator.userAgent,
        ip: "IP address unavailable in browser",
        isCurrent: true,
      };

      // The browser client does not expose a trusted list of every device session.
      // Do not fabricate additional sessions or IP addresses.
      setSessions([currentSessionData]);
    } catch (error) {
      console.error("Error loading sessions:", error);
      toast.error("Failed to load sessions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadSessions();
    }
  }, [open]);

  const revokeAllSessions = async () => {
    setLoading(true);
    try {
      // Sign out from all sessions
      const { error } = await firebaseService.auth.signOut({ scope: "global" });
      if (error) throw error;
      
      toast.success("All sessions have been revoked. Please sign in again.");
      setOpen(false);
    } catch (error: any) {
      console.error("Error revoking sessions:", error);
      toast.error(error.message || "Failed to revoke sessions");
    } finally {
      setLoading(false);
    }
  };

  const getDeviceInfo = (userAgent: string) => {
    const ua = userAgent.toLowerCase();
    if (ua.includes("mobile") || ua.includes("android") || ua.includes("iphone")) {
      return { icon: Smartphone, type: "Mobile" };
    }
    return { icon: Monitor, type: "Desktop" };
  };

  const getBrowserInfo = (userAgent: string) => {
    if (userAgent.includes("Chrome")) return "Chrome";
    if (userAgent.includes("Firefox")) return "Firefox";
    if (userAgent.includes("Safari")) return "Safari";
    if (userAgent.includes("Edge")) return "Edge";
    return "Unknown Browser";
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Monitor size={16} />
          Manage Sessions
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Monitor className="text-primary" size={20} />
            Active Sessions
          </DialogTitle>
          <DialogDescription>
            View this browser session and revoke all sessions
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : (
          <div className="space-y-4">
            <ScrollArea className="max-h-[300px]">
              <div className="space-y-3">
                {sessions.map((session) => {
                  const deviceInfo = getDeviceInfo(session.user_agent);
                  const DeviceIcon = deviceInfo.icon;
                  
                  return (
                    <div
                      key={session.id}
                      className="flex items-start gap-3 p-4 rounded-xl bg-muted/50 border"
                    >
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <DeviceIcon className="text-primary" size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">
                            {getBrowserInfo(session.user_agent)} on {deviceInfo.type}
                          </span>
                          {session.isCurrent && (
                            <Badge variant="secondary" className="text-xs">
                              Current
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin size={10} />
                            {session.ip}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock size={10} />
                            {formatDate(session.updated_at)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            <div className="pt-4 border-t space-y-3">
              <p className="text-xs text-muted-foreground">
                This page shows the current browser session. A trusted per-device session list requires server-side session telemetry.
              </p>
              
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="w-full">
                    <LogOut size={16} />
                    Sign Out All Devices
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Sign out all devices?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will sign you out from all devices, including this one. 
                      You'll need to sign in again.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={revokeAllSessions}
                    >
                      Sign Out All
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
