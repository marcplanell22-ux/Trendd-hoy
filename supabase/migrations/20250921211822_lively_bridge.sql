/*
  # Programa de Socios de Trend - Sistema de Monetización

  1. Nuevas Tablas
    - `creator_partners`
      - `user_id` (uuid, primary key)
      - `status` (varchar(20), not null) - 'eligible', 'pending', 'active', 'rejected'
      - `stripe_account_id` (varchar(255), unique) - ID de cuenta Stripe Connect
      - `joined_at` (timestamp with timezone)
      - `eligibility_score` (decimal) - Score de elegibilidad basado en engagement
      - `last_payout_at` (timestamp with timezone)
      - `total_earned` (decimal) - Total ganado histórico
    
    - `monthly_payouts` 
      - `id` (uuid, primary key)
      - `user_id` (uuid, not null)
      - `payout_month` (date, not null) - Mes del pago (YYYY-MM-01)
      - `amount` (decimal(10,2), not null) - Cantidad a pagar
      - `views_count` (integer) - Views totales del mes
      - `engagement_score` (decimal) - Score de engagement del mes
      - `revenue_share_rate` (decimal) - % de revenue share aplicado
      - `status` (varchar(20), default 'pending') - 'pending', 'processing', 'paid', 'failed'
      - `stripe_transfer_id` (varchar(255)) - ID de transferencia en Stripe
      - `created_at` (timestamp with timezone)
      - `paid_at` (timestamp with timezone)

  2. Seguridad
    - Enable RLS en ambas tablas
    - Solo el usuario puede ver sus propios datos de monetización
    - Solo admins pueden ver datos agregados

  3. Índices de Performance
    - Índices en user_id, status, payout_month
    - Índices para reportes de admin
*/

-- Crear tabla de socios creadores
CREATE TABLE IF NOT EXISTS creator_partners (
    user_id UUID PRIMARY KEY,
    status VARCHAR(20) NOT NULL DEFAULT 'eligible', -- 'eligible', 'pending', 'active', 'rejected', 'suspended'
    stripe_account_id VARCHAR(255) UNIQUE, -- Stripe Connect account ID
    joined_at TIMESTAMP WITH TIME ZONE,
    eligibility_score DECIMAL(5,2) DEFAULT 0.00, -- Score 0-100 basado en engagement
    last_payout_at TIMESTAMP WITH TIME ZONE,
    total_earned DECIMAL(12,2) DEFAULT 0.00, -- Total ganado histórico
    minimum_payout DECIMAL(8,2) DEFAULT 50.00, -- Mínimo para payout ($50 default)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CHECK (eligibility_score >= 0 AND eligibility_score <= 100),
    CHECK (total_earned >= 0),
    CHECK (minimum_payout >= 10.00) -- Mínimo absoluto $10
);

-- Crear tabla de pagos mensuales
CREATE TABLE IF NOT EXISTS monthly_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    payout_month DATE NOT NULL, -- Primer día del mes (YYYY-MM-01)
    amount DECIMAL(10,2) NOT NULL,
    views_count INTEGER DEFAULT 0, -- Views totales del mes
    engagement_score DECIMAL(8,4) DEFAULT 0.0000, -- Score de engagement promedio
    revenue_share_rate DECIMAL(5,4) DEFAULT 0.0500, -- 5% default revenue share
    status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'processing', 'paid', 'failed'
    stripe_transfer_id VARCHAR(255), -- ID de transferencia en Stripe
    failure_reason TEXT, -- Razón de fallo si status = 'failed'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMP WITH TIME ZONE,
    FOREIGN KEY (user_id) REFERENCES creator_partners(user_id) ON DELETE CASCADE,
    UNIQUE(user_id, payout_month), -- Un pago por usuario por mes
    CHECK (amount >= 0),
    CHECK (views_count >= 0),
    CHECK (engagement_score >= 0),
    CHECK (revenue_share_rate >= 0 AND revenue_share_rate <= 1.0000)
);

-- Crear índices para performance
CREATE INDEX IF NOT EXISTS idx_creator_partners_status ON creator_partners(status);
CREATE INDEX IF NOT EXISTS idx_creator_partners_joined_at ON creator_partners(joined_at);
CREATE INDEX IF NOT EXISTS idx_creator_partners_eligibility ON creator_partners(eligibility_score DESC);

CREATE INDEX IF NOT EXISTS idx_payouts_user_id ON monthly_payouts(user_id);
CREATE INDEX IF NOT EXISTS idx_payouts_month ON monthly_payouts(payout_month DESC);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON monthly_payouts(status);
CREATE INDEX IF NOT EXISTS idx_payouts_user_month ON monthly_payouts(user_id, payout_month DESC);

-- Enable Row Level Security
ALTER TABLE creator_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_payouts ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para creator_partners
CREATE POLICY "Users can view own partner data"
    ON creator_partners
    FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

CREATE POLICY "Users can update own partner data"
    ON creator_partners
    FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "System can create partner records"
    ON creator_partners
    FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

