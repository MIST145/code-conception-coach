import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { CategoryScope } from '@/lib/listData';

export interface Category { id: string; name: string }

export function CategorySelect({ categories, value, onChange, disabled, id, allowAll = false }: {
  categories: Category[]; value: CategoryScope; onChange: (scope: CategoryScope) => void;
  disabled?: boolean; id?: string; allowAll?: boolean;
}) {
  return <Select value={value} onValueChange={(scope: CategoryScope) => onChange(scope)} disabled={disabled}>
    <SelectTrigger id={id} aria-label="Categoria" className="min-w-0"><SelectValue /></SelectTrigger>
    <SelectContent>
      {allowAll && <SelectItem value="all">Lista completa</SelectItem>}
      <SelectItem value="none">Sem categoria</SelectItem>
      {categories.map(category => <SelectItem key={category.id} value={`category:${category.name}`}>{category.name}</SelectItem>)}
    </SelectContent>
  </Select>;
}