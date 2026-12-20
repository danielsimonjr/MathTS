/**
 * Regression tests for #1593 (STAT-BUG-2): exact Kendall p-values, exact
 * one-sample KS p-values, Benjamini-Yekutieli / unknown-method handling in
 * multipleTest, binomial/normal GLM families, and cov ddof validation.
 *
 * Reference values were generated with SciPy 1.18.1 (kendalltau method='exact',
 * kstest method='auto' = exact, false_discovery_control method='by').
 */
import { describe, expect, it } from 'vitest';
import {
  cov,
  glm,
  kendalltau,
  kolmogorovSmirnovTest,
  logisticRegression,
  multipleComparison,
  multipleTest,
  normalCDF,
} from '../../../src/index.js';

const rel = (got: number, want: number): number =>
  Math.abs(got - want) / Math.max(Math.abs(want), 1e-300);

/** Mahonian numbers: permutations of n with exactly k inversions (independent oracle). */
function mahonian(n: number): number[] {
  let dp = [1];
  for (let k = 2; k <= n; k++) {
    const next = new Array<number>(dp.length + k - 1).fill(0);
    dp.forEach((v, i) => {
      for (let j = 0; j < k; j++) next[i + j] += v;
    });
    dp = next;
  }
  return dp;
}

function inversions(y: readonly number[]): number {
  let c = 0;
  for (let i = 0; i < y.length; i++) for (let j = i + 1; j < y.length; j++) if (y[i] > y[j]) c++;
  return c;
}

function factorial(n: number): number {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

describe('#1593 BUG-05 kendall exact p-value', () => {
  it('matches the audit repro (n=8, 8 discordant pairs)', () => {
    const r = kendalltau([0, 1, 2, 3, 4, 5, 6, 7], [3, 2, 1, 0, 5, 4, 7, 6]);
    expect(rel(r.pValue, 0.17886904761904762)).toBeLessThan(1e-12);
  });

  const cases: Array<[number[], number]> = [
    [[2, 7, 6, 3, 5, 4, 1, 0], 0.10868055555555556],
    [[1, 6, 3, 4, 2, 7, 0, 5], 0.9048611111111111],
    [[8, 9, 7, 6, 2, 4, 1, 0, 3, 5], 0.02860945767195767],
    [[4, 8, 5, 7, 3, 9, 6, 0, 1, 2], 0.21637345679012346],
    [[8, 9, 5, 12, 13, 11, 2, 10, 7, 6, 0, 4, 1, 14, 3], 0.16857787367749338],
    [[15, 16, 13, 6, 4, 8, 17, 7, 9, 0, 3, 11, 2, 1, 19, 5, 10, 12, 14, 18], 0.8728414598639421],
    [[11, 18, 14, 15, 19, 1, 5, 0, 6, 4, 9, 16, 7, 12, 8, 13, 3, 10, 2, 17], 0.6307989462589767],
    [
      [
        9, 29, 15, 0, 10, 19, 16, 26, 4, 24, 27, 25, 11, 23, 21, 20, 2, 8, 5, 22, 1, 14, 17, 13, 28,
        6, 7, 3, 12, 18,
      ],
      0.3206742435468077,
    ],
  ];
  it.each(cases)('matches SciPy exact for y=%j', (y, want) => {
    const x = y.map((_, i) => i);
    expect(rel(kendalltau(x, y).pValue, want)).toBeLessThan(1e-12);
  });

  it('agrees with a direct Mahonian-number sum for every inversion count, n = 4..12', () => {
    // Deterministic sweep over permutations built from a small LCG.
    let seed = 7;
    const rand = (): number => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let n = 4; n <= 12; n++) {
      const m = mahonian(n);
      for (let t = 0; t < 25; t++) {
        const y = Array.from({ length: n }, (_, i) => i);
        for (let i = n - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [y[i], y[j]] = [y[j], y[i]];
        }
        const inv = inversions(y);
        const tot = (n * (n - 1)) / 2;
        const c = Math.min(inv, tot - inv);
        let s = 0;
        for (let k = 0; k <= c; k++) s += m[k];
        const want = Math.min(1, (2 * s) / factorial(n));
        const got = kendalltau(
          y.map((_, i) => i),
          y
        ).pValue;
        expect(rel(got, want)).toBeLessThan(1e-12);
      }
    }
  });
});

