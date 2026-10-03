import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  boolean,
  date,
  time,
  timestamp,
  numeric,
  index,
} from "drizzle-orm/pg-core";

// Column keys are snake_case so rows match the shape the frontend already uses.

export const petSpecies = pgEnum("pet_species", ["dog", "cat", "bird", "fish", "rabbit", "hamster", "other"]);
export const petGender = pgEnum("pet_gender", ["male", "female", "unknown"]);
export const moodType = pgEnum("mood_type", ["happy", "lazy", "anxious", "sick", "energetic", "calm"]);
export const reminderType = pgEnum("reminder_type", ["feeding", "walk", "medication", "grooming", "vet_visit", "other"]);
export const healthRecordType = pgEnum("health_record_type", [
  "vaccination",
  "deworming",
  "medication",
  "vet_visit",
  "weight",
  "other",
]);

const createdAt = () => timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow();

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: text("user_id").notNull().unique(),
  full_name: text("full_name"),
  location: text("location"),
  avatar_url: text("avatar_url"),
  created_at: createdAt(),
  updated_at: updatedAt(),
});

export const pets = pgTable(
  "pets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    user_id: text("user_id").notNull(),
    name: text("name").notNull(),
    species: petSpecies("species").notNull().default("dog"),
    breed: text("breed"),
    age_years: integer("age_years"),
    age_months: integer("age_months"),
    gender: petGender("gender").default("unknown"),
    photo_url: text("photo_url"),
    personality_traits: text("personality_traits").array(),
    notes: text("notes"),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("idx_pets_user_id").on(t.user_id)],
);

export const health_records = pgTable(
  "health_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pet_id: uuid("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
    record_type: healthRecordType("record_type").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    record_date: date("record_date").notNull().defaultNow(),
    next_due_date: date("next_due_date"),
    weight_kg: numeric("weight_kg", { precision: 5, scale: 2, mode: "number" }),
    vet_name: text("vet_name"),
    vet_notes: text("vet_notes"),
    created_at: createdAt(),
  },
  (t) => [index("idx_health_records_pet_id").on(t.pet_id)],
);

export const reminders = pgTable(
  "reminders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pet_id: uuid("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
    user_id: text("user_id").notNull(),
    reminder_type: reminderType("reminder_type").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    reminder_time: time("reminder_time").notNull(),
    days_of_week: integer("days_of_week").array(),
    is_active: boolean("is_active").default(true),
    last_triggered_at: timestamp("last_triggered_at", { withTimezone: true, mode: "string" }),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("idx_reminders_pet_id").on(t.pet_id), index("idx_reminders_user_id").on(t.user_id)],
);

export const mood_logs = pgTable(
  "mood_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pet_id: uuid("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
    mood: moodType("mood").notNull(),
    activity_notes: text("activity_notes"),
    log_date: date("log_date").notNull().defaultNow(),
    created_at: createdAt(),
  },
  (t) => [index("idx_mood_logs_pet_id").on(t.pet_id), index("idx_mood_logs_log_date").on(t.log_date)],
);

export const adoption_pets = pgTable("adoption_pets", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  species: petSpecies("species").notNull(),
  breed: text("breed"),
  age_years: integer("age_years"),
  gender: petGender("gender"),
  photo_url: text("photo_url"),
  description: text("description"),
  location: text("location"),
  contact_info: text("contact_info"),
  is_available: boolean("is_available").default(true),
  created_at: createdAt(),
});

export const emergency_contacts = pgTable(
  "emergency_contacts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    user_id: text("user_id").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    contact_type: text("contact_type").notNull(),
    address: text("address"),
    notes: text("notes"),
    created_at: createdAt(),
  },
  (t) => [index("idx_emergency_contacts_user_id").on(t.user_id)],
);

export const weight_logs = pgTable(
  "weight_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pet_id: uuid("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
    weight_kg: numeric("weight_kg", { precision: 5, scale: 2, mode: "number" }).notNull(),
    height_cm: numeric("height_cm", { precision: 5, scale: 2, mode: "number" }),
    bmi: numeric("bmi", { precision: 5, scale: 2, mode: "number" }),
    body_condition_score: integer("body_condition_score"),
    log_date: date("log_date").notNull().defaultNow(),
    notes: text("notes"),
    created_at: createdAt(),
  },
  (t) => [index("idx_weight_logs_pet_id").on(t.pet_id)],
);

export const nutrition_logs = pgTable(
  "nutrition_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pet_id: uuid("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
    log_type: text("log_type", { enum: ["food", "treat", "supplement"] }).notNull(),
    item_name: text("item_name").notNull(),
    quantity: text("quantity"),
    calories: integer("calories"),
    log_date: date("log_date").notNull().defaultNow(),
    log_time: time("log_time"),
    notes: text("notes"),
    created_at: createdAt(),
  },
  (t) => [index("idx_nutrition_logs_pet_id").on(t.pet_id)],
);

export const activity_logs = pgTable(
  "activity_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pet_id: uuid("pet_id").notNull().references(() => pets.id, { onDelete: "cascade" }),
    activity_type: text("activity_type", { enum: ["play", "walk", "training", "grooming", "other"] }).notNull(),
    toy_name: text("toy_name"),
    duration_minutes: integer("duration_minutes"),
    intensity: text("intensity", { enum: ["low", "medium", "high"] }),
    log_date: date("log_date").notNull().defaultNow(),
    notes: text("notes"),
    created_at: createdAt(),
  },
  (t) => [index("idx_activity_logs_pet_id").on(t.pet_id)],
);

export const vet_locations = pgTable("vet_locations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  address: text("address"),
  phone: text("phone"),
  latitude: numeric("latitude", { precision: 10, scale: 7, mode: "number" }),
  longitude: numeric("longitude", { precision: 10, scale: 7, mode: "number" }),
  rating: numeric("rating", { precision: 2, scale: 1, mode: "number" }),
  is_emergency: boolean("is_emergency").default(false),
  created_at: createdAt(),
});

export const ai_conversations = pgTable(
  "ai_conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    user_id: text("user_id").notNull(),
    title: text("title"),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("idx_ai_conversations_user_id").on(t.user_id)],
);

export const ai_messages = pgTable(
  "ai_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversation_id: uuid("conversation_id")
      .notNull()
      .references(() => ai_conversations.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    created_at: createdAt(),
  },
  (t) => [index("idx_ai_messages_conversation_id").on(t.conversation_id)],
);

export const login_activity = pgTable(
  "login_activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    user_id: text("user_id").notNull(),
    ip_address: text("ip_address"),
    user_agent: text("user_agent"),
    location: text("location"),
    login_status: text("login_status").notNull().default("success"),
    created_at: createdAt(),
  },
  (t) => [index("idx_login_activity_user_id").on(t.user_id), index("idx_login_activity_created_at").on(t.created_at)],
);
