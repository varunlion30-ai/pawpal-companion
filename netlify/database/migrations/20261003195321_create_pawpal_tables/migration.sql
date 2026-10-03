CREATE TYPE "health_record_type" AS ENUM('vaccination', 'deworming', 'medication', 'vet_visit', 'weight', 'other');--> statement-breakpoint
CREATE TYPE "mood_type" AS ENUM('happy', 'lazy', 'anxious', 'sick', 'energetic', 'calm');--> statement-breakpoint
CREATE TYPE "pet_gender" AS ENUM('male', 'female', 'unknown');--> statement-breakpoint
CREATE TYPE "pet_species" AS ENUM('dog', 'cat', 'bird', 'fish', 'rabbit', 'hamster', 'other');--> statement-breakpoint
CREATE TYPE "reminder_type" AS ENUM('feeding', 'walk', 'medication', 'grooming', 'vet_visit', 'other');--> statement-breakpoint
CREATE TABLE "activity_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"pet_id" uuid NOT NULL,
	"activity_type" text NOT NULL,
	"toy_name" text,
	"duration_minutes" integer,
	"intensity" text,
	"log_date" date DEFAULT now() NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "adoption_pets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"species" "pet_species" NOT NULL,
	"breed" text,
	"age_years" integer,
	"gender" "pet_gender",
	"photo_url" text,
	"description" text,
	"location" text,
	"contact_info" text,
	"is_available" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"title" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"conversation_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "emergency_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"contact_type" text NOT NULL,
	"address" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "health_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"pet_id" uuid NOT NULL,
	"record_type" "health_record_type" NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"record_date" date DEFAULT now() NOT NULL,
	"next_due_date" date,
	"weight_kg" numeric(5,2),
	"vet_name" text,
	"vet_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "login_activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"location" text,
	"login_status" text DEFAULT 'success' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mood_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"pet_id" uuid NOT NULL,
	"mood" "mood_type" NOT NULL,
	"activity_notes" text,
	"log_date" date DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nutrition_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"pet_id" uuid NOT NULL,
	"log_type" text NOT NULL,
	"item_name" text NOT NULL,
	"quantity" text,
	"calories" integer,
	"log_date" date DEFAULT now() NOT NULL,
	"log_time" time,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"species" "pet_species" DEFAULT 'dog'::"pet_species" NOT NULL,
	"breed" text,
	"age_years" integer,
	"age_months" integer,
	"gender" "pet_gender" DEFAULT 'unknown'::"pet_gender",
	"photo_url" text,
	"personality_traits" text[],
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL UNIQUE,
	"full_name" text,
	"location" text,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"pet_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"reminder_type" "reminder_type" NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"reminder_time" time NOT NULL,
	"days_of_week" integer[],
	"is_active" boolean DEFAULT true,
	"last_triggered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vet_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"address" text,
	"phone" text,
	"latitude" numeric(10,7),
	"longitude" numeric(10,7),
	"rating" numeric(2,1),
	"is_emergency" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weight_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"pet_id" uuid NOT NULL,
	"weight_kg" numeric(5,2) NOT NULL,
	"height_cm" numeric(5,2),
	"bmi" numeric(5,2),
	"body_condition_score" integer,
	"log_date" date DEFAULT now() NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "idx_activity_logs_pet_id" ON "activity_logs" ("pet_id");--> statement-breakpoint
CREATE INDEX "idx_ai_conversations_user_id" ON "ai_conversations" ("user_id");--> statement-breakpoint
CREATE INDEX "idx_ai_messages_conversation_id" ON "ai_messages" ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_emergency_contacts_user_id" ON "emergency_contacts" ("user_id");--> statement-breakpoint
CREATE INDEX "idx_health_records_pet_id" ON "health_records" ("pet_id");--> statement-breakpoint
CREATE INDEX "idx_login_activity_user_id" ON "login_activity" ("user_id");--> statement-breakpoint
CREATE INDEX "idx_login_activity_created_at" ON "login_activity" ("created_at");--> statement-breakpoint
CREATE INDEX "idx_mood_logs_pet_id" ON "mood_logs" ("pet_id");--> statement-breakpoint
CREATE INDEX "idx_mood_logs_log_date" ON "mood_logs" ("log_date");--> statement-breakpoint
CREATE INDEX "idx_nutrition_logs_pet_id" ON "nutrition_logs" ("pet_id");--> statement-breakpoint
CREATE INDEX "idx_pets_user_id" ON "pets" ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reminders_pet_id" ON "reminders" ("pet_id");--> statement-breakpoint
CREATE INDEX "idx_reminders_user_id" ON "reminders" ("user_id");--> statement-breakpoint
CREATE INDEX "idx_weight_logs_pet_id" ON "weight_logs" ("pet_id");--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_pet_id_pets_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "pets"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_conversation_id_ai_conversations_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "ai_conversations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "health_records" ADD CONSTRAINT "health_records_pet_id_pets_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "pets"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "mood_logs" ADD CONSTRAINT "mood_logs_pet_id_pets_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "pets"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "nutrition_logs" ADD CONSTRAINT "nutrition_logs_pet_id_pets_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "pets"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_pet_id_pets_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "pets"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "weight_logs" ADD CONSTRAINT "weight_logs_pet_id_pets_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "pets"("id") ON DELETE CASCADE;