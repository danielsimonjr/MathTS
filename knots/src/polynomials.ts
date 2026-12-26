import { laurent, type LaurentPolynomial } from '@danielsimonjr/mathts-algebra';
import { inspect, type PlanarDiagram } from './diagram.js';

/** Algorithm used to evaluate the Kauffman bracket. */
export type BracketMethod = 'tangle' | 'state-sum';
interface State {
  degree: number;
  loops: number;
  count: bigint;
}

// Reference calculation. Walk each alternating circuit of arc and smoothing pairs.
function* enumerate(peer: number[]): Generator<State> {
  const n = peer.length / 4;
  if (n > 16) throw new RangeError('State sum supports at most 16 crossings');
  const visited = new Uint8Array(peer.length);
  for (let mask = 0; mask < 2 ** n; mask++) {
    let degree = 0,
      loops = 0;
    for (let i = 0; i < n; i++) degree += (mask >> i) & 1 ? -1 : 1;
    visited.fill(0);
    for (let start = 0; start < peer.length; start++) {
      if (visited[start]) continue;
      loops++;
      let i = start;
      while (!visited[i]) {
        const j = i ^ ((mask >> (i >> 2)) & 1 ? 1 : 3);
        visited[i] = visited[j] = 1;
        i = peer[j];
      }
    }
    yield { degree, loops, count: 1n };
  }
}

interface Tangle extends State {
  pairs: number[];
}

// Splice the two incident paths. If they were already joined, this closes a loop.
function splice(pairs: number[], a: number, b: number): number {
  const x = pairs[a],
    y = pairs[b];
  if (x === b) return 1;
  pairs[x] = y;
  pairs[y] = x;
  return 0;
}

// Eliminate one vertex at a time, retaining only the matching on unprocessed ports.
// Merge histories with equal matchings, A degree and number of completed circuits.
function tangles(peer: number[]): Iterable<State> {
  let layer: Iterable<Tangle> = [{ degree: 0, loops: 0, count: 1n, pairs: peer }];
  let budget = 16_000_000;
  for (let i = peer.length - 4; i >= 0; i -= 4) {
    const next = new Map<string, Tangle>();
    for (const current of layer) {
      for (const step of [1, -1]) {
        budget -= i + 4;
        if (budget < 0 || next.size >= 20000) throw new RangeError('Tangle state limit exceeded');
        const pairs = current.pairs.slice();
        const loops =
          current.loops +
          splice(pairs, i, i + (step === 1 ? 3 : 1)) +
          splice(pairs, i + 2, i + (step === 1 ? 1 : 3));
        pairs.length = i;
        const degree = current.degree + step;
        const key = degree + ':' + loops + ':' + pairs.join(',');
        const found = next.get(key);
        if (found) found.count += current.count;
        else next.set(key, { pairs, degree, loops, count: current.count });
      }
    }
    layer = next.values();
  }
  return layer;
}

// Expand A^d * (-A² - A⁻²)^(c-1) exactly using successive binomial coefficients.
function bracket(
  diagram: PlanarDiagram,
  method: BracketMethod
): { terms: Map<number, bigint>; writhe: number } {
  const { peer, analysis } = inspect(diagram);
  const circles = diagram.circles ?? 0;
  if (peer.length > 4 * 128 || circles > 128)
    throw new RangeError('Polynomial limit is 128 crossings and 128 isolated circles');
  if (method !== 'tangle' && method !== 'state-sum') throw new RangeError('Unknown bracket method');
  const terms = new Map<number, bigint>();
  for (const { degree, loops, count } of method === 'state-sum' ? enumerate(peer) : tangles(peer)) {
    const k = Math.max(0, circles + loops - 1);
    let coefficient = k % 2 ? -count : count;
    for (let j = 0; j <= k; j++) {
      const e = degree + 2 * k - 4 * j;
      terms.set(e, (terms.get(e) ?? 0n) + coefficient);
      coefficient = (coefficient * BigInt(k - j)) / BigInt(j + 1);
    }
  }
  return { terms, writhe: analysis.writhe };
}

/**
 * Exact normalized Kauffman bracket in A. Each additional circle contributes -A² - A⁻².
 * @example formatLaurent(kauffmanBracket(braidClosure(2,[1]))) // "-A^3"
 */
export function kauffmanBracket(
  diagram: PlanarDiagram,
  method: BracketMethod = 'tangle'
): LaurentPolynomial {
  const { terms } = bracket(diagram, method);
  return laurent(
    ['A'],
    Array.from(terms, ([e, c]) => [[e], c] as const)
  );
}

/**
 * Normalize by (-A³)^(-writhe) and write the result in T = t^(1/2) = A^(-2).
 * @example formatLaurent(jonesPolynomial(torusLink(2,2))) // "-T^5 - T"
 */
export function jonesPolynomial(
  diagram: PlanarDiagram,
  method: BracketMethod = 'tangle'
): LaurentPolynomial {
  const { terms, writhe } = bracket(diagram, method);
  return laurent(
    ['T'],
    Array.from(terms, ([e, c]) => [[(3 * writhe - e) / 2], writhe % 2 ? -c : c] as const)
  );
}
