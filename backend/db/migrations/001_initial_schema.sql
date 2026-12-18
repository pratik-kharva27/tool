-- =====================================================================
-- RemoteConnect Database Schema
-- Initial migration: Users, Organizations, Sessions, Meetings, Files
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ─── Organizations ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS organizations (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  owner_id CHAR(36) NOT NULL,
  plan ENUM('free', 'pro', 'enterprise') DEFAULT 'free',
  max_users INT DEFAULT 5,
  max_devices INT DEFAULT 10,
  settings JSON DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_owner (owner_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Users ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  role ENUM('super_admin', 'org_admin', 'manager', 'member', 'viewer') DEFAULT 'member',
  org_id CHAR(36) DEFAULT NULL,
  avatar_url VARCHAR(500) DEFAULT NULL,
  mfa_enabled BOOLEAN DEFAULT FALSE,
  mfa_secret VARCHAR(255) DEFAULT NULL,
  last_login DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_org (org_id),
  CONSTRAINT fk_user_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Devices ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS devices (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  device_name VARCHAR(255) NOT NULL,
  device_type ENUM('windows', 'macos', 'linux', 'android', 'ios') NOT NULL,
  os_version VARCHAR(100) DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  is_online BOOLEAN DEFAULT FALSE,
  last_seen DATETIME DEFAULT NULL,
  agent_version VARCHAR(50) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_online (is_online),
  CONSTRAINT fk_device_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Remote Sessions ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS remote_sessions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  host_user_id CHAR(36) NOT NULL,
  client_user_id CHAR(36) DEFAULT NULL,
  target_device_id VARCHAR(100) NOT NULL,
  access_code VARCHAR(10) NOT NULL,
  display_name VARCHAR(255) DEFAULT NULL,
  status ENUM('pending', 'active', 'paused', 'ended') DEFAULT 'pending',
  quality_preset VARCHAR(20) DEFAULT 'adaptive',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  started_at DATETIME DEFAULT NULL,
  ended_at DATETIME DEFAULT NULL,
  INDEX idx_host (host_user_id),
  INDEX idx_client (client_user_id),
  INDEX idx_access_code (access_code),
  INDEX idx_status (status),
  CONSTRAINT fk_session_host FOREIGN KEY (host_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Meetings ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS meetings (
  id CHAR(36) NOT NULL PRIMARY KEY,
  host_user_id CHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL DEFAULT 'Untitled Meeting',
  meeting_code VARCHAR(20) NOT NULL UNIQUE,
  scheduled_at DATETIME DEFAULT NULL,
  duration_minutes INT DEFAULT 60,
  max_participants INT DEFAULT 50,
  enable_recording BOOLEAN DEFAULT TRUE,
  enable_chat BOOLEAN DEFAULT TRUE,
  password_hash VARCHAR(255) DEFAULT NULL,
  status ENUM('scheduled', 'active', 'ended', 'cancelled') DEFAULT 'scheduled',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  started_at DATETIME DEFAULT NULL,
  ended_at DATETIME DEFAULT NULL,
  INDEX idx_host (host_user_id),
  INDEX idx_code (meeting_code),
  INDEX idx_status (status),
  INDEX idx_scheduled (scheduled_at),
  CONSTRAINT fk_meeting_host FOREIGN KEY (host_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Meeting Participants ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS meeting_participants (
  id CHAR(36) NOT NULL PRIMARY KEY,
  meeting_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  display_name VARCHAR(255) DEFAULT NULL,
  role ENUM('host', 'co_host', 'participant', 'viewer') DEFAULT 'participant',
  status ENUM('active', 'left', 'kicked') DEFAULT 'active',
  joined_at DATETIME DEFAULT NULL,
  left_at DATETIME DEFAULT NULL,
  INDEX idx_meeting (meeting_id),
  INDEX idx_user (user_id),
  UNIQUE KEY uk_meeting_user (meeting_id, user_id),
  CONSTRAINT fk_participant_meeting FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE,
  CONSTRAINT fk_participant_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Recordings ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS recordings (
  id CHAR(36) NOT NULL PRIMARY KEY,
  meeting_id CHAR(36) NOT NULL,
  started_by CHAR(36) NOT NULL,
  file_path VARCHAR(500) DEFAULT NULL,
  file_size BIGINT DEFAULT NULL,
  duration_seconds INT DEFAULT NULL,
  status ENUM('recording', 'processing', 'completed', 'failed') DEFAULT 'recording',
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  ended_at DATETIME DEFAULT NULL,
  INDEX idx_meeting (meeting_id),
  CONSTRAINT fk_recording_meeting FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Files ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS files (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  original_name VARCHAR(500) NOT NULL,
  stored_name VARCHAR(500) NOT NULL,
  file_path VARCHAR(1000) NOT NULL,
  size_bytes BIGINT NOT NULL,
  mime_type VARCHAR(255) DEFAULT NULL,
  checksum VARCHAR(64) DEFAULT NULL,
  session_id CHAR(36) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_session (session_id),
  CONSTRAINT fk_file_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── File Uploads (chunked) ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS file_uploads (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  file_name VARCHAR(500) NOT NULL,
  total_size BIGINT NOT NULL,
  total_chunks INT NOT NULL,
  chunk_size INT DEFAULT 1048576,
  session_id CHAR(36) DEFAULT NULL,
  file_id CHAR(36) DEFAULT NULL,
  status ENUM('initialized', 'in_progress', 'completed', 'failed') DEFAULT 'initialized',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── File Chunks ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS file_chunks (
  id CHAR(36) NOT NULL PRIMARY KEY,
  upload_id CHAR(36) NOT NULL,
  chunk_index INT NOT NULL,
  chunk_path VARCHAR(1000) NOT NULL,
  size_bytes INT NOT NULL,
  checksum VARCHAR(32) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_upload (upload_id),
  UNIQUE KEY uk_upload_chunk (upload_id, chunk_index),
  CONSTRAINT fk_chunk_upload FOREIGN KEY (upload_id) REFERENCES file_uploads(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Audit Logs ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS audit_logs (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) DEFAULT NULL,
  action VARCHAR(100) NOT NULL,
  details TEXT DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  user_agent VARCHAR(500) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_action (action),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Subscriptions ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS subscriptions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  org_id CHAR(36) NOT NULL,
  plan ENUM('free', 'pro', 'enterprise') NOT NULL,
  status ENUM('active', 'cancelled', 'expired', 'trial') DEFAULT 'trial',
  max_users INT DEFAULT 5,
  max_devices INT DEFAULT 10,
  max_concurrent_sessions INT DEFAULT 2,
  payment_provider VARCHAR(50) DEFAULT NULL,
  payment_id VARCHAR(255) DEFAULT NULL,
  starts_at DATETIME NOT NULL,
  expires_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_org (org_id),
  INDEX idx_status (status),
  CONSTRAINT fk_sub_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
