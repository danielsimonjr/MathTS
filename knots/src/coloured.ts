import {
  laurent,
  subtractLaurent,
  multiplyLaurent,
  divideLaurentExact,
  type LaurentPolynomial,
} from '@danielsimonjr/mathts-algebra';
import { analyzeDiagram, type Crossing, type PlanarDiagram } from './diagram.js';
import { kauffmanBracket } from './polynomials.js';

// Replace each crossing by an r-by-r grid. External ports on opposite
// ends of a connecting arc occur in reverse clockwise order.
function cable(diagram: PlanarDiagram, r: number): PlanarDiagram {
  const crossings: Crossing[] = [];
  const edges = new Map<number, number>();
  let next = 0;
  function endpoint(label: number, k: number): number {
    const edge = Math.abs(label);
    if (!edges.has(edge)) {
      edges.set(edge, next + 1);
      next += r;
    }
    return Math.sign(label) * (edges.get(edge)! + (label > 0 ? k : r - 1 - k));
  }
  for (const [a, b, c, d] of diagram.crossings) {
    const vertical = Array.from({ length: r }, (_, x) => endpoint(a, x));
    for (let y = 0; y < r; y++) {
      let left = endpoint(d, r - 1 - y);
      for (let x = 0; x < r; x++) {
        const bottom = y === r - 1 ? endpoint(c, r - 1 - x) : ++next;
        const right = x === r - 1 ? endpoint(b, y) : Math.sign(b) * ++next;
        crossings.push([vertical[x], right, bottom, left]);
        vertical[x] = -bottom;
        left = -right;
      }
    }
  }
  return { crossings, circles: r * (diagram.circles ?? 0) };
}

/**
 * Reduced, zero-framed coloured Jones polynomial of a knot in T = t^(1/2).
 * Colour is the representation dimension, from 1 to 4. Colour 2 gives Jones.
 */
export function colouredJonesPolynomial(diagram: PlanarDiagram, colour: number): LaurentPolynomial {
  const { writhe, components } = analyzeDiagram(diagram);
  if (components.length !== 1 || !Number.isInteger(colour) || colour < 1 || colour > 4)
    throw new RangeError('Expected a knot and colour 1 to 4');
  const n = colour - 1;
  if (diagram.crossings.length * n * n > 128) throw new RangeError('Cable exceeds 128 crossings');
  if (!n) return laurent(['T'], [[[0], 1n]]);
  const delta = laurent(
    ['A'],
    [
      [[2], -1n],
      [[-2], -1n],
    ]
  );
  const parallel = (r: number) => multiplyLaurent(delta, kauffmanBracket(cable(diagram, r)));
  // Evaluate S_0=1, S_1=x, S_k=x S_(k-1)−S_(k-2) in the annular
  // skein before closing the cable. The empty cable has bracket one.
  let value = parallel(n);
  if (n === 2) value = subtractLaurent(value, laurent(['A'], [[[0], 1n]]));
  if (n === 3)
    value = subtractLaurent(value, multiplyLaurent(laurent(['A'], [[[0], 2n]]), parallel(1)));
  const unknot = laurent(
    ['A'],
    Array.from({ length: colour }, (_, k) => [[2 * n - 4 * k], n % 2 ? -1n : 1n] as const)
  );
  const reduced = divideLaurentExact(value, unknot, 'Z');
  // Remove the n-coloured twist (-1)^n A^(n(n+2)) for each unit of writhe.
  return laurent(
    ['T'],
    reduced.terms.map(
      ([[a], x]) => [[(writhe * n * (n + 2) - a) / 2], (writhe * n) % 2 ? x.neg() : x] as const
    )
  );
}
