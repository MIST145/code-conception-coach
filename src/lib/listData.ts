export async function fetchAllRows<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  while (true) {
    const { data, error } = await fetchPage(rows.length, rows.length + 999);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
  }
}

export type CategoryScope = 'all' | 'none' | `category:${string}`;

export function filterByCategory<T extends { category?: string | null }>(items: T[], scope: CategoryScope): T[] {
  if (scope === 'all') return items;
  if (scope === 'none') return items.filter(item => !item.category);
  return items.filter(item => item.category === scope.slice('category:'.length));
}