/**
 * Control-system charts: Bode, Nyquist, Nichols and pole-zero plots with the options of the
 * Mathematica plots (feedback type, sectors, stability margins, chart grids, phase range,
 * layout and pole-zero markers).
 *
 * @packageDocumentation
 */

import {
  type ComplexPoint,
  type FeedbackType,
  type FrequencyCurveInput,
  type LtiModelInput,
  DelayStateSpaceModel,
  type SectorBounds,
  type StabilityMarginMarker,
  feedbackSector,
  isLtiModel,
  nichols,
  nicholsGridLines,
  nyquist,
  nyquistGridLines,
  pole,
  stabilityMargins,
  zero,
} from '@danielsimonjr/mathts-functions';
import { emit } from '../render/emit.js';
import type { Prim, Scene } from '../render/scene.js';
import type { PlotOptions } from '../render/types.js';
import {
  type PanelCurve,
  type PanelMarker,
  type PanelSpec,
  panelPrims,
  themeOf,
} from './chart-panels.js';

/** Style of a line or marker layer. */
export interface ControlLayerStyle {
  /** Color (CSS hex, or a TikZ color name). */
  color?: string;
  /** Line width in pixels. */
  lineWidth?: number;
}

/** Fill color of the critical region of a feedback sector. */
export interface FeedbackSectorStyle {
  /** Fill color (default a light red; an 8-digit hex color gives transparency). */
  fill?: string;
  /** Color of the boundary (default red). */
  stroke?: string;
}

/** Choice of chart grid lines: automatic, none, or explicit closed-loop levels. */
export type ChartGridChoice =
  | boolean
  | {
      /** Closed-loop magnitudes in dB. */
      magnitudes?: readonly number[];
      /** Closed-loop phases in degrees. */
      phases?: readonly number[];
    };

/** Arrangement of the two panels of a Bode plot. */
export type BodePlotLayout = 'verticalGrid' | 'horizontalGrid' | 'list' | 'magnitude' | 'phase';

/** Options shared by the frequency-response plots. */
export interface FrequencyPlotOptions extends PlotOptions {
  /** Frequencies in rad/s (default: automatic grid). */
  w?: readonly number[];
  /** Zero-based output of a MIMO system (default 0). */
  output?: number;
  /** Zero-based input of a MIMO system (default 0). */
  input?: number;
  /**
   * Loop closed around the system (default `'negative'`). It sets the critical point (`-1`,
   * or `+1` for `'positive'`) and the margins; `'none'` draws the response alone.
   */
  feedbackType?: FeedbackType;
  /** Draw the stability margins (default `false`). */
  stabilityMargins?: boolean;
  /** Style of the margins. */
  stabilityMarginsStyle?: ControlLayerStyle;
}

/** Options of {@link bodePlot}. */
export interface BodePlotOptions extends FrequencyPlotOptions {
  /** Interval `[lo, hi)` of 360 degrees for wrapped phases; default: continuous phase. */
  phaseRange?: readonly [number, number];
  /** Panels (default `'verticalGrid'`); `'list'` returns the two plots separately. */
  plotLayout?: BodePlotLayout;
}

/** Options of {@link nyquistPlot}. */
export interface NyquistPlotOptions extends FrequencyPlotOptions {
  /** Contours of the closed-loop magnitude (default `false`). */
  nyquistGridLines?: ChartGridChoice;
  /** Sector `[k1, k2]` of a feedback nonlinearity: draws the critical region. */
  feedbackSector?: SectorBounds;
  /** Style of the critical region. */
  feedbackSectorStyle?: FeedbackSectorStyle;
  /** Half width of the plotted region around the critical point (default: automatic). */
  span?: number;
}

/** Options of {@link nicholsPlot}. */
export interface NicholsPlotOptions extends FrequencyPlotOptions {
  /** Contours of the closed-loop magnitude and phase (default `false`). */
  nicholsGridLines?: ChartGridChoice;
  /** Interval `[lo, hi)` of 360 degrees for wrapped phases; default: continuous phase. */
  phaseRange?: readonly [number, number];
}

