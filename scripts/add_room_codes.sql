-- Add room_code column to game_rooms table for shareable links
ALTER TABLE game_rooms ADD COLUMN IF NOT EXISTS room_code VARCHAR(8) UNIQUE;

-- Create index for faster room code lookups
CREATE INDEX IF NOT EXISTS idx_game_rooms_room_code ON game_rooms(room_code);

-- Update existing rooms with random room codes
UPDATE game_rooms 
SET room_code = UPPER(SUBSTRING(MD5(RANDOM()::text) FROM 1 FOR 8))
WHERE room_code IS NULL;
