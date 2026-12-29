CREATE TABLE "content_submissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"contributor_id" integer NOT NULL,
	"content_type" varchar(30) NOT NULL,
	"title" varchar(180) NOT NULL,
	"province" varchar(100),
	"destination_id" integer,
	"category" varchar(100),
	"summary" text NOT NULL,
	"details" text,
	"source_title" varchar(255),
	"source_url" text,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"reviewer_id" integer,
	"reviewer_note" text,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "content_submissions_type_check" CHECK ("content_submissions"."content_type" in ('destination', 'story', 'hidden_place')),
	CONSTRAINT "content_submissions_status_check" CHECK ("content_submissions"."status" in ('pending', 'accepted', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "editorial_stories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(160) NOT NULL,
	"title" varchar(180) NOT NULL,
	"category" varchar(100) NOT NULL,
	"excerpt" text NOT NULL,
	"destination_id" integer,
	"reading_minutes" integer DEFAULT 3 NOT NULL,
	"sections" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cover_image" text,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"review_status" varchar(20) DEFAULT 'draft' NOT NULL,
	"source_notes" text,
	"reviewed_by" integer,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "editorial_stories_status_check" CHECK ("editorial_stories"."status" in ('draft', 'pending', 'published', 'archived')),
	CONSTRAINT "editorial_stories_review_status_check" CHECK ("editorial_stories"."review_status" in ('draft', 'pending', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "hidden_places" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(160) NOT NULL,
	"title" varchar(160) NOT NULL,
	"province" varchar(100),
	"destination_id" integer,
	"summary" text NOT NULL,
	"source_title" varchar(255) NOT NULL,
	"source_url" text NOT NULL,
	"cover_image" text,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"review_status" varchar(20) DEFAULT 'draft' NOT NULL,
	"source_notes" text,
	"reviewed_by" integer,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "hidden_places_status_check" CHECK ("hidden_places"."status" in ('draft', 'pending', 'published', 'archived')),
	CONSTRAINT "hidden_places_review_status_check" CHECK ("hidden_places"."review_status" in ('draft', 'pending', 'approved', 'rejected'))
);
--> statement-breakpoint
ALTER TABLE "content_submissions" ADD CONSTRAINT "content_submissions_contributor_id_users_id_fk" FOREIGN KEY ("contributor_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_submissions" ADD CONSTRAINT "content_submissions_destination_id_destinations_id_fk" FOREIGN KEY ("destination_id") REFERENCES "public"."destinations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_submissions" ADD CONSTRAINT "content_submissions_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editorial_stories" ADD CONSTRAINT "editorial_stories_destination_id_destinations_id_fk" FOREIGN KEY ("destination_id") REFERENCES "public"."destinations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editorial_stories" ADD CONSTRAINT "editorial_stories_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hidden_places" ADD CONSTRAINT "hidden_places_destination_id_destinations_id_fk" FOREIGN KEY ("destination_id") REFERENCES "public"."destinations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hidden_places" ADD CONSTRAINT "hidden_places_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "content_submissions_contributor_index" ON "content_submissions" USING btree ("contributor_id","created_at");--> statement-breakpoint
CREATE INDEX "content_submissions_review_index" ON "content_submissions" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "editorial_stories_slug_unique" ON "editorial_stories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "editorial_stories_destination_index" ON "editorial_stories" USING btree ("destination_id","status","review_status");--> statement-breakpoint
CREATE UNIQUE INDEX "hidden_places_slug_unique" ON "hidden_places" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "hidden_places_destination_index" ON "hidden_places" USING btree ("destination_id","status","review_status");