/** Marker shape of poles and zeros. */
export type PoleZeroMarker = 'cross' | 'ring' | 'dot' | 'none';

/** Options of {@link poleZeroPlot}. */
export interface PoleZeroPlotOptions extends PlotOptions {
  /** Shapes `[poles, zeros]` (default `['cross', 'ring']`), or one shape for both. */
  poleZeroMarkers?: PoleZeroMarker | readonly [PoleZeroMarker, PoleZeroMarker];
  /** Colors of the poles and the zeros. */
  poleZeroColors?: readonly [string, string];
}

const FEEDBACK_TYPES: readonly FeedbackType[] = ['negative', 'positive', 'none'];
const LAYOUTS: readonly BodePlotLayout[] = [
  'verticalGrid',
  'horizontalGrid',
  'list',
  'magnitude',
  'phase',
];
const MARKERS: readonly PoleZeroMarker[] = ['cross', 'ring', 'dot', 'none'];

function oneOf<T extends string>(
  value: T | undefined,
  all: readonly T[],
  dflt: T,
  what: string
): T {
  const v = value ?? dflt;
  if (!all.includes(v)) {
    throw new RangeError(`${what} must be one of ${all.join(', ')}, got ${String(value)}`);
  }
  return v;
}

/** Padded domain of finite values, at least `minSpan` wide. */
function domainOf(values: readonly number[], minSpan: number): [number, number] {
  const v = values.filter(Number.isFinite);
  const lo = v.length > 0 ? Math.min(...v) : 0;
  const hi = v.length > 0 ? Math.max(...v) : 1;
  const pad = Math.max(0.05 * (hi - lo), (minSpan - (hi - lo)) / 2);
  return [lo - pad, hi + pad];
}

/** Move phases into `[lo, hi)`; the breaks become NaN gaps for the curve. */
function wrapPhase(
  x: readonly number[],
  phase: readonly number[],
  range: readonly [number, number] | undefined,
  name: string
): { x: number[]; phase: number[] } {
  if (range === undefined) return { x: [...x], phase: [...phase] };
  const [lo, hi] = Array.isArray(range) ? range : [NaN, NaN];
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || Math.abs(hi - lo - 360) > 1e-9) {
    throw new RangeError(`${name}: phaseRange must be an interval [lo, hi] of 360 degrees`);
  }
  const wrapped = phase.map((p) => p - 360 * Math.floor((p - lo) / 360));
  const outX: number[] = [];
  const outP: number[] = [];
  wrapped.forEach((p, i) => {
    if (i > 0 && Math.abs(p - wrapped[i - 1]) > 180) {
      outX.push(NaN);
      outP.push(NaN);
    }
    outX.push(x[i]);
    outP.push(p);
  });
  return { x: outX, phase: outP };
}

/** Margins of a rational model; frequency-response data and other models have none here. */
function marginMarkers(
  sys: FrequencyCurveInput,
  options: FrequencyPlotOptions,
  type: FeedbackType,
  name: string
): StabilityMarginMarker[] {
  if (!options.stabilityMargins || type === 'none') return [];
  return stabilityMargins(sys instanceof DelayStateSpaceModel ? sys : asLti(sys, name), {
    feedbackType: type,
  });
}

function asLti(sys: FrequencyCurveInput, name: string): LtiModelInput {
  if (isLtiModel(sys) || Array.isArray(sys)) return sys as LtiModelInput;
  throw new TypeError(`${name}: margins and sectors need a transfer function or state-space model`);
}

const db = (m: number): number => 20 * Math.log10(m);
const deg = (r: number): number => (r * 180) / Math.PI;

interface PlacedPanel {
  spec: PanelSpec;
  box: [number, number, number, number];
}

function render(panels: readonly PlacedPanel[], opts: PlotOptions, size: [number, number]): string {
  const theme = themeOf(opts.theme);
  const [width, height] = size;
  const prims: Prim[] = panels.flatMap((p) => panelPrims(p.spec, p.box, theme));
  if (opts.title) {
    prims.push({
      k: 'text',
      x: width / 2,
      y: 18,
      s: opts.title,
      fill: theme.fg,
      anchor: 'middle',
      size: 14,
    });
  }
  const scene: Scene = { width, height, bg: theme.bg, prims };
  return emit(scene, opts);
}

