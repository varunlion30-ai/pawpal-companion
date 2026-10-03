import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const authClient = createClient(supabaseUrl, anonKey);
const adminClient = createClient(supabaseUrl, serviceRoleKey);

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return new Response(JSON.stringify({ error: "Authentication required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const token = authorization.slice(7);
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) return new Response(JSON.stringify({ error: "Invalid authentication token" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // Remove files owned by the user before deleting auth.users.
    // The database tables use ON DELETE CASCADE for user-owned records.
    const removePrefix = async (prefix: string) => {
      const { data, error } = await adminClient.storage.from("pet-photos").list(prefix, { limit: 1000 });
      if (error) throw error;
      const paths = (data || []).filter(item => item.name).map(item => prefix ? `${prefix}/${item.name}` : item.name);
      if (paths.length) {
        const { error: removeError } = await adminClient.storage.from("pet-photos").remove(paths);
        if (removeError) throw removeError;
      }
    };

    await removePrefix(user.id);
    const { data: avatarFiles, error: avatarListError } = await adminClient.storage.from("pet-photos").list("avatars", { limit: 1000 });
    if (avatarListError) throw avatarListError;
    const avatarPrefix = `${user.id}-`;
    const avatarPaths = (avatarFiles || []).filter(item => item.name.startsWith(avatarPrefix)).map(item => `avatars/${item.name}`);
    if (avatarPaths.length) {
      const { error: avatarRemoveError } = await adminClient.storage.from("pet-photos").remove(avatarPaths);
      if (avatarRemoveError) throw avatarRemoveError;
    }

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);
    if (deleteError) throw deleteError;

    return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Delete account error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Failed to delete account" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
