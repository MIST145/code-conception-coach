CREATE TABLE public.list_categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 lista_id uuid NOT NULL REFERENCES public.listas(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (length(trim(name)) > 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (lista_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.list_categories TO authenticated;
GRANT ALL ON public.list_categories TO service_role;
ALTER TABLE public.list_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read categories" ON public.list_categories FOR SELECT TO authenticated USING (lista_id IN (SELECT id FROM public.listas WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "Owners create categories" ON public.list_categories FOR INSERT TO authenticated WITH CHECK (lista_id IN (SELECT id FROM public.listas WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "Owners edit categories" ON public.list_categories FOR UPDATE TO authenticated USING (lista_id IN (SELECT id FROM public.listas WHERE user_id = (SELECT auth.uid()))) WITH CHECK (lista_id IN (SELECT id FROM public.listas WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete categories" ON public.list_categories FOR DELETE TO authenticated USING (lista_id IN (SELECT id FROM public.listas WHERE user_id = (SELECT auth.uid())));
ALTER TABLE public.items ADD COLUMN category text;
ALTER TABLE public.items ADD CONSTRAINT items_category_fkey FOREIGN KEY (lista_id, category) REFERENCES public.list_categories(lista_id, name) ON UPDATE CASCADE ON DELETE SET NULL (category);
CREATE INDEX items_list_category_order_idx ON public.items (lista_id, category, sort_order, id);