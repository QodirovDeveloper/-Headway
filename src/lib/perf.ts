// Glass is drawn plain everywhere: tint, rim and shadow, but no SVG refraction,
// text halos or looping animations. The refraction (an SVG filter in `backdrop-filter`)
// made scrolling stutter, even on fast PCs, so it is switched off for good.
// To bring it back, make `lite` false (Glass/GlassText still support it).
import { useSyncExternalStore } from 'react';

const lite = true;

if (typeof document !== 'undefined') document.documentElement.classList.add('lite');
try {
  localStorage.removeItem('hw.lite'); // old per-device choice (?lite=0/1) no longer used
} catch {
  /* storage blocked */
}

const subscribe = () => () => {};

/** true → draw glass without the SVG refraction. */
export const useLite = () => useSyncExternalStore(subscribe, () => lite, () => lite);

/** Full glass (refraction) is on. */
export const useRefract = () => !useLite();
