import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const InstallPrompt = () => {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [hidden, setHidden] = useState(() => localStorage.getItem("pawpal-install-dismissed") === "1");

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    const installed = () => setEvt(null);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  if (!evt || hidden) return null;

  const install = async () => {
    await evt.prompt();
    await evt.userChoice;
    setEvt(null);
  };

  const dismiss = () => {
    localStorage.setItem("pawpal-install-dismissed", "1");
    setHidden(true);
  };

  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-3 rounded-2xl border bg-card p-3 shadow-lg">
      <img src="/icon-192.png" alt="PawPal" className="h-10 w-10 rounded-xl" />
      <div className="flex-1 text-sm">
        <p className="font-semibold text-foreground">Install PawPal</p>
        <p className="text-muted-foreground">Add it to your home screen 🐾</p>
      </div>
      <Button size="sm" onClick={install}>
        <Download className="mr-1 h-4 w-4" /> Install
      </Button>
      <Button size="icon" variant="ghost" onClick={dismiss} aria-label="Dismiss">
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
};

export default InstallPrompt;
