import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Save, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Category } from './CategorySelect';

export function CategoryManager({ open, onOpenChange, listaId, categories, onSuccess }: {
  open: boolean; onOpenChange: (open: boolean) => void; listaId: string;
  categories: Category[]; onSuccess: () => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const run = async (operation: () => PromiseLike<{ error: { message: string } | null }>) => {
    setBusy(true);
    try {
      const { error } = await operation();
      if (error) throw error;
      await onSuccess();
      setName(''); setEdits({});
      toast.success('Categorias atualizadas');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível guardar a categoria'); }
    finally { setBusy(false); }
  };
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[85vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Categorias</DialogTitle></DialogHeader>
      <form className="space-y-2" onSubmit={event => {
        event.preventDefault();
        if (name.trim()) void run(() => supabase.from('list_categories').insert({ lista_id: listaId, name: name.trim() }));
      }}>
        <Label htmlFor="new-category">Nova categoria</Label>
        <div className="flex gap-2">
          <Input id="new-category" placeholder="Motas, BMW..." value={name} onChange={e => setName(e.target.value)} disabled={busy} />
          <Button type="submit" size="icon" title="Criar categoria" aria-label="Criar categoria" disabled={busy || !name.trim()}><Plus className="h-4 w-4" /></Button>
        </div>
      </form>
      <div className="space-y-2">
        {categories.map(category => <div key={category.id} className="flex items-center gap-2">
          <Input aria-label={`Nome de ${category.name}`} value={edits[category.id] ?? category.name} disabled={busy}
            onChange={e => setEdits(previous => ({ ...previous, [category.id]: e.target.value }))} />
          <Button size="icon" variant="outline" title="Guardar nome" aria-label={`Guardar ${category.name}`} disabled={busy || !edits[category.id]?.trim() || edits[category.id]?.trim() === category.name}
            onClick={() => void run(() => supabase.from('list_categories').update({ name: edits[category.id].trim() }).eq('id', category.id).eq('lista_id', listaId))}><Save className="h-4 w-4" /></Button>
          <Button size="icon" variant="outline" title="Eliminar categoria" aria-label={`Eliminar ${category.name}`} disabled={busy}
            onClick={() => { if (confirm(`Eliminar a categoria "${category.name}"? Os itens serão mantidos sem categoria.`)) void run(() => supabase.from('list_categories').delete().eq('id', category.id).eq('lista_id', listaId)); }}><Trash2 className="h-4 w-4" /></Button>
        </div>)}
      </div>
    </DialogContent>
  </Dialog>;
}