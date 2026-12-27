CREATE TABLE "auth_tokens" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"purpose" varchar(30) NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp NOT NULL,
	"used_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "auth_tokens_purpose_check" CHECK ("auth_tokens"."purpose" in ('email_verification', 'password_reset'))
);
--> statement-breakpoint
ALTER TABLE "destinations" ADD COLUMN "latitude" text;--> statement-breakpoint
ALTER TABLE "destinations" ADD COLUMN "longitude" text;--> statement-breakpoint
ALTER TABLE "destinations" ADD COLUMN "status" varchar(20) DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE "destinations" ADD COLUMN "review_status" varchar(20) DEFAULT 'approved' NOT NULL;--> statement-breakpoint
ALTER TABLE "destinations" ADD COLUMN "source_notes" text;--> statement-breakpoint
ALTER TABLE "destinations" ADD COLUMN "reviewed_by" integer;--> statement-breakpoint
ALTER TABLE "destinations" ADD COLUMN "reviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "quizzes" ADD COLUMN "status" varchar(20) DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE "quizzes" ADD COLUMN "review_status" varchar(20) DEFAULT 'approved' NOT NULL;--> statement-breakpoint
ALTER TABLE "quizzes" ADD COLUMN "source_notes" text;--> statement-breakpoint
ALTER TABLE "quizzes" ADD COLUMN "reviewed_by" integer;--> statement-breakpoint
ALTER TABLE "quizzes" ADD COLUMN "reviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email_verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email_verified_at" timestamp;--> statement-breakpoint
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "auth_tokens_hash_unique" ON "auth_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "auth_tokens_purpose_index" ON "auth_tokens" USING btree ("user_id","purpose","used_at");--> statement-breakpoint
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "destinations_status_index" ON "destinations" USING btree ("status","review_status");--> statement-breakpoint
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_status_check" CHECK ("destinations"."status" in ('draft', 'pending', 'published', 'archived'));--> statement-breakpoint
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_review_status_check" CHECK ("destinations"."review_status" in ('draft', 'pending', 'approved', 'rejected'));--> statement-breakpoint
ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_status_check" CHECK ("quizzes"."status" in ('draft', 'pending', 'published', 'archived'));--> statement-breakpoint
ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_review_status_check" CHECK ("quizzes"."review_status" in ('draft', 'pending', 'approved', 'rejected'));