const LEFT = 66;
const RIGHT = 18;
const TOP = 32;
const BOTTOM = 44;

/** One panel over the whole canvas. */
function single(spec: PanelSpec, opts: PlotOptions, w = 520, h = 320): string {
  const width = opts.width ?? w;
  const height = opts.height ?? h;
  return render([{ spec, box: [LEFT, TOP, width - RIGHT, height - BOTTOM] }], opts, [
    width,
    height,
  ]);
}

/**
 * Bode plot of a system (Mathematica `BodePlot`, MATLAB `bode` without outputs).
 *
 * @param sys - LTI, delay, descriptor or frequency-response model
 * @param options - Frequencies, channel, `feedbackType`, `stabilityMargins`, `phaseRange`,
 *   `plotLayout` and the options of every plot
 * @returns SVG or TikZ; `plotLayout: 'list'` returns `[magnitude, phase]`
 *
 * @example
 * bodePlot(tf([1], [1, 1, 0]), { stabilityMargins: true, phaseRange: [-360, 0] });
 */
export function bodePlot(
  sys: FrequencyCurveInput,
  options: BodePlotOptions & { plotLayout: 'list' }
): [string, string];
export function bodePlot(sys: FrequencyCurveInput, options?: BodePlotOptions): string;
export function bodePlot(
  sys: FrequencyCurveInput,
  options: BodePlotOptions = {}
): string | [string, string] {
  const name = 'bodePlot';
  const layout = oneOf(options.plotLayout, LAYOUTS, 'verticalGrid', `${name}: plotLayout`);
  const type = oneOf(options.feedbackType, FEEDBACK_TYPES, 'negative', `${name}: feedbackType`);
  const theme = themeOf(options.theme);
  const stroke = (options.palette ?? theme.series)[0];
  const { w, mag, phase } = nichols(sys, options.w, options);
  const keep = w.map((_, i) => i).filter((i) => w[i] > 0);
  const ws = keep.map((i) => w[i]);
  if (ws.length < 2)
    throw new RangeError(`${name}: at least two positive frequencies are required`);
  const xdom: [number, number] = [Math.min(...ws), Math.max(...ws)];
  const wrapped = wrapPhase(
    ws,
    keep.map((i) => phase[i]),
    options.phaseRange,
    name
  );
  const mags = keep.map((i) => mag[i]);
  const markers = marginMarkers(sys, options, type, name);
  const style = options.stabilityMarginsStyle ?? {};
  const color = style.color ?? theme.series[1];
  const lw = style.lineWidth ?? 2;
  // Critical phases: odd multiples of 180 degrees, or multiples of 360 with positive feedback.
  const nearest = (p: number): number =>
    type === 'positive' ? 360 * Math.round(p / 360) : 360 * Math.round((p - 180) / 360) + 180;
  const phaseAt = (f: number): number => {
    const p = nichols(sys, [f], options).phase[0];
    // The curve is unwrapped from its first frequency; take the branch closest to it.
    let best = 0;
    ws.forEach((v, i) => {
      if (Math.abs(Math.log(v / f)) < Math.abs(Math.log(ws[best] / f))) best = i;
    });
    const near = phase[keep[best]];
    const onCurve = p + 360 * Math.round((near - p) / 360);
    return wrapPhase([f], [onCurve], options.phaseRange, name).phase[0];
  };
  const segments = (kind: 'gain' | 'phase'): PanelCurve[] =>
    markers
      .filter((m) => m.kind === kind)
      .map((m) => {
        const f = m.frequency;
        if (kind === 'gain') return { x: [f, f], y: [-db(m.margin), 0], stroke: color, w: lw };
        const p = phaseAt(f);
        return { x: [f, f], y: [p, nearest(p)], stroke: color, w: lw };
      });
  const line = (x: readonly number[], y: readonly number[]): PanelCurve => ({ x, y, stroke, w: 2 });
  const gains = segments('gain');
  const phases = segments('phase');
  const magnitude: PanelSpec = {
    xdom,
    xlog: true,
    ydom: domainOf([...mags, ...gains.flatMap((s) => s.y)], 2),
    yLabel: 'Magnitude (dB)',
    curves: [line(ws, mags), ...gains],
  };
  const angle: PanelSpec = {
    xdom,
    xlog: true,
    ydom: domainOf([...wrapped.phase, ...phases.flatMap((s) => s.y)], 10),
    yLabel: 'Phase (deg)',
    curves: [line(wrapped.x, wrapped.phase), ...phases],
  };
  const xLabel = options.xLabel ?? 'Frequency (rad/s)';
  if (layout === 'magnitude') return single({ ...magnitude, xLabel }, options);
  if (layout === 'phase') return single({ ...angle, xLabel }, options);
  if (layout === 'list') {
    return [single({ ...magnitude, xLabel }, options), single({ ...angle, xLabel }, options)];
  }
  if (layout === 'horizontalGrid') {
    const width = options.width ?? 900;
    const height = options.height ?? 320;
    const half = width / 2;
    return render(
      [
        { spec: { ...magnitude, xLabel }, box: [LEFT, TOP, half - RIGHT, height - BOTTOM] },
        { spec: { ...angle, xLabel }, box: [half + LEFT, TOP, width - RIGHT, height - BOTTOM] },
      ],
      options,
      [width, height]
    );
  }
  const width = options.width ?? 520;
  const height = options.height ?? 480;
  const inner = (height - TOP - BOTTOM - 28) / 2;
  return render(
    [
      { spec: magnitude, box: [LEFT, TOP, width - RIGHT, TOP + inner] },
      {
        spec: { ...angle, xLabel },
        box: [LEFT, height - BOTTOM - inner, width - RIGHT, height - BOTTOM],
      },
    ],
    options,
    [width, height]
  );
}

