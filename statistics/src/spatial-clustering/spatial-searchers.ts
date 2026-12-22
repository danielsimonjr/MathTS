import {
  resolveDistanceMetric,
  type DistanceMetric,
  type PairwiseDistanceOptions,
} from './distance-metrics.js';
import {
  assertFiniteMatrix,
  invertClusterSquareMatrix,
  makeSpatialRng,
  validateSpatialMatrix,
  validateNumericVector,
  type SpatialSeed,
} from './validation.js';

/** Options for constructing an {@link ExhaustiveSearcher}. */
export interface ExhaustiveSearcherOptions extends PairwiseDistanceOptions {
  /** Pairwise distance metric (default `'euclidean'`). */
  distance?: DistanceMetric;
  /** Covariance matrix alias for `'mahalanobis'` (inverted into `VI` when `VI` is omitted). */
  cov?: readonly (readonly number[])[];
  /** Feature standard-deviation vector alias for `'seuclidean'` (squared into `V` when `V` is omitted). */
  scale?: readonly number[];
}

/** Options for {@link ExhaustiveSearcher.knnsearch}. */
export interface KnnSearchOptions {
  /** Number of nearest neighbors to return per query point (default `1`). */
  k?: number;
  /** If `true`, return all points tied with the `k`-th nearest distance (default `false`). */
  includeTies?: boolean;
  /** If `true`, sort returned neighbors by ascending distance (default `true`). */
  sortIndices?: boolean;
}

/** Options for {@link ExhaustiveSearcher.rangesearch}. */
export interface RangeSearchOptions {
  /** If `true`, sort neighbors within radius `r` by ascending distance (default `true`). */
  sortIndices?: boolean;
}

/** Result of `knnsearch` or `rangesearch`: 0-based neighbor indices and corresponding distances. */
export interface NeighborSearchResult {
  /** `m × ...` array of 0-based indices into `X` for each query row. */
  idx: number[][];
  /** `m × ...` array of distances corresponding to `idx`. */
  dist: number[][];
}

/** Options for constructing an {@link HnswSearcher} or calling {@link hnswSearcher}. */
export interface HnswSearcherOptions extends ExhaustiveSearcherOptions {
  /** Maximum bi-directional links per node above layer 0 (`M`, default `16`). */
  maxNumLinksPerNode?: number;
  /** Dynamic candidate list size during graph construction (default `100`). */
  efConstruction?: number;
  /** Default dynamic candidate list size during queries (default `50`). */
  efSearch?: number;
  /** Deterministic PRNG seed for HNSW level assignment (default `0`). */
  seed?: SpatialSeed;
}

/** Options for {@link HnswSearcher.knnsearch}. */
export interface HnswKnnSearchOptions {
  /** Number of approximate nearest neighbors to return (default `1`). */
  k?: number;
  /** Per-query search beam width overriding the searcher's default `efSearch`. */
  efSearch?: number;
}

/** Options for {@link HnswSearcher.rangesearch}. */
export interface HnswRangeSearchOptions {
  /** Per-query search beam width overriding the searcher's default `efSearch`. */
  efSearch?: number;
  /** If `true`, sort returned neighbors by ascending distance (default `true`). */
  sortIndices?: boolean;
}

/** Normalizes MATLAB-style `cov` / `scale` aliases into {@link PairwiseDistanceOptions}. */
function normalizeSearcherMetricOpts(
  opts: ExhaustiveSearcherOptions,
  fnName: string
): PairwiseDistanceOptions {
  let V = opts.V;
  if (V === undefined && opts.scale !== undefined) {
    const s = validateNumericVector(opts.scale, fnName, 'scale');
    V = s.map((v) => v * v);
  }
  let VI = opts.VI;
  if (VI === undefined && opts.cov !== undefined) {
    const covMat = validateSpatialMatrix(opts.cov, fnName, 'cov');
    VI = invertClusterSquareMatrix(covMat, fnName);
  }
  return { p: opts.p, w: opts.w, V, VI };
}

