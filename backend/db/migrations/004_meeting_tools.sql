CREATE TABLE IF NOT EXISTS meeting_tools (
  meeting_id CHAR(36) PRIMARY KEY,
  waiting_room BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  revision INT UNSIGNED NOT NULL DEFAULT 0,
  poll JSON,
  FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS meeting_lobby (
  id CHAR(36) PRIMARY KEY,
  meeting_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  decision ENUM('waiting','admit','decline') NOT NULL DEFAULT 'waiting',
  requested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY meeting_guest (meeting_id, user_id),
  FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO meeting_tools (meeting_id) SELECT id FROM meetings;
