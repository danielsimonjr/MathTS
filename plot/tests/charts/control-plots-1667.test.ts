/**
 * Issue #1667: control-system charts (FeedbackSector, FeedbackSectorStyle, FeedbackType,
 * NicholsGridLines, NyquistGridLines, PhaseRange, PlotLayout, PoleZeroMarkers,
 * StabilityMargins, StabilityMarginsStyle).
 *
 * The tests read the pixel coordinates back through the axis tick labels and compare them
 * with closed forms. For L = 4/(s + 1)^3: |L| = 4 (1 + w^2)^(-3/2) and arg L = -3 atan w, so
 * the phase crossover is w = sqrt(3) with L = -1/2, and the gain crossover is
 * w = sqrt(2^(4/3) - 1).
 */
import { frd, tf } from '@danielsimonjr/mathts-functions';
import { describe, expect, it } from 'vitest';
import { bodePlot, nicholsPlot, nyquistPlot, poleZeroPlot } from '../../src/index.js';

const L = tf([4], [1, 3, 3, 1]);
const WG = Math.sqrt(3);
const WP = Math.sqrt(2 ** (4 / 3) - 1);
const DEG = 180 / Math.PI;
const PM = 180 - 3 * Math.atan(WP) * DEG;
const RED = '#c0392b';
const BLUE = '#2a4d8f';

type Pt = [number, number];

/** A value as an untyped JavaScript caller passes it. */
const untyped = (v: string) => JSON.parse(JSON.stringify(v));

/** Attribute maps of all elements of one name. */
function elements(svg: string, name: string): Record<string, string>[] {
  return [...svg.matchAll(new RegExp(`<${name} ([^>]*?)/?>`, 'g'))].map((m) =>
    Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]))
  );
}

function polylines(svg: string, stroke: string, width?: string): Pt[][] {
  return elements(svg, 'polyline')
    .filter((e) => e.stroke === stroke && (width === undefined || e['stroke-width'] === width))
    .map((e) => e.points.split(' ').map((p) => p.split(',').map(Number) as Pt));
}

/** Pixel-to-data maps of the first panel, from its tick labels (size 10 text). */
function axes(svg: string, xlog = false): (p: Pt) => Pt {
  const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)]
    .filter((m) => /font-size="10"/.test(m[1]))
    .map((m) => ({
      x: Number(/x="([^"]*)"/.exec(m[1])?.[1]),
      y: Number(/ y="([^"]*)"/.exec(` ${m[1]}`)?.[1]),
      middle: m[1].includes('"middle"'),
      v: Number(m[2]),
    }));
  const fit = (q: { p: number; v: number }[]): ((p: number) => number) => {
    const [a, b] = [q[0], q[q.length - 1]];
    return (p) => a.v + ((p - a.p) * (b.v - a.v)) / (b.p - a.p);
  };
  const row = Math.min(...texts.filter((t) => t.middle).map((t) => t.y));
  const xt = texts.filter((t) => t.middle && t.y === row);
  const yt = texts.filter((t) => !t.middle && t.y < row);
  const fx = fit(xt.map((t) => ({ p: t.x, v: xlog ? Math.log10(t.v) : t.v })));
  const fy = fit(yt.map((t) => ({ p: t.y - 4, v: t.v })));
  return ([x, y]) => [xlog ? 10 ** fx(x) : fx(x), fy(y)];
}

const near = (a: Pt, b: Pt, tx: number, ty: number): void => {
  expect(Math.abs(a[0] - b[0])).toBeLessThan(tx);
  expect(Math.abs(a[1] - b[1])).toBeLessThan(ty);
};

