CREATE TABLE `views` (
	`slug` text PRIMARY KEY NOT NULL,
	`count` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
INSERT INTO `views` (`slug`, `count`) VALUES
	('cpp-templates', 14),
	('yukan', 13),
	('ramen-label-ux', 9),
	('42tokyo-piscine', 7),
	('github-pull-request-artifacts', 5);
