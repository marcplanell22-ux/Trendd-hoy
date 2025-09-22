/*
  # Sistema de Moderación de Contenido con IA

  1. Nuevos Tipos
    - `moderation_status` enum para estados de moderación
  
  2. Nueva Tabla
    - `content_moderation`
      - `content_id` (uuid, primary key)
      - `status` (moderation_status, default 'pending_review')
      - `moderator_notes` (text) - Notas del moderador humano
      - `last_checked_at` (timestamp with timezone)
      - `ai_flags` (jsonb) - Resultados de análisis de IA
      - `risk_score` (decimal) - Score general de riesgo
      - `flagged_categories` (text[]) - Categorías detectadas por IA
      - `created_at` (timestamp with timezone)
      - `updated_at` (timestamp with timezone)

  3. Seguridad
    - Enable RLS en `content_moderation`
    - Solo administradores pueden acceder a datos de moderación
    - Políticas restrictivas para proteger datos sensibles

  4. Índices de Performance
    - Índice en status para queries de filtrado
    - Índice en last_checked_at para limpieza automática
    - Índice en risk_score para análisis
*/

-- Crear enum para estados de moderación
CREATE TYPE moderation_status AS ENUM ('pending_review', 'approved', 'rejected');

-- Crear tabla de moderación de contenido
CREATE TABLE IF NOT EXISTS content_moderation (
    content_id UUID PRIMARY KEY,
    status moderation_status DEFAULT 'pending_review',
    moderator_notes TEXT,
    last_checked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ai_flags JSONB, -- Resultados detallados de análisis de IA
    risk_score DECIMAL(5,4) DEFAULT 0.0000, -- Score 0.0000 - 1.0000
    flagged_categories TEXT[], -- Array de categorías detectadas
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Crear índices para performance
CREATE INDEX IF NOT EXISTS idx_content_moderation_status ON content_moderation(status);
CREATE INDEX IF NOT EXISTS idx_content_moderation_risk_score ON content_moderation(risk_score DESC);
CREATE INDEX IF NOT EXISTS idx_content_moderation_last_checked ON content_moderation(last_checked_at);
CREATE INDEX IF NOT EXISTS idx_content_moderation_flagged_categories ON content_moderation USING GIN(flagged_categories);

-- Índice compuesto para queries del ranking-service
CREATE INDEX IF NOT EXISTS idx_content_moderation_feed_filter ON content_moderation(status, last_checked_at) 
WHERE status IN ('approved', 'rejected');

-- Enable Row Level Security
ALTER TABLE content_moderation ENABLE ROW LEVEL SECURITY;

-- Política: Solo administradores pueden leer datos de moderación
CREATE POLICY "Only admins can read moderation data"
    ON content_moderation
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Política: Solo el sistema de moderación puede escribir
CREATE POLICY "Only moderation system can write"
    ON content_moderation
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Política: Solo administradores pueden actualizar
CREATE POLICY "Only admins can update moderation"
    ON content_moderation
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_content_moderation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar updated_at
CREATE TRIGGER trigger_update_content_moderation_updated_at
    BEFORE UPDATE ON content_moderation
    FOR EACH ROW
    EXECUTE FUNCTION update_content_moderation_updated_at();

-- Función helper para obtener contenido aprobado (usado por ranking-service)
CREATE OR REPLACE FUNCTION get_approved_content(content_ids UUID[])
RETURNS TABLE(content_id UUID) AS $$
BEGIN
    RETURN QUERY
    SELECT unnest(content_ids) AS content_id
    WHERE unnest(content_ids) NOT IN (
        SELECT cm.content_id 
        FROM content_moderation cm 
        WHERE cm.content_id = ANY(content_ids)
        AND cm.status IN ('rejected', 'pending_review')
    );
END;
$$ LANGUAGE plpgsql;

-- Crear vista para estadísticas de moderación (solo admins)
CREATE OR REPLACE VIEW moderation_stats AS
SELECT 
    status,
    COUNT(*) as total_count,
    AVG(risk_score) as avg_risk_score,
    MAX(risk_score) as max_risk_score,
    COUNT(*) FILTER (WHERE flagged_categories IS NOT NULL AND array_length(flagged_categories, 1) > 0) as flagged_count
FROM content_moderation
GROUP BY status;

-- Comentarios para documentación
COMMENT ON TABLE content_moderation IS 'Tabla para almacenar resultados de moderación automática y manual de contenido';
COMMENT ON COLUMN content_moderation.ai_flags IS 'Resultados detallados de análisis de IA en formato JSON';
COMMENT ON COLUMN content_moderation.risk_score IS 'Score general de riesgo calculado por IA (0.0000 = seguro, 1.0000 = alto riesgo)';
COMMENT ON COLUMN content_moderation.flagged_categories IS 'Array de categorías problemáticas detectadas por IA';