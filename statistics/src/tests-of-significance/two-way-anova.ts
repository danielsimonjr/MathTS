import { type f64, _mean, _fPValue } from './shared.js';

/** One factor's line in a two-way ANOVA table. */
export interface Anova2Effect {
  F: f64;
  pValue: f64;
  degreesOfFreedom: [number, number];
}

/** Balanced two-way (with-replication) ANOVA result. */
export interface Anova2Result {
  factorA: Anova2Effect;
  factorB: Anova2Effect;
  interaction: Anova2Effect;
}

/**
 * Balanced two-way ANOVA with replication. data[i][j] holds the r replicates for
 * level i of factor A x level j of factor B (all cells equal size). Equivalent to
 * MATLAB anova2.
 */
export function anova2(data: f64[][][]): Anova2Result {
  const nA = data.length;
  const nB = data[0].length;
  const r = data[0][0].length;
  if (nA < 2 || nB < 2 || r < 2)
    throw new Error('anova2: need at least 2 levels per factor and 2 replicates');
  const all: f64[] = [];
  for (const row of data) for (const cell of row) for (const v of cell) all.push(v);
  const grand = _mean(all);
  const aMeans = data.map((row) => _mean(row.flat()));
  const bMeans = Array.from({ length: nB }, (_, j) => _mean(data.map((row) => row[j]).flat()));
  const cellMeans = data.map((row) => row.map((cell) => _mean(cell)));
  let ssA = 0;
  for (const am of aMeans) ssA += (am - grand) * (am - grand);
  ssA *= nB * r;
  let ssB = 0;
  for (const bm of bMeans) ssB += (bm - grand) * (bm - grand);
  ssB *= nA * r;
  let ssAB = 0;
  let sse = 0;
  for (let i = 0; i < nA; i++) {
    for (let j = 0; j < nB; j++) {
      const d = cellMeans[i][j] - aMeans[i] - bMeans[j] + grand;
      ssAB += d * d;
      for (const v of data[i][j]) sse += (v - cellMeans[i][j]) * (v - cellMeans[i][j]);
    }
  }
  ssAB *= r;
  const dfA = nA - 1;
  const dfB = nB - 1;
  const dfAB = dfA * dfB;
  const dfE = nA * nB * (r - 1);
  const mse = sse / dfE;
  const fA = ssA / dfA / mse;
  const fB = ssB / dfB / mse;
  const fAB = ssAB / dfAB / mse;
  return {
    factorA: { F: fA, pValue: _fPValue(fA, dfA, dfE), degreesOfFreedom: [dfA, dfE] },
    factorB: { F: fB, pValue: _fPValue(fB, dfB, dfE), degreesOfFreedom: [dfB, dfE] },
    interaction: { F: fAB, pValue: _fPValue(fAB, dfAB, dfE), degreesOfFreedom: [dfAB, dfE] },
  };
}
