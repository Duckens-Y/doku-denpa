ALTER TABLE messages ADD COLUMN wall TEXT NOT NULL DEFAULT 'death'
  CHECK (wall IN ('death', 'life'));
CREATE INDEX visible_wall_messages ON messages(wall, id) WHERE deleted_at IS NULL;
