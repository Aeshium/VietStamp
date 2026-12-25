CREATE TABLE "storage_assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_user_id" integer NOT NULL,
	"bucket" varchar(40) NOT NULL,
	"object_path" varchar(512) NOT NULL,
	"original_name" varchar(255) NOT NULL,
	"content_type" varchar(100) NOT NULL,
	"size_bytes" integer NOT NULL,
	"visibility" varchar(16) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "storage_assets_bucket_check" CHECK ("storage_assets"."bucket" in ('avatars', 'post-images', 'destination-images', 'documents', 'editorial-images')),
	CONSTRAINT "storage_assets_size_check" CHECK ("storage_assets"."size_bytes" > 0),
	CONSTRAINT "storage_assets_visibility_check" CHECK ("storage_assets"."visibility" in ('private', 'pending', 'public'))
);
--> statement-breakpoint
ALTER TABLE "storage_assets" ADD CONSTRAINT "storage_assets_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "storage_assets_bucket_path_unique" ON "storage_assets" USING btree ("bucket","object_path");--> statement-breakpoint
CREATE INDEX "storage_assets_owner_visibility_index" ON "storage_assets" USING btree ("owner_user_id","visibility");