function gridSpec(
  choice: ChartGridChoice | undefined
): { magnitudes?: readonly number[]; phases?: readonly number[] } | undefined {
  if (choice === undefined || choice === false) return undefined;
  return choice === true ? {} : choice;
}

/** Points of a circle, counterclockwise. */
const circlePoints = (cx: number, r: number, n = 181): [number, number][] =>
  Array.from({ length: n }, (_, k): [number, number] => {
    const a = (2 * Math.PI * k) / (n - 1);
    return [cx + r * Math.cos(a), r * Math.sin(a)];
  });

/**
 * Nyquist plot of a system (Mathematica `NyquistPlot`, MATLAB `nyquist` without outputs).
 *
 * The curve covers positive and negative frequencies. Large values near a pole on the
 * imaginary axis are cut at the edge of the plot.
 *
 * @param sys - LTI, delay, descriptor or frequency-response model
 * @param options - Frequencies, channel, `feedbackType`, `stabilityMargins`,
 *   `nyquistGridLines`, `feedbackSector`, `feedbackSectorStyle`, `span` and the options of
 *   every plot
 * @returns SVG or TikZ
 *
 * @example
 * nyquistPlot(tf([4], [1, 3, 3, 1]), { stabilityMargins: true, nyquistGridLines: true });
 */
