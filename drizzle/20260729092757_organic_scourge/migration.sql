CREATE TABLE `api_credentials` (
	`token_hash` text PRIMARY KEY,
	`customer_id` text NOT NULL,
	`expires_at` text NOT NULL,
	CONSTRAINT `fk_api_credentials_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`)
);
--> statement-breakpoint
CREATE TABLE `complaints` (
	`id` text PRIMARY KEY,
	`customer_id` text NOT NULL,
	`purchase_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`symptoms_json` text NOT NULL,
	`troubleshooting_json` text NOT NULL,
	`category` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT `fk_complaints_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`),
	CONSTRAINT `fk_complaints_purchase_id_purchases_id_fk` FOREIGN KEY (`purchase_id`) REFERENCES `purchases`(`id`)
);
--> statement-breakpoint
CREATE TABLE `conversation_messages` (
	`id` text PRIMARY KEY,
	`conversation_id` text NOT NULL,
	`customer_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `conversations` (
	`id` text NOT NULL,
	`customer_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT `conversations_pk` PRIMARY KEY(`id`, `customer_id`),
	CONSTRAINT `fk_conversations_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY,
	`model` text NOT NULL,
	`family` text NOT NULL,
	`summary` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `purchases` (
	`id` text PRIMARY KEY,
	`customer_id` text NOT NULL,
	`product_id` text NOT NULL,
	`serial_number` text,
	`purchased_at` text NOT NULL,
	`warranty_status` text NOT NULL,
	CONSTRAINT `fk_purchases_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`),
	CONSTRAINT `fk_purchases_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`token_hash` text PRIMARY KEY,
	`customer_id` text NOT NULL,
	`expires_at` text NOT NULL,
	CONSTRAINT `fk_sessions_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`)
);
--> statement-breakpoint
CREATE INDEX `complaints_customer_idx` ON `complaints` (`customer_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `customers_email_idx` ON `customers` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `products_model_idx` ON `products` (`model`);--> statement-breakpoint
CREATE INDEX `purchases_customer_idx` ON `purchases` (`customer_id`);