/**
 * Brute-force exact nearest-neighbor and radius searcher supporting all spatial distance metrics.
 *
 * Matches MATLAB `ExhaustiveSearcher` (using 0-based row indices).
 */
export class ExhaustiveSearcher {
  /** Stored reference observation matrix (`n × d`). */
  readonly X: number[][];
  /** Distance metric used for all queries. */
  readonly distance: DistanceMetric;
  /** Number of reference observations (`n`). */
  readonly numObservations: number;
  /** Feature dimensionality (`d`). */
  readonly numDimensions: number;
  private readonly distFn: (u: number[], v: number[]) => number;

  /**
   * Builds an exact exhaustive searcher over reference points `X`.
   *
   * @param X - Reference observation matrix (`n × d`)
   * @param opts - Optional distance metric and metric parameters
   */
  constructor(X: readonly (readonly number[])[], opts: ExhaustiveSearcherOptions = {}) {
    const rows = validateSpatialMatrix(X, 'ExhaustiveSearcher', 'X');
    assertFiniteMatrix(rows, 'ExhaustiveSearcher', 'X');
    this.X = rows;
    this.numObservations = rows.length;
    this.numDimensions = rows[0].length;
    this.distance = opts.distance ?? 'euclidean';
    const metricOpts = normalizeSearcherMetricOpts(opts, 'ExhaustiveSearcher');
    this.distFn = resolveDistanceMetric(this.distance, rows, metricOpts, 'ExhaustiveSearcher');
  }

  /**
   * Finds the `k` exact nearest reference points in `X` for every query row in `Y`.
   *
   * @param Y - Query matrix (`m × d`)
   * @param opts - Optional `k` (default `1`), `includeTies` (default `false`), and `sortIndices` (default `true`)
   * @returns `{ idx, dist }` with 0-based indices and distances for each query row
   */
  knnsearch(Y: readonly (readonly number[])[], opts: KnnSearchOptions = {}): NeighborSearchResult {
    const queries = validateSpatialMatrix(Y, 'ExhaustiveSearcher.knnsearch', 'Y');
    assertFiniteMatrix(queries, 'ExhaustiveSearcher.knnsearch', 'Y');
    if (queries[0].length !== this.numDimensions) {
      throw new RangeError(
        `ExhaustiveSearcher.knnsearch: Y must have ${this.numDimensions} columns (got ${queries[0].length})`
      );
    }
    const k = opts.k ?? 1;
    const includeTies = opts.includeTies ?? false;
    const sortIndices = opts.sortIndices ?? true;
    if (!Number.isInteger(k) || k < 1 || k > this.numObservations) {
      throw new RangeError(
        `ExhaustiveSearcher.knnsearch: k must be an integer in [1, ${this.numObservations}]`
      );
    }

    const m = queries.length;
    const n = this.numObservations;
    const idxOut = new Array<number[]>(m);
    const distOut = new Array<number[]>(m);

    for (let qi = 0; qi < m; qi++) {
      const q = queries[qi];
      const pairs = new Array<{ i: number; d: number }>(n);
      for (let j = 0; j < n; j++) {
        pairs[j] = { i: j, d: this.distFn(q, this.X[j]) };
      }
      pairs.sort((a, b) => {
        const aNan = Number.isNaN(a.d);
        const bNan = Number.isNaN(b.d);
        if (aNan !== bNan) return aNan ? 1 : -1;
        return a.d - b.d || a.i - b.i;
      });
      let take = k;
      if (includeTies && k < n) {
        const cutoff = pairs[k - 1].d;
        while (take < n && pairs[take].d === cutoff) take++;
      }
      const chosen = pairs.slice(0, take);
      if (!sortIndices) {
        chosen.sort((a, b) => a.i - b.i);
      }
      idxOut[qi] = chosen.map((p) => p.i);
      distOut[qi] = chosen.map((p) => p.d);
    }

    return { idx: idxOut, dist: distOut };
  }

