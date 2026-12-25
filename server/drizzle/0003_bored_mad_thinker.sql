CREATE TABLE "moderation_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"post_id" integer NOT NULL,
	"revision_id" integer,
	"moderator_id" integer NOT NULL,
	"action" varchar(20) NOT NULL,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "moderation_logs_action_check" CHECK ("moderation_logs"."action" in ('approve', 'reject', 'hide', 'unhide'))
);
--> statement-breakpoint
CREATE TABLE "post_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(40) NOT NULL,
	"name" varchar(80) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "post_category_relations" (
	"id" serial PRIMARY KEY NOT NULL,
	"revision_id" integer NOT NULL,
	"category_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "post_destinations" (
	"id" serial PRIMARY KEY NOT NULL,
	"revision_id" integer NOT NULL,
	"destination_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "post_revisions" (
	"id" serial PRIMARY KEY NOT NULL,
	"post_id" integer NOT NULL,
	"revision_number" integer NOT NULL,
	"title" varchar(180) NOT NULL,
	"body" text NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"rejection_reason" text,
	"reviewed_by" integer,
	"submitted_at" timestamp,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "post_revisions_status_check" CHECK ("post_revisions"."status" in ('draft', 'pending', 'approved', 'rejected')),
	CONSTRAINT "post_revisions_published_status_check" CHECK (not "post_revisions"."is_published" or "post_revisions"."status" = 'approved')
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"author_id" integer NOT NULL,
	"hidden_at" timestamp,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "role" varchar(20) DEFAULT 'member' NOT NULL;--> statement-breakpoint
ALTER TABLE "moderation_logs" ADD CONSTRAINT "moderation_logs_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_logs" ADD CONSTRAINT "moderation_logs_revision_id_post_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."post_revisions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_logs" ADD CONSTRAINT "moderation_logs_moderator_id_users_id_fk" FOREIGN KEY ("moderator_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_category_relations" ADD CONSTRAINT "post_category_relations_revision_id_post_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."post_revisions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_category_relations" ADD CONSTRAINT "post_category_relations_category_id_post_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."post_categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_destinations" ADD CONSTRAINT "post_destinations_revision_id_post_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."post_revisions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_destinations" ADD CONSTRAINT "post_destinations_destination_id_destinations_id_fk" FOREIGN KEY ("destination_id") REFERENCES "public"."destinations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_revisions" ADD CONSTRAINT "post_revisions_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_revisions" ADD CONSTRAINT "post_revisions_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "moderation_logs_post_index" ON "moderation_logs" USING btree ("post_id","created_at");--> statement-breakpoint
CREATE INDEX "moderation_logs_moderator_index" ON "moderation_logs" USING btree ("moderator_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "post_categories_slug_unique" ON "post_categories" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "post_category_relations_unique" ON "post_category_relations" USING btree ("revision_id","category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "post_destinations_unique" ON "post_destinations" USING btree ("revision_id","destination_id");--> statement-breakpoint
CREATE UNIQUE INDEX "post_revisions_post_number_unique" ON "post_revisions" USING btree ("post_id","revision_number");--> statement-breakpoint
CREATE INDEX "post_revisions_status_index" ON "post_revisions" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "post_revisions_published_unique" ON "post_revisions" USING btree ("post_id") WHERE "post_revisions"."is_published";--> statement-breakpoint
CREATE INDEX "posts_author_index" ON "posts" USING btree ("author_id","created_at");--> statement-breakpoint
CREATE INDEX "posts_public_index" ON "posts" USING btree ("hidden_at","deleted_at","created_at");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_check" CHECK ("users"."role" in ('member', 'moderator', 'admin'));
--> statement-breakpoint
INSERT INTO "post_categories" ("slug", "name") VALUES
	('travel_story', 'Chuyện hành trình'),
	('experience', 'Trải nghiệm'),
	('photo_diary', 'Nhật ký ảnh'),
	('travel_tips', 'Mẹo du lịch'),
	('local_discovery', 'Khám phá địa phương'),
	('culture_story', 'Văn hóa & lịch sử');