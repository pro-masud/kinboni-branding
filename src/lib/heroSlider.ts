export interface SlideTransitionState {
  activeIndex: number;
  orbitStep: number;
  direction: 1 | -1;
}

/**
 * Computes next slide index, horizontal glide direction (1 = right-to-left forward,
 * -1 = left-to-right backward), and monotonic orbitStep so the radial progress dot
 * glides clockwise along the circular arc even when looping from the last slide back to slide 1.
 */
export function advanceSlideState(
  current: SlideTransitionState,
  targetIndex: number,
  totalSlides: number,
  forcedDirection?: 1 | -1
): SlideTransitionState {
  if (totalSlides <= 1) {
    return { activeIndex: 0, orbitStep: 0, direction: 1 };
  }

  const normalizedTarget = ((targetIndex % totalSlides) + totalSlides) % totalSlides;
  if (normalizedTarget === current.activeIndex && !forcedDirection) {
    return current;
  }

  const forwardDist = (normalizedTarget - current.activeIndex + totalSlides) % totalSlides;
  const backwardDist = (current.activeIndex - normalizedTarget + totalSlides) % totalSlides;

  let direction: 1 | -1;
  let stepDelta: number;

  if (forcedDirection === 1) {
    direction = 1;
    stepDelta = forwardDist === 0 ? totalSlides : forwardDist;
  } else if (forcedDirection === -1) {
    direction = -1;
    stepDelta = -(backwardDist === 0 ? totalSlides : backwardDist);
  } else if (forwardDist <= backwardDist) {
    direction = 1;
    stepDelta = forwardDist;
  } else {
    direction = -1;
    stepDelta = -backwardDist;
  }

  return {
    activeIndex: normalizedTarget,
    orbitStep: current.orbitStep + stepDelta,
    direction,
  };
}

/**
 * Converts monotonic orbitStep to degrees along the circular backdrop edge.
 * Starts at -38deg (upper-right arc) so slide 1 begins prominently in view.
 */
export function getOrbitAngleDegrees(orbitStep: number, totalSlides: number, startAngle = -38): number {
  if (totalSlides <= 1) return startAngle;
  return startAngle + orbitStep * (360 / totalSlides);
}

/**
 * Formats 0-based index into "01" (EN) or "০১" (BN).
 */
export function formatSlideCounter(index: number, lang: 'en' | 'bn'): string {
  const padded = String(index + 1).padStart(2, '0');
  if (lang === 'en') return padded;
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return padded.replace(/\d/g, (d) => bnDigits[Number(d)] || d);
}
