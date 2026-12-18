CREATE TABLE IF NOT EXISTS computer_book (
  id CHAR(36) PRIMARY KEY,
  owner_id CHAR(36) NOT NULL,
  label VARCHAR(100) NOT NULL,
  favorite BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE KEY owner_label (owner_id, label),
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS meeting_chat_settings (
  meeting_id CHAR(36) PRIMARY KEY,
  FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS meeting_messages (
  seq BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id CHAR(36) NOT NULL UNIQUE,
  meeting_id CHAR(36) NOT NULL,
  sender_id CHAR(36) NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  sent_at DATETIME(3) NOT NULL,
  edited BOOLEAN NOT NULL DEFAULT FALSE,
  KEY meeting_order (meeting_id, seq),
  FOREIGN KEY (meeting_id) REFERENCES meeting_chat_settings(meeting_id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
