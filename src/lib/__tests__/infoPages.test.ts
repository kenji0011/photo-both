import { describe, expect, it } from 'vitest';
import { CHANGELOG_ENTRIES } from '../changelog';
import { FILM_FILTERS } from '../filters';
import { PAPER_FINISHES } from '../finishes';
import {
  CONTACT_REASONS,
  FILM_PAIRING_RECIPES,
  FOOTER_LINK_GROUPS,
  HOW_TO_STEPS,
  INFO_PAGES,
  INFO_PAGE_ORDER,
  OUR_STORY_CHAPTERS,
  PRIVACY_SECTIONS,
  STUDIO_CONTACT_EMAIL,
  STUDIO_TIPS,
  TERMS_SECTIONS,
  getInfoPageHash,
  parseInfoPageHash,
} from '../infoPages';

describe('footer editorial info pages', () => {
  it('registers all 7 requested footer destinations cleanly across 3 groups', () => {
    expect(INFO_PAGE_ORDER).toEqual([
      'tips',
      'how-to-guide',
      'whats-new',
      'our-story',
      'contact',
      'privacy',
      'terms',
    ]);
    expect(FOOTER_LINK_GROUPS.flatMap((g) => g.pages)).toEqual(INFO_PAGE_ORDER);
    expect(STUDIO_CONTACT_EMAIL).toBe('keangabriel101@gmail.com');
  });

  it('round-trips hash URLs and ignores non-info landing anchors', () => {
    for (const id of INFO_PAGE_ORDER) {
      const hash = getInfoPageHash(id);
      expect(hash).toBe(`#/${id}`);
      expect(parseInfoPageHash(hash)).toBe(id);
      expect(parseInfoPageHash(`#${id}`)).toBe(id);
      expect(parseInfoPageHash(`#/${id.toUpperCase()}`)).toBe(id);
    }

    expect(parseInfoPageHash('')).toBeNull();
    expect(parseInfoPageHash('#story')).toBeNull();
    expect(parseInfoPageHash('#ritual')).toBeNull();
    expect(parseInfoPageHash('#/unknown-route')).toBeNull();
  });

  it('has complete content and valid film/cardstock pairing references', () => {
    expect(STUDIO_TIPS.length).toBeGreaterThanOrEqual(6);
    expect(HOW_TO_STEPS.length).toBe(5);
    expect(OUR_STORY_CHAPTERS.length).toBeGreaterThanOrEqual(3);
    expect(CONTACT_REASONS.length).toBe(4);
    expect(PRIVACY_SECTIONS.length).toBeGreaterThanOrEqual(5);
    expect(TERMS_SECTIONS.length).toBeGreaterThanOrEqual(6);

    for (const recipe of FILM_PAIRING_RECIPES) {
      expect(FILM_FILTERS[recipe.filterId]).toBeDefined();
      expect(PAPER_FINISHES[recipe.finishId]).toBeDefined();
    }

    for (const id of INFO_PAGE_ORDER) {
      expect(INFO_PAGES[id].subtitle.length).toBeGreaterThan(20);
    }

    expect(CHANGELOG_ENTRIES.length).toBeGreaterThanOrEqual(3);
    for (const entry of CHANGELOG_ENTRIES) {
      expect(entry.version.length).toBeGreaterThan(0);
      expect(entry.title.length).toBeGreaterThan(0);
      expect(entry.highlights.length).toBeGreaterThan(0);
    }
  });
});
