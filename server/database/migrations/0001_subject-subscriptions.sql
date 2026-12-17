CREATE TABLE "subject_subscription" (
	"user_id" text NOT NULL,
	"subject" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "subject_subscription_user_id_subject_pk" PRIMARY KEY("user_id","subject"),
	CONSTRAINT "subject_subscription_valid_subject" CHECK ("subject_subscription"."subject" in ('physics', 'algebra', 'geometry', 'chemistry', 'biology'))
);
--> statement-breakpoint
CREATE TABLE "subscription_order" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"subjects" text[] NOT NULL,
	"amount" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone,
	"payment_reference" text,
	CONSTRAINT "subscription_order_payment_reference_unique" UNIQUE("payment_reference"),
	CONSTRAINT "subscription_order_amount_positive" CHECK ("subscription_order"."amount" > 0),
	CONSTRAINT "subscription_order_subject_count" CHECK (cardinality("subscription_order"."subjects") between 1 and 5),
	CONSTRAINT "subscription_order_payment_pair" CHECK (("subscription_order"."paid_at" is null) = ("subscription_order"."payment_reference" is null))
);
--> statement-breakpoint
ALTER TABLE "subject_subscription" ADD CONSTRAINT "subject_subscription_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_order" ADD CONSTRAINT "subscription_order_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "subscription_order_user_idx" ON "subscription_order" USING btree ("user_id");