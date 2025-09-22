/*
  # Sistema de Preferencias de Notificación

  1. Nueva Tabla
    - `user_notification_settings`
      - `user_id` (uuid, primary key)
      - `likes_notifications` (boolean, default true)
      - `comments_notifications` (boolean, default true) 
      - `followers_notifications` (boolean, default true)
      - `collaboration_invites` (boolean, default true)
      - `trending_alerts` (boolean, default true)
      - `email_notifications` (boolean, default false)
      - `push_notifications` (boolean, default true)
      - `created_at` (timestamp with timezone)
      - `updated_at` (timestamp with timezone)

  2. Seguridad
    - Enable RLS en `user_notification_settings`
    - Solo el usuario puede ver/modificar sus propias preferencias

  3. Índices
    - Índice en user_id para queries rápidas
*/

-- Crear tabla de preferencias de notificación
CREATE TABLE IF NOT EXISTS user_notification_settings (
    user_id UUID PRIMARY KEY,
    likes_notifications BOOLEAN DEFAULT TRUE,
    comments_notifications BOOLEAN DEFAULT TRUE,
    followers_notifications BOOLEAN DEFAULT TRUE,
    collaboration_invites BOOLEAN DEFAULT TRUE,
    trending_alerts BOOLEAN DEFAULT TRUE,
    email_notifications BOOLEAN DEFAULT FALSE,
    push_notifications BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Crear índice para performance
CREATE INDEX IF NOT EXISTS idx_notification_settings_user_id ON user_notification_settings(user_id);

-- Enable Row Level Security
ALTER TABLE user_notification_settings ENABLE ROW LEVEL SECURITY;

-- Política: Los usuarios solo pueden ver sus propias preferencias
CREATE POLICY "Users can view own notification settings"
    ON user_notification_settings
    FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

-- Política: Los usuarios pueden crear sus propias preferencias
CREATE POLICY "Users can create own notification settings"
    ON user_notification_settings
    FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

-- Política: Los usuarios pueden actualizar sus propias preferencias
CREATE POLICY "Users can update own notification settings"
    ON user_notification_settings
    FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_notification_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para updated_at
CREATE TRIGGER trigger_update_notification_settings_updated_at
    BEFORE UPDATE ON user_notification_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_notification_settings_updated_at();

-- Función para crear preferencias por defecto cuando se registra un usuario
CREATE OR REPLACE FUNCTION create_default_notification_settings()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO user_notification_settings (user_id) VALUES (NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para crear preferencias automáticamente
CREATE TRIGGER trigger_create_default_notification_settings
    AFTER INSERT ON users
    FOR EACH ROW
    EXECUTE FUNCTION create_default_notification_settings();

-- Comentarios para documentación
COMMENT ON TABLE user_notification_settings IS 'Preferencias de notificación personalizadas por usuario';
COMMENT ON COLUMN user_notification_settings.likes_notifications IS 'Recibir notificaciones cuando alguien le da like a su contenido';
COMMENT ON COLUMN user_notification_settings.comments_notifications IS 'Recibir notificaciones de nuevos comentarios';
COMMENT ON COLUMN user_notification_settings.followers_notifications IS 'Recibir notificaciones de nuevos seguidores';