PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_conversation_messages` (
	`id` text PRIMARY KEY,
	`conversation_id` text NOT NULL,
	`customer_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT `fk_conversation_messages_conversation_id_customer_id_conversations_id_customer_id_fk` FOREIGN KEY (`conversation_id`,`customer_id`) REFERENCES `conversations`(`id`,`customer_id`)
);
--> statement-breakpoint
INSERT INTO `__new_conversation_messages`(`id`, `conversation_id`, `customer_id`, `role`, `content`, `created_at`) SELECT `id`, `conversation_id`, `customer_id`, `role`, `content`, `created_at` FROM `conversation_messages`;--> statement-breakpoint
DROP TABLE `conversation_messages`;--> statement-breakpoint
ALTER TABLE `__new_conversation_messages` RENAME TO `conversation_messages`;--> statement-breakpoint
PRAGMA foreign_keys=ON;