-- Add sort_order column for drag-and-drop reordering
ALTER TABLE public.items 
ADD COLUMN sort_order integer DEFAULT 0;

-- Create index for better performance on sorting
CREATE INDEX idx_items_sort_order ON public.items(lista_id, media_type, sort_order);

-- Set initial sort_order based on created_at
UPDATE public.items 
SET sort_order = sub.row_num 
FROM (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY lista_id, media_type ORDER BY created_at) as row_num
  FROM public.items
) sub
WHERE public.items.id = sub.id;