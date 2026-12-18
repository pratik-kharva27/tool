CREATE TABLE IF NOT EXISTS conversations (
  id CHAR(36) PRIMARY KEY,
  org_id CHAR(36) NOT NULL,
  kind ENUM('direct','group','channel') NOT NULL,
  title VARCHAR(80) NOT NULL,
  identity_key VARCHAR(100),
  UNIQUE KEY unique_topic (org_id, identity_key),
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversation_members (
  room CHAR(36) NOT NULL,
  person CHAR(36) NOT NULL,
  last_seen BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY(room,person),
  FOREIGN KEY(room) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY(person) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversation_posts (
  seq BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room CHAR(36) NOT NULL,
  sender CHAR(36) NOT NULL,
  body TEXT NOT NULL,
  mention CHAR(36),
  attachment CHAR(36),
  sent_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY recent(room,seq),
  FOREIGN KEY(room) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY(sender) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversation_reactions (
  post BIGINT UNSIGNED NOT NULL,
  person CHAR(36) NOT NULL,
  emoji VARCHAR(12) NOT NULL,
  PRIMARY KEY(post,person),
  FOREIGN KEY(post) REFERENCES conversation_posts(seq) ON DELETE CASCADE,
  FOREIGN KEY(person) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
