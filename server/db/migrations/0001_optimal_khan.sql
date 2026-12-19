ALTER TABLE `note` ADD `createKey` text;--> statement-breakpoint
CREATE UNIQUE INDEX `note_create_key_idx` ON `note` (`createKey`);