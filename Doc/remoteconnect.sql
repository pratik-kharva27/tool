-- phpMyAdmin SQL Dump
-- version 5.2.1deb3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Apr 08, 2026 at 06:45 AM
-- Server version: 8.0.45-0ubuntu0.24.04.1
-- PHP Version: 8.2.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `remoteconnect`
--

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `action` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `details` text COLLATE utf8mb4_unicode_ci,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `user_id`, `action`, `details`, `ip_address`, `user_agent`, `created_at`) VALUES
('15fab6ba-0be3-4f38-a861-319749f40a31', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'login_success', NULL, '::1', NULL, '2026-04-08 10:40:34'),
('375826a2-e40f-484f-a475-7e50c00cae22', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'logout', NULL, '::1', NULL, '2026-04-08 10:40:15'),
('4f81e7cd-39ab-46f6-9d8b-910fed2308cd', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'login_success', NULL, '::1', NULL, '2026-04-08 10:36:32'),
('9583a9ab-0cd3-47ca-baa3-9d6382f66fb9', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'login_success', NULL, '::ffff:127.0.0.1', NULL, '2026-04-08 12:05:02'),
('bd69d43e-7d4a-4e8b-aebe-e4697f4b9d2c', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'login_success', NULL, '::ffff:127.0.0.1', NULL, '2026-04-08 11:43:24'),
('d4ed71e0-8b6a-4dd0-a1a9-6f30e7474b78', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'login_success', NULL, '::ffff:127.0.0.1', NULL, '2026-04-08 11:04:01'),
('e973b5b6-593c-41d8-8102-563a1de6150c', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'login_success', NULL, '::1', NULL, '2026-04-08 10:22:18'),
('ed469f50-c84b-4dc2-ba88-e848f6dd5d48', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'login_success', NULL, '::1', NULL, '2026-04-08 10:39:36');

-- --------------------------------------------------------

--
-- Table structure for table `devices`
--

CREATE TABLE `devices` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `device_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `device_type` enum('windows','macos','linux','android','ios') COLLATE utf8mb4_unicode_ci NOT NULL,
  `os_version` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_online` tinyint(1) DEFAULT '0',
  `last_seen` datetime DEFAULT NULL,
  `agent_version` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `files`
--

CREATE TABLE `files` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `original_name` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `stored_name` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `size_bytes` bigint NOT NULL,
  `mime_type` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `checksum` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `session_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `file_chunks`
--

CREATE TABLE `file_chunks` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `upload_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `chunk_index` int NOT NULL,
  `chunk_path` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `size_bytes` int NOT NULL,
  `checksum` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `file_uploads`
--

CREATE TABLE `file_uploads` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_name` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `total_size` bigint NOT NULL,
  `total_chunks` int NOT NULL,
  `chunk_size` int DEFAULT '1048576',
  `session_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('initialized','in_progress','completed','failed') COLLATE utf8mb4_unicode_ci DEFAULT 'initialized',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `meetings`
--

CREATE TABLE `meetings` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `host_user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Untitled Meeting',
  `meeting_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `scheduled_at` datetime DEFAULT NULL,
  `duration_minutes` int DEFAULT '60',
  `max_participants` int DEFAULT '50',
  `enable_recording` tinyint(1) DEFAULT '1',
  `enable_chat` tinyint(1) DEFAULT '1',
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('scheduled','active','ended','cancelled') COLLATE utf8mb4_unicode_ci DEFAULT 'scheduled',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `started_at` datetime DEFAULT NULL,
  `ended_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `meetings`
--

INSERT INTO `meetings` (`id`, `host_user_id`, `title`, `meeting_code`, `scheduled_at`, `duration_minutes`, `max_participants`, `enable_recording`, `enable_chat`, `password_hash`, `status`, `created_at`, `started_at`, `ended_at`) VALUES
('7141dc10-78e5-466c-a293-2630cf9f6c04', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'Quick Meeting', 'yub-kbd-mzn', NULL, 60, 50, 1, 1, NULL, 'scheduled', '2026-04-08 10:45:13', NULL, NULL),
('a2801140-f0dd-43fe-9eea-95b586769491', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'Team Standup', 'kyv-dwn-fjr', NULL, 60, 50, 1, 1, NULL, 'active', '2026-04-08 11:43:24', '2026-04-08 11:43:24', NULL),
('a606babc-dbec-42ad-bf35-57bf2daee9c6', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'Quick Meeting', 'cub-xdr-lgp', NULL, 60, 50, 1, 1, NULL, 'scheduled', '2026-04-08 11:47:51', NULL, NULL),
('aa413923-692c-42ca-a60e-619707e8054f', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'E2E Test Meeting', 'gio-rea-ori', NULL, 60, 50, 1, 1, NULL, 'ended', '2026-04-08 11:04:01', NULL, '2026-04-08 11:04:01'),
('e38c6b1c-5562-4fea-a977-e28f094db2df', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'Win Test', 'ypx-alz-cvr', NULL, 60, 50, 1, 1, NULL, 'scheduled', '2026-04-08 12:05:02', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `meeting_participants`
--

CREATE TABLE `meeting_participants` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `meeting_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `display_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('host','co_host','participant','viewer') COLLATE utf8mb4_unicode_ci DEFAULT 'participant',
  `status` enum('active','left','kicked') COLLATE utf8mb4_unicode_ci DEFAULT 'active',
  `joined_at` datetime DEFAULT NULL,
  `left_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `meeting_participants`
