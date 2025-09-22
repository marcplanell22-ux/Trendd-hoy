/*
  # Create content comments system

  1. New Tables
    - `content_comments`
      - `id` (uuid, primary key)
      - `content_id` (uuid, not null)
      - `user_id` (uuid, not null) 
      - `comment_text` (varchar(500), not null)
      - `created_at` (timestamp with timezone)
      - `updated_at` (timestamp with timezone)

  2. Security
    - Enable RLS on `content_comments` table
    - Add policies for authenticated users to read comments
    - Add policy for users to create their own comments
    - Add policy for users to delete their own comments

  3. Performance
    - Index on content_id for fast comment retrieval
    - Index on user_id for user comment queries
    - Index on created_at for chronological ordering
*/

-- Create the content_comments table
CREATE TABLE IF NOT EXISTS content_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID NOT NULL,
    user_id UUID NOT NULL,
    comment_text VARCHAR(500) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_comments_on_content_id ON content_comments (content_id);
CREATE INDEX IF NOT EXISTS idx_comments_on_user_id ON content_comments (user_id);
CREATE INDEX IF NOT EXISTS idx_comments_on_created_at ON content_comments (created_at);

-- Enable Row Level Security
ALTER TABLE content_comments ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read comments
CREATE POLICY "Anyone can read comments"
    ON content_comments
    FOR SELECT
    TO authenticated, anon
    USING (true);

-- Policy: Authenticated users can create comments
CREATE POLICY "Authenticated users can create comments"
    ON content_comments
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own comments
CREATE POLICY "Users can update their own comments"
    ON content_comments
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete their own comments
CREATE POLICY "Users can delete their own comments"
    ON content_comments
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at on comment updates
CREATE TRIGGER trigger_update_comment_timestamp
    BEFORE UPDATE ON content_comments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();