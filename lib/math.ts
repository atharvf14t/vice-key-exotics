export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

export const smoothstep = (t: number) => t * t * (3 - 2 * t);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const ramp = (v: number, from: number, to: number) => smoothstep(clamp((v - from) / (to - from)));

/** Opacity for overlay text tied to stage `stage` of a scroll position. */
export const near = (pos: number, stage: number) => clamp(1 - Math.abs(pos - stage) / 0.28);
