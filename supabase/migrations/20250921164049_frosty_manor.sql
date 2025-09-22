/*
  # Create notifications system

  1. New Types
    - `notification_type` enum for different notification types
  
  2. New Tables
    - `notifications`
      - `id` (uuid, primary key)
      - `recipient_user_id` (uuid, not null) - who receives the notification
      - `actor_user_id` (uuid, not null) - who performed the action
      - `type` (notification_type, not null)
      - `entity_id` (uuid) - related content/comment ID
      - `is_read` (boolean, default false)
      - `created_at` (timestamp with timezone)

  3. Security
    - Enable RLS on `notifications` table
    - Users can only read their own notifications
    - Users can only mark their own notifications as read

  4. Performance
    - Index on recipient_user_id for fast user notification queries
    - Index on created_at for chronological ordering
    - Index on is_read for unread notifications count
*/

-- Create notification type enum
CREATE TYPE notification_type AS ENUM ('new_follower', 'new_comment', 'new_like');

-- Create the notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_user_id UUID NOT NULL, -- The user who receives the notification
    actor_user_id UUID NOT NULL,     -- The user who performed the action
    type notification_type NOT NULL,
    entity_id UUID,                  -- ID of related comment or content
    message TEXT,                    -- Optional custom message
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(recipient_user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);

-- Enable Row Level Security
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only read their own notifications
CREATE POLICY "Users can read own notifications"
    ON notifications
    FOR SELECT
    TO authenticated
    USING (recipient_user_id = auth.uid());

-- Policy: System can create notifications (would be restricted to service accounts in production)
CREATE POLICY "System can create notifications"
    ON notifications
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Policy: Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
    ON notifications
    FOR UPDATE
    TO authenticated
    USING (recipient_user_id = auth.uid())
    WITH CHECK (recipient_user_id = auth.uid());