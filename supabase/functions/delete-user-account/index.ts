import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create Supabase client with user's auth token
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    // Get the user
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;

    // Create admin client for deletion operations
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Delete all user data from all tables (in order to respect foreign keys)
    const tablesToDelete = [
      "ai_messages",
      "ai_conversations",
      "activity_logs",
      "mood_logs",
      "nutrition_logs",
      "weight_logs",
      "health_records",
      "reminders",
      "emergency_contacts",
      "pets",
      "profiles",
      "user_roles",
    ];

    // Get user's conversation IDs first
    const { data: conversations } = await supabaseAdmin
      .from("ai_conversations")
      .select("id")
      .eq("user_id", userId);

    if (conversations && conversations.length > 0) {
      const conversationIds = conversations.map((c) => c.id);
      await supabaseAdmin.from("ai_messages").delete().in("conversation_id", conversationIds);
    }

    // Delete ai_conversations
    await supabaseAdmin.from("ai_conversations").delete().eq("user_id", userId);

    // Delete records that reference pets
    const { data: userPets } = await supabaseAdmin
      .from("pets")
      .select("id")
      .eq("user_id", userId);

    if (userPets && userPets.length > 0) {
      const petIds = userPets.map((p) => p.id);
      
      await supabaseAdmin.from("activity_logs").delete().in("pet_id", petIds);
      await supabaseAdmin.from("mood_logs").delete().in("pet_id", petIds);
      await supabaseAdmin.from("nutrition_logs").delete().in("pet_id", petIds);
      await supabaseAdmin.from("weight_logs").delete().in("pet_id", petIds);
      await supabaseAdmin.from("health_records").delete().in("pet_id", petIds);
      await supabaseAdmin.from("reminders").delete().in("pet_id", petIds);
    }

    // Delete pets
    await supabaseAdmin.from("pets").delete().eq("user_id", userId);

    // Delete other user data
    await supabaseAdmin.from("emergency_contacts").delete().eq("user_id", userId);
    await supabaseAdmin.from("profiles").delete().eq("user_id", userId);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", userId);

    // Delete pet photos from storage
    const { data: files } = await supabaseAdmin.storage
      .from("pet-photos")
      .list(userId);

    if (files && files.length > 0) {
      const filePaths = files.map((f) => `${userId}/${f.name}`);
      await supabaseAdmin.storage.from("pet-photos").remove(filePaths);
    }

    // Finally, delete the user from auth
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (deleteError) {
      console.error("Error deleting user:", deleteError);
      return new Response(JSON.stringify({ error: "Failed to delete user account" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in delete-user-account:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
