/*
  # Sistema de Colaboraciones para Creadores

  1. Nuevas Tablas
    - `collab_projects`
      - `id` (uuid, primary key)
      - `title` (varchar(100), not null)
      - `description` (text)
      - `owner_user_id` (uuid, not null)
      - `status` (varchar(20), default 'open')
      - `created_at` (timestamp with timezone)
      - `updated_at` (timestamp with timezone)
    
    - `collab_members`
      - `project_id` (uuid, not null)
      - `user_id` (uuid, not null)
      - `role` (varchar(50))
      - `status` (varchar(20), default 'invited')
      - `invited_at` (timestamp with timezone)
      - `responded_at` (timestamp with timezone)

  2. Seguridad
    - Enable RLS en ambas tablas
    - Políticas para que usuarios puedan ver sus propios proyectos
    - Políticas para gestionar invitaciones

  3. Índices
    - Índices en owner_user_id, status, created_at
    - Índices compuestos para queries comunes
*/

-- Crear tabla de proyectos de colaboración
CREATE TABLE IF NOT EXISTS collab_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(100) NOT NULL,
    description TEXT,
    owner_user_id UUID NOT NULL,
    status VARCHAR(20) DEFAULT 'open', -- 'open', 'in_progress', 'completed', 'cancelled'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Crear tabla de miembros/invitaciones de colaboración
CREATE TABLE IF NOT EXISTS collab_members (
    project_id UUID NOT NULL,
    user_id UUID NOT NULL,
    role VARCHAR(50), -- 'Editor', 'Músico', 'Bailarín', 'Cameraman', 'Artista', etc.
    status VARCHAR(20) DEFAULT 'invited', -- 'invited', 'accepted', 'declined'
    invited_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES collab_projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Crear índices para mejor performance
CREATE INDEX IF NOT EXISTS idx_collab_projects_owner ON collab_projects(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_collab_projects_status ON collab_projects(status);
CREATE INDEX IF NOT EXISTS idx_collab_projects_created_at ON collab_projects(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_collab_members_user_id ON collab_members(user_id);
CREATE INDEX IF NOT EXISTS idx_collab_members_status ON collab_members(status);
CREATE INDEX IF NOT EXISTS idx_collab_members_project_status ON collab_members(project_id, status);

-- Enable Row Level Security
ALTER TABLE collab_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE collab_members ENABLE ROW LEVEL SECURITY;

-- Políticas para collab_projects
CREATE POLICY "Users can view projects they own or are members of"
    ON collab_projects
    FOR SELECT
    TO authenticated
    USING (
        owner_user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM collab_members 
            WHERE project_id = collab_projects.id 
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create their own projects"
    ON collab_projects
    FOR INSERT
    TO authenticated
    WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY "Project owners can update their projects"
    ON collab_projects
    FOR UPDATE
    TO authenticated
    USING (owner_user_id = auth.uid())
    WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY "Project owners can delete their projects"
    ON collab_projects
    FOR DELETE
    TO authenticated
    USING (owner_user_id = auth.uid());

-- Políticas para collab_members
CREATE POLICY "Users can view memberships for projects they're involved in"
    ON collab_members
    FOR SELECT
    TO authenticated
    USING (
        user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM collab_projects 
            WHERE id = collab_members.project_id 
            AND owner_user_id = auth.uid()
        )
    );

CREATE POLICY "Project owners can invite members"
    ON collab_members
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM collab_projects 
            WHERE id = project_id 
            AND owner_user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own membership status"
    ON collab_members
    FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_collab_projects_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar updated_at en proyectos
CREATE TRIGGER trigger_update_collab_projects_updated_at
    BEFORE UPDATE ON collab_projects
    FOR EACH ROW
    EXECUTE FUNCTION update_collab_projects_updated_at();