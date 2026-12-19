CREATE TABLE `note` (
	`content` text NOT NULL,
	`createdAt` integer NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`updatedAt` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `note_updated_at_idx` ON `note` (`updatedAt`);