export function nyquistPlot(sys: FrequencyCurveInput, options: NyquistPlotOptions = {}): string {
  const name = 'nyquistPlot';
  const type = oneOf(options.feedbackType, FEEDBACK_TYPES, 'negative', `${name}: feedbackType`);
  const theme = themeOf(options.theme);
  const stroke = (options.palette ?? theme.series)[0];
  const { re, im } = nyquist(sys, options.w, options);
  const critical = type === 'none' ? undefined : type === 'positive' ? 1 : -1;
  const markers = marginMarkers(sys, options, type, name);
  const center = critical ?? 0;
  const radii = re.map((v, i) => Math.hypot(v - center, im[i])).filter(Number.isFinite);
  const sorted = [...radii].sort((a, b) => a - b);
  // A span of at most 10 times the median distance hides the branches that go to infinity.
  const median = sorted[Math.floor(sorted.length / 2)] ?? 1;
  const auto = Math.max(1.5, Math.min((sorted[sorted.length - 1] ?? 1) * 1.1, 10 * median + 2));
  const span = options.span ?? auto;
  if (!Number.isFinite(span) || span <= 0) {
    throw new RangeError(`${name}: span must be positive, got ${String(options.span)}`);
  }
  const width = options.width ?? 520;
  const height = options.height ?? 460;
  // Equal scales on both axes, so that circles stay circles.
  const aspect = (width - LEFT - RIGHT) / (height - TOP - BOTTOM);
  const [hx, hy] = aspect >= 1 ? [span * aspect, span] : [span, span / aspect];
  const regions: PanelSpec['regions'] = [];
  const chart: PanelCurve[] = [];
  const labels: NonNullable<PanelSpec['labels']> = [];
  if (options.feedbackSector !== undefined) {
    const { region } = feedbackSector(asLti(sys, name), options.feedbackSector);
    const style = options.feedbackSectorStyle ?? {};
    const fill = style.fill ?? '#c0392b33';
    const edge = style.stroke ?? '#c0392b';
    const frame: [number, number][] = [
      [center - hx, -hy],
      [center + hx, -hy],
      [center + hx, hy],
      [center - hx, hy],
    ];
    if (region.kind === 'halfPlane') {
      const b = region.boundary;
      const x0 = Math.min(center - hx, b);
      regions.push({
        pts: [
          [x0, -hy],
          [b, -hy],
          [b, hy],
          [x0, hy],
        ],
        fill,
      });
      chart.push({ x: [b, b], y: [-hy, hy], stroke: edge, w: 1.5 });
    } else {
      const c = circlePoints(region.center, region.radius);
      if (region.kind === 'disk') regions.push({ pts: c, fill });
      else {
        // Frame with a hole: the bridge edges coincide and enclose no area.
        const hole = [...c].reverse();
        const bridge: [number, number] = [center + hx, 0];
        regions.push({
          pts: [bridge, frame[2], frame[3], frame[0], frame[1], bridge, ...hole],
          fill,
        });
      }
      chart.push({ x: c.map((p) => p[0]), y: c.map((p) => p[1]), stroke: edge, w: 1.5 });
    }
  }
  const grid = gridSpec(options.nyquistGridLines);
  if (grid !== undefined) {
    const flip = type === 'positive' ? -1 : 1;
    for (const l of nyquistGridLines(grid)) {
      const x = l.x.map((v) => flip * v);
      chart.push({ x, y: l.y, stroke: theme.muted, w: 0.6 });
      const top = l.y.indexOf(Math.max(...l.y));
      labels.push({
        x: x[top],
        y: l.y[top],
        s: `${l.level} ${l.kind === 'magnitude' ? 'dB' : 'deg'}`,
        color: theme.muted,
      });
    }
  }
  const style = options.stabilityMarginsStyle ?? {};
  const color = style.color ?? theme.series[1];
  const lw = style.lineWidth ?? 2;
  const marginCurves = markers.map((m): PanelCurve => {
    if (m.kind === 'gain') {
      return { x: [m.critical.re, m.response.re], y: [0, 0], stroke: color, w: lw };
    }
    // Arc on the unit circle from the critical point to the response.
    const a0 = m.critical.re < 0 ? Math.PI : 0;
    let sweep = Math.atan2(m.response.im, m.response.re) - a0;
    sweep -= 2 * Math.PI * Math.round(sweep / (2 * Math.PI));
    const t = Array.from({ length: 61 }, (_, k) => a0 + (sweep * k) / 60);
    return { x: t.map(Math.cos), y: t.map(Math.sin), stroke: color, w: lw };
  });
  const dots: PanelMarker[] = markers.map((m) => ({
    x: m.response.re,
    y: m.response.im,
    shape: 'dot',
    color,
  }));
  if (critical !== undefined) dots.push({ x: critical, y: 0, shape: 'cross', color: theme.fg });
  return single(
    {
      xdom: [center - hx, center + hx],
      ydom: [-hy, hy],
      xLabel: options.xLabel ?? 'Real part',
      yLabel: options.yLabel ?? 'Imaginary part',
      regions,
      chart,
      curves: [
        { x: re, y: im, stroke, w: 2 },
        { x: re, y: im.map((v) => -v), stroke, w: 1 },
        ...marginCurves,
      ],
      markers: dots,
      labels,
    },
    { ...options, width, height }
  );
}

