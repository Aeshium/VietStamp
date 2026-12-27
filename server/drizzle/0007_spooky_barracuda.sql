ALTER TABLE "destinations" ADD COLUMN "transportation" jsonb;--> statement-breakpoint
ALTER TABLE "itineraries" ADD COLUMN "share_token" varchar(64);--> statement-breakpoint
CREATE UNIQUE INDEX "itineraries_share_token_unique" ON "itineraries" USING btree ("share_token");