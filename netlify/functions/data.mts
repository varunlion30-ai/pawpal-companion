import type { Config } from "@netlify/functions";
import type { User } from "@netlify/identity";
import {
  and,
  asc,
  count as countFn,
  desc,
  eq,
  getTableColumns,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  ne,
  type SQL,
} from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { db } from "../../db/index.js";
import * as schema from "../../db/schema.js";
import { isAdmin, json, requireUser } from "../lib/auth.js";

// Generic data endpoint used by the frontend query builder (src/lib/db.ts).
// Every request is scoped server-side by these policies, mirroring the old Supabase RLS rules.

type Owner = "user" | "pet" | "conversation" | "public";
type Write = "owner" | "admin" | "none";

interface Policy {
  table: PgTable;
  owner: Owner;
  write: Write;
  adminRead?: boolean;
}

const POLICIES: Record<string, Policy> = {
  profiles: { table: schema.profiles, owner: "user", write: "owner", adminRead: true },
  pets: { table: schema.pets, owner: "user", write: "owner", adminRead: true },
  reminders: { table: schema.reminders, owner: "user", write: "owner" },
  emergency_contacts: { table: schema.emergency_contacts, owner: "user", write: "owner" },
  ai_conversations: { table: schema.ai_conversations, owner: "user", write: "owner" },
  login_activity: { table: schema.login_activity, owner: "user", write: "none" },
  health_records: { table: schema.health_records, owner: "pet", write: "owner", adminRead: true },
  mood_logs: { table: schema.mood_logs, owner: "pet", write: "owner" },
  weight_logs: { table: schema.weight_logs, owner: "pet", write: "owner" },
  nutrition_logs: { table: schema.nutrition_logs, owner: "pet", write: "owner" },
  activity_logs: { table: schema.activity_logs, owner: "pet", write: "owner" },
  ai_messages: { table: schema.ai_messages, owner: "conversation", write: "owner" },
  adoption_pets: { table: schema.adoption_pets, owner: "public", write: "admin" },
  vet_locations: { table: schema.vet_locations, owner: "public", write: "admin" },
};

const PROTECTED_COLUMNS = new Set(["id", "user_id", "created_at", "updated_at"]);

interface Filter {
  col: string;
  op: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "is" | "not_is" | "in";
  value: unknown;
}

interface Query {
  table: string;
  action: "select" | "insert" | "update" | "delete";
  columns?: string;
  filters?: Filter[];
  order?: { col: string; ascending?: boolean }[];
  limit?: number;
  values?: Record<string, unknown> | Record<string, unknown>[];
  count?: boolean;
  head?: boolean;
  asAdmin?: boolean;
}

class BadRequest extends Error {}

const columnsOf = (table: PgTable) => getTableColumns(table) as Record<string, PgColumn>;

function column(table: PgTable, name: string) {
  const col = columnsOf(table)[name];
  if (!col) throw new BadRequest(`Unknown column: ${name}`);
  return col;
}

const ownedPetIds = (userId: string) =>
  db.select({ id: schema.pets.id }).from(schema.pets).where(eq(schema.pets.user_id, userId));

const ownedConversationIds = (userId: string) =>
  db
    .select({ id: schema.ai_conversations.id })
    .from(schema.ai_conversations)
    .where(eq(schema.ai_conversations.user_id, userId));

function scope(policy: Policy, userId: string): SQL | undefined {
  const cols = columnsOf(policy.table);
  switch (policy.owner) {
    case "user":
      return eq(cols.user_id, userId);
    case "pet":
      return inArray(cols.pet_id, ownedPetIds(userId));
    case "conversation":
      return inArray(cols.conversation_id, ownedConversationIds(userId));
    case "public":
      return undefined;
  }
}

function buildFilter(table: PgTable, f: Filter): SQL {
  const col = column(table, f.col);
  switch (f.op) {
    case "eq":
      return eq(col, f.value);
    case "neq":
      return ne(col, f.value);
    case "gt":
      return gt(col, f.value);
    case "gte":
      return gte(col, f.value);
    case "lt":
      return lt(col, f.value);
    case "lte":
      return lte(col, f.value);
    case "is":
      return isNull(col);
    case "not_is":
      return isNotNull(col);
    case "in":
      if (!Array.isArray(f.value)) throw new BadRequest("`in` filter requires an array");
      return inArray(col, f.value);
    default:
      throw new BadRequest(`Unsupported filter: ${f.op}`);
  }
}

// Parses select strings like "*", "id, name" or "*, pets(name)".
function parseColumns(table: PgTable, columns = "*") {
  const all = columnsOf(table);
  const picked: Record<string, PgColumn> = {};
  let embedPets: string[] | null = null;

  for (const raw of columns.split(/,(?![^(]*\))/)) {
    const token = raw.trim();
    if (!token) continue;
    const embed = token.match(/^pets\((.*)\)$/);
    if (embed) {
      if (!all.pet_id) throw new BadRequest("This table has no pets relation");
      embedPets = embed[1].split(",").map((c) => c.trim()).filter(Boolean);
      picked.pet_id = all.pet_id;
    } else if (token === "*") {
      Object.assign(picked, all);
    } else {
      picked[token] = column(table, token);
    }
  }
  return { picked, embedPets };
}