--

INSERT INTO `meeting_participants` (`id`, `meeting_id`, `user_id`, `display_name`, `role`, `status`, `joined_at`, `left_at`) VALUES
('cc43561d-c69e-4a25-b4c0-5231675acfea', 'a2801140-f0dd-43fe-9eea-95b586769491', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'Test User', 'host', 'active', '2026-04-08 11:43:24', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `organizations`
--

CREATE TABLE `organizations` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `plan` enum('free','pro','enterprise') COLLATE utf8mb4_unicode_ci DEFAULT 'free',
  `max_users` int DEFAULT '5',
  `max_devices` int DEFAULT '10',
  `settings` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `recordings`
--

CREATE TABLE `recordings` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `meeting_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `started_by` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_size` bigint DEFAULT NULL,
  `duration_seconds` int DEFAULT NULL,
  `status` enum('recording','processing','completed','failed') COLLATE utf8mb4_unicode_ci DEFAULT 'recording',
  `started_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `ended_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `remote_sessions`
--

CREATE TABLE `remote_sessions` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `host_user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_user_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `target_device_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `access_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `display_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('pending','active','paused','ended') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `quality_preset` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'adaptive',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `started_at` datetime DEFAULT NULL,
  `ended_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `remote_sessions`
--

INSERT INTO `remote_sessions` (`id`, `host_user_id`, `client_user_id`, `target_device_id`, `access_code`, `display_name`, `status`, `quality_preset`, `created_at`, `started_at`, `ended_at`) VALUES
('050cbf16-590e-4f76-ad73-1ed680f428a2', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'my-pc', 'C95CEB', 'My PC', 'active', 'adaptive', '2026-04-08 11:43:24', '2026-04-08 11:43:24', NULL),
('2f22c891-d400-42c5-9782-0afcc944afea', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', NULL, 'win-pc', 'A311E6', 'Windows PC', 'pending', 'adaptive', '2026-04-08 12:05:02', NULL, NULL),
('73c3d4ef-4611-428e-a66f-2d6d29b873dd', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', NULL, 'device-1775629093834', 'BDGUXC', 'My Computer', 'pending', 'adaptive', '2026-04-08 11:48:13', NULL, NULL),
('d66faa9e-8cc3-4700-8954-bf1be4fa9191', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', NULL, 'device-1775629004732', 'W71GBP', 'My Computer', 'pending', 'adaptive', '2026-04-08 11:46:44', NULL, NULL),
('f1e9eb2b-0fcc-4801-baad-f3b631da6aab', 'b8fd1120-3303-11f1-bc9a-04ea56f7dbae', NULL, 'e2e-device', 'E1C589', 'E2E Test', 'ended', 'adaptive', '2026-04-08 11:04:01', NULL, '2026-04-08 11:04:01');

-- --------------------------------------------------------

--
-- Table structure for table `subscriptions`
--

CREATE TABLE `subscriptions` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `plan` enum('free','pro','enterprise') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('active','cancelled','expired','trial') COLLATE utf8mb4_unicode_ci DEFAULT 'trial',
  `max_users` int DEFAULT '5',
  `max_devices` int DEFAULT '10',
  `max_concurrent_sessions` int DEFAULT '2',
  `payment_provider` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `payment_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `starts_at` datetime NOT NULL,
  `expires_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `first_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('super_admin','org_admin','manager','member','viewer') COLLATE utf8mb4_unicode_ci DEFAULT 'member',
  `org_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `avatar_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mfa_enabled` tinyint(1) DEFAULT '0',
  `mfa_secret` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `last_login` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `password_hash`, `first_name`, `last_name`, `role`, `org_id`, `avatar_url`, `mfa_enabled`, `mfa_secret`, `last_login`, `created_at`, `updated_at`) VALUES
('b8fd1120-3303-11f1-bc9a-04ea56f7dbae', 'admin@remoteconnect.local', '$2b$12$fSTAPCE1OQQM8IQLP6dvdevg.kSf3daTAK4EZSqMTvgphKf9aCxbO', 'Admin', 'User', 'super_admin', NULL, NULL, 0, NULL, '2026-04-08 12:05:02', '2026-04-08 10:00:50', '2026-04-08 12:05:02'),
('f800cee8-2414-4129-80b7-fa936d2f1bf3', 'e2e1775626441250@test.com', '$2b$12$7rYGQzDZsl2Q8BO3do7BlO120np/A1AY5k/TkjzLM6Lso1mTa.Zge', 'E2E', 'Tester', 'member', NULL, NULL, 0, NULL, NULL, '2026-04-08 11:04:02', NULL);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_action` (`action`),
  ADD KEY `idx_created` (`created_at`);

--
-- Indexes for table `devices`
--
ALTER TABLE `devices`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_online` (`is_online`);

--
-- Indexes for table `files`
--
ALTER TABLE `files`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_session` (`session_id`);

--
-- Indexes for table `file_chunks`
--
ALTER TABLE `file_chunks`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_upload_chunk` (`upload_id`,`chunk_index`),
  ADD KEY `idx_upload` (`upload_id`);

--
-- Indexes for table `file_uploads`
--
ALTER TABLE `file_uploads`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_status` (`status`);

--
-- Indexes for table `meetings`
--
ALTER TABLE `meetings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `meeting_code` (`meeting_code`),
  ADD KEY `idx_host` (`host_user_id`),
  ADD KEY `idx_code` (`meeting_code`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_scheduled` (`scheduled_at`);

--
-- Indexes for table `meeting_participants`
--
ALTER TABLE `meeting_participants`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_meeting_user` (`meeting_id`,`user_id`),
  ADD KEY `idx_meeting` (`meeting_id`),
  ADD KEY `idx_user` (`user_id`);

--
-- Indexes for table `organizations`
--
ALTER TABLE `organizations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_owner` (`owner_id`);

--
-- Indexes for table `recordings`
--
ALTER TABLE `recordings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_meeting` (`meeting_id`);

--
-- Indexes for table `remote_sessions`
--
ALTER TABLE `remote_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_host` (`host_user_id`),
  ADD KEY `idx_client` (`client_user_id`),
  ADD KEY `idx_access_code` (`access_code`),
  ADD KEY `idx_status` (`status`);

--
-- Indexes for table `subscriptions`
--
ALTER TABLE `subscriptions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_org` (`org_id`),
  ADD KEY `idx_status` (`status`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_email` (`email`),
  ADD KEY `idx_org` (`org_id`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `devices`
--
ALTER TABLE `devices`
  ADD CONSTRAINT `fk_device_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `files`
--
ALTER TABLE `files`
  ADD CONSTRAINT `fk_file_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `file_chunks`
--
ALTER TABLE `file_chunks`
  ADD CONSTRAINT `fk_chunk_upload` FOREIGN KEY (`upload_id`) REFERENCES `file_uploads` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `meetings`
--
ALTER TABLE `meetings`
  ADD CONSTRAINT `fk_meeting_host` FOREIGN KEY (`host_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `meeting_participants`
--
ALTER TABLE `meeting_participants`
  ADD CONSTRAINT `fk_participant_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_participant_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `recordings`
--
ALTER TABLE `recordings`
  ADD CONSTRAINT `fk_recording_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `remote_sessions`
--
ALTER TABLE `remote_sessions`
  ADD CONSTRAINT `fk_session_host` FOREIGN KEY (`host_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `subscriptions`
--
ALTER TABLE `subscriptions`
  ADD CONSTRAINT `fk_sub_org` FOREIGN KEY (`org_id`) REFERENCES `organizations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_user_org` FOREIGN KEY (`org_id`) REFERENCES `organizations` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
