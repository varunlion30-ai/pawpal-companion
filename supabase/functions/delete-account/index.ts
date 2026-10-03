import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function deleteFolder(
  storage: ReturnType<typeof createClient>["storage"],
  bucket: string,
  path: string,
): Promise<void> {
  const { data: entries, error } = await storage.from(bucket).list(path, { limit: 1000 });
  if (error) throw error;

  const files: string[] = [];
  for (const entry of entries ?? []) {
    const entryPath = `${path}/${entry.name}`;
    if (entry.id) {
      files.push(entryPath);
    } else {
      await deleteFolder(storage, bucket, entryPath);
    }
  }

  if (files.length > 0) {
    const { error: removeError } = await storage.from(bucket).remove(files);
    if (removeError) throw removeError;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const authorization = req.headers.get("Authorization");
    if (!url || !anonKey || !serviceRoleKey || !authorization) {
      throw new Error("Account deletion service is not configured");
    }

    const caller = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: { user }, error: authError } = await caller.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid or expired session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
    await deleteFolder(admin.storage, "pet-photos", user.id);

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) throw deleteError;

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Account deletion error:", error);
    return new Response(JSON.stringify({ error: "Unable to delete account" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
