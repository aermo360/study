CREATE TYPE "public"."user_role" AS ENUM('owner', 'member');--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"password_hash" text,
	"role" "user_role" DEFAULT 'member' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree (lower("email"));--> statement-breakpoint
-- Konto właściciela (id 1). E-mail i hasło ustawia przy starcie lib/migrate.ts z ADMIN_EMAIL / ADMIN_PASSWORD_HASH.
INSERT INTO "users" ("id", "email", "name", "role") VALUES (1, 'admin@study.local', 'Właściciel', 'owner');--> statement-breakpoint
SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT max("id") FROM "users"));--> statement-breakpoint
-- Istniejące dane należą do właściciela: kolumna z domyślnym 1, potem domyślna wartość zdjęta.
ALTER TABLE "courses" ADD COLUMN "owner_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "groups" ADD COLUMN "owner_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "rates" ADD COLUMN "owner_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ALTER COLUMN "owner_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "groups" ALTER COLUMN "owner_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "rates" ALTER COLUMN "owner_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "groups" ADD CONSTRAINT "groups_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rates" ADD CONSTRAINT "rates_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "rates_owner_university_valid_from_idx" ON "rates" USING btree ("owner_id","university_code","valid_from");--> statement-breakpoint
DROP INDEX "rates_university_valid_from_idx";
