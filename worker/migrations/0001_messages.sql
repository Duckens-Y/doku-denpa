CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  legacy_id INTEGER UNIQUE,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 280),
  deleted_at INTEGER
);
CREATE INDEX visible_messages ON messages(id) WHERE deleted_at IS NULL;