  /**
   * Finds all reference points in `X` within distance `r` (`<= r`) of each query row in `Y`.
   *
   * @param Y - Query matrix (`m × d`)
   * @param r - Non-negative search radius
   * @param opts - Optional `sortIndices` toggle (default `true`)
   * @returns `{ idx, dist }` with 0-based indices and distances for each query row
   */
  rangesearch(
    Y: readonly (readonly number[])[],
    r: number,
    opts: RangeSearchOptions = {}
  ): NeighborSearchResult {
    const queries = validateSpatialMatrix(Y, 'ExhaustiveSearcher.rangesearch', 'Y');
    assertFiniteMatrix(queries, 'ExhaustiveSearcher.rangesearch', 'Y');
    if (queries[0].length !== this.numDimensions) {
      throw new RangeError(
        `ExhaustiveSearcher.rangesearch: Y must have ${this.numDimensions} columns (got ${queries[0].length})`
      );
    }
    if (typeof r !== 'number' || !Number.isFinite(r) || r < 0) {
      throw new RangeError(
        'ExhaustiveSearcher.rangesearch: radius r must be finite and non-negative'
      );
    }
    const sortIndices = opts.sortIndices ?? true;
    const m = queries.length;
    const n = this.numObservations;
    const idxOut = new Array<number[]>(m);
    const distOut = new Array<number[]>(m);

    for (let qi = 0; qi < m; qi++) {
      const q = queries[qi];
      const hits: Array<{ i: number; d: number }> = [];
      for (let j = 0; j < n; j++) {
        const d = this.distFn(q, this.X[j]);
        if (d <= r) hits.push({ i: j, d });
      }
      if (sortIndices) {
        hits.sort((a, b) => a.d - b.d || a.i - b.i);
      }
      idxOut[qi] = hits.map((p) => p.i);
      distOut[qi] = hits.map((p) => p.d);
    }

    return { idx: idxOut, dist: distOut };
  }
}

/** Candidate pair stored in HNSW priority heaps. */
interface HeapItem {
  id: number;
  dist: number;
}

/** Lightweight binary heap ordered by caller-supplied comparator `less(a, b)`. */
class BinaryHeap {
  private readonly data: HeapItem[] = [];
  private readonly less: (a: HeapItem, b: HeapItem) => boolean;

  constructor(less: (a: HeapItem, b: HeapItem) => boolean) {
    this.less = less;
  }

  get length(): number {
    return this.data.length;
  }

  peek(): HeapItem | undefined {
    return this.data[0];
  }

  push(item: HeapItem): void {
    this.data.push(item);
    let idx = this.data.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (!this.less(this.data[idx], this.data[parent])) break;
      const tmp = this.data[idx];
      this.data[idx] = this.data[parent];
      this.data[parent] = tmp;
      idx = parent;
    }
  }

  pop(): HeapItem | undefined {
    const n = this.data.length;
    if (n === 0) return undefined;
    const top = this.data[0];
    const last = this.data.pop();
    if (n > 1 && last !== undefined) {
      this.data[0] = last;
      let idx = 0;
      const len = n - 1;
      while (true) {
        const left = (idx << 1) + 1;
        const right = left + 1;
        let best = idx;
        if (left < len && this.less(this.data[left], this.data[best])) best = left;
        if (right < len && this.less(this.data[right], this.data[best])) best = right;
        if (best === idx) break;
        const tmp = this.data[idx];
        this.data[idx] = this.data[best];
        this.data[best] = tmp;
        idx = best;
      }
    }
    return top;
  }

  toArray(): HeapItem[] {
    return this.data.slice();
  }
}

const minCmp = (a: HeapItem, b: HeapItem): boolean =>
  a.dist < b.dist || (a.dist === b.dist && a.id < b.id);

const maxCmp = (a: HeapItem, b: HeapItem): boolean =>
  a.dist > b.dist || (a.dist === b.dist && a.id > b.id);

/**
 * Hierarchical Navigable Small World (HNSW) approximate nearest-neighbor graph searcher
 * (Malkov & Yashunin, 2018).
 *
 * Matches MATLAB `hnswSearcher`.
 */
