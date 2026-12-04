/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { resolveAnalyzerItems } from './analyzerOutput';
import type { ParsedItem } from './fileParser';

const item = (key: string, url = `${key}.png`): ParsedItem => ({ key, label: key, url, mediaType: 'picture' });
const unique = [item('volatol.png'), item('avisa.png')];
const duplicates = [{ key: 'vestra.png', items: [item('vestra.png'), item('vestra.png', 'second.png')], selectedIndex: 1 }];

test('only unique excludes every occurrence of duplicated keys', () => {
  expect(resolveAnalyzerItems(unique, duplicates, 'only_unique')).toEqual(unique);
});
test('only unique returns empty output when all items are repeated', () => {
  expect(resolveAnalyzerItems([], duplicates, 'only_unique')).toEqual([]);
});
test('keep selected preserves unique entries and the chosen duplicate', () => {
  expect(resolveAnalyzerItems(unique, duplicates, 'keep_selected')).toEqual([...unique, duplicates[0].items[1]]);
});
test('rename all keeps every entry with globally distinct keys', () => {
  const groups = [...duplicates, { key: 'vestra.png_1', items: [item('vestra.png_1'), item('vestra.png_1')], selectedIndex: 0 }];
  const output = resolveAnalyzerItems(unique, groups, 'rename_all');
  expect(output.length).toBe(6);
  expect(new Set(output.map(entry => entry.key)).size).toBe(6);
  expect(output.map(entry => entry.key)).toEqual(['volatol.png', 'avisa.png', 'vestra.png', 'vestra.png_2', 'vestra.png_1', 'vestra.png_1_1']);
});