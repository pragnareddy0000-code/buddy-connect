ALTER TABLE "certificates" ADD COLUMN "registration_member_id" text;--> statement-breakpoint
ALTER TABLE "certificates" ADD COLUMN "recipient_name" text;--> statement-breakpoint
ALTER TABLE "certificates" ADD COLUMN "recipient_roll_number" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "password_hash" text;--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_registration_member_id_registration_members_id_fk" FOREIGN KEY ("registration_member_id") REFERENCES "public"."registration_members"("id") ON DELETE set null ON UPDATE no action;