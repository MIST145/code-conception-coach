-- Add media_type column to items table
ALTER TABLE public.items ADD COLUMN media_type text NOT NULL DEFAULT 'picture';

-- Add check constraint for valid media types
ALTER TABLE public.items ADD CONSTRAINT items_media_type_check CHECK (media_type IN ('picture', 'gif', 'video'));

-- Create index for faster filtering by media_type
CREATE INDEX idx_items_media_type ON public.items(media_type);