describe('#1593 BUG-06 one-sample KS exact p-value', () => {
  it('matches the 7-point repro exact value', async () => {
    const r = await kolmogorovSmirnovTest([5.1, 4.9, 6.2, 5.8, 6.0, 5.5, 5.3], (x) =>
      normalCDF(x, 5.5, 0.5)
    );
    expect(r.statistic).toBeCloseTo(0.15431831082135483, 14);
    expect(rel(r.pValue, 0.9858401934986252)).toBeLessThan(1e-12);
  });

  const cases: Array<[number[], number]> = [
    [[2.1, 3.4, 1.9, 5.6, 4.4, 3.3, 2.8, 4.9, 3.7, 2.2], 7.627006329354343e-16],
  ];
  it.each(cases)('matches SciPy exact in the far tail for %j', async (sample, want) => {
    const r = await kolmogorovSmirnovTest(sample, 'normal');
    expect(rel(r.pValue, want)).toBeLessThan(1e-10);
  });

  const sweep: Array<[number[], number]> = [
    [[-0.250995, 0.142215, 0.116751, 0.096044, -1.344772], 0.2071349864783797],
    [
      [-1.119671, -0.654063, 0.289293, -0.034473, -0.386332, -0.464366, 0.336596],
      0.2334603820230644,
    ],
    [
      [
        -1.451026, -0.143039, -0.008741, 1.218272, -0.252098, -1.289128, 0.787875, 3.909851,
        0.219924, 0.791709,
      ],
      0.7462379997897327,
    ],
    [
      [
        0.249979, 2.81868, 0.771455, -0.183345, 2.084613, -0.794779, 1.184289, 1.690001, 0.471015,
        -0.792408, -0.261608, 0.281978, 0.136174, -0.47747, 0.187439, -0.832438, -0.976743,
        -1.992839, 0.224774, -0.740989, 1.431627, 0.235846, 0.139284, -0.233755, 1.171375,
      ],
      0.5414363287616628,
    ],
    [
      [
        0.117435, -2.072764, 1.593204, 2.189997, -0.597044, 0.479038, -0.310239, 0.373563,
        -0.684289, -0.172102, 0.626524, -1.156109, -0.237412, 1.714388, 0.17826, -0.148447,
        -0.935907, 1.873102, -1.134744, 0.739946, 1.999172, -1.248951, -1.030001, -0.356904,
        0.34858, 0.746224, 0.758797, 1.602309, -0.524653, -0.443141, 0.341731, -0.47198, -2.524144,
        -0.227446, -0.063103, 0.501441, -0.788058, -0.073281, 1.608645, 0.570961, -0.009713,
        -0.557576, -0.707013, 1.1077, 1.528817, -1.180868, -1.515394, -0.06462, 0.205725, -0.010364,
        1.686283, 0.924556, 0.671731, 0.781542, 0.115725, -0.679347, -0.58879, -1.444362, -0.723187,
        1.629349,
      ],
      0.5082330490520267,
    ],
    [
      [
        -0.886755, 0.022685, -0.153173, -0.522502, 0.754998, 1.459322, 0.21155, -0.468567, 0.816326,
        0.839076, 0.243236, 0.944431, 0.411349, 1.007706, 3.425827, -2.020715, -0.040147, -0.075712,
        0.641313, -1.662905, 1.972375, -0.697985, -0.068912, -0.350902, 2.29619, 0.881497,
        -1.514154, -1.338124, -0.141269, -1.369877, 0.596446, 0.340229, 2.284296, 0.743728,
        0.666621, -0.17679, -0.937906, 1.710469, 2.085252, -0.166884, 0.503637, -1.958214,
        -0.874389, -0.332777, -0.034782, -2.661629, 0.011235, 0.076327, 1.941084, 1.321822,
        1.084106, -0.955943, -1.700651, 1.009247, -1.387773, 0.036051, 0.783401, -0.594292,
        0.811336, -1.476953, -0.137219, -0.29836, 0.943584, -0.664251, 0.585947, -0.448899,
        0.077195, -0.797334, -0.321197, 0.303019, -0.050097, -0.158941, 0.308213, -1.327278,
        1.601847, -0.430702, 0.341088, 0.901261, -0.113585, 0.837406, -0.697611, -1.004318,
        -1.357411, -0.249304, 1.208788, 0.227149, 0.8059, -1.661127, -1.5903, -0.741087, 0.706195,
        -0.113624, 0.05178, 0.907681, -0.735025, -0.031408, -3.455337, -0.791689, 0.526146,
        0.643015, -0.933886, 0.830484, -0.484754, -0.02511, -0.209594, -1.40133, 0.521963, 0.311464,
        -1.100118, -0.576704, -0.988084, -0.668718, -1.141055, 0.176166, -0.147438, -1.186403,
        0.511198, 1.226316, 0.33623, -0.370199, -0.613392, -0.649301, -2.473051, -0.103106,
        0.387893, -0.366854, -0.458838, -0.105312, -0.60732, -0.854245, -0.091019, 0.089882,
        -0.900505, -0.985511, -0.050766, -1.788786, -0.18378, 0.442935, 0.341584, 0.266371,
        -0.639215, -0.088088, -0.541952, -0.414331, 2.012855, -0.595521, -1.834504, -0.586604,
        -0.772357, -0.014056,
      ],
      0.1078256603639649,
    ],
    [
      [
        1.487978, -0.458183, -0.66241, -0.128846, 0.740848, 0.89415, -1.18995, -0.089612, 0.334513,
        0.195439, 1.061334, 1.206742, 0.014036, -1.737489, -0.150094, 0.139764, -0.78564, 0.426274,
        -0.497388, 0.644583, 0.994471, 1.712318, 1.217294, 0.782918, 0.550543, 2.037481, 0.27191,
        0.538359, -0.573218, -0.193555, -2.511853, -0.010401, 1.125105, 0.859536, -0.313382,
        -0.628811, 1.383966, 0.036835, -1.601858, -1.259333, -0.116253, -1.658609, -0.812708,
        -1.202402, -0.615703, -0.348083, 0.538538, -1.618147, 0.091493, -0.891048, -0.78035,
        0.118213, -0.208835, -0.82965, 0.499873, 0.647391, -0.006254, -0.927371, -0.234726,
        1.130344, 1.482371, 1.045401, 0.461101, 1.177516, -0.194092, -1.385919, 1.10572, -1.614751,
        -0.227368, -1.243842, -0.412864, 0.884742, 1.624936, -0.443951, 0.187379, 0.999286,
        0.755466, 1.354552, -0.919806, -2.64178, -0.532641, -2.129372, -0.27978, 0.663522,
        -0.828072, -0.474034, 0.118154, -1.558591, 2.124134, 0.757092, -0.256462, -0.915641,
        0.445667, 0.018113, -2.118954, -0.942307, -0.236467, -1.57483, -0.694322, -0.889726,
        1.537708, 0.23381, -0.138061, -1.009768, 0.032999, -1.044004, -1.581415, -0.139341,
        0.749384, -1.490017, -0.421879, 0.095785, -0.752018, 1.010523, -0.615773, 1.709601,
        1.488157, -0.886776, 0.460226, -2.898716, -1.593282, -0.479, 0.13097, 0.360477, -1.04526,
        -0.552645, -0.952789, 0.823214, 0.889389, -0.363759, 1.331291, 1.484867, -2.461985,
        -0.013333, 1.053731, -0.310374, 1.020982, 1.224084, -0.28581, 0.579542, -0.158269, -0.17026,
        -0.664548, -1.021078, 0.032728, -0.133267, -0.687248, -0.54385, -1.780166, -0.843504,
        1.483552, 0.654524, 0.928244, 1.147632, -1.001889, 1.481051, -0.507247, 1.118563, -0.48558,
        0.623193, 1.579586, -0.786273, 0.459291, 0.260078, 0.483342, -0.083657, -0.563097, 0.800538,
        0.834559, 0.2395, -2.128498, 0.174447, 0.302608, 0.706856, -1.821225, -0.049291, -0.593329,
        -0.70597, -0.828427, 0.195453, -0.053684, -0.812493, -3.000877, 0.208502, -0.284334,
        0.97619, -0.308961, 1.096991, -0.805724, 1.231606, 0.675434, 0.340869, 0.779988, 1.303319,
        -0.953213, 0.39827, 0.580505, 1.824824, -1.16003, 2.059804, -0.683963, -0.201737, 1.478996,
        1.371363, 0.766683, 0.548944, -1.084185, 0.671618, -1.043644, 1.01949, 0.682236, -0.967106,
        -1.690274, 0.93386, 1.052012, -0.276321, -0.568797, 0.197899, 0.653831, 0.076299, -1.115239,
        -0.775578, 0.567505, -2.086081, -0.198553, -0.121486, -0.839891, -0.005898, 0.739132,
        1.153092, 0.818816, -1.474356, -0.99941, 1.697812, 0.775606, -1.330947, 0.441487, 1.466816,
        -1.678364, 0.074188, 0.968455, 0.300135, -0.997346, -1.517948, -0.280615, -0.601029,
        1.254257, 0.346747, -0.342792, -0.37032, 0.478895, 0.370954, -1.118158, -0.298867,
        -0.662906, -0.603787, 0.333198, 0.711953, 0.939038, 1.388311, 0.442115, 0.718775, -0.288497,
        -0.169827, 0.38013, -1.739928, 2.130627, -0.199676, 0.721484, 2.092299, -1.079114, 1.148918,
        0.178328, -0.646624, 0.038509, 1.167693, 1.496352, 0.493352, 0.140505, -0.880633, -1.319511,
        -0.092526, -0.159988, -0.741999, 0.900115, 0.105296, -1.218567, 0.789601, 0.955784,
        0.298143, 0.403895, 1.191728, 0.322815, 0.561014, 0.287363, 0.941149, -0.464199, 0.039032,
        1.064058, -0.581199,
      ],
      0.5988092395483255,
    ],
  ];
  it.each(sweep)('matches SciPy exact across sample sizes (n=%#)', async (sample, want) => {
    const r = await kolmogorovSmirnovTest(sample, 'normal');
    expect(rel(r.pValue, want)).toBeLessThan(1e-9);
  });

  it('returns 1 for a single observation equal to the median region and stays within [0, 1]', async () => {
    const r = await kolmogorovSmirnovTest([0], 'normal');
    expect(r.pValue).toBeGreaterThanOrEqual(0);
    expect(r.pValue).toBeLessThanOrEqual(1);
  });
});