describe('bodePlot', () => {
  it('draws the magnitude curve and the margins', () => {
    const svg = bodePlot(L, { stabilityMargins: true, plotLayout: 'magnitude' });
    const at = axes(svg, true);
    const [curve] = polylines(svg, BLUE).map((c) => c.map(at));
    expect(curve.length).toBeGreaterThan(50);
    for (const [w, m] of curve) {
      // One pixel is about 0.6 dB and 2 percent in frequency.
      expect(Math.abs(m - 20 * Math.log10(4 * (1 + w * w) ** -1.5))).toBeLessThan(0.3);
    }
    const [margin] = polylines(svg, RED).map((c) => c.map(at));
    near(margin[0], [WG, 20 * Math.log10(0.5)], 0.02, 0.1);
    near(margin[1], [WG, 0], 0.02, 0.1);
  });

  it('phaseRange wraps and breaks the phase', () => {
    const phase = (range?: [number, number]): Pt[][] => {
      const svg = bodePlot(L, {
        plotLayout: 'phase',
        stabilityMargins: true,
        ...(range ? { phaseRange: range } : {}),
      });
      const at = axes(svg, true);
      const [m] = polylines(svg, RED).map((c) => c.map(at));
      expect(Math.abs(m[0][1] - m[1][1])).toBeCloseTo(PM, 0);
      return polylines(svg, BLUE).map((c) => c.map(at));
    };
    const free = phase();
    expect(free.length).toBe(1);
    expect(free[0][free[0].length - 1][1]).toBeLessThan(-260);
    const wrapped = phase([-180, 180]);
    expect(wrapped.length).toBe(2);
    for (const [w, p] of wrapped.flat()) {
      const want = -3 * Math.atan(w) * DEG;
      expect(Math.abs(p - (want < -180 ? want + 360 : want))).toBeLessThan(1);
    }
    expect(() => bodePlot(L, { phaseRange: [0, 100] })).toThrow(RangeError);
  });

  it('plotLayout arranges the panels', () => {
    const size = (s: string): number[] => {
      return (/viewBox="0 0 ([^"]*)"/.exec(s)?.[1] ?? '').split(' ').map(Number);
    };
    const both = bodePlot(L);
    expect(both).toContain('Magnitude (dB)');
    expect(both).toContain('Phase (deg)');
    const side = size(bodePlot(L, { plotLayout: 'horizontalGrid' }));
    expect(side[0]).toBeGreaterThan(size(both)[0]);
    const list = bodePlot(L, { plotLayout: 'list' });
    expect(list.length).toBe(2);
    expect(list[0]).toContain('Magnitude (dB)');
    expect(list[0]).not.toContain('Phase (deg)');
    expect(list[1]).toContain('Phase (deg)');
    expect(() => bodePlot(L, { plotLayout: untyped('circle') })).toThrow(RangeError);
  });

  it('plots measured data and emits TikZ', () => {
    const data = frd([1, 0.5, 0.1], [0.1, 1, 10]);
    expect(polylines(bodePlot(data), BLUE).length).toBe(2);
    expect(() => bodePlot(data, { stabilityMargins: true })).toThrow(TypeError);
    expect(bodePlot(L, { format: 'tikz' })).toContain('\\begin{tikzpicture}');
  });
});

describe('nyquistPlot', () => {
  it('feedbackType moves the critical point and the margins', () => {
    const cross = (type: 'negative' | 'positive' | 'none'): Pt | undefined => {
      const svg = nyquistPlot(L, { feedbackType: type });
      const mark = elements(svg, 'line').find((e) => e['stroke-width'] === '2');
      if (mark === undefined) return undefined;
      return axes(svg)([(+mark.x1 + +mark.x2) / 2, (+mark.y1 + +mark.y2) / 2]);
    };
    near(cross('negative') as Pt, [-1, 0], 0.02, 0.02);
    near(cross('positive') as Pt, [1, 0], 0.02, 0.02);
    expect(cross('none')).toBeUndefined();
    const svg = nyquistPlot(L, { stabilityMargins: true });
    const dots = elements(svg, 'circle').map((e) => axes(svg)([+e.cx, +e.cy]));
    expect(dots.length).toBe(2);
    const gain = dots.find((p) => Math.abs(p[1]) < 0.02) as Pt;
    const phase = dots.find((p) => Math.abs(p[1]) >= 0.02) as Pt;
    near(gain, [-0.5, 0], 0.02, 0.02);
    near(phase, [-Math.cos(PM / DEG), -Math.sin(PM / DEG)], 0.02, 0.02);
    expect(() => nyquistPlot(L, { feedbackType: untyped('both') })).toThrow(RangeError);
  });

  it('nyquistGridLines are M circles', () => {
    const svg = nyquistPlot(L, { nyquistGridLines: { magnitudes: [6], phases: [] } });
    const at = axes(svg);
    const pts = polylines(svg, '#5a5a72').flat().map(at);
    expect(pts.length).toBeGreaterThan(20);
    const M = 10 ** (6 / 20);
    for (const [x, y] of pts) {
      const t = Math.hypot(x, y) / Math.hypot(1 + x, y);
      expect(Math.abs(t / M - 1)).toBeLessThan(0.05);
    }
    expect(svg).toContain('>6 dB<');
    expect(nyquistPlot(L)).not.toContain(' dB<');
  });

  it('feedbackSector and feedbackSectorStyle', () => {
    const svg = nyquistPlot(L, {
      feedbackSector: [0.2, 0.8],
      feedbackSectorStyle: { fill: '#00ff0044', stroke: '#112233' },
    });
    const [poly] = elements(svg, 'polygon');
    expect(poly.fill).toBe('#00ff0044');
    const at = axes(svg);
    // Disk with the diameter [-1/0.2, -1/0.8].
    for (const [x, y] of polylines(svg, '#112233').flat().map(at)) {
      expect(Math.abs(Math.hypot(x + 3.125, y) - 1.875)).toBeLessThan(0.03);
    }
    expect(elements(nyquistPlot(L, { feedbackSector: [0, 0.5] }), 'polygon').length).toBe(1);
    expect(() => nyquistPlot(L, { feedbackSector: [1, 0] })).toThrow(RangeError);
  });

  it('stabilityMarginsStyle', () => {
    const svg = nyquistPlot(L, {
      stabilityMargins: true,
      stabilityMarginsStyle: { color: '#123456', lineWidth: 5 },
    });
    expect(polylines(svg, '#123456', '5').length).toBe(2);
    expect(polylines(svg, RED).length).toBe(0);
  });
});

