CREATE TABLE `comments` (
	`slug` text NOT NULL,
	`number` integer NOT NULL,
	`author_id` text NOT NULL,
	`body` text,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`slug`, `number`)
);
