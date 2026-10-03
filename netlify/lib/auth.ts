import { getUser, type User } from "@netlify/identity";
import { sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { profiles } from "../../db/schema.js";

export const json = (body: unknown, status = 200) => Response.json(body, { status });

export const isAdmin = (user: User) => user.role === "admin" || (user.roles ?? []).includes("admin");

const ensuredProfiles = new Set<string>();

// Replaces the old Supabase `on_auth_user_created` trigger: every signed-in user gets a profile row.
async function ensureProfile(user: User) {
  if (ensuredProfiles.has(user.id)) return;
  await db
    .insert(profiles)
    .values({ user_id: user.id, full_name: user.name ?? null })
    .onConflictDoNothing({ target: profiles.user_id });
  ensuredProfiles.add(user.id);
}

export async function requireUser(): Promise<User | Response> {
  const user = await getUser();
  if (!user) return json({ error: "Authentication required" }, 401);
  await ensureProfile(user);
  return user;
}

export { sql };
