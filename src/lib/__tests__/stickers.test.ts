import { describe, expect, it } from 'vitest';
import {
  STICKERS,
  STICKER_CATEGORIES,
  STICKER_ORDER,
  getStickersByCategory,
} from '../stickers';

describe('sticker library', () => {
  it('provides 70 unique categorized stickers with valid SVG markup', () => {
    expect(STICKER_ORDER.length).toBe(70);
    expect(new Set(STICKER_ORDER).size).toBe(70);
    expect(Object.keys(STICKERS).length).toBe(70);

    for (const id of STICKER_ORDER) {
      const preset = STICKERS[id];
      expect(preset).toBeDefined();
      expect(preset.baseSize).toBeGreaterThan(0);
      expect(preset.svgInner.trim().length).toBeGreaterThan(20);
    }
  });

  it('partitions every sticker cleanly across category tabs', () => {
    const specificCategories = STICKER_CATEGORIES.filter((c) => c.id !== 'all');
    let total = 0;
    for (const cat of specificCategories) {
      const items = getStickersByCategory(cat.id);
      expect(items.length).toBe(10);
      total += items.length;
    }
    expect(total).toBe(STICKER_ORDER.length);
    expect(getStickersByCategory('all').length).toBe(STICKER_ORDER.length);
  });
});
