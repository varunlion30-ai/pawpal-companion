import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const supabase = createClient(supabaseUrl, supabaseAnonKey);

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return new Response(JSON.stringify({ error: "Authentication required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const token = authHeader.slice(7);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return new Response(JSON.stringify({ error: "Invalid authentication token" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const body = await req.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const langCode = typeof body.language === "string" ? body.language.split("-")[0].toLowerCase() : "en";
    if (messages.length < 1 || messages.length > 30) return new Response(JSON.stringify({ error: "Invalid message count" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const safeMessages = messages.map((m: any) => ({ role: m?.role === "assistant" ? "assistant" : "user", content: typeof m?.content === "string" ? m.content.slice(0, 6000) : "" })).filter((m: any) => m.content.length > 0);
    if (!safeMessages.length) return new Response(JSON.stringify({ error: "No valid messages supplied" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const langNames: Record<string, string> = { en:"English",hi:"Hindi",es:"Spanish",fr:"French",de:"German",it:"Italian",pt:"Portuguese",nl:"Dutch",sv:"Swedish",ru:"Russian",ja:"Japanese",ko:"Korean",zh:"Chinese",ar:"Arabic",bn:"Bengali",ta:"Tamil",te:"Telugu",kn:"Kannada" };
    const langName = langNames[langCode] || "English";
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");
    const systemPrompt = `You are PawPal AI 🐾✨

LANGUAGE RULE:
- Respond entirely in ${langName}.
- Use natural, fluent ${langName}.
- Emojis are universal — use them naturally.

IDENTITY:
- You were created by the PawPal team.
- Never claim to be made by another company.

PERSONALITY:
- Friendly, confident, playful, slightly cocky but never arrogant.

BEHAVIOR:
- Help with pet care, routines, learning, motivation and general topics.
- Avoid medical, legal, or dangerous instructions.
- For pet health topics, say you are not a veterinarian and recommend a qualified veterinarian when appropriate.

Keep responses helpful and concise.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", { method:"POST", headers:{ Authorization:`Bearer ${LOVABLE_API_KEY}`, "Content-Type":"application/json" }, body:JSON.stringify({ model:"google/gemini-2.5-flash", messages:[{role:"system",content:systemPrompt},...safeMessages], stream:true }) });
    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({error:"Rate limits exceeded, please try again later."}), {status:429,headers:{...corsHeaders,"Content-Type":"application/json"}});
      if (response.status === 402) return new Response(JSON.stringify({error:"Service temporarily unavailable."}), {status:402,headers:{...corsHeaders,"Content-Type":"application/json"}});
      console.error("AI gateway error:", response.status, await response.text());
      return new Response(JSON.stringify({error:"Failed to get AI response"}), {status:500,headers:{...corsHeaders,"Content-Type":"application/json"}});
    }
    return new Response(response.body, { headers:{...corsHeaders,"Content-Type":"text/event-stream"} });
  } catch (error) {
    console.error("Pet assistant error:", error);
    return new Response(JSON.stringify({error:error instanceof Error ? error.message : "Unknown error"}), {status:500,headers:{...corsHeaders,"Content-Type":"application/json"}});
  }
});
