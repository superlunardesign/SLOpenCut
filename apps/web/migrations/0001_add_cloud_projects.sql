CREATE TABLE "cloud_projects" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"thumbnail" text,
	"duration" integer DEFAULT 0 NOT NULL,
	"data" text NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cloud_projects" ADD CONSTRAINT "cloud_projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "cloud_projects" ENABLE ROW LEVEL SECURITY;
