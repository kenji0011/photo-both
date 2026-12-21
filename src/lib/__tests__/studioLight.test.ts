import { describe, expect, it } from 'vitest';
import { STUDIO_LIGHT_MODES, STUDIO_LIGHT_ORDER } from '../studioLight';

describe('studioLight presets', () => {
  it('exposes studio archival paper as the default light fill mode', () => {
    expect(STUDIO_LIGHT_ORDER[0]).toBe('studio');
    expect(STUDIO_LIGHT_MODES.studio.isDark).toBe(false);
    expect(STUDIO_LIGHT_MODES.studio.stageBg).toBe('#F4F1EA');
  });

  it('disables grid dimming in softbox and warm high-output fill modes', () => {
    expect(STUDIO_LIGHT_MODES.softbox.isDark).toBe(false);
    expect(STUDIO_LIGHT_MODES.softbox.showGrid).toBe(false);
    expect(STUDIO_LIGHT_MODES.warm.isDark).toBe(false);
    expect(STUDIO_LIGHT_MODES.warm.showGrid).toBe(false);
  });

  it('keeps darkroom mode available for brightly lit rooms', () => {
    expect(STUDIO_LIGHT_MODES.dark.isDark).toBe(true);
    expect(STUDIO_LIGHT_MODES.dark.stageBg).toBe('#161513');
    expect(STUDIO_LIGHT_ORDER).toContain('dark');
  });
});
