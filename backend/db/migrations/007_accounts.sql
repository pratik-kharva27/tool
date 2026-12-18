CREATE TABLE IF NOT EXISTS account_state (
 user_id CHAR(36) PRIMARY KEY,
 verified_at DATETIME,
 generation INT UNSIGNED NOT NULL DEFAULT 0,
 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mail_actions (
 user_id CHAR(36) NOT NULL,
 purpose ENUM('reset','verify') NOT NULL,
 digest CHAR(64) NOT NULL,
 expires DATETIME NOT NULL,
 attempts INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY(user_id,purpose),
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plan_requests (
 org_id CHAR(36) PRIMARY KEY,
 requested_by CHAR(36) NOT NULL,
 target ENUM('free','pro','enterprise','cancel') NOT NULL,
 requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(org_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
