import { useEffect, useState } from "react";
import { Bug, RefreshCw, Trash2, Copy, Check, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  clearDiagnostics,
  DiagEntry,
  getDiagnostics,
  getEnvSummary,
  probeSupabaseAuth,
  subscribeDiagnostics,
} from "@/lib/diagnostics";

function levelColor(level: DiagEntry["level"]) {
  switch (level) {
    case "error":
      return "destructive";
    case "warn":
      return "secondary";
    default:
      return "outline";
  }
}

export default function AuthDiagnostics() {
  const [entries, setEntries] = useState<DiagEntry[]>(() => getDiagnostics());
  const [env, setEnv] = useState<Record<string, unknown>>(() => getEnvSummary());
  const [probe, setProbe] = useState<Record<string, unknown> | null>(null);
  const [probing, setProbing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => subscribeDiagnostics(setEntries), []);

  const runProbe = async () => {
    setProbing(true);
    setProbe(null);
    const result = await probeSupabaseAuth();
    setProbe(result);
    setEnv(getEnvSummary());
    setProbing(false);
  };

  const copyAll = async () => {
    const payload = {
      env,
      probe,
      entries,
      generatedAt: new Date().toISOString(),
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const errorCount = entries.filter((e) => e.level === "error").length;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="fixed bottom-4 right-4 z-50 shadow-md gap-2"
          aria-label="Open diagnostics"
        >
          <Bug size={14} />
          Diagnostics
          {errorCount > 0 && (
            <Badge variant="destructive" className="ml-1 h-5 px-1.5">
              {errorCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Activity size={18} /> Auth Diagnostics
          </SheetTitle>
          <SheetDescription>
            Sanitized in-app log. Passwords and full emails are never captured.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" onClick={runProbe} disabled={probing} className="gap-1">
            <RefreshCw size={14} className={probing ? "animate-spin" : ""} />
            {probing ? "Probing…" : "Run connectivity probe"}
          </Button>
          <Button size="sm" variant="outline" onClick={copyAll} className="gap-1">
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy report"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => clearDiagnostics()}
            className="gap-1 text-muted-foreground"
          >
            <Trash2 size={14} /> Clear
          </Button>
        </div>

        <section className="mt-6">
          <h3 className="text-sm font-semibold mb-2">Environment</h3>
          <pre className="text-xs bg-muted rounded-md p-3 overflow-x-auto whitespace-pre-wrap break-all">
            {JSON.stringify(env, null, 2)}
          </pre>
        </section>

        {probe && (
          <section className="mt-4">
            <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
              Probe result{" "}
              <Badge variant={probe.ok ? "outline" : "destructive"}>
                {probe.ok ? "ok" : "failed"}
              </Badge>
            </h3>
            <pre className="text-xs bg-muted rounded-md p-3 overflow-x-auto whitespace-pre-wrap break-all">
              {JSON.stringify(probe, null, 2)}
            </pre>
          </section>
        )}

        <section className="mt-6">
          <h3 className="text-sm font-semibold mb-2">
            Recent events{" "}
            <span className="text-xs text-muted-foreground">({entries.length})</span>
          </h3>
          {entries.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No events yet. Try signing in to capture request outcomes.
            </p>
          ) : (
            <ul className="space-y-2">
              {entries.map((e) => (
                <li key={e.id} className="border rounded-md p-2 bg-card">
                  <div className="flex items-center gap-2 text-xs">
                    <Badge variant={levelColor(e.level) as any}>{e.level}</Badge>
                    <span className="font-mono text-muted-foreground">{e.scope}</span>
                    <span className="ml-auto text-muted-foreground">
                      {new Date(e.ts).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-1 text-sm">{e.message}</p>
                  {e.meta && Object.keys(e.meta).length > 0 && (
                    <pre className="mt-1 text-[11px] bg-muted rounded p-2 overflow-x-auto whitespace-pre-wrap break-all">
                      {JSON.stringify(e.meta, null, 2)}
                    </pre>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
}
