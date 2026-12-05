import { describe, expect, it } from 'vitest';
import {
  getDefaultDuoPlacement,
  getDuoPlacementOptions,
  getDuoSlotOwners,
  normalizeDuoPlacement,
} from '../duoPlacement';

describe('duoPlacement per-format slot ownership', () => {
  it('alternates and splits halves on 4-Cut strips and flips cleanly on swap', () => {
    expect(getDuoSlotOwners('strip-4', 'alternate', false)).toEqual([
      'host',
      'guest',
      'host',
      'guest',
    ]);
    expect(getDuoSlotOwners('strip-4', 'alternate', true)).toEqual([
      'guest',
      'host',
      'guest',
      'host',
    ]);
    expect(getDuoSlotOwners('strip-4', 'halves', false)).toEqual([
      'host',
      'host',
      'guest',
      'guest',
    ]);
  });

  it('supports Columns, Rows, and Checker on 2×2 and 2×3 grids', () => {
    expect(getDuoSlotOwners('grid-2x2', 'columns', false)).toEqual([
      'host',
      'guest',
      'host',
      'guest',
    ]);
    expect(getDuoSlotOwners('grid-2x2', 'rows', false)).toEqual([
      'host',
      'host',
      'guest',
      'guest',
    ]);
    expect(getDuoSlotOwners('grid-2x2', 'checker', false)).toEqual([
      'host',
      'guest',
      'guest',
      'host',
    ]);
    expect(getDuoSlotOwners('grid-2x3', 'rows', false)).toEqual([
      'host',
      'host',
      'guest',
      'guest',
      'host',
      'host',
    ]);
    expect(getDuoSlotOwners('grid-2x3', 'checker', false)).toEqual([
      'host',
      'guest',
      'guest',
      'host',
      'host',
      'guest',
    ]);
  });

  it('supports Together and One Person on single Polaroid and normalizes invalid placements', () => {
    expect(getDuoSlotOwners('polaroid', 'together', false)).toEqual(['both']);
    expect(getDuoSlotOwners('polaroid', 'single', false)).toEqual(['host']);
    expect(getDuoSlotOwners('polaroid', 'single', true)).toEqual(['guest']);

    expect(normalizeDuoPlacement('strip-3', 'checker')).toBe(
      getDefaultDuoPlacement('strip-3'),
    );
    expect(getDuoPlacementOptions('grid-2x2').map((o) => o.id)).toEqual([
      'columns',
      'rows',
      'checker',
    ]);
  });
});
