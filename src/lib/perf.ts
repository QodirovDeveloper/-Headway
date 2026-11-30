// Lite mode: plain glass (no SVG refraction, no text halos, no looping animations)
// for weak devices such as the classroom's Android board.
//
// Refraction is an SVG filter in `backdrop-filter`: the browser re-runs it for every
// glass pane on every frame that something behind it moves (scrolling, the seek bar…).
// Fast phones and PCs keep up; cheap Android boards drop to a few frames a second.
//
// How it is decided, first match wins:
//   1. `?lite=1` / `?lite=0` in the address — saved, so it sticks on that device;
//   2. a choice saved earlier (by 1. or by the frame check below);
//   3. no refraction support (non-Chromium) → lite styles are not needed, glass is plain anyway;
//   4. Android boards / tablets (no "Mobile" in the user agent), or ≤ 4 CPU cores / ≤ 4 GB RAM → lite;
//   5. otherwise full glass, and the first scrolls are timed: if they run under ~35 fps,
//      the device switches to lite and remembers it.
import { useSyncExternalStore } from 'react';
import { canRefract } from './glass';

const KEY = 'hw.lite';

let chosen = false; // the device has a saved choice: the frame check leaves it alone

function decide(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const q = new URLSearchParams(location.search).get('lite');
    if (q === '1' || q === '0') localStorage.setItem(KEY, q);
    const saved = localStorage.getItem(KEY);
    chosen = saved === '1' || saved === '0';
    if (chosen) return saved === '1';
  } catch {
    /* storage blocked — decide from the device below */
  }
  if (!canRefract) return true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const ua = navigator.userAgent;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return true; // boards, TVs, tablets
  if (cores <= 4 || memory <= 4) return true;
  return false;
}

let lite = decide();
const listeners = new Set<() => void>();

function apply() {
  document.documentElement.classList.toggle('lite', lite);
}
if (typeof document !== 'undefined') apply();

export function setLite(on: boolean, remember = true) {
  if (remember) {
    try {
      localStorage.setItem(KEY, on ? '1' : '0');
    } catch {
      /* ignore */
    }
  }
  if (on === lite) return;
  lite = on;
  apply();
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** true → draw glass without the SVG refraction. */
export const useLite = () => useSyncExternalStore(subscribe, () => lite, () => true);

/** Full glass (refraction) is on. */
export const useRefract = () => !useLite();

// Frame check: time the frames while the user scrolls (only then does the glass have
// to be redrawn). After ~60 scroll frames, a slow average switches lite on for good.
if (typeof window !== 'undefined' && !lite && !chosen) {
  let samples: number[] = [];
  let last = 0;
  let raf = 0;
  let idle = 0;
  const tick = (t: number) => {
    if (last) samples.push(t - last);
    last = t;
    raf = requestAnimationFrame(tick);
  };
  const stopTicking = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(tick);
    window.clearTimeout(idle);
    idle = window.setTimeout(stopTicking, 150);
    if (samples.length < 60) return;
    const sorted = samples.slice(2).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    window.removeEventListener('scroll', onScroll);
    stopTicking();
    samples = [];
    if (median > 28) setLite(true);
  };
  // Give the first page time to settle before judging.
  window.setTimeout(() => window.addEventListener('scroll', onScroll, { passive: true }), 3000);
}