/**
 * Nichols plot of a system (Mathematica `NicholsPlot`, MATLAB `nichols` without outputs).
 *
 * @param sys - LTI, delay, descriptor or frequency-response model
 * @param options - Frequencies, channel, `feedbackType`, `stabilityMargins`,
 *   `nicholsGridLines`, `phaseRange` and the options of every plot
 * @returns SVG or TikZ
 *
 * @example
 * nicholsPlot(tf([4], [1, 3, 3, 1]), { nicholsGridLines: true });
 */
export function nicholsPlot(sys: FrequencyCurveInput, options: NicholsPlotOptions = {}): string {
  const name = 'nicholsPlot';
  const type = oneOf(options.feedbackType, FEEDBACK_TYPES, 'negative', `${name}: feedbackType`);
  const theme = themeOf(options.theme);
  const stroke = (options.palette ?? theme.series)[0];
  const { mag, phase } = nichols(sys, options.w, options);
  // Magnitude and phase break together where the phase wraps.
  const wrapped = wrapPhase(mag, phase, options.phaseRange, name);
  const style = options.stabilityMarginsStyle ?? {};
  const color = style.color ?? theme.series[1];
  const lw = style.lineWidth ?? 2;
  const criticals = type === 'positive' ? 0 : 180;
  const place = (z: ComplexPoint): { x: number; y: number } => {
    const y = db(Math.hypot(z.re, z.im));
    const p = deg(Math.atan2(z.im, z.re));
    if (options.phaseRange !== undefined) {
      return { x: wrapPhase([0], [p], options.phaseRange, name).phase[0], y };
    }
    // Branch of the continuous curve: the point of the curve that is closest.
    let best = 0;
    let gap = Number.POSITIVE_INFINITY;
    phase.forEach((q, i) => {
      const shift = p + 360 * Math.round((q - p) / 360);
      const g = Math.abs(shift - q) / 360 + Math.abs(mag[i] - y) / 40;
      if (g < gap) {
        gap = g;
        best = i;
      }
    });
    return { x: p + 360 * Math.round((phase[best] - p) / 360), y };
  };
  const nearest = (x: number): number => 360 * Math.round((x - criticals) / 360) + criticals;
  const markers = marginMarkers(sys, options, type, name);
  const points = markers.map((m) => ({ ...place(m.response), kind: m.kind }));
  const xs = wrapped.phase.filter(Number.isFinite);
  const middle = nearest((Math.min(...xs) + Math.max(...xs)) / 2);
  const crit = type === 'none' ? undefined : points.length > 0 ? nearest(points[0].x) : middle;
  const xdom: [number, number] = options.phaseRange
    ? [options.phaseRange[0], options.phaseRange[1]]
    : domainOf([...xs, ...(crit === undefined ? [] : [crit])], 90);
  const ydom = domainOf([...mag.map((v) => Math.max(v, -80)), 0], 20);
  const chart: PanelCurve[] = [];
  const labels: NonNullable<PanelSpec['labels']> = [];
  const grid = gridSpec(options.nicholsGridLines);
  if (grid !== undefined) {
    const offset = type === 'positive' ? 180 : 0;
    const turns = [Math.floor(xdom[0] / 360) - 1, Math.ceil(xdom[1] / 360) + 1];
    for (const l of nicholsGridLines({ points: 721, ...grid })) {
      for (let k = turns[0]; k <= turns[1]; k++) {
        const x = l.x.map((v) => v + offset + 360 * k);
        // The contour jumps where its phase wraps; break the line there.
        const gx: number[] = [];
        const gy: number[] = [];
        x.forEach((v, i) => {
          if (i > 0 && Math.abs(v - x[i - 1]) > 180) {
            gx.push(NaN);
            gy.push(NaN);
          }
          gx.push(v);
          gy.push(l.y[i]);
        });
        chart.push({ x: gx, y: gy, stroke: theme.muted, w: 0.6 });
        const at = x.findIndex(
          (v, i) => v >= xdom[0] && v <= xdom[1] && l.y[i] >= ydom[0] && l.y[i] <= ydom[1]
        );
        if (at >= 0) {
          labels.push({
            x: x[at],
            y: l.y[at],
            s: `${l.level} ${l.kind === 'magnitude' ? 'dB' : 'deg'}`,
            color: theme.muted,
          });
        }
      }
    }
  }
  const dots: PanelMarker[] = points.map((p) => ({ x: p.x, y: p.y, shape: 'dot', color }));
  if (crit !== undefined) dots.push({ x: crit, y: 0, shape: 'cross', color: theme.fg });
  return single(
    {
      xdom,
      ydom,
      xLabel: options.xLabel ?? 'Open-loop phase (deg)',
      yLabel: options.yLabel ?? 'Open-loop magnitude (dB)',
      chart,
      curves: [
        { x: wrapped.phase, y: wrapped.x, stroke, w: 2 },
        // Gain margins are vertical distances to the critical point, phase margins horizontal.
        ...points.map((p): PanelCurve => ({
          x: [p.x, p.kind === 'gain' ? p.x : nearest(p.x)],
          y: [p.y, 0],
          stroke: color,
          w: lw,
        })),
      ],
      markers: dots,
      labels,
    },
    options,
    520,
    400
  );
}