describe('nicholsPlot', () => {
  it('draws the curve, the margins and the chart lines', () => {
    const svg = nicholsPlot(L, {
      stabilityMargins: true,
      nicholsGridLines: { magnitudes: [3], phases: [-90] },
    });
    const at = axes(svg);
    for (const [p, m] of polylines(svg, BLUE).flat().map(at)) {
      const w = Math.tan(-p / 3 / DEG);
      if (w < 10) {
        expect(Math.abs(m - 20 * Math.log10(4 * (1 + w * w) ** -1.5))).toBeLessThan(1);
      }
    }
    const dots = elements(svg, 'circle').map((e) => at([+e.cx, +e.cy]));
    expect(dots.length).toBe(2);
    expect(dots.some((d) => Math.hypot(d[0] + 180, d[1] - 20 * Math.log10(0.5)) < 0.5)).toBe(true);
    expect(dots.some((d) => Math.hypot(d[0] + 180 - PM, d[1]) < 0.5)).toBe(true);
    // |T| = 3 dB on the closed contour around the critical point.
    const loops = polylines(svg, '#5a5a72').map((c) => c.map(at));
    const loop = loops.find((c) => c.every((q) => Math.abs(q[0] + 180) < 60 && q[1] > -10));
    for (const [p, m] of loop ?? []) {
      const r = 10 ** (m / 20);
      const [x, y] = [r * Math.cos(p / DEG), r * Math.sin(p / DEG)];
      const t = Math.hypot(x, y) / Math.hypot(1 + x, y);
      expect(Math.abs(20 * Math.log10(t) - 3)).toBeLessThan(0.3);
    }
    expect(loop?.length).toBeGreaterThan(20);
  });

  it('phaseRange, and labels that stay in the panel', () => {
    const svg = nicholsPlot(L, { phaseRange: [-360, 0], nicholsGridLines: true });
    const labels = [...svg.matchAll(/<text ([^>]*font-size="9"[^>]*)>([^<]*)</g)].map((m) => ({
      x: Number(/x="([^"]*)"/.exec(m[1])?.[1]),
      s: m[2],
    }));
    expect(labels.length).toBeGreaterThan(8);
    expect(new Set(labels.map((l) => l.s)).size).toBe(labels.length);
    for (const l of labels) expect(l.x + 5.4 * l.s.length).toBeLessThanOrEqual(502.01);
    const at = axes(svg);
    for (const [p] of polylines(svg, BLUE).flat().map(at)) {
      expect(p).toBeGreaterThan(-361);
      expect(p).toBeLessThan(1);
    }
    expect(() => nicholsPlot(L, { phaseRange: [0, 90] })).toThrow(RangeError);
  });
});

describe('poleZeroPlot', () => {
  const G = tf([1, 3], [1, 2, 5]); // zero -3, poles -1 +- 2i
  it('places the markers', () => {
    const svg = poleZeroPlot(G);
    const at = axes(svg);
    const [ring] = elements(svg, 'circle');
    near(at([+ring.cx, +ring.cy]), [-3, 0], 0.02, 0.02);
    const strokes = elements(svg, 'line').filter((e) => e['stroke-width'] === '2');
    expect(strokes.length).toBe(4);
    const first = strokes[0];
    const p = at([(+first.x1 + +first.x2) / 2, (+first.y1 + +first.y2) / 2]);
    near([p[0], Math.abs(p[1])], [-1, 2], 0.02, 0.02);
  });

  it('poleZeroMarkers and poleZeroColors', () => {
    const svg = poleZeroPlot(G, {
      poleZeroMarkers: ['dot', 'none'],
      poleZeroColors: ['#abcdef', '#000000'],
    });
    const c = elements(svg, 'circle');
    expect(c.map((e) => e.fill)).toEqual(['#abcdef', '#abcdef']);
    expect(elements(poleZeroPlot(G, { poleZeroMarkers: 'ring' }), 'circle').length).toBe(3);
    expect(() => poleZeroPlot(G, { poleZeroMarkers: untyped('star') })).toThrow(RangeError);
    // The unit circle bounds the stable region in discrete time.
    const z = poleZeroPlot(tf([1], [1, -0.5], { dt: 1 }));
    const at = axes(z);
    const circle = polylines(z, '#5a5a72').flat().map(at);
    expect(circle.length).toBeGreaterThan(50);
    for (const [x, y] of circle) expect(Math.hypot(x, y)).toBeCloseTo(1, 1);
  });
});
