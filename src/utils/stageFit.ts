/**
 * Aspect-aware fit scale for the drone-formed welcome text.
 *
 * The text is sampled onto a fixed-width canvas and mapped to world units, so
 * its width is nearly constant (up to ~6.6 units) regardless of the screen.
 * On portrait phones the camera frustum becomes very narrow and long lines get
 * clipped. This pure helper computes the scale that fits a world-space element
 * inside a fraction of the visible width at its depth.
 */
export interface TextFitInput {
  /** Actual world width of the formed text at scale 1. */
  worldWidth: number;
  /** Camera distance to the text plane. */
  distance: number;
  /** Camera vertical field of view in degrees. */
  fovDeg: number;
  /** camera.aspect (width / height). */
  aspect: number;
  /** Fraction of visible width the text may occupy (0–1). Default 0.92. */
  margin?: number;
  /** Never scale above this; desktop keeps the authored size. Default 1. */
  maxScale?: number;
}

export function fitTextScale({
  worldWidth,
  distance,
  fovDeg,
  aspect,
  margin = 0.92,
  maxScale = 1,
}: TextFitInput): number {
  if (
    !Number.isFinite(worldWidth) ||
    worldWidth <= 0 ||
    !Number.isFinite(distance) ||
    distance <= 0 ||
    !Number.isFinite(fovDeg) ||
    fovDeg <= 0 ||
    !Number.isFinite(aspect) ||
    aspect <= 0
  ) {
    return 1;
  }

  // Visible height at the text plane: 2 * d * tan(fov/2); width = h * aspect.
  const halfHeight = distance * Math.tan(((fovDeg / 2) * Math.PI) / 180);
  const visibleWidth = 2 * halfHeight * aspect;
  const targetWidth = visibleWidth * margin;

  if (targetWidth >= worldWidth * maxScale) return maxScale;
  return targetWidth / worldWidth;
}
