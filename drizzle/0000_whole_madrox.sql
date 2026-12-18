CREATE TABLE `audit_logs` (
	`id` char(36) NOT NULL,
	`store_id` char(36),
	`actor_id` char(36),
	`action` varchar(100) NOT NULL,
	`entity_type` varchar(100),
	`entity_id` varchar(64),
	`changes` json,
	`ip` varchar(45),
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cloudinary_configs` (
	`id` char(36) NOT NULL,
	`store_id` char(36) NOT NULL,
	`cloud_name` varchar(255) NOT NULL,
	`api_key` varchar(255) NOT NULL,
	`encrypted_secret` text NOT NULL,
	`key_version` varchar(20) NOT NULL DEFAULT 'v1',
	`status` enum('pending','active','disabled') NOT NULL DEFAULT 'pending',
	`verified_at` datetime(3),
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `cloudinary_configs_id` PRIMARY KEY(`id`),
	CONSTRAINT `cloudinary_configs_store_idx` UNIQUE(`store_id`)
);
--> statement-breakpoint
CREATE TABLE `customer_records` (
	`id` char(36) NOT NULL,
	`store_id` char(36) NOT NULL,
	`customer_name` varchar(150) NOT NULL,
	`mobile_number` varchar(20) NOT NULL,
	`customer_reference_ciphertext` text,
	`customer_reference_lookup_hash` varchar(64),
	`bill_cloudinary_id` varchar(255) NOT NULL,
	`description` text,
	`created_by` char(36) NOT NULL,
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	`deleted_at` datetime(3),
	`deleted_by` char(36),
	CONSTRAINT `customer_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `medical_stores` (
	`id` char(36) NOT NULL,
	`name` varchar(150) NOT NULL,
	`slug` varchar(150) NOT NULL,
	`status` enum('pending','active','suspended','closed') NOT NULL DEFAULT 'pending',
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `medical_stores_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `mfa_challenges` (
	`id` char(36) NOT NULL,
	`user_id` char(36) NOT NULL,
	`challenge_token_hash` char(64) NOT NULL,
	`expires_at` datetime(3) NOT NULL,
	`consumed_at` datetime(3),
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `mfa_challenges_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `password_reset_tokens` (
	`id` char(36) NOT NULL,
	`user_id` char(36) NOT NULL,
	`token_hash` char(64) NOT NULL,
	`expires_at` datetime(3) NOT NULL,
	`used_at` datetime(3),
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `password_reset_tokens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` char(36) NOT NULL,
	`user_id` char(36) NOT NULL,
	`token_hash` char(64) NOT NULL,
	`active_store_id` char(36),
	`expires_at` datetime(3) NOT NULL,
	`created_at` datetime(3) NOT NULL,
	`last_seen_at` datetime(3) NOT NULL,
	`revoked_at` datetime(3),
	`user_agent` varchar(500),
	`ip` varchar(45),
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessions_token_hash_idx` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `store_members` (
	`id` char(36) NOT NULL,
	`store_id` char(36) NOT NULL,
	`user_id` char(36) NOT NULL,
	`role` enum('store_admin','chemist') NOT NULL,
	`status` enum('invited','active','disabled') NOT NULL DEFAULT 'invited',
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `store_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `store_members_store_user_idx` UNIQUE(`store_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` char(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`status` enum('invited','active','disabled') NOT NULL DEFAULT 'invited',
	`is_platform_admin` varchar(1) NOT NULL DEFAULT '0',
	`mfa_secret_enc` text,
	`mfa_enabled` varchar(1) NOT NULL DEFAULT '0',
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_idx` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `cloudinary_configs` ADD CONSTRAINT `cloudinary_configs_store_id_medical_stores_id_fk` FOREIGN KEY (`store_id`) REFERENCES `medical_stores`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `customer_records` ADD CONSTRAINT `customer_records_store_id_medical_stores_id_fk` FOREIGN KEY (`store_id`) REFERENCES `medical_stores`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mfa_challenges` ADD CONSTRAINT `mfa_challenges_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `password_reset_tokens_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `store_members` ADD CONSTRAINT `store_members_store_id_medical_stores_id_fk` FOREIGN KEY (`store_id`) REFERENCES `medical_stores`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `store_members` ADD CONSTRAINT `store_members_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `audit_store_date` ON `audit_logs` (`store_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `audit_actor` ON `audit_logs` (`actor_id`);--> statement-breakpoint
CREATE INDEX `idx_store_date` ON `customer_records` (`store_id`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `idx_store_creator_date` ON `customer_records` (`store_id`,`created_by`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_store_mobile` ON `customer_records` (`store_id`,`mobile_number`);--> statement-breakpoint
CREATE INDEX `idx_store_name` ON `customer_records` (`store_id`,`customer_name`);--> statement-breakpoint
CREATE INDEX `idx_store_ref_hash` ON `customer_records` (`store_id`,`customer_reference_lookup_hash`);--> statement-breakpoint
CREATE INDEX `mfa_challenge_idx` ON `mfa_challenges` (`challenge_token_hash`);--> statement-breakpoint
CREATE INDEX `prt_token_idx` ON `password_reset_tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `store_members_user_idx` ON `store_members` (`user_id`);