-- Políticas RLS para monthly_payouts
CREATE POLICY "Users can view own payouts"
    ON monthly_payouts
    FOR SELECT
    TO authenticated
    USING (
        user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

CREATE POLICY "Only system can manage payouts"
    ON monthly_payouts
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Función para calcular elegibilidad del creador
CREATE OR REPLACE FUNCTION calculate_creator_eligibility(creator_user_id UUID)
RETURNS DECIMAL AS $$
DECLARE
    follower_count INTEGER;
    avg_engagement DECIMAL;
    content_count INTEGER;
    eligibility_score DECIMAL := 0.0;
BEGIN
    -- Obtener estadísticas del creador (simulado)
    -- En producción, esto consultaría las tablas reales
    
    -- Simular followers (en producción vendría de user_follows)
    follower_count := 1000 + FLOOR(RANDOM() * 50000)::INTEGER;
    
    -- Simular engagement rate
    avg_engagement := 0.02 + (RANDOM() * 0.08); -- 2-10% engagement rate
    
    -- Simular content count
    content_count := 10 + FLOOR(RANDOM() * 100)::INTEGER;
    
    -- Calcular score basado en múltiples factores
    -- Followers (40% del score)
    IF follower_count >= 50000 THEN
        eligibility_score := eligibility_score + 40;
    ELSIF follower_count >= 10000 THEN
        eligibility_score := eligibility_score + 30;
    ELSIF follower_count >= 1000 THEN
        eligibility_score := eligibility_score + 20;
    ELSE
        eligibility_score := eligibility_score + 10;
    END IF;
    
    -- Engagement rate (35% del score)
    IF avg_engagement >= 0.08 THEN
        eligibility_score := eligibility_score + 35;
    ELSIF avg_engagement >= 0.05 THEN
        eligibility_score := eligibility_score + 25;
    ELSIF avg_engagement >= 0.03 THEN
        eligibility_score := eligibility_score + 15;
    ELSE
        eligibility_score := eligibility_score + 5;
    END IF;
    
    -- Content count (15% del score)
    IF content_count >= 50 THEN
        eligibility_score := eligibility_score + 15;
    ELSIF content_count >= 20 THEN
        eligibility_score := eligibility_score + 10;
    ELSIF content_count >= 10 THEN
        eligibility_score := eligibility_score + 5;
    END IF;
    
    -- Consistency bonus (10% del score)
    eligibility_score := eligibility_score + (RANDOM() * 10)::DECIMAL;
    
    RETURN LEAST(eligibility_score, 100.0);
END;
$$ LANGUAGE plpgsql;

-- Función para calcular ganancias mensuales
CREATE OR REPLACE FUNCTION calculate_monthly_earnings(creator_user_id UUID, target_month DATE)
RETURNS DECIMAL AS $$
DECLARE
    base_cpm DECIMAL := 2.50; -- $2.50 CPM base
    views_count INTEGER;
    engagement_multiplier DECIMAL;
    final_earnings DECIMAL;
BEGIN
    -- En producción, esto consultaría la tabla de interacciones reales
    -- Por ahora, simularemos basado en el score de elegibilidad
    
    -- Simular views del mes
    views_count := 10000 + FLOOR(RANDOM() * 100000)::INTEGER;
    
    -- Multiplicador basado en engagement
    SELECT eligibility_score / 100.0 
    INTO engagement_multiplier
    FROM creator_partners 
    WHERE user_id = creator_user_id;
    
    IF engagement_multiplier IS NULL THEN
        engagement_multiplier := 0.5; -- Default para nuevos creadores
    END IF;
    
    -- Calcular ganancias: (Views / 1000) * CPM * Engagement Multiplier
    final_earnings := (views_count / 1000.0) * base_cpm * (1.0 + engagement_multiplier);
    
    -- Aplicar revenue share rate (5% del ad revenue total)
    final_earnings := final_earnings * 0.05;
    
    RETURN GREATEST(final_earnings, 0.0);
END;
$$ LANGUAGE plpgsql;

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_monetization_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para creator_partners
CREATE TRIGGER trigger_update_creator_partners_updated_at
    BEFORE UPDATE ON creator_partners
    FOR EACH ROW
    EXECUTE FUNCTION update_monetization_updated_at();

-- Vista para admin dashboard (estadísticas agregadas)
CREATE OR REPLACE VIEW monetization_admin_stats AS
SELECT 
    COUNT(*) as total_partners,
    COUNT(*) FILTER (WHERE status = 'active') as active_partners,
    COUNT(*) FILTER (WHERE status = 'pending') as pending_partners,
    AVG(eligibility_score) as avg_eligibility_score,
    SUM(total_earned) as total_platform_payouts,
    COUNT(DISTINCT mp.user_id) as partners_with_payouts,
    AVG(mp.amount) as avg_monthly_payout
FROM creator_partners cp
LEFT JOIN monthly_payouts mp ON cp.user_id = mp.user_id AND mp.status = 'paid';

-- Comentarios para documentación
COMMENT ON TABLE creator_partners IS 'Creadores que participan en el programa de monetización de Trend';
COMMENT ON COLUMN creator_partners.eligibility_score IS 'Score 0-100 basado en followers, engagement y contenido';
COMMENT ON TABLE monthly_payouts IS 'Pagos mensuales a creadores del programa de socios';
COMMENT ON COLUMN monthly_payouts.revenue_share_rate IS 'Porcentaje del revenue de ads compartido con el creador';