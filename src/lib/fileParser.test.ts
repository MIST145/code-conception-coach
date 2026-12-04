/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { parseFile } from './fileParser';

describe('JSON import', () => {
  test('imports the four user examples without categories as pictures', () => {
    const names = ['volatol.png', 'vestra.png', 'dinghy.png', 'avisa.png'];
    const items = names.map(name => ({ name, url: `https://r2.fivemanage.com/rK3gVRABk15w7hXd1jBuR/GTA/GameModels/DL-PACK/${name}` }));
    const parsed = parseFile(JSON.stringify(items), 'vehicles.json');
    expect(parsed.pictures).toEqual(items.map(item => ({ key: item.name, label: item.name, url: item.url, mediaType: 'picture' })));
    expect(parsed.gifs).toEqual([]);
    expect(parsed.videos).toEqual([]);
  });

  test('does not infer gifs or videos for uncategorized entries', () => {
    const parsed = parseFile(JSON.stringify([{ label: 'animation', link: 'https://example.com/animation.gif' }, { name: 'clip', url: 'https://example.com/clip.mp4' }]), 'plain.json');
    expect(parsed.pictures.map(item => item.mediaType)).toEqual(['picture', 'picture']);
    expect(parsed.pictures[0]).toEqual({ key: 'animation', label: 'animation', url: 'https://example.com/animation.gif', mediaType: 'picture' });
  });

  test('preserves explicit media categories', () => {
    const parsed = parseFile(JSON.stringify({ pictures: [{ name: 'photo', url: 'photo.png' }], gifs: [{ name: 'animation', url: 'animation.gif' }], videos: [{ name: 'clip', url: 'clip.mp4' }] }), 'categorized.json');
    expect(parsed.pictures[0].mediaType).toBe('picture');
    expect(parsed.gifs[0].mediaType).toBe('gif');
    expect(parsed.videos[0].mediaType).toBe('video');
  });
});