export class HnswSearcher {
  /** Stored reference observation matrix (`n × d`). */
  readonly X: number[][];
  /** Distance metric used to build and query the HNSW graph. */
  readonly distance: DistanceMetric;
  /** Number of indexed observations (`n`). */
  readonly numObservations: number;
  /** Feature dimensionality (`d`). */
  readonly numDimensions: number;
  /** Maximum links per node on layers `>= 1` (`M`). */
  readonly maxNumLinksPerNode: number;
  /** Construction beam width (`efConstruction`). */
  readonly efConstruction: number;
  /** Default query beam width (`efSearch`). */
  readonly efSearch: number;
  /** Highest layer index in the constructed hierarchy. */
  readonly maxLevel: number;

  private readonly distFn: (u: number[], v: number[]) => number;
  private readonly entryPoint: number;
  private readonly layers: number[][][];

  /**
   * Builds an HNSW graph index over reference points `X`.
   *
   * @param X - Reference observation matrix (`n × d`)
   * @param opts - Optional distance metric, `maxNumLinksPerNode`, `efConstruction`, `efSearch`, and `seed`
   */
  constructor(X: readonly (readonly number[])[], opts: HnswSearcherOptions = {}) {
    const rows = validateSpatialMatrix(X, 'HnswSearcher', 'X');
    assertFiniteMatrix(rows, 'HnswSearcher', 'X');
    this.X = rows;
    this.numObservations = rows.length;
    this.numDimensions = rows[0].length;
    this.distance = opts.distance ?? 'euclidean';
    const M = opts.maxNumLinksPerNode ?? 16;
    const efConstruction = opts.efConstruction ?? 100;
    const efSearch = opts.efSearch ?? 50;
    if (!Number.isInteger(M) || M < 2) {
      throw new RangeError('HnswSearcher: maxNumLinksPerNode must be an integer >= 2');
    }
    if (!Number.isInteger(efConstruction) || efConstruction < 1) {
      throw new RangeError('HnswSearcher: efConstruction must be a positive integer');
    }
    if (!Number.isInteger(efSearch) || efSearch < 1) {
      throw new RangeError('HnswSearcher: efSearch must be a positive integer');
    }
    this.maxNumLinksPerNode = M;
    this.efConstruction = efConstruction;
    this.efSearch = efSearch;

    const metricOpts = normalizeSearcherMetricOpts(opts, 'HnswSearcher');
    this.distFn = resolveDistanceMetric(this.distance, rows, metricOpts, 'HnswSearcher');

    const n = this.numObservations;
    const rng = makeSpatialRng(opts.seed ?? 0);
    const mL = 1 / Math.log(M);
    const mMax0 = 2 * M;

    const nodeLevels = new Int32Array(n);
    let globalMaxLevel = 0;
    for (let i = 0; i < n; i++) {
      const u = Math.max(rng(), 1e-12);
      const lvl = Math.floor(-Math.log(u) * mL);
      nodeLevels[i] = lvl;
      if (lvl > globalMaxLevel) globalMaxLevel = lvl;
    }

    const layers: number[][][] = Array.from({ length: globalMaxLevel + 1 }, () =>
      Array.from({ length: n }, () => [])
    );
    this.layers = layers;

    let ep = 0;
    let curMaxLevel = nodeLevels[0];

    for (let q = 1; q < n; q++) {
      const qVec = rows[q];
      const qLevel = nodeLevels[q];
      let currObj = ep;
      let currDist = this.distFn(qVec, rows[currObj]);

      // Greedy descent above qLevel
      for (let lc = curMaxLevel; lc > qLevel; lc--) {
        let changed = true;
        while (changed) {
          changed = false;
          const neighbors = layers[lc][currObj];
          for (let i = 0; i < neighbors.length; i++) {
            const nb = neighbors[i];
            const d = this.distFn(qVec, rows[nb]);
            if (d < currDist) {
              currDist = d;
              currObj = nb;
              changed = true;
            }
          }
        }
      }

      const topLayer = qLevel < curMaxLevel ? qLevel : curMaxLevel;
      for (let lc = topLayer; lc >= 0; lc--) {
        const candidates = this.searchLayer(qVec, currObj, efConstruction, lc);
        const maxLinks = lc === 0 ? mMax0 : M;
        const selected = candidates.slice(0, maxLinks).map((item) => item.id);
        layers[lc][q] = selected;

        for (let i = 0; i < selected.length; i++) {
          const nb = selected[i];
          const nbLinks = layers[lc][nb];
          if (!nbLinks.includes(q)) {
            nbLinks.push(q);
            if (nbLinks.length > maxLinks) {
              const nbVec = rows[nb];
              const scored = nbLinks.map((id) => ({ id, dist: this.distFn(nbVec, rows[id]) }));
              scored.sort((a, b) => a.dist - b.dist || a.id - b.id);
              layers[lc][nb] = scored.slice(0, maxLinks).map((item) => item.id);
            }
          }
        }
        if (candidates.length > 0) {
          currObj = candidates[0].id;
        }
      }

      if (qLevel > curMaxLevel) {
        curMaxLevel = qLevel;
        ep = q;
      }
    }

    this.entryPoint = ep;
    this.maxLevel = curMaxLevel;
  }

