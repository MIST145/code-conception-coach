import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from './listData';

export function fetchAllListItems(listaId: string) {
  return fetchAllRows((from, to) => supabase.from('items').select('*')
    .eq('lista_id', listaId).order('sort_order', { ascending: true })
    .order('id', { ascending: true }).range(from, to));
}

export function fetchListCategories(listaId: string) {
  return fetchAllRows((from, to) => supabase.from('list_categories').select('*')
    .eq('lista_id', listaId).order('name').order('id').range(from, to));
}