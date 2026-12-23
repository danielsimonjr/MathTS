/**
 * The simplex search of the maximum-likelihood fits.
 *
 * @packageDocumentation
 */

/**
 * Nelder-Mead simplex minimization in unconstrained `R^d` for multi-parameter MLEs.
 */
export function fitNelderMead(
  f: (x: readonly number[]) => number,
  x0: readonly number[],
  stepScale = 0.2,
  maxIter = 800,
  tol = 1e-11
): { x: number[]; fx: number } {
  const d = x0.length;
  const simplex: number[][] = [x0.slice()];
  for (let i = 0; i < d; i++) {
    const v = x0.slice();
    const delta = Math.abs(v[i]) > 1e-6 ? v[i] * stepScale : stepScale;
    v[i] += delta;
    simplex.push(v);
  }
  const fvals = simplex.map((v) => f(v));

  for (let iter = 0; iter < maxIter; iter++) {
    // Sort vertices by function value ascending.
    const order = Array.from({ length: d + 1 }, (_, i) => i).sort((a, b) => fvals[a] - fvals[b]);
    const sortedSimplex = order.map((i) => simplex[i]);
    const sortedVals = order.map((i) => fvals[i]);
    for (let i = 0; i <= d; i++) {
      simplex[i] = sortedSimplex[i];
      fvals[i] = sortedVals[i];
    }

    const fSpread = Math.abs(fvals[d] - fvals[0]);
    let xSpread = 0;
    for (let i = 1; i <= d; i++) {
      for (let j = 0; j < d; j++) {
        xSpread = Math.max(xSpread, Math.abs(simplex[i][j] - simplex[0][j]));
      }
    }
    if (fSpread < tol && xSpread < tol) break;

    const centroid = new Array<number>(d).fill(0);
    for (let i = 0; i < d; i++) {
      for (let j = 0; j < d; j++) centroid[j] += simplex[i][j];
    }
    for (let j = 0; j < d; j++) centroid[j] /= d;

    const worst = simplex[d];
    const xr = centroid.map((c, j) => c + (c - worst[j]));
    const fr = f(xr);

    if (fr < fvals[0]) {
      const xe = centroid.map((c, j) => c + 2 * (xr[j] - c));
      const fe = f(xe);
      if (fe < fr) {
        simplex[d] = xe;
        fvals[d] = fe;
      } else {
        simplex[d] = xr;
        fvals[d] = fr;
      }
    } else if (fr < fvals[d - 1]) {
      simplex[d] = xr;
      fvals[d] = fr;
    } else {
      const xc =
        fr < fvals[d]
          ? centroid.map((c, j) => c + 0.5 * (xr[j] - c))
          : centroid.map((c, j) => c + 0.5 * (worst[j] - c));
      const fc = f(xc);
      if (fc < Math.min(fr, fvals[d])) {
        simplex[d] = xc;
        fvals[d] = fc;
      } else {
        for (let i = 1; i <= d; i++) {
          for (let j = 0; j < d; j++) {
            simplex[i][j] = simplex[0][j] + 0.5 * (simplex[i][j] - simplex[0][j]);
          }
          fvals[i] = f(simplex[i]);
        }
      }
    }
  }

  let best = 0;
  for (let i = 1; i <= d; i++) {
    if (fvals[i] < fvals[best]) best = i;
  }
  return { x: simplex[best], fx: fvals[best] };
}
