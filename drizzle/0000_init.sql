CREATE TABLE `contractors` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`trade` text,
	`phone` text,
	`email` text,
	`address` text,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `documents` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`file_name` text NOT NULL,
	`stored_name` text NOT NULL,
	`mime_type` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`expense_id` integer,
	`contractor_id` integer,
	`intervention_id` integer,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`expense_id`) REFERENCES `expenses`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`contractor_id`) REFERENCES `contractors`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`intervention_id`) REFERENCES `interventions`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `documents_stored_name_unique` ON `documents` (`stored_name`);--> statement-breakpoint
CREATE INDEX `documents_expense` ON `documents` (`expense_id`);--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`paid_cents` integer NOT NULL,
	`date` text NOT NULL,
	`category` text NOT NULL,
	`status` text NOT NULL,
	`payment_method` text,
	`contractor_id` integer,
	`intervention_id` integer,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`contractor_id`) REFERENCES `contractors`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`intervention_id`) REFERENCES `interventions`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "expenses_amount_positive" CHECK("expenses"."amount_cents" > 0),
	CONSTRAINT "expenses_paid_matches_status" CHECK(("expenses"."status" = 'paid' and "expenses"."paid_cents" = "expenses"."amount_cents")
        or ("expenses"."status" = 'unpaid' and "expenses"."paid_cents" = 0)
        or ("expenses"."status" = 'partial' and "expenses"."paid_cents" > 0 and "expenses"."paid_cents" < "expenses"."amount_cents"))
);
--> statement-breakpoint
CREATE INDEX `expenses_date` ON `expenses` (`date`);--> statement-breakpoint
CREATE INDEX `expenses_contractor` ON `expenses` (`contractor_id`);--> statement-breakpoint
CREATE INDEX `expenses_intervention` ON `expenses` (`intervention_id`);--> statement-breakpoint
CREATE TABLE `interventions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`contractor_id` integer,
	`starts_at` text NOT NULL,
	`ends_at` text NOT NULL,
	`status` text DEFAULT 'planned' NOT NULL,
	`estimated_cost_cents` integer,
	`actual_cost_cents` integer,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`contractor_id`) REFERENCES `contractors`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "interventions_order" CHECK("interventions"."ends_at" > "interventions"."starts_at")
);
--> statement-breakpoint
CREATE INDEX `interventions_starts_at` ON `interventions` (`starts_at`);--> statement-breakpoint
CREATE INDEX `interventions_contractor` ON `interventions` (`contractor_id`);--> statement-breakpoint
CREATE TABLE `project` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`initial_budget_cents` integer,
	CONSTRAINT "project_single_row" CHECK("project"."id" = 1),
	CONSTRAINT "project_budget_positive" CHECK("project"."initial_budget_cents" > 0)
);
