import type { ParsedItem } from "./fileParser";

export type OutputMode = 'keep_selected' | 'rename_all' | 'only_unique';

export interface DuplicateGroup<T extends ParsedItem> {
  key: string;
  items: T[];
  selectedIndex: number;
}

export function resolveAnalyzerItems<T extends ParsedItem>(
  uniqueItems: T[],
  duplicates: DuplicateGroup<T>[],
  mode: OutputMode,
): T[] {
  const result = [...uniqueItems];
  if (mode === 'only_unique') return result;

  // Reserve original keys before generating any suffixes.
  const usedKeys = new Set([
    ...uniqueItems.map(item => item.key),
    ...duplicates.map(group => group.key),
  ]);

  duplicates.forEach(group => {
    if (mode === 'keep_selected') {
      const selected = group.items[group.selectedIndex];
      if (selected) result.push(selected);
      return;
    }

    group.items.forEach((item, index) => {
      if (index === 0) {
        result.push(item);
        return;
      }
      let counter = index;
      let key = `${item.key}_${counter}`;
      while (usedKeys.has(key)) {
        counter++;
        key = `${item.key}_${counter}`;
      }
      usedKeys.add(key);
      result.push({ ...item, key, label: `${item.label} (${counter})` });
    });
  });
  return result;
}