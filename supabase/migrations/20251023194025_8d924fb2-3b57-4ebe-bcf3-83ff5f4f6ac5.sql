-- Create tables for FiveManage Lists

-- Table: listas (lists)
CREATE TABLE public.listas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    nome TEXT NOT NULL,
    descricao TEXT,
    slug TEXT NOT NULL,
    
    -- GitHub sync
    github_repo TEXT,
    github_path TEXT,
    github_sha TEXT,
    is_synced BOOLEAN DEFAULT false,
    has_local_changes BOOLEAN DEFAULT false,
    
    -- Metadata
    versao TEXT DEFAULT '1.0.0',
    autor TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    last_sync_at TIMESTAMPTZ,
    
    UNIQUE(user_id, slug)
);

-- Table: items
CREATE TABLE public.items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lista_id UUID REFERENCES public.listas(id) ON DELETE CASCADE NOT NULL,
    key TEXT NOT NULL,
    label TEXT NOT NULL,
    image TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    UNIQUE(lista_id, key)
);

CREATE INDEX idx_items_lista ON public.items(lista_id);

-- Table: albums
CREATE TABLE public.albums (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lista_id UUID REFERENCES public.listas(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    UNIQUE(lista_id, name)
);

CREATE INDEX idx_albums_lista ON public.albums(lista_id);

-- Table: album_items (many-to-many relationship)
CREATE TABLE public.album_items (
    album_id UUID REFERENCES public.albums(id) ON DELETE CASCADE NOT NULL,
    item_key TEXT NOT NULL,
    added_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    PRIMARY KEY(album_id, item_key)
);

-- Enable Row Level Security
ALTER TABLE public.listas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for listas
CREATE POLICY "Users can view their own listas"
    ON public.listas FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own listas"
    ON public.listas FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own listas"
    ON public.listas FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own listas"
    ON public.listas FOR DELETE
    USING (auth.uid() = user_id);

-- RLS Policies for items (via lista ownership)
CREATE POLICY "Users can view items from their listas"
    ON public.items FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.listas
            WHERE listas.id = items.lista_id
            AND listas.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create items in their listas"
    ON public.items FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.listas
            WHERE listas.id = items.lista_id
            AND listas.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update items in their listas"
    ON public.items FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.listas
            WHERE listas.id = items.lista_id
            AND listas.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete items from their listas"
    ON public.items FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.listas
            WHERE listas.id = items.lista_id
            AND listas.user_id = auth.uid()
        )
    );

-- RLS Policies for albums (via lista ownership)
CREATE POLICY "Users can view albums from their listas"
    ON public.albums FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.listas
            WHERE listas.id = albums.lista_id
            AND listas.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create albums in their listas"
    ON public.albums FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.listas
            WHERE listas.id = albums.lista_id
            AND listas.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update albums in their listas"
    ON public.albums FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.listas
            WHERE listas.id = albums.lista_id
            AND listas.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete albums from their listas"
    ON public.albums FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.listas
            WHERE listas.id = albums.lista_id
            AND listas.user_id = auth.uid()
        )
    );

-- RLS Policies for album_items (via album ownership)
CREATE POLICY "Users can view album_items from their albums"
    ON public.album_items FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.albums
            JOIN public.listas ON listas.id = albums.lista_id
            WHERE albums.id = album_items.album_id
            AND listas.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create album_items in their albums"
    ON public.album_items FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.albums
            JOIN public.listas ON listas.id = albums.lista_id
            WHERE albums.id = album_items.album_id
            AND listas.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete album_items from their albums"
    ON public.album_items FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.albums
            JOIN public.listas ON listas.id = albums.lista_id
            WHERE albums.id = album_items.album_id
            AND listas.user_id = auth.uid()
        )
    );

-- Trigger to auto-update updated_at on listas
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_listas_updated_at
    BEFORE UPDATE ON public.listas
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_items_updated_at
    BEFORE UPDATE ON public.items
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();