  /** Performs beam search (`ef`) on a single graph layer `lc` from entry node `entryId`. */
  private searchLayer(query: number[], entryId: number, ef: number, lc: number): HeapItem[] {
    const visited = new Uint8Array(this.numObservations);
    visited[entryId] = 1;
    const entryDist = this.distFn(query, this.X[entryId]);
    const candidates = new BinaryHeap(minCmp);
    const results = new BinaryHeap(maxCmp);
    candidates.push({ id: entryId, dist: entryDist });
    results.push({ id: entryId, dist: entryDist });

    while (candidates.length > 0) {
      const c = candidates.pop();
      const worst = results.peek();
      if (c === undefined || worst === undefined) break;
      if (c.dist > worst.dist && results.length >= ef) break;

      const neighbors = this.layers[lc][c.id];
      for (let i = 0; i < neighbors.length; i++) {
        const nb = neighbors[i];
        if (visited[nb] === 1) continue;
        visited[nb] = 1;
        const d = this.distFn(query, this.X[nb]);
        const curWorst = results.peek();
        if (results.length < ef || (curWorst !== undefined && d < curWorst.dist)) {
          candidates.push({ id: nb, dist: d });
          results.push({ id: nb, dist: d });
          if (results.length > ef) {
            results.pop();
          }
        }
      }
    }

    return results.toArray().sort((a, b) => a.dist - b.dist || a.id - b.id);
  }

  /** Finds the approximate `k` nearest neighbors in `X` for each query row in `Y`. */
  knnsearch(
    Y: readonly (readonly number[])[],
    opts: HnswKnnSearchOptions = {}
  ): NeighborSearchResult {
    const queries = validateSpatialMatrix(Y, 'HnswSearcher.knnsearch', 'Y');
    assertFiniteMatrix(queries, 'HnswSearcher.knnsearch', 'Y');
    if (queries[0].length !== this.numDimensions) {
      throw new RangeError(
        `HnswSearcher.knnsearch: Y must have ${this.numDimensions} columns (got ${queries[0].length})`
      );
    }
    const k = opts.k ?? 1;
    if (!Number.isInteger(k) || k < 1 || k > this.numObservations) {
      throw new RangeError(
        `HnswSearcher.knnsearch: k must be an integer in [1, ${this.numObservations}]`
      );
    }
    const ef = Math.max(opts.efSearch ?? this.efSearch, k);
    if (!Number.isInteger(ef) || ef < 1) {
      throw new RangeError('HnswSearcher.knnsearch: efSearch must be a positive integer');
    }

    const m = queries.length;
    const idxOut = new Array<number[]>(m);
    const distOut = new Array<number[]>(m);

    for (let qi = 0; qi < m; qi++) {
      const q = queries[qi];
      let currObj = this.entryPoint;
      let currDist = this.distFn(q, this.X[currObj]);
      for (let lc = this.maxLevel; lc >= 1; lc--) {
        let changed = true;
        while (changed) {
          changed = false;
          const neighbors = this.layers[lc][currObj];
          for (let i = 0; i < neighbors.length; i++) {
            const nb = neighbors[i];
            const d = this.distFn(q, this.X[nb]);
            if (d < currDist) {
              currDist = d;
              currObj = nb;
              changed = true;
            }
          }
        }
      }
      let found = this.searchLayer(q, currObj, ef, 0);
      if (found.length < k) {
        // Fallback if graph component has fewer than k reachable nodes
        const seen = new Set(found.map((item) => item.id));
        const extra = found.slice();
        for (let j = 0; j < this.numObservations; j++) {
          if (!seen.has(j)) extra.push({ id: j, dist: this.distFn(q, this.X[j]) });
        }
        extra.sort((a, b) => a.dist - b.dist || a.id - b.id);
        found = extra;
      }
      const topK = found.slice(0, k);
      idxOut[qi] = topK.map((item) => item.id);
      distOut[qi] = topK.map((item) => item.dist);
    }

    return { idx: idxOut, dist: distOut };
  }

