CREATE TABLE `admin_sessions` (
	`token_hash` text PRIMARY KEY,
	`admin_id` text NOT NULL,
	`expires_at` text NOT NULL,
	CONSTRAINT `fk_admin_sessions_admin_id_admins_id_fk` FOREIGN KEY (`admin_id`) REFERENCES `admins`(`id`)
);
--> statement-breakpoint
CREATE TABLE `admins` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admins_email_idx` ON `admins` (`email`);