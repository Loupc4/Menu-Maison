ALTER TABLE `meal_plan` ADD `is_external` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `meal_plan` ADD `cooked_at` integer;--> statement-breakpoint
ALTER TABLE `pantry_item` ADD `location` text;--> statement-breakpoint
ALTER TABLE `recipe` ADD `calories` integer;