// Helpers for the page 3 scenes. Each scene is one SVG whose SMIL animations share a loop of
// `dur` seconds; times below are fractions of that loop, so every part of a scene stays in step.

type Point = [number, number | string];

const E = 0.015; // fade length, as a fraction of the loop

const t = (n: number) => +n.toFixed(4);

/** One attribute held or interpolated between [time, value] points over the loop. */
export function timeline(dur: number, points: Point[], attributeName = 'opacity') {
  const p = [...points];
  if (p[0][0] > 0) p.unshift([0, p[0][1]]);
  if (p[p.length - 1][0] < 1) p.push([1, p[p.length - 1][1]]);
  return {
    attributeName,
    dur: `${dur}s`,
    repeatCount: 'indefinite',
    values: p.map((x) => x[1]).join(';'),
    keyTimes: p.map((x) => t(x[0])).join(';'),
  };
}

/** Opacity that is `on` inside each [start, end] window and `off` outside them. */
export function shown(dur: number, windows: [number, number][], off = 0, on = 1) {
  return timeline(
    dur,
    windows
      .map(([a, b]) => [a, Math.min(b, 0.995)])
      .flatMap(([a, b]): Point[] => {
        const e = Math.min(E, (b - a) / 3); // short windows get a shorter fade
        return [[a, off], [a + e, on], [b - e, on], [b, off]];
      }),
  );
}

/** Travel along a path between `a` and `b` (end to start when `reverse`); parked outside that window. */
export function travel(dur: number, path: string, a: number, b: number, reverse = false) {
  return {
    path,
    dur: `${dur}s`,
    repeatCount: 'indefinite',
    calcMode: 'linear',
    keyPoints: reverse ? '1;1;0;0' : '0;0;1;1',
    keyTimes: `0;${t(a)};${t(b)};1`,
  };
}

/** The gentle idle bob the page 1 agents use. */
export function bob(i: number) {
  return {
    attributeName: 'transform',
    type: 'translate',
    values: '0 0;0 -2;0 0',
    dur: `${(1.5 + (i % 5) * 0.2).toFixed(1)}s`,
    repeatCount: 'indefinite',
  };
}
