/*
  # Sistema Completo de Publicidad - Trend Marketplace

  1. Nuevos Tipos
    - `campaign_status` enum para estados de campaña
    - `creative_status` enum para estados de creatividades
  
  2. Nuevas Tablas
    - `advertisers` - Información de anunciantes
    - `ad_campaigns` - Campañas publicitarias
    - `ad_creatives` - Creatividades (videos/imágenes de anuncios)
    - `ad_metrics` - Métricas de rendimiento por día
    - `trend_targeting` - Configuración de trend targeting

  3. Seguridad
    - Enable RLS en todas las tablas
    - Políticas para que anunciantes solo vean sus propios datos
    - Acceso restringido a métricas

  4. Índices de Performance
    - Índices para queries de dashboard
    - Índices para análisis de tendencias
    - Índices compuestos para reportes
*/

-- Crear tipos enum
CREATE TYPE campaign_status AS ENUM ('draft', 'active', 'paused', 'completed', 'cancelled');
CREATE TYPE creative_status AS ENUM ('processing', 'approved', 'rejected', 'pending_review');

-- Tabla de anunciantes
CREATE TABLE IF NOT EXISTS advertisers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE, -- Vinculado a tabla users si es creator/marca verificada
    company_name VARCHAR(100) NOT NULL,
    industry VARCHAR(50),
    website_url VARCHAR(255),
    billing_email VARCHAR(255) NOT NULL,
    account_manager_id UUID, -- Staff member assigned
    tier VARCHAR(20) DEFAULT 'standard', -- 'standard', 'premium', 'enterprise'
    total_lifetime_spend DECIMAL(15,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Tabla de campañas publicitarias
CREATE TABLE IF NOT EXISTS ad_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    advertiser_id UUID NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    daily_budget DECIMAL(10,2) NOT NULL,
    total_budget DECIMAL(12,2),
    spent_budget DECIMAL(12,2) DEFAULT 0.00,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    status campaign_status DEFAULT 'draft',
    target_audience JSONB, -- Configuración de targeting demográfico
    trend_targeting TEXT[], -- Array de hashtags/tendencias target
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (advertiser_id) REFERENCES advertisers(id) ON DELETE CASCADE,
    CHECK (daily_budget > 0),
    CHECK (total_budget IS NULL OR total_budget > 0),
    CHECK (end_date > start_date)
);

-- Tabla de creatividades (assets de anuncios)
CREATE TABLE IF NOT EXISTS ad_creatives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    video_url VARCHAR(500), -- URL del video en S3/GCS
    thumbnail_url VARCHAR(500), -- URL del thumbnail
    call_to_action VARCHAR(50), -- 'Learn More', 'Download', 'Sign Up', etc.
    destination_url VARCHAR(500) NOT NULL, -- Landing page
    status creative_status DEFAULT 'processing',
    file_size_mb DECIMAL(8,2),
    duration_seconds INTEGER,
    approval_notes TEXT, -- Notas de aprobación/rechazo
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id) REFERENCES ad_campaigns(id) ON DELETE CASCADE
);

-- Tabla de métricas diarias de campaña
CREATE TABLE IF NOT EXISTS ad_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL,
    date DATE NOT NULL,
    impressions INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0,
    spend DECIMAL(10,2) DEFAULT 0.00,
    ctr DECIMAL(5,4) DEFAULT 0.0000, -- Click-through rate (%)
    cpm DECIMAL(8,2) DEFAULT 0.00, -- Cost per mille
    cpc DECIMAL(8,2) DEFAULT 0.00, -- Cost per click
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id) REFERENCES ad_campaigns(id) ON DELETE CASCADE,
    UNIQUE(campaign_id, date) -- Una entrada por campaña por día
);

-- Tabla para configuración de trend targeting
CREATE TABLE IF NOT EXISTS trend_targeting_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL,
    trend_type VARCHAR(20) NOT NULL, -- 'hashtag', 'audio', 'topic', 'visual'
    trend_value VARCHAR(100) NOT NULL, -- El hashtag, nombre del audio, etc.
    bid_multiplier DECIMAL(4,2) DEFAULT 1.00, -- Multiplicador de puja para esta tendencia
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id) REFERENCES ad_campaigns(id) ON DELETE CASCADE
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_advertisers_user_id ON advertisers(user_id);
CREATE INDEX IF NOT EXISTS idx_advertisers_tier ON advertisers(tier);