  /**
   * Finds approximate reference points within distance `r` (`<= r`) of each query row in `Y`.
   *
   * @param Y - Query matrix (`m × d`)
   * @param r - Non-negative search radius
   * @param opts - Optional `efSearch` and `sortIndices`
   * @returns `{ idx, dist }` with 0-based indices and distances for each query row
   */
  rangesearch(
    Y: readonly (readonly number[])[],
    r: number,
    opts: HnswRangeSearchOptions = {}
  ): NeighborSearchResult {
    const queries = validateSpatialMatrix(Y, 'HnswSearcher.rangesearch', 'Y');
    assertFiniteMatrix(queries, 'HnswSearcher.rangesearch', 'Y');
    if (queries[0].length !== this.numDimensions) {
      throw new RangeError(
        `HnswSearcher.rangesearch: Y must have ${this.numDimensions} columns (got ${queries[0].length})`
      );
    }
    if (typeof r !== 'number' || !Number.isFinite(r) || r < 0) {
      throw new RangeError('HnswSearcher.rangesearch: radius r must be finite and non-negative');
    }
    const ef = opts.efSearch ?? this.efSearch;
    const sortIndices = opts.sortIndices ?? true;

    const m = queries.length;
    const idxOut = new Array<number[]>(m);
    const distOut = new Array<number[]>(m);

    for (let qi = 0; qi < m; qi++) {
      const q = queries[qi];
      let currObj = this.entryPoint;
      let currDist = this.distFn(q, this.X[currObj]);
      for (let lc = this.maxLevel; lc >= 1; lc--) {
        let changed = true;
        while (changed) {
          changed = false;
          const neighbors = this.layers[lc][currObj];
          for (let i = 0; i < neighbors.length; i++) {
            const nb = neighbors[i];
            const d = this.distFn(q, this.X[nb]);
            if (d < currDist) {
              currDist = d;
              currObj = nb;
              changed = true;
            }
          }
        }
      }
      const hits = this.searchLayer(q, currObj, ef, 0).filter((item) => item.dist <= r);
      if (!sortIndices) {
        hits.sort((a, b) => a.id - b.id);
      }
      idxOut[qi] = hits.map((item) => item.id);
      distOut[qi] = hits.map((item) => item.dist);
    }

    return { idx: idxOut, dist: distOut };
  }
}

/**
 * Constructs an {@link HnswSearcher} approximate nearest-neighbor graph index over `X`.
 *
 * Matches MATLAB `hnswSearcher(X, ...)`.
 *
 * @param X - Reference observation matrix (`n × d`)
 * @param opts - Optional HNSW parameters (`distance`, `maxNumLinksPerNode`, `efConstruction`, `efSearch`, `seed`)
 * @returns Configured {@link HnswSearcher} instance
 */
export function hnswSearcher(
  X: readonly (readonly number[])[],
  opts: HnswSearcherOptions = {}
): HnswSearcher {
  return new HnswSearcher(X, opts);
}
