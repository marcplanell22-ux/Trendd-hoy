/*
  # Create user follows functionality

  1. New Tables
    - `user_follows`
      - `follower_id` (uuid, foreign key to users)
      - `following_id` (uuid, foreign key to users)
      - `created_at` (timestamp with timezone)
  
  2. Constraints
    - Primary key on (follower_id, following_id) to prevent duplicate follows
    - Foreign key constraints with CASCADE delete
    - Index on follower_id for efficient follower queries
    - Index on following_id for efficient following queries
  
  3. Security
    - Users cannot follow themselves (check constraint)
*/

-- Create the user_follows table
CREATE TABLE IF NOT EXISTS user_follows (
    follower_id UUID NOT NULL,
    following_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (follower_id, following_id),
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE,
    CHECK (follower_id != following_id) -- Prevent self-following
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_user_follows_follower_id ON user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following_id ON user_follows(following_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_created_at ON user_follows(created_at);

-- Create a function to update user follower/following counts
CREATE OR REPLACE FUNCTION update_user_follow_counts()
RETURNS TRIGGER AS $$
BEGIN
    -- This would typically update cached counts in the users table
    -- For now, we'll calculate them on-demand in the API
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger to maintain follow counts (optional optimization)
CREATE TRIGGER trigger_update_follow_counts
    AFTER INSERT OR DELETE ON user_follows
    FOR EACH ROW
    EXECUTE FUNCTION update_user_follow_counts();