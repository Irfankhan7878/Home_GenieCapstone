CREATE TABLE "company_workers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_user_id" uuid NOT NULL,
	"worker_user_id" uuid NOT NULL,
	"status" varchar(50) DEFAULT 'active' NOT NULL,
	"enrolled_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_worker_unique" UNIQUE("company_user_id","worker_user_id")
);
--> statement-breakpoint
CREATE TABLE "company_activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_user_id" uuid NOT NULL,
	"type" varchar(50) NOT NULL,
	"message" text NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_user_id" uuid NOT NULL,
	"auto_assign_enabled" boolean DEFAULT true NOT NULL,
	"email_notifications" boolean DEFAULT true NOT NULL,
	"push_notifications" boolean DEFAULT true NOT NULL,
	"sms_notifications" boolean DEFAULT false NOT NULL,
	"preferred_language" varchar(20) DEFAULT 'en' NOT NULL,
	"service_radius_km" integer DEFAULT 25 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_settings_company_user_id_unique" UNIQUE("company_user_id")
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "company_id" uuid;
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "request_number" varchar(30);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "urgency" varchar(20) DEFAULT 'normal' NOT NULL;
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "address_label" varchar(255);
--> statement-breakpoint
ALTER TABLE "company_workers" ADD CONSTRAINT "company_workers_company_user_id_users_id_fk" FOREIGN KEY ("company_user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "company_workers" ADD CONSTRAINT "company_workers_worker_user_id_users_id_fk" FOREIGN KEY ("worker_user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "company_activity_log" ADD CONSTRAINT "company_activity_log_company_user_id_users_id_fk" FOREIGN KEY ("company_user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "company_settings" ADD CONSTRAINT "company_settings_company_user_id_users_id_fk" FOREIGN KEY ("company_user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_company_id_users_id_fk" FOREIGN KEY ("company_id") REFERENCES "users"("id") ON DELETE set null ON UPDATE no action;
