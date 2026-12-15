import { describe, it, expect } from 'vitest';
import { fitTextScale } from './stageFit';

// Numbers mirror ThreeCanvas: text plane z=-1.4; portrait camera z=9.2/fov40,
// landscape camera z=8.4/fov35; longest sampled line is ~6.6 world units wide.
const LONG_TEXT_WIDTH = 6.6;

describe('fitTextScale', () => {
  it('keeps the authored size on a wide desktop stage', () => {
    const scale = fitTextScale({
      worldWidth: LONG_TEXT_WIDTH,
      distance: 9.8,
      fovDeg: 35,
      aspect: 16 / 9,
    });
    expect(scale).toBe(1);
  });

  it('shrinks a long line on a 390px portrait phone instead of clipping it', () => {
    const scale = fitTextScale({
      worldWidth: LONG_TEXT_WIDTH,
      distance: 10.6,
      fovDeg: 40,
      aspect: 390 / 844,
    });
    // Visible width at the text plane is ~3.6 units; 92% margin ≈ 3.3,
    // so the 6.6-unit line needs roughly half scale.
    expect(scale).toBeGreaterThan(0.35);
    expect(scale).toBeLessThan(0.6);

    const fittedWidth = LONG_TEXT_WIDTH * scale;
    const visibleWidth = 2 * 10.6 * Math.tan((20 * Math.PI) / 180) * (390 / 844);
    expect(fittedWidth).toBeLessThanOrEqual(visibleWidth * 0.92 + 1e-9);
  });

  it('does not upscale short text beyond maxScale', () => {
    const scale = fitTextScale({
      worldWidth: 1.2,
      distance: 10.6,
      fovDeg: 40,
      aspect: 390 / 844,
    });
    expect(scale).toBe(1);
  });

  it('returns 1 for invalid inputs rather than collapsing the text', () => {
    expect(
      fitTextScale({ worldWidth: 0, distance: 10, fovDeg: 40, aspect: 0.5 })
    ).toBe(1);
    expect(
      fitTextScale({ worldWidth: 6, distance: -1, fovDeg: 40, aspect: 0.5 })
    ).toBe(1);
    expect(
      fitTextScale({ worldWidth: 6, distance: 10, fovDeg: 0, aspect: 0.5 })
    ).toBe(1);
  });
});