function sanitizeValues(table: PgTable, values: Record<string, unknown>) {
  const cols = columnsOf(table);
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (!cols[key]) throw new BadRequest(`Unknown column: ${key}`);
    if (PROTECTED_COLUMNS.has(key)) continue;
    clean[key] = value;
  }
  return clean;
}

async function assertOwnership(policy: Policy, userId: string, rows: Record<string, unknown>[]) {
  const cols = columnsOf(policy.table);
  if (cols.pet_id) {
    const ids = [...new Set(rows.map((r) => r.pet_id).filter((v) => v !== undefined))] as string[];
    if (ids.length) {
      const owned = await db
        .select({ id: schema.pets.id })
        .from(schema.pets)
        .where(and(eq(schema.pets.user_id, userId), inArray(schema.pets.id, ids)));
      if (owned.length !== ids.length) throw new BadRequest("Pet not found");
    }
  }
  if (cols.conversation_id) {
    const ids = [...new Set(rows.map((r) => r.conversation_id).filter((v) => v !== undefined))] as string[];
    if (ids.length) {
      const owned = await db
        .select({ id: schema.ai_conversations.id })
        .from(schema.ai_conversations)
        .where(and(eq(schema.ai_conversations.user_id, userId), inArray(schema.ai_conversations.id, ids)));
      if (owned.length !== ids.length) throw new BadRequest("Conversation not found");
    }
  }
}

async function attachPets(rows: Record<string, unknown>[], petColumns: string[]) {
  const ids = [...new Set(rows.map((r) => r.pet_id).filter(Boolean))] as string[];
  const selection: Record<string, PgColumn> = { id: schema.pets.id };
  for (const c of petColumns) selection[c] = column(schema.pets, c);
  const found = ids.length
    ? await db.select(selection).from(schema.pets).where(inArray(schema.pets.id, ids))
    : [];
  const byId = new Map(found.map((p) => [p.id as string, p]));
  for (const row of rows) {
    const pet = byId.get(row.pet_id as string);
    if (!pet) {
      row.pets = null;
      continue;
    }
    row.pets = Object.fromEntries(petColumns.map((c) => [c, pet[c]]));
  }
}

async function run(q: Query, user: User) {
  const policy = POLICIES[q.table];
  if (!policy) throw new BadRequest(`Unknown table: ${q.table}`);
  const { table } = policy;
  const admin = isAdmin(user);

  const filters = (q.filters ?? []).map((f) => buildFilter(table, f));
  const bypassScope = q.action === "select" && q.asAdmin && admin && policy.adminRead;
  const ownerScope = bypassScope ? undefined : scope(policy, user.id);
  const where = and(...[ownerScope, ...filters].filter(Boolean) as SQL[]);

  if (q.action !== "select") {
    if (policy.write === "none") throw new BadRequest("This table is read-only");
    if (policy.write === "admin" && !admin) return json({ error: "Admin access required" }, 403);
  }

  switch (q.action) {
    case "select": {
      let total: number | null = null;
      if (q.count) {
        const [{ value }] = await db.select({ value: countFn() }).from(table).where(where);
        total = Number(value);
        if (q.head) return json({ data: null, count: total });
      }
      const { picked, embedPets } = parseColumns(table, q.columns);
      let query = db.select(picked).from(table).where(where).$dynamic();
      if (q.order?.length) {
        query = query.orderBy(...q.order.map((o) => (o.ascending === false ? desc : asc)(column(table, o.col))));
      }
      if (q.limit) query = query.limit(Math.min(Math.max(1, Math.floor(q.limit)), 1000));
      const rows = (await query) as Record<string, unknown>[];
      if (embedPets) await attachPets(rows, embedPets);
      return json({ data: rows, count: total });
    }

    case "insert": {
      const list = (Array.isArray(q.values) ? q.values : [q.values ?? {}]).map((v) => {
        const clean = sanitizeValues(table, v);
        if (policy.owner === "user") clean.user_id = user.id;
        return clean;
      });
      if (!list.length) throw new BadRequest("Nothing to insert");
      await assertOwnership(policy, user.id, list);
      const rows = await db.insert(table).values(list as never).returning();
      return json({ data: rows });
    }

    case "update": {
      if (!filters.length) throw new BadRequest("Update requires a filter");
      const clean = sanitizeValues(table, (q.values ?? {}) as Record<string, unknown>);
      await assertOwnership(policy, user.id, [clean]);
      if (columnsOf(table).updated_at) clean.updated_at = new Date().toISOString();
      if (!Object.keys(clean).length) return json({ data: [] });
      const rows = await db.update(table).set(clean as never).where(where).returning();
      return json({ data: rows });
    }

    case "delete": {
      if (!filters.length) throw new BadRequest("Delete requires a filter");
      const rows = await db.delete(table).where(where).returning();
      return json({ data: rows });
    }

    default:
      throw new BadRequest("Unsupported action");
  }
}

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const user = await requireUser();
  if (user instanceof Response) return user;

  let query: Query;
  try {
    query = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  try {
    return await run(query, user);
  } catch (error) {
    if (error instanceof BadRequest) return json({ error: error.message }, 400);
    console.error("Data API error:", error);
    const message = error instanceof Error ? error.message : "Database error";
    return json({ error: message }, 500);
  }
};

export const config: Config = {
  path: "/api/data",
};
