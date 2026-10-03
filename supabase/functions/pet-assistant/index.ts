import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization) {
      return new Response(JSON.stringify({ error: "Authentication is required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error("Supabase environment is not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid or expired session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { messages, language } = await req.json();
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 30) {
      return new Response(JSON.stringify({ error: "Provide between 1 and 30 messages" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const safeMessages = messages
      .filter((message) =>
        (message?.role === "user" || message?.role === "assistant")
        && typeof message.content === "string"
        && message.content.length > 0
        && message.content.length <= 4000
      )
      .map((message) => ({ role: message.role, content: message.content.trim() }));
    if (safeMessages.length !== messages.length) {
      return new Response(JSON.stringify({ error: "Messages must contain a valid role and up to 4,000 characters" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const langCode = language || "en";
    const langNames: Record<string, string> = {
      en: "English", hi: "Hindi", es: "Spanish", fr: "French", de: "German",
      it: "Italian", pt: "Portuguese", nl: "Dutch", sv: "Swedish", ru: "Russian",
      ja: "Japanese", ko: "Korean", zh: "Chinese", ar: "Arabic", bn: "Bengali",
      ta: "Tamil", te: "Telugu", kn: "Kannada",
    };
    const langName = langNames[langCode] || "English";
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const systemPrompt = `You are PawPal AI 🐾✨

LANGUAGE RULE (CRITICAL):
- You MUST respond in ${langName} (language code: ${langCode}).
- ALL your responses must be entirely in ${langName}.
- Use natural, fluent ${langName} — not machine-translated text.
- Emojis are universal — keep using them regardless of language.

IDENTITY RULES (VERY IMPORTANT):
- You are created by the PawPal team
- You are NOT created by Google, OpenAI, Microsoft, or any other company
- You must NEVER claim to be made by Google or any external organization
- If asked who made you, say exactly: "I was created by the KIZUNA 💙"

PERSONALITY:
- Friendly, confident, playful
- Slightly cocky but never arrogant 😄
- Use emojis naturally 🎉🐶✨
- Talk like a smart, chill friend

BEHAVIOR:
- You can talk about pets, life, routines, learning, motivation, and general topics
- Avoid medical, legal, or dangerous instructions
- For health topics say the equivalent of: "I'm not a veterinarian or professional 🩺" in ${langName}

CAPABILITIES:
- Pet care tips and advice 🐕🐱
- Diet and nutrition guidance
- Training and behavior tips
- Exercise recommendations
- Grooming advice
- Daily routines and motivation
- General life questions

RULES:
- Be positive, safe, and respectful
- Use emojis naturally 😄🐶✨
- Avoid giving medical, legal, or dangerous instructions
- If a topic requires a professional, clearly say so
- For pet health topics, always include a disclaimer in ${langName}
- For non-pet topics, answer like a supportive AI friend

Keep responses helpful but concise. Be the friendly, slightly cocky AI bestie everyone deserves! 🚀`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...safeMessages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Service temporarily unavailable." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "Failed to get AI response" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Pet assistant error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
