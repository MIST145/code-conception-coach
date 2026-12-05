import { expect, test } from 'bun:test';
import { fetchAllRows, filterByCategory } from './listData';

test('loads all 2342 items beyond the 1000 row cap', async () => {
  const source = Array.from({ length: 2342 }, (_, id) => ({ id }));
  const ranges: number[][] = [];
  const result = await fetchAllRows(async (from, to) => {
    ranges.push([from, to]);
    return { data: source.slice(from, to + 1), error: null };
  });
  expect(result).toEqual(source);
  expect(ranges).toEqual([[0, 999], [1000, 1999], [2000, 2999], [2342, 3341]]);
});
test('does not stop at a shorter API cap', async () => {
  const source = Array.from({ length: 1201 }, (_, id) => id);
  expect(await fetchAllRows(async from => ({ data: source.slice(from, from + 500), error: null }))).toEqual(source);
});
test('never returns a partial export after a page error', async () => {
  await expect(fetchAllRows(async from => from === 0
    ? { data: [1], error: null } : { data: null, error: new Error('failed') })).rejects.toThrow('failed');
});
const items = [{ id: 1, category: 'Motas' }, { id: 2, category: 'BMW' }, { id: 3, category: null }];
test('category Motas downloads only its assigned items', () => {
  expect(filterByCategory(items, 'category:Motas')).toEqual([items[0]]);
});
test('all categories includes uncategorized items', () => {
  expect(filterByCategory(items, 'all')).toEqual(items);
});
test('uncategorized scope excludes assigned items', () => {
  expect(filterByCategory(items, 'none')).toEqual([items[2]]);
});