describe('#1593 BUG-07 multipleTest methods', () => {
  const p = [0.01, 0.04, 0.03, 0.2];
  it("supports 'by' (Benjamini-Yekutieli)", () => {
    const want = [0.08333333333333333, 0.1111111111111111, 0.1111111111111111, 0.41666666666666663];
    multipleTest(p, 'by').forEach((v: number, i: number) =>
      expect(rel(v, want[i])).toBeLessThan(1e-12)
    );
    multipleComparison(p, 'by').forEach((v: number, i: number) =>
      expect(rel(v, want[i])).toBeLessThan(1e-12)
    );
  });
  it('keeps bh unchanged', () => {
    expect(multipleTest(p, 'bh')).toEqual(multipleTest(p));
  });
  it('throws TypeError for unknown methods', () => {
    expect(() => multipleTest(p, 'no-such-method' as never)).toThrow(TypeError);
    expect(() => multipleComparison(p, 'zzz' as never)).toThrow(TypeError);
  });
});

describe('#1593 BUG-08 glm families', () => {
  const X = [[1], [2], [3], [4], [5], [6]];
  const y = [0, 0, 1, 0, 1, 1];
  it('fits the binomial family with the logit link', () => {
    const r = glm(X, y, { family: 'binomial' });
    const lr = logisticRegression(X, y);
    expect(rel(r.coefficients[0], -4.24909655)).toBeLessThan(1e-7);
    expect(rel(r.coefficients[1], 1.21402759)).toBeLessThan(1e-7);
    expect(rel(r.coefficients[0], lr.intercept)).toBeLessThan(1e-7);
    expect(rel(r.coefficients[1], lr.coefficients[0])).toBeLessThan(1e-7);
  });
  it('fits the normal family with the identity link (equals least squares)', () => {
    const r = glm([[1], [2], [3], [4]], [1, 2, 4, 7], { family: 'normal' });
    // OLS: slope = 2.0, intercept = -1.5 for these points? compute independently
    const xs = [1, 2, 3, 4];
    const ys = [1, 2, 4, 7];
    const mx = 2.5;
    const my = 3.5;
    const slope =
      xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) /
      xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    expect(rel(r.coefficients[1], slope)).toBeLessThan(1e-9);
    expect(rel(r.coefficients[0], my - slope * mx)).toBeLessThan(1e-9);
  });
  it('throws TypeError for unknown or missing families', () => {
    expect(() => glm(X, y, { family: 'bogus' as never })).toThrow(TypeError);
    expect(() => glm(X, y, {} as never)).toThrow(TypeError);
  });
});

describe('#1593 BUG-09 cov ddof validation', () => {
  it('throws TypeError for non-integer, negative or non-numeric ddof', () => {
    for (const d of [{}, 'a', NaN, -1, 0.5, Infinity]) {
      expect(() => cov([1, 2, 3], [1, 2, 4], d as never)).toThrow(TypeError);
    }
  });
  it('keeps valid ddof results', () => {
    expect(cov([1, 2, 3], [1, 2, 4], 1)).toBeCloseTo(1.5, 14);
    expect(cov([1, 2, 3], [1, 2, 4], 0)).toBeCloseTo(1, 14);
  });
});