/**
 * Pole-zero plot of a system (MATLAB `pzmap`; `poleZeroMarkers` is the Mathematica option
 * `PoleZeroMarkers`).
 *
 * The axes have equal scales. The imaginary axis, or the unit circle for discrete-time
 * systems, shows the stability boundary.
 *
 * @param sys - LTI model
 * @param options - `poleZeroMarkers`, `poleZeroColors` and the options of every plot
 * @returns SVG or TikZ
 *
 * @example
 * poleZeroPlot(tf([1, 3], [1, 2, 5]), { poleZeroMarkers: ['cross', 'ring'] });
 */
export function poleZeroPlot(sys: LtiModelInput, options: PoleZeroPlotOptions = {}): string {
  const name = 'poleZeroPlot';
  const choice = options.poleZeroMarkers ?? ['cross', 'ring'];
  const shapes = typeof choice === 'string' ? [choice, choice] : [...choice];
  if (shapes.length !== 2) {
    throw new RangeError(`${name}: poleZeroMarkers must be [poles, zeros]`);
  }
  for (const s of shapes) oneOf(s, MARKERS, 'cross', `${name}: poleZeroMarkers`);
  const theme = themeOf(options.theme);
  const colors = options.poleZeroColors ?? [theme.series[1], theme.series[0]];
  const sets = [pole(sys), zero(sys)];
  const markers = sets.flatMap((list, i) => {
    const shape = shapes[i];
    if (shape === 'none') return [];
    return list.map((z): PanelMarker => ({ x: z.re, y: z.im, shape, color: colors[i] }));
  });
  const discrete = isLtiModel(sys) && sys.dt > 0;
  const all = sets.flat();
  const reach = Math.max(1, ...all.map((z) => Math.abs(z.im)));
  const width = options.width ?? 520;
  const height = options.height ?? 400;
  const aspect = (width - LEFT - RIGHT) / (height - TOP - BOTTOM);
  const [x0, x1] = domainOf([0, ...(discrete ? [-1, 1] : []), ...all.map((z) => z.re)], 1);
  const half = Math.max(1.15 * reach, (x1 - x0) / 2 / aspect);
  const mid = (x0 + x1) / 2;
  const boundary = circlePoints(0, 1);
  const chart: PanelCurve[] = discrete
    ? [
        {
          x: boundary.map((p) => p[0]),
          y: boundary.map((p) => p[1]),
          stroke: theme.muted,
          w: 1,
        },
      ]
    : [{ x: [0, 0], y: [-half, half], stroke: theme.muted, w: 1 }];
  return single(
    {
      xdom: [mid - half * aspect, mid + half * aspect],
      ydom: [-half, half],
      xLabel: options.xLabel ?? 'Real part',
      yLabel: options.yLabel ?? 'Imaginary part',
      chart,
      curves: [],
      markers,
    },
    { ...options, width, height }
  );
}