CREATE INDEX IF NOT EXISTS idx_campaigns_advertiser_id ON ad_campaigns(advertiser_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON ad_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_dates ON ad_campaigns(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_campaigns_trend_targeting ON ad_campaigns USING GIN(trend_targeting);

CREATE INDEX IF NOT EXISTS idx_creatives_campaign_id ON ad_creatives(campaign_id);
CREATE INDEX IF NOT EXISTS idx_creatives_status ON ad_creatives(status);

CREATE INDEX IF NOT EXISTS idx_metrics_campaign_date ON ad_metrics(campaign_id, date);
CREATE INDEX IF NOT EXISTS idx_metrics_date ON ad_metrics(date);

CREATE INDEX IF NOT EXISTS idx_trend_targeting_campaign ON trend_targeting_config(campaign_id);
CREATE INDEX IF NOT EXISTS idx_trend_targeting_trend ON trend_targeting_config(trend_type, trend_value);

-- Enable Row Level Security
ALTER TABLE advertisers ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_creatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE trend_targeting_config ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para advertisers
CREATE POLICY "Advertisers can read own data"
    ON advertisers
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

-- Políticas RLS para ad_campaigns
CREATE POLICY "Advertisers can manage own campaigns"
    ON ad_campaigns
    FOR ALL
    TO authenticated
    USING (
        advertiser_id IN (
            SELECT id FROM advertisers 
            WHERE user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Políticas RLS para ad_creatives
CREATE POLICY "Advertisers can manage own creatives"
    ON ad_creatives
    FOR ALL
    TO authenticated
    USING (
        campaign_id IN (
            SELECT ac.id FROM ad_campaigns ac
            JOIN advertisers a ON ac.advertiser_id = a.id
            WHERE a.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Políticas RLS para ad_metrics
CREATE POLICY "Advertisers can read own metrics"
    ON ad_metrics
    FOR SELECT
    TO authenticated
    USING (
        campaign_id IN (
            SELECT ac.id FROM ad_campaigns ac
            JOIN advertisers a ON ac.advertiser_id = a.id
            WHERE a.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Políticas RLS para trend_targeting_config
CREATE POLICY "Advertisers can manage own trend targeting"
    ON trend_targeting_config
    FOR ALL
    TO authenticated
    USING (
        campaign_id IN (
            SELECT ac.id FROM ad_campaigns ac
            JOIN advertisers a ON ac.advertiser_id = a.id
            WHERE a.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_ads_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para updated_at
CREATE TRIGGER trigger_update_advertisers_updated_at
    BEFORE UPDATE ON advertisers
    FOR EACH ROW
    EXECUTE FUNCTION update_ads_updated_at();

CREATE TRIGGER trigger_update_campaigns_updated_at
    BEFORE UPDATE ON ad_campaigns
    FOR EACH ROW
    EXECUTE FUNCTION update_ads_updated_at();

-- Vista para dashboard de anunciante (optimizada)
CREATE OR REPLACE VIEW advertiser_campaign_summary AS
SELECT 
    a.id as advertiser_id,
    a.company_name,
    COUNT(c.id) as total_campaigns,
    COUNT(c.id) FILTER (WHERE c.status = 'active') as active_campaigns,
    COUNT(c.id) FILTER (WHERE c.status = 'completed') as completed_campaigns,
    COALESCE(SUM(c.spent_budget), 0) as total_spend,
    COALESCE(SUM(m.impressions), 0) as total_impressions,
    COALESCE(SUM(m.clicks), 0) as total_clicks,
    CASE 
        WHEN SUM(m.impressions) > 0 
        THEN (SUM(m.clicks)::DECIMAL / SUM(m.impressions) * 100)
        ELSE 0 
    END as average_ctr
FROM advertisers a
LEFT JOIN ad_campaigns c ON a.id = c.advertiser_id
LEFT JOIN ad_metrics m ON c.id = m.campaign_id
GROUP BY a.id, a.company_name;

-- Función para calcular trend cost multiplier
CREATE OR REPLACE FUNCTION calculate_trend_cost_multiplier(trend_value TEXT)
RETURNS DECIMAL AS $$
DECLARE
    usage_count INTEGER;
    base_multiplier DECIMAL := 1.0;
BEGIN
    -- En un sistema real, esto consultaría el feature-store
    -- Por ahora, simulamos basado en la popularidad del hashtag
    
    SELECT COUNT(*)
    INTO usage_count
    FROM ad_campaigns
    WHERE trend_targeting @> ARRAY[trend_value]
    AND status = 'active';
    
    -- Aumentar costo basado en demanda
    IF usage_count > 100 THEN
        base_multiplier := 2.5;
    ELSIF usage_count > 50 THEN
        base_multiplier := 2.0;
    ELSIF usage_count > 20 THEN
        base_multiplier := 1.5;
    ELSIF usage_count > 10 THEN
        base_multiplier := 1.2;
    END IF;
    
    RETURN base_multiplier;
END;
$$ LANGUAGE plpgsql;

-- Comentarios para documentación
COMMENT ON TABLE ad_campaigns IS 'Campañas publicitarias con trend targeting como ventaja competitiva';
COMMENT ON COLUMN ad_campaigns.trend_targeting IS 'Array de hashtags/tendencias para targeting inteligente';
COMMENT ON TABLE ad_metrics IS 'Métricas diarias de rendimiento de campañas publicitarias';
COMMENT ON VIEW advertiser_campaign_summary IS 'Vista optimizada para dashboard de anunciantes';