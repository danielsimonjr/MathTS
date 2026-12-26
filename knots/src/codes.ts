import { analyzeDiagram, type Crossing, type PlanarDiagram } from './diagram.js';

/** Oriented crossing visits for each component and the sign of each crossing. */
export interface GaussCode {
  /** Signed visits in traversal order. Positive denotes over and negative denotes under. */
  components: readonly (readonly number[])[];
  /** Oriented crossing signs, indexed by absolute visit number minus one. */
  signs: readonly (1 | -1)[];
}

/** Even partners and crossing signs in a signed Dowker encoding. */
export interface DowkerCode {
  /** Signed even partners of visits 1,3,5,... . Positive means the even visit passes over. */
  even: readonly number[];
  /** Crossing signs in order of odd visits, resolving the embedding convention explicitly. */
  signs: readonly (1 | -1)[];
}

/**
 * Traverse each oriented component and record an extended signed Gauss code.
 * @example gaussCode(torusLink(2,3)).components // [[1,-2,3,-1,2,-3]]
 */
export function gaussCode(diagram: PlanarDiagram): GaussCode {
  const { components, signs } = analyzeDiagram(diagram);
  const visit = new Map<number, number>();
  diagram.crossings.forEach(([a, b, , d], i) => {
    visit.set(-a, i + 1);
    visit.set(-Math.min(b, d), -i - 1);
  });
  return { components: components.map((path) => path.map((e) => visit.get(e)!)), signs };
}

function checkSigns(signs: GaussCode['signs']): void {
  if (
    !Array.isArray(signs) ||
    signs.length > 4096 ||
    Array.from(signs).some((x) => x !== 1 && x !== -1)
  )
    throw new RangeError('Expected up to 4096 crossing signs');
}

/**
 * Build and check a planar diagram from one over and one under visit per crossing.
 * @example diagramFromGauss({components:[[1,-1],[]],signs:[1]}).circles // 1
 */
export function diagramFromGauss(code: GaussCode): PlanarDiagram {
  const { components, signs } = code;
  checkSigns(signs);
  if (!Array.isArray(components) || components.length > 12288)
    throw new RangeError('Invalid Gauss components');
  const visits = new Map<number, [number, number]>();
  let circles = 0;
  for (const path of components) {
    if (!Array.isArray(path) || path.length > 2 * signs.length)
      throw new RangeError('Invalid Gauss component');
    if (path.length === 0) {
      circles++;
      continue;
    }
    const base = visits.size + 1;
    for (let j = 0; j < path.length; j++) {
      const v = path[j];
      if (!Number.isInteger(v) || !v || Math.abs(v) > signs.length || visits.has(v))
        throw new RangeError('Invalid or duplicate Gauss visit');
      visits.set(v, [-(base + j), base + ((j + 1) % path.length)]);
    }
  }
  if (visits.size !== 2 * signs.length) throw new RangeError('Missing Gauss visit');
  const crossings = signs.map((s, i): Crossing => {
    const [a, c] = visits.get(i + 1)!;
    const [b, d] = visits.get(-i - 1)!;
    return s === 1 ? [a, b, c, d] : [a, d, c, b];
  });
  const diagram = { crossings, circles };
  analyzeDiagram(diagram);
  return diagram;
}

/**
 * Pair odd and even visits for a knot. Retain crossing signs separately from the over-under signs.
 * @example dowkerCode(torusLink(2,3)).even // [-4,-6,-2]
 */
export function dowkerCode(diagram: PlanarDiagram): DowkerCode {
  const { components, signs } = gaussCode(diagram);
  if (components.length !== 1) throw new RangeError('Dowker code requires one component');
  const path = components[0];
  const partner = new Map<number, number>();
  for (let i = 1; i < path.length; i += 2)
    partner.set(Math.abs(path[i]), Math.sign(path[i]) * (i + 1));
  const odd = path.filter((_, i) => i % 2 === 0).map(Math.abs);
  return { even: odd.map((i) => partner.get(i)!), signs: odd.map((i) => signs[i - 1]) };
}

/**
 * Reconstruct a knot from its extended Dowker–Thistlethwaite code and check planarity.
 * @example diagramFromDowker({even:[],signs:[]}).circles // 1
 */
export function diagramFromDowker(code: DowkerCode): PlanarDiagram {
  const { even, signs } = code;
  checkSigns(signs);
  if (!Array.isArray(even) || even.length !== signs.length)
    throw new RangeError('Expected one Dowker partner per crossing');
  const path = Array<number>(2 * even.length).fill(0);
  for (let i = 0; i < even.length; i++) {
    const j = Math.abs(even[i]) - 1;
    if (!Number.isInteger(even[i]) || j < 1 || j >= path.length || j % 2 === 0 || path[j])
      throw new RangeError('Invalid signed even partner');
    path[j] = Math.sign(even[i]) * (i + 1);
    path[2 * i] = -path[j];
  }
  return diagramFromGauss({ components